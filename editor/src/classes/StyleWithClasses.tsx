









import { useEffect, useMemo, useState } from 'react';
import { Button } from '../ui/Button';
import { __, _n, sprintf } from '../i18n';
import type { ClassState, DocNode, GlobalClass, Operation } from '../api/types';
import { StylePanel, type StyleTab } from '../components/StylePanel';
import { applyStyleUpdate } from '../design/themeStyle';
import type { DeviceKey } from '../document/responsive';
import { meets } from '../document/permissions';
import { getEditorStore, useEditorStore } from '../store';
import { Collapse } from '../ui/Collapse';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import { GroupGuide } from '../components/GroupGuide';
import { zzPrompt } from '../ui/confirm';
import {
	CLASS_STATES,
	type ClassMap,
	classFromNode,
	classOfValue,
	movedPaths,
	nodesWithClass,
	sameStyleGroups,
} from './classes';
import {
	currentClasses,
	discardClasses,
	saveClasses,
	setClasses,
	useClassDraft,
} from './classDraft';
import { editorConfig } from '../config';
import './classes.css';

type Values = Record< string, unknown >;

 
export const stateLabel = ( state: ClassState | 'normal' ): string =>
	( {
		normal: __( 'Normal (and hover)', 'blubiq' ),
		focus: __( 'Keyboard focus', 'blubiq' ),
		active: __( 'Pressed', 'blubiq' ),
		'focus-within': __( 'With an active field inside', 'blubiq' ),
		'first-child': __( 'First among siblings', 'blubiq' ),
		'last-child': __( 'Last among siblings', 'blubiq' ),
		odd: __( 'Odd among siblings', 'blubiq' ),
		even: __( 'Even among siblings', 'blubiq' ),
	} )[ state ];

 
const found: Record< string, number > = {};

interface Props {
	node: DocNode;
	device: DeviceKey;
	run: ( operations: Operation[], label: string ) => void;
	hint: ( current: unknown, onReset: () => void ) => React.ReactNode;
	tab: StyleTab;
}











export function StyleWithClasses( { node, device, run, hint, tab }: Props ) {
	const { classes, draft, saving } = useClassDraft();
	const level = useEditorStore( ( s ) => s.level );
	
	const canApply = meets( level, 'design' );
	
	const canEdit = !! editorConfig()?.canTheme;
	const [ target, setTarget ] = useState( 'node' );
	const [ state, setState ] = useState< ClassState | 'normal' >( 'normal' );
	const own = useMemo( () => node.classes ?? [], [ node.classes ] );
	
	useEffect( () => {
		if ( target !== 'node' && ! own.includes( target ) ) {
			setTarget( 'node' );
		}
	}, [ node.id, own, target ] );
	useEffect( () => {
		setTarget( 'node' );
		setState( 'normal' );
	}, [ node.id ] );

	if ( node.type === 'page' && ! own.length ) {
		return (
			<StylePanel
				node={ node }
				device={ device }
				run={ run }
				hint={ hint }
				tab={ tab }
			/>
		);
	}
	const editing = target !== 'node' ? classes[ target ] : undefined;
	return (
		<>
			{   }
			{ tab === 'style' && editing && (
				<p className="zz-classbar__editing">
					<Icon name="layers" size={ 14 } />
					<span>
						{ sprintf(
							/* translators: %s: Class name. */
							__(
								'You are editing the class .%s (all elements that use it).',
								'blubiq'
							),
							editing.name
						) }
					</span>
					<Button
						variant="link"
						onClick={ () => {
							setTarget( 'node' );
							setState( 'normal' );
						} }
					>
						{ __( 'Back to the element', 'blubiq' ) }
					</Button>
				</p>
			) }
			{ tab === 'advanced' && (
				<ClassBar
					node={ node }
					classes={ classes }
					target={ target }
					state={ state }
					canApply={ canApply }
					canEdit={ canEdit }
					run={ run }
					onTarget={ ( next ) => {
						setTarget( next );
						setState( 'normal' );
					} }
					onState={ setState }
				/>
			) }
			{ editing && editing.locked && (
				<p className="zz-classbar__note">
					<Icon name="lock" size={ 14 } />
					{ __(
						'The class is locked: unlock it in Site settings › Global classes.',
						'blubiq'
					) }
				</p>
			) }
			{ editing && ! editing.locked && ! canEdit && (
				<p className="zz-classbar__note">
					{ __(
						'Only someone who can edit the site’s design system can change classes.',
						'blubiq'
					) }
				</p>
			) }
			{ editing && ! editing.locked && canEdit && (
				<ClassStylePanel
					id={ target }
					value={ editing }
					state={ state }
					nodeType={ node.type }
					device={ device }
					hint={ hint }
					tab={ tab }
				/>
			) }
			{ target === 'node' && (
				<StylePanel
					node={ node }
					device={ device }
					run={ run }
					hint={ hint }
					tab={ tab }
					fromClass={ ( key ) => classOfValue( node, classes, key ) }
				/>
			) }
			{ draft && (
				<div className="zz-design__actions zz-classbar__actions">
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
						onClick={ () => void saveClasses() }
					>
						{ __( 'Save the design system', 'blubiq' ) }
					</Button>
				</div>
			) }
		</>
	);
}














export function ClassStylePanel( {
	id,
	value,
	state,
	nodeType,
	device,
	hint,
	tab,
}: {
	id: string;
	value: GlobalClass;
	state: ClassState | 'normal';
	nodeType: string;
	device: DeviceKey;
	hint: Props[ 'hint' ];
	tab: StyleTab;
} ) {
	const style = useMemo(
		() =>
			state === 'normal'
				? value.style
				: ( value.states?.[ state ] ?? {} ),
		[ state, value.style, value.states ]
	);
	const node = useMemo(
		(): DocNode => ( {
			id: `zz-class-${ id }`,
			type: value.type ?? nodeType,
			props: {},
			style,
		} ),
		[ id, value.type, nodeType, style ]
	);
	const run = ( operations: Operation[] ) => {
		let next: Values | undefined = style;
		for ( const operation of operations ) {
			if ( operation.op === 'update' ) {
				next = applyStyleUpdate(
					next,
					operation as { set?: Values; unset?: string[] }
				);
			}
		}
		const all = currentClasses();
		const current = all[ id ];
		if ( ! current ) {
			return;
		}
		const changed: GlobalClass =
			state === 'normal'
				? { ...current, style: next ?? {} }
				: { ...current, states: withState( current, state, next ) };
		setClasses( { ...all, [ id ]: changed } );
	};
	return (
		<StylePanel
			node={ node }
			device={ device }
			run={ run }
			hint={ hint }
			tab={ tab }
			scope="class"
		/>
	);
}








function withState(
	value: GlobalClass,
	state: ClassState,
	style: Values | undefined
): GlobalClass[ 'states' ] {
	const states = { ...( value.states ?? {} ) };
	if ( style && Object.keys( style ).length ) {
		states[ state ] = style;
	} else {
		delete states[ state ];
	}
	return Object.keys( states ).length ? states : undefined;
}















function ClassBar( {
	node,
	classes,
	target,
	state,
	canApply,
	canEdit,
	run,
	onTarget,
	onState,
}: {
	node: DocNode;
	classes: ClassMap;
	target: string;
	state: ClassState | 'normal';
	canApply: boolean;
	canEdit: boolean;
	run: Props[ 'run' ];
	onTarget: ( target: string ) => void;
	onState: ( state: ClassState | 'normal' ) => void;
} ) {
	const document = useEditorStore( ( s ) => s.document );
	const own = node.classes ?? [];
	const [ adding, setAdding ] = useState( false );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const same = useMemo(
		() =>
			sameStyleGroups( document ).find( ( ids ) =>
				ids.includes( node.id )
			),
		[ document, node.id ]
	);

	const setOwn = ( next: string[], label: string ) =>
		run(
			[
				{
					op: 'update',
					nodeId: node.id,
					...( next.length
						? { set: { classes: next } }
						: { unset: [ 'classes' ] } ),
				},
			],
			label
		);

	





	const createFromStyle = async ( ids: string[] ) => {
		const name = await zzPrompt(
			{
				title: __( 'Create a class from the style', 'blubiq' ),
				text:
					ids.length > 1
						? sprintf(
								/* translators: %d: Number of elements. */
								__(
									'The style moves from the elements (%d) to the class, which is saved right away in the design system along with the other edited classes. Afterwards, changing the class changes them all.',
									'blubiq'
								),
								ids.length
							)
						: __(
								'The style moves from the element to the class, which is saved right away in the design system along with the other edited classes. Then you apply it to other elements.',
								'blubiq'
							),
				confirmLabel: __( 'Create the class', 'blubiq' ),
				tone: 'info',
			},
			{
				label: __( 'Class name', 'blubiq' ),
				value: node.label ?? '',
				placeholder: 'card',
			}
		);
		if ( ! name ) {
			return;
		}
		const all = currentClasses();
		const created = classFromNode( node, name, all );
		const ok = await saveClasses( {
			...all,
			[ created.id ]: created.value,
		} );
		if ( ! ok ) {
			return;
		}
		const nodes = ids
			.map( ( id ) => findNode( document?.root, id ) )
			.filter( ( each ): each is DocNode => !! each );
		run(
			nodes.map( ( each ) => {
				const unset = movedPaths( each.style );
				return {
					op: 'update',
					nodeId: each.id,
					set: { classes: [ ...( each.classes ?? [] ), created.id ] },
					...( unset.length ? { unset } : {} ),
				};
			} ),
			sprintf(
				/* translators: %s: Class name. */
				__( 'Class .%s', 'blubiq' ),
				created.value.name
			)
		);
		onTarget( 'node' );
		showNotice(
			sprintf(
				/* translators: %s: Class name. */
				__( 'Class .%s created and applied.', 'blubiq' ),
				created.value.name
			),
			3000
		);
	};

	 
	const findNext = ( id: string ) => {
		const ids = nodesWithClass( document, id );
		if ( ! ids.length ) {
			return;
		}
		found[ id ] = ( ( found[ id ] ?? -1 ) + 1 ) % ids.length;
		getEditorStore().getState().select( ids[ found[ id ] ] );
	};

	const available = Object.entries( classes ).filter(
		( [ id ] ) => ! own.includes( id )
	);
	const hasStyle = Object.keys( node.style ?? {} ).length > 0;
	const editing = target !== 'node' ? classes[ target ] : undefined;
	const inPage = editing ? nodesWithClass( document, target ).length : 0;

	return (
		<div className="zz-classbar">
			<div className="zz-classbar__row">
				<span className="zz-field__label zz-classbar__label">
					{ __( 'Global classes', 'blubiq' ) }
					<GroupGuide title={ __( 'Global classes', 'blubiq' ) } />
				</span>
				<div className="zz-classbar__chips">
					{ own.map( ( id ) => {
						const each = classes[ id ];
						return (
							<span
								key={ id }
								className={ `zz-classbar__chip${
									target === id ? ' is-active' : ''
								}${ each ? '' : ' is-missing' }` }
							>
								<button
									type="button"
									className="zz-classbar__name"
									disabled={ ! each }
									aria-pressed={ target === id }
									onClick={ () =>
										onTarget( target === id ? 'node' : id )
									}
								>
									{ each
										? `.${ each.name }`
										: __( 'class deleted', 'blubiq' ) }
									{ each?.locked && (
										<Icon name="lock" size={ 12 } />
									) }
								</button>
								{ canApply && (
									<Tooltip
										text={ __(
											'Remove the class',
											'blubiq'
										) }
									>
										<button
											type="button"
											className="zz-classbar__remove"
											aria-label={ sprintf(
												/* translators: %s: Class name. */
												__(
													'Remove the class %s',
													'blubiq'
												),
												each?.name ?? id
											) }
											onClick={ () =>
												setOwn(
													own.filter(
														( other ) =>
															other !== id
													),
													__(
														'Class removed',
														'blubiq'
													)
												)
											}
										>
											<Icon name="x" size={ 12 } />
										</button>
									</Tooltip>
								) }
							</span>
						);
					} ) }
					{ canApply && ( available.length > 0 || canEdit ) && (
						<Tooltip text={ __( 'Add a class', 'blubiq' ) }>
							<Button
								size="small"
								className="zz-classbar__add"
								icon={ <Icon name="plus" size={ 14 } /> }
								aria-label={ __( 'Add a class', 'blubiq' ) }
								aria-expanded={ adding }
								onClick={ () => setAdding( ! adding ) }
							/>
						</Tooltip>
					) }
				</div>
			</div>
			<Collapse open={ adding }>
				<Select
					label={ __( 'Add a class', 'blubiq' ) }
					hideLabelFromVision
					search="on"
					value=""
					options={ [
						...( canEdit
							? [
									{
										value: '__new',
										label: hasStyle
											? __(
													'Create a class from this element’s style…',
													'blubiq'
												)
											: __(
													'Create a new class…',
													'blubiq'
												),
									},
								]
							: [] ),
						...available.map( ( [ id, each ] ) => ( {
							value: id,
							label: `.${ each.name }${
								each.label ? ` — ${ each.label }` : ''
							}`,
							group: each.group || __( 'No group', 'blubiq' ),
						} ) ),
					] }
					onChange={ ( next ) => {
						setAdding( false );
						if ( next === '__new' ) {
							void createFromStyle( [ node.id ] );
						} else if ( next ) {
							setOwn(
								[ ...own, next ],
								sprintf(
									/* translators: %s: Class name. */
									__( 'Class .%s', 'blubiq' ),
									classes[ next ]?.name ?? ''
								)
							);
						}
					} }
				/>
			</Collapse>
			{ own.length > 0 && (
				<div className="zz-classbar__target">
					<Select
						compact
						search="off"
						label={ __( 'You are editing', 'blubiq' ) }
						value={ target }
						options={ [
							{
								value: 'node',
								label: __( 'This element', 'blubiq' ),
							},
							...own
								.filter( ( id ) => classes[ id ] )
								.map( ( id ) => ( {
									value: id,
									label: sprintf(
										/* translators: %s: Class name. */
										__(
											'The class .%s (all elements)',
											'blubiq'
										),
										classes[ id ].name
									),
								} ) ),
						] }
						onChange={ onTarget }
					/>
					{ editing && (
						<Select
							compact
							search="off"
							label={ __( 'Status', 'blubiq' ) }
							value={ state }
							options={ [
								'normal' as const,
								...CLASS_STATES,
							].map( ( each ) => ( {
								value: each,
								label: stateLabel( each ),
							} ) ) }
							onChange={ ( next ) =>
								onState( next as ClassState | 'normal' )
							}
						/>
					) }
					{   }
					{ ! editing && (
						<p className="zz-classbar__usage">
							{ __(
								'To change a class’s style click its name: the Style and Advanced tabs will change the class on all elements that use it.',
								'blubiq'
							) }
						</p>
					) }
					{ editing && (
						<p className="zz-classbar__usage">
							{ sprintf(
								/* translators: %d: Number of elements. */
								_n(
									'%d element with this class on the page.',
									'%d elements with this class on the page.',
									inPage,
									'blubiq'
								),
								inPage
							) }
							{ inPage > 1 && (
								<Button
									variant="link"
									onClick={ () => findNext( target ) }
								>
									{ __( 'Find the next', 'blubiq' ) }
								</Button>
							) }
						</p>
					) }
				</div>
			) }
			{ ! editing &&
				canApply &&
				canEdit &&
				same &&
				same.length > 2 &&
				! own.length && (
					<div className="zz-classbar__hint">
						<Icon name="sparkles" size={ 14 } />
						<span>
							{ sprintf(
								/* translators: %d: Number of elements. */
								__(
									'This style is the same on %d elements of the page: with a class you change it only once.',
									'blubiq'
								),
								same.length
							) }
						</span>
						<Button
							variant="link"
							onClick={ () => void createFromStyle( same ) }
						>
							{ __( 'Create a class', 'blubiq' ) }
						</Button>
					</div>
				) }
			{ ! own.length && canApply && canEdit && hasStyle && ! same && (
				<Button
					variant="link"
					className="zz-classbar__create"
					onClick={ () => void createFromStyle( [ node.id ] ) }
				>
					{ __( 'Create a class from the style', 'blubiq' ) }
				</Button>
			) }
		</div>
	);
}







function findNode( node: DocNode | undefined, id: string ): DocNode | null {
	if ( ! node ) {
		return null;
	}
	if ( node.id === id ) {
		return node;
	}
	for ( const child of node.children ?? [] ) {
		const hit = findNode( child, id );
		if ( hit ) {
			return hit;
		}
	}
	return null;
}
