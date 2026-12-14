






import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { __, _n, sprintf } from '../i18n';
import type { GlobalClass } from '../api/types';
import { setSiteDraft } from '../components/siteDraft';
import { getEditorStore, useEditorStore } from '../store';
import { Collapse } from '../ui/Collapse';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { SearchField } from '../ui/controls';
import { zzConfirm, zzPrompt } from '../ui/confirm';
import type { DeviceKey } from '../document/responsive';
import {
	type ClassMap,
	duplicateClass,
	exportClasses,
	groupOrder,
	freeName,
	importClasses,
	moveClass,
	nameError,
	newClassId,
	nodesWithClass,
	slugName,
} from './classes';
import {
	discardClasses,
	saveClasses,
	setClasses,
	useClassDraft,
} from './classDraft';
import { downloadJson, pickJson } from './download';
import { addStarter } from './starter';
import { ClassStylePanel } from './StyleWithClasses';
import { useDesignUsage, usedIn } from './usage';
import type { VariableMap } from '../variables/variables';
import './classes.css';

export function ClassManager() {
	const { classes, draft, saving } = useClassDraft();
	const [ search, setSearch ] = useState( '' );
	const [ open, setOpen ] = useState< string | null >( null );
	const [ error, setError ] = useState< string | null >( null );
	const [ seq, setSeq ] = useState( 0 );
	const usage = useDesignUsage( seq );
	const document = useEditorStore( ( s ) => s.document );
	const device = useEditorStore( ( s ) => s.device ) as DeviceKey;
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const variables = useEditorStore(
		( s ) => s.library.tokens?.tokens.variables
	);

	const save = async ( next?: ClassMap, vars?: VariableMap ) => {
		setError( null );
		const ok = await saveClasses( next, vars );
		if ( ok ) {
			setSeq( seq + 1 );
		} else {
			setError(
				getEditorStore().getState().error ??
					__( 'The design system wasn’t saved.', 'blubiq' )
			);
		}
		return ok;
	};
	
	useEffect( () => {
		setSiteDraft(
			draft ? { save: () => save(), discard: discardClasses } : null
		);
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Salva legge la bozza di questo giro.
	}, [ draft ] );
	useEffect( () => () => setSiteDraft( null ), [] );

	const change = ( id: string, patch: Partial< GlobalClass > ) => {
		const next = { ...classes[ id ], ...patch };
		for ( const key of Object.keys( patch ) as ( keyof GlobalClass )[] ) {
			if ( patch[ key ] === undefined || patch[ key ] === '' ) {
				delete next[ key ];
			}
		}
		setClasses( { ...classes, [ id ]: next as GlobalClass } );
	};

	const rename = async ( id: string ) => {
		const name = await zzPrompt(
			{
				title: __( 'Rename the class', 'blubiq' ),
				text: __(
					'It changes the CSS class in the HTML of all elements that use it; the elements keep it (they refer to it by ID). Custom CSS that uses the old name must be changed by hand.',
					'blubiq'
				),
				confirmLabel: __( 'Rename', 'blubiq' ),
				tone: 'info',
			},
			{
				label: __( 'Class name', 'blubiq' ),
				value: classes[ id ].name,
			}
		);
		if ( ! name ) {
			return;
		}
		const wanted = slugName( name );
		const problem = nameError( wanted, classes, id );
		if ( problem ) {
			setError(
				problem === 'taken'
					? sprintf(
							/* translators: %s: Class name. */
							__( 'The class .%s already exists.', 'blubiq' ),
							wanted
						)
					: __(
							'Invalid name: lowercase letters, digits and hyphens, without zz-, wp-, is- and has- at the start.',
							'blubiq'
						)
			);
			return;
		}
		const label = classes[ id ].label ?? '';
		change( id, {
			name: wanted,
			label: label || ( name !== wanted ? name : undefined ),
		} );
	};

	const remove = async ( id: string ) => {
		const used = usage?.classes[ id ];
		const ok = await zzConfirm( {
			title: sprintf(
				/* translators: %s: Class name. */
				__( 'Delete the class .%s?', 'blubiq' ),
				classes[ id ].name
			),
			text: used
				? sprintf(
						/* translators: 1: Number of elements, 2: Page titles. */
						__(
							'%1$d elements use it in: %2$s. They lose its style; when you save, the class no longer appears in their HTML.',
							'blubiq'
						),
						used.count,
						usedIn( used )
					)
				: __( 'No element uses it.', 'blubiq' ),
			confirmLabel: __( 'Delete', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ok ) {
			const next = { ...classes };
			delete next[ id ];
			setClasses( next );
		}
	};

	const create = async () => {
		const name = await zzPrompt(
			{
				title: __( 'New class', 'blubiq' ),
				text: __(
					'An empty class: you give it style here or from the Style of an element that uses it.',
					'blubiq'
				),
				confirmLabel: __( 'Create', 'blubiq' ),
				tone: 'info',
			},
			{ label: __( 'Class name', 'blubiq' ), value: '' }
		);
		if ( name ) {
			const id = newClassId( classes );
			setClasses( {
				...classes,
				[ id ]: {
					name: freeName( name, classes ),
					label: name,
					style: {},
				},
			} );
			setOpen( id );
		}
	};

	const importFile = async () => {
		const text = await pickJson();
		if ( ! text ) {
			return;
		}
		try {
			const result = importClasses(
				classes,
				( variables ?? {} ) as Record< string, unknown >,
				text
			);
			const vars = result.variables as VariableMap;
			const changedVars =
				JSON.stringify( vars ) !== JSON.stringify( variables ?? {} );
			
			if ( changedVars ) {
				if ( await save( result.classes, vars ) ) {
					showNotice(
						sprintf(
							/* translators: %d: Number of classes. */
							__( 'Classes imported and saved: %d.', 'blubiq' ),
							result.added
						),
						3000
					);
				}
				return;
			}
			setClasses( result.classes );
			showNotice(
				sprintf(
					/* translators: %d: Number of classes. */
					__(
						'Classes imported: %d. Save the design system to keep them.',
						'blubiq'
					),
					result.added
				),
				4000
			);
		} catch {
			setError( __( 'The file isn’t a blubiq class export.', 'blubiq' ) );
		}
	};

	const shown = useMemo( () => {
		const query = search.trim().toLowerCase();
		const groups = new Map< string, [ string, GlobalClass ][] >();
		for ( const [ id, each ] of Object.entries( classes ) ) {
			if (
				query &&
				! `${ each.name } ${ each.label ?? '' } ${ each.group ?? '' }`
					.toLowerCase()
					.includes( query )
			) {
				continue;
			}
			const group = each.group?.trim() || '';
			groups.set( group, [
				...( groups.get( group ) ?? [] ),
				[ id, each ],
			] );
		}
		
		return Array.from( groups.entries() ).sort( ( [ a ], [ b ] ) =>
			groupOrder( a, b )
		);
	}, [ classes, search ] );
	const total = Object.keys( classes ).length;
	const order = Object.keys( classes );

	return (
		<div className="zz-design zz-dslist">
			<p className="zz-design__help">
				{ __(
					'A style with a name that you give to several elements: changing the class changes them all. You add it from an element’s Style; the element’s style always wins over that of classes and, between two classes, the one lower in the list wins.',
					'blubiq'
				) }
			</p>
			{ error && (
				<Notice status="error" onRemove={ () => setError( null ) }>
					{ error }
				</Notice>
			) }
			<div className="zz-dslist__tools">
				<div className="zz-dslist__row">
					<Button
						variant="primary"
						className="is-violet"
						size="compact"
						icon={ <Icon name="plus" size={ 16 } /> }
						onClick={ () => void create() }
					>
						{ __( 'New class', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						className="is-violet"
						size="compact"
						icon={ <Icon name="sparkles" size={ 16 } /> }
						onClick={ () => {
							const result = addStarter( classes );
							if ( result.added ) {
								setClasses( result.classes );
							}
							showNotice(
								result.added
									? sprintf(
											/* translators: %d: Number of classes. */
											__(
												'Starter classes added: %d. Save the design system to keep them.',
												'blubiq'
											),
											result.added
										)
									: __(
											'The starter classes are already there.',
											'blubiq'
										),
								4000
							);
						} }
					>
						{ __( 'Starter classes', 'blubiq' ) }
					</Button>
				</div>
				{   }
				<div className="zz-dslist__row">
					<Button
						variant="secondary"
						size="compact"
						icon={ <Icon name="download" size={ 16 } /> }
						disabled={ ! total }
						onClick={ () =>
							downloadJson(
								'blubiq-classi.json',
								exportClasses(
									classes,
									( variables ?? {} ) as Record<
										string,
										unknown
									>
								)
							)
						}
					>
						{ __( 'Export', 'blubiq' ) }
					</Button>
					<Button
						variant="secondary"
						size="compact"
						icon={ <Icon name="upload" size={ 16 } /> }
						onClick={ () => void importFile() }
					>
						{ __( 'Import', 'blubiq' ) }
					</Button>
				</div>
			</div>
			{ total > 6 && (
				<SearchField
					value={ search }
					onChange={ setSearch }
					label={ __( 'Search a class', 'blubiq' ) }
					placeholder={ __( 'Search by name or group', 'blubiq' ) }
				/>
			) }
			{ ! total && (
				<p className="zz-dslist__empty">
					{ __(
						'No classes. Create one from an element’s Style (“Create a class from the style”) or start from the starter ones.',
						'blubiq'
					) }
				</p>
			) }
			{ shown.map( ( [ group, items ] ) => (
				<section key={ group } className="zz-dslist__group">
					<h3 className="zz-dslist__group-title">
						{ group || __( 'No group', 'blubiq' ) }
					</h3>
					{ items.map( ( [ id, each ] ) => {
						const used = usage?.classes[ id ];
						const inPage = nodesWithClass( document, id );
						return (
							<div key={ id } className="zz-dslist__item">
								<div className="zz-dslist__head">
									<span className="zz-dslist__name">
										.{ each.name }
										{ each.label && (
											<span className="zz-dslist__label">
												{ ` ${ each.label }` }
											</span>
										) }
									</span>
									{ each.locked && (
										<Icon name="lock" size={ 14 } />
									) }
									<Tooltip
										wrap
										text={
											used
												? usedIn( used )
												: __(
														'No element uses it.',
														'blubiq'
													)
										}
									>
										<span className="zz-dslist__count">
											{ sprintf(
												/* translators: %d: Number of elements. */
												_n(
													'%d element',
													'%d elements',
													used?.count ?? 0,
													'blubiq'
												),
												used?.count ?? 0
											) }
										</span>
									</Tooltip>
								</div>
								<div className="zz-dslist__actions">
									<Tooltip
										text={ __( 'Class style', 'blubiq' ) }
									>
										<Button
											size="small"
											icon={
												<Icon
													name="palette"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Class style',
												'blubiq'
											) }
											disabled={ each.locked }
											onClick={ () =>
												setOpen(
													open === id ? null : id
												)
											}
											aria-expanded={ open === id }
										/>
									</Tooltip>
									<Tooltip text={ __( 'Rename', 'blubiq' ) }>
										<Button
											size="small"
											icon={
												<Icon
													name="pencil"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Rename',
												'blubiq'
											) }
											disabled={ each.locked }
											onClick={ () => void rename( id ) }
										/>
									</Tooltip>
									<Tooltip text={ __( 'Group', 'blubiq' ) }>
										<Button
											size="small"
											icon={
												<Icon
													name="folder"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Group',
												'blubiq'
											) }
											disabled={ each.locked }
											onClick={ async () => {
												const value = await zzPrompt(
													{
														title: __(
															'Class group',
															'blubiq'
														),
														confirmLabel: __(
															'Save',
															'blubiq'
														),
														tone: 'info',
													},
													{
														label: __(
															'Group',
															'blubiq'
														),
														value: each.group ?? '',
													}
												);
												if ( value !== null ) {
													change( id, {
														group:
															value.slice(
																0,
																40
															) || undefined,
													} );
												}
											} }
										/>
									</Tooltip>
									<Tooltip
										text={ __( 'Duplicate', 'blubiq' ) }
									>
										<Button
											size="small"
											icon={
												<Icon
													name="copy-plus"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Duplicate',
												'blubiq'
											) }
											onClick={ () =>
												setClasses(
													duplicateClass(
														classes,
														id
													).classes
												)
											}
										/>
									</Tooltip>
									<Tooltip
										text={ __(
											'Higher up: wins less',
											'blubiq'
										) }
									>
										<Button
											size="small"
											icon={
												<Icon
													name="arrow-up"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Move up',
												'blubiq'
											) }
											disabled={ order[ 0 ] === id }
											onClick={ () =>
												setClasses(
													moveClass( classes, id, -1 )
												)
											}
										/>
									</Tooltip>
									<Tooltip
										text={ __(
											'Lower down: wins more',
											'blubiq'
										) }
									>
										<Button
											size="small"
											icon={
												<Icon
													name="arrow-down"
													size={ 14 }
												/>
											}
											aria-label={ __(
												'Move down',
												'blubiq'
											) }
											disabled={
												order[ order.length - 1 ] === id
											}
											onClick={ () =>
												setClasses(
													moveClass( classes, id, 1 )
												)
											}
										/>
									</Tooltip>
									<Tooltip
										text={
											each.locked
												? __( 'Unlock', 'blubiq' )
												: __(
														'Lock: it can’t be changed or deleted',
														'blubiq'
													)
										}
									>
										<Button
											size="small"
											icon={
												<Icon
													name={
														each.locked
															? 'unlock'
															: 'lock'
													}
													size={ 14 }
												/>
											}
											aria-label={
												each.locked
													? __( 'Unlock', 'blubiq' )
													: __( 'Lock', 'blubiq' )
											}
											onClick={ () =>
												change( id, {
													locked: each.locked
														? undefined
														: true,
												} )
											}
										/>
									</Tooltip>
									{ inPage.length > 0 && (
										<Tooltip
											text={ __(
												'Select on the page',
												'blubiq'
											) }
										>
											<Button
												size="small"
												icon={
													<Icon
														name="search"
														size={ 14 }
													/>
												}
												aria-label={ __(
													'Select on the page',
													'blubiq'
												) }
												onClick={ () =>
													getEditorStore()
														.getState()
														.select( inPage[ 0 ] )
												}
											/>
										</Tooltip>
									) }
									<Button
										size="small"
										variant="primary"
										isDestructive
										icon={
											<Icon name="trash" size={ 14 } />
										}
										disabled={ each.locked }
										onClick={ () => void remove( id ) }
									>
										{ __( 'Delete', 'blubiq' ) }
									</Button>
								</div>
								<Collapse open={ open === id && ! each.locked }>
									<div className="zz-dslist__fields">
										<ClassStylePanel
											id={ id }
											value={ each }
											state="normal"
											nodeType={
												each.type ?? 'container'
											}
											device={ device }
											hint={ () => null }
											tab="style"
										/>
									</div>
								</Collapse>
							</div>
						);
					} ) }
				</section>
			) ) }
			{ draft && (
				<div className="zz-design__actions">
					<Button
						variant="tertiary"
						disabled={ saving }
						onClick={ discardClasses }
					>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						disabled={ saving }
						isBusy={ saving }
						onClick={ () => void save() }
					>
						{ __( 'Save the design system', 'blubiq' ) }
					</Button>
				</div>
			) }
		</div>
	);
}
