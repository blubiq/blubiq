





import { useMemo, useRef, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../i18n';
import { FilterBar } from '../ui/FilterBar';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Switch } from '../ui/Switch';
import { Tooltip } from '../ui/Tooltip';
import { FloatingSaveBar } from '../ui/SaveBar';
import { zzConfirm, zzPrompt } from '../ui/confirm';
import { ModuleProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';
import { emailApi, errorText } from './api';
import { TemplateCards } from './TemplateCards';
import type {
	Assignment,
	Assignments,
	IndexData,
	TemplateSummary,
} from './types';







export function languagesLine(
	t: Pick< TemplateSummary, 'languages' >
): string {
	return (
		__( 'Languages:', 'blubiq' ) +
		' ' +
		( t.languages ?? [] )
			.map( ( l ) => {
				if ( ! l.postId ) {
					return sprintf(
						/* translators: %s: Language. */
						__( '%s to translate', 'blubiq' ),
						l.name
					);
				}
				return l.published
					? l.name
					: sprintf(
							/* translators: %s: Language. */
							__( '%s draft', 'blubiq' ),
							l.name
						);
			} )
			.join( ' · ' )
	);
}

export function ListView( {
	index,
	onOpen,
	onNew,
	onChanged,
	notify,
	userEmail,
}: {
	index: IndexData;
	onOpen: ( id: number ) => void;
	onNew: () => void;
	userEmail: string;
	onChanged: () => void;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
} ) {
	const [ assignments, setAssignments ] = useState< Assignments >(
		index.assignments
	);
	const [ saved, setSaved ] = useState( JSON.stringify( index.assignments ) );
	const file = useRef< HTMLInputElement >( null );
	const [ busy, setBusy ] = useState( false );
	const dirty = JSON.stringify( assignments ) !== saved;

	const groups = useMemo( () => {
		const out: Record< string, string[] > = {};
		for ( const [ key, entry ] of Object.entries( index.catalog ) ) {
			( out[ entry.group ] ??= [] ).push( key );
		}
		return Object.entries( out );
	}, [ index.catalog ] );

	
	const [ group, setGroup ] = useState( 'all' );
	const [ query, setQuery ] = useState( '' );
	const needle = query.trim().toLowerCase();
	const found = groups.map( ( [ name, keys ] ): [ string, string[] ] => [
		name,
		keys.filter( ( key ) => {
			const entry = index.catalog[ key ];
			return (
				! needle ||
				`${ entry.label } ${ entry.help }`
					.toLowerCase()
					.includes( needle )
			);
		} ),
	] );
	const filters = [
		{
			key: 'all',
			label: _x( 'All', 'feminine plural', 'blubiq' ),
			count: found.reduce( ( sum, [ , keys ] ) => sum + keys.length, 0 ),
		},
		...found.map( ( [ name, keys ] ) => ( {
			key: name,
			label: name,
			count: keys.length,
		} ) ),
	];
	const shown = found.filter(
		( [ name, keys ] ) =>
			keys.length > 0 && ( group === 'all' || group === name )
	);

	const templateOptions = [
		{ value: '0', label: __( 'None: frame or email as is', 'blubiq' ) },
		...index.templates.map( ( t ) => ( {
			value: String( t.id ),
			label: t.title,
		} ) ),
	];
	const frameOptions = [
		{ value: '0', label: __( 'No frame', 'blubiq' ) },
		...index.templates
			.filter( ( t ) => t.content )
			.map( ( t ) => ( { value: String( t.id ), label: t.title } ) ),
	];

	const globalOptions = [
		{ value: '0', label: __( 'None', 'blubiq' ) },
		...( index.globals ?? [] ).map( ( g ) => ( {
			value: String( g.id ),
			label: g.title,
		} ) ),
	];

	const row = ( key: string ): Assignment =>
		assignments.emails[ key ] ?? { template: 0, subject: '', off: false };
	const setRow = ( key: string, patch: Partial< Assignment > ) =>
		setAssignments( {
			...assignments,
			emails: {
				...assignments.emails,
				[ key ]: { ...row( key ), ...patch },
			},
		} );

	const save = async () => {
		setBusy( true );
		try {
			const result = await emailApi.assign( assignments );
			setAssignments( result );
			setSaved( JSON.stringify( result ) );
			notify( __( 'Assignments saved.', 'blubiq' ) );
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		} finally {
			setBusy( false );
		}
	};

	const remove = async ( id: number, title: string ) => {
		const ok = await zzConfirm( {
			title: sprintf(
				/* translators: %s: Template name. */
				__( 'Delete “%s”?', 'blubiq' ),
				title
			),
			text: __(
				'Emails that use it go back to the frame or start as they were.',
				'blubiq'
			),
			confirmLabel: __( 'Delete', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! ok ) {
			return;
		}
		try {
			await emailApi.remove( id );
			notify( __( 'Template deleted.', 'blubiq' ) );
			onChanged();
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		}
	};

	const duplicate = async ( id: number, title: string ) => {
		try {
			await emailApi.duplicate(
				id,
				sprintf(
					/* translators: %s: Template name. */
					__( '%s (copy)', 'blubiq' ),
					title
				)
			);
			onChanged();
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		}
	};

	const importFile = async (
		event: React.ChangeEvent< HTMLInputElement >
	) => {
		const picked = event.target.files?.[ 0 ];
		event.target.value = '';
		if ( ! picked ) {
			return;
		}
		let data: unknown;
		try {
			data = JSON.parse( await picked.text() );
		} catch {
			notify( __( 'The file isn’t valid JSON.', 'blubiq' ), 'error' );
			return;
		}
		try {
			const created = await emailApi.importFile(
				data,
				picked.name.replace( /\.json$/i, '' )
			);
			notify(
				__( 'Template imported: it opens in the builder.', 'blubiq' )
			);
			window.location.href = created.editUrl;
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		}
	};

	const rename = async ( id: number, title: string ) => {
		const name = await zzPrompt(
			{
				title: __( 'Rename the template', 'blubiq' ),
				confirmLabel: __( 'Rename', 'blubiq' ),
			},
			{ label: __( 'Name', 'blubiq' ), value: title }
		);
		if ( ! name || name === title ) {
			return;
		}
		try {
			await emailApi.rename( id, name );
			onChanged();
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		}
	};

	const sendTest = async ( id: number ) => {
		try {
			const result = await emailApi.test( id, '', userEmail );
			notify(
				result.sent
					? sprintf(
							/* translators: %s: Email address. */
							__( 'Test email sent to %s.', 'blubiq' ),
							result.to
						)
					: __( 'The test email wasn’t sent.', 'blubiq' ),
				result.sent ? 'success' : 'error'
			);
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		}
	};

	return (
		<div className="zz-et-list">
			<section className="zz-px-card">
				<div className="zz-et-list__head">
					<h2>{ __( 'Template', 'blubiq' ) }</h2>
					<div className="zz-et-list__tools">
						<Tooltip
							text={ __(
								'A template JSON file: from the blubiq service (it gets converted) or exported from blubiq.',
								'blubiq'
							) }
						>
							<Button
								variant="secondary"
								icon={ <Icon name="upload" /> }
								onClick={ () => file.current?.click() }
							>
								{ __( 'Import', 'blubiq' ) }
							</Button>
						</Tooltip>
						<input
							ref={ file }
							type="file"
							accept=".json,application/json"
							hidden
							onChange={ ( event ) => void importFile( event ) }
						/>
						<Button
							variant="primary"
							icon={ <Icon name="plus" /> }
							onClick={ onNew }
						>
							{ __( 'New template', 'blubiq' ) }
						</Button>
					</div>
				</div>
				{ index.templates.length === 0 ? (
					<p className="zz-et-note">
						{ __(
							'No templates yet. The first one starts as a frame: it gives every email on the site the same look, and you build it in the builder like a page.',
							'blubiq'
						) }
					</p>
				) : (
					<TemplateCards
						templates={ index.templates }
						translate={ index.translate }
						userEmail={ userEmail }
						onOpen={ onOpen }
						onTest={ ( id ) => void sendTest( id ) }
						onRename={ ( id, title ) => void rename( id, title ) }
						onDuplicate={ ( id, title ) =>
							void duplicate( id, title )
						}
						onRemove={ ( id, title ) => void remove( id, title ) }
						notify={ notify }
						onChanged={ onChanged }
					/>
				) }
			</section>

			<section className="zz-px-card">
				<h2>{ __( 'Frame', 'blubiq' ) }</h2>
				<p className="zz-et-note">
					{ __(
						'Emails without a template of their own go out inside the frame: a template with the “Email content” block.',
						'blubiq'
					) }
				</p>
				<div className="zz-et-frame-row">
					<Select
						label={ __( 'Frame', 'blubiq' ) }
						value={ String( assignments.frame ) }
						options={ frameOptions }
						onChange={ ( value ) =>
							setAssignments( {
								...assignments,
								frame: Number( value ),
							} )
						}
					/>
					<div className="zz-et-switch">
						<Switch
							checked={ assignments.frameAll }
							onChange={ ( checked ) =>
								setAssignments( {
									...assignments,
									frameAll: checked,
								} )
							}
							label={ __(
								'Other plugins’ emails too',
								'blubiq'
							) }
						/>
						<span>
							{ __( 'Other plugins’ emails too', 'blubiq' ) }
						</span>
					</div>
				</div>
				<p className="zz-et-note">
					{ __(
						'An email that already has its own complete design isn’t wrapped. WooCommerce emails without a blubiq template stay the WooCommerce ones.',
						'blubiq'
					) }
				</p>
			</section>

			{   }
			<ProSlot
				name="emailTemplates.common"
				locks={ window.blubiqEmailTemplates?.locks }
				assignments={ assignments }
				globalOptions={ globalOptions }
				onChange={ setAssignments }
				fallback={
					<section className="zz-px-card">
						<ModuleProLock
							locks={ window.blubiqEmailTemplates?.locks }
							feature="email_editor"
							title={ __( 'Common header and footer', 'blubiq' ) }
							text={ __(
								'Two global blocks at the top and bottom of every template: change logo, links and footer in one place only.',
								'blubiq'
							) }
						/>
					</section>
				}
			/>

			<FilterBar
				label={ __( 'Email groups', 'blubiq' ) }
				items={ filters }
				value={ group }
				onChange={ setGroup }
				search={ {
					label: __( 'Search for an email', 'blubiq' ),
					placeholder: __( 'Search for an email…', 'blubiq' ),
					value: query,
					onChange: setQuery,
				} }
			/>
			{ shown.length === 0 && (
				<p className="zz-et-note">
					{ __( 'No emails found.', 'blubiq' ) }
				</p>
			) }
			{ shown.map( ( [ name, keys ] ) => (
				<section className="zz-px-card zz-view-in" key={ name }>
					<h2>{ name }</h2>
					<div className="zz-et-emails">
						{ keys.map( ( key ) => {
							const entry = index.catalog[ key ];
							const current = row( key );
							return (
								<div className="zz-et-email" key={ key }>
									<div className="zz-et-email__name">
										<strong>{ entry.label }</strong>
										<small>{ entry.help }</small>
									</div>
									<Select
										label={ __( 'Template', 'blubiq' ) }
										hideLabelFromVision
										disabled={ current.off }
										value={ String( current.template ) }
										options={ templateOptions }
										onChange={ ( value ) =>
											setRow( key, {
												template: Number( value ),
											} )
										}
									/>
									<TextControl
										__nextHasNoMarginBottom
										__next40pxDefaultSize
										label={ __( 'Subject', 'blubiq' ) }
										hideLabelFromVision
										placeholder={ __(
											'Usual subject',
											'blubiq'
										) }
										disabled={ current.off }
										value={ current.subject }
										onChange={ ( value ) =>
											setRow( key, { subject: value } )
										}
									/>
									<div className="zz-et-switch">
										<Switch
											checked={ current.off }
											onChange={ ( checked ) =>
												setRow( key, { off: checked } )
											}
											label={ __(
												'Leave it as it is',
												'blubiq'
											) }
										/>
										<span>
											{ __(
												'Leave it as it is',
												'blubiq'
											) }
										</span>
									</div>
								</div>
							);
						} ) }
					</div>
				</section>
			) ) }
			<FloatingSaveBar
				dirty={ dirty }
				busy={ busy }
				onSave={ save }
				onReset={ () => setAssignments( JSON.parse( saved ) ) }
			/>
		</div>
	);
}
