








import { useCallback, useEffect, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../../i18n';
import { Icon } from '../../../ui/Icon';
import { Switch } from '../../../ui/Switch';
import { Details } from '../../../ui/Collapse';
import { confirmMessage, type ConfirmOptions } from '../../../ui/confirm';
import { InfoButton, InlineResult } from '../../../cache/admin/ui';
import { Card, Pill, errorText } from '../../../pixels/admin/ui';
import { ActionButton } from '../parts';
import {
	hardeningApi,
	type HardeningResult,
	type HardeningState,
	type HtaccessFile,
	type Protection,
	type ProtectionId,
} from './api';
import { PROTECTIONS, whereLabel } from './catalog';
import { CopyBlock } from '../../../ui/CopyBlock';
import './hardening.css';
import { Skeleton } from '../../../ui/Loader';
import type { ToastAction } from '../../../ui/Toast';

 
export interface HardeningViewProps {
	 
	notify: (
		text: string,
		status?: 'success' | 'error',
		action?: ToastAction
	) => void;
}

 
const RULES_ID = 'zz-sec-hd-rules';

 
const goToRules = () => {
	const card = document.getElementById( RULES_ID );
	const reduce = window.matchMedia?.(
		'(prefers-reduced-motion: reduce)'
	).matches;
	card?.scrollIntoView( {
		behavior: reduce ? 'auto' : 'smooth',
		block: 'start',
	} );
};

const SERVER_IDS: ProtectionId[] = [
	'indexes',
	'protectFiles',
	'uploadsPhp',
	'xmlrpcFile',
	'headers',
	'hsts',
];

const PHP_IDS: ProtectionId[] = [
	'xmlrpc',
	'enumeration',
	'version',
	'fileEditor',
	'registration',
];







const ask = (
	message: string,
	options: Partial< ConfirmOptions > = {}
): Promise< boolean > => confirmMessage( message, options );







export function HardeningView( { notify }: HardeningViewProps ) {
	const [ state, setState ] = useState< HardeningState | null >( null );
	const [ error, setError ] = useState( '' );
	const [ busy, setBusy ] = useState< ProtectionId | 'all' | null >( null );
	const [ problems, setProblems ] = useState< string[] >( [] );

	const load = useCallback( async () => {
		setError( '' );
		try {
			setState( await hardeningApi.get() );
		} catch ( failure ) {
			setError( errorText( failure ) );
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load ] );

	 
	const done = ( result: HardeningResult, success: string ) => {
		setState( result.state );
		setProblems( result.problems );
		
		const inRules = !! result.state.htaccess;
		if ( ! result.problems.length ) {
			notify( success, 'success' );
			return;
		}
		if ( ! inRules ) {
			notify(
				__(
					'Done, but there is a notice at the top of Protections.',
					'blubiq'
				),
				'error'
			);
			return;
		}
		notify(
			__(
				"Done, but there is a notice: you'll find it in Protections › Server rules.",
				'blubiq'
			),
			'error',
			{ label: __( 'See the notice', 'blubiq' ), onClick: goToRules }
		);
	};

	const change = async ( protection: Protection, value: boolean ) => {
		const text = PROTECTIONS()[ protection.id ];
		const risky =
			value &&
			text.confirm &&
			( 'hsts' === protection.id ||
				( ( 'xmlrpc' === protection.id ||
					'xmlrpcFile' === protection.id ) &&
					state?.jetpack ) );
		if (
			risky &&
			text.confirm &&
			! ( await ask( text.confirm, {
				title: sprintf(
					/* translators: %s: Protection name. */
					__( 'Turn on “%s”?', 'blubiq' ),
					text.title
				),
				confirmLabel: __( 'Turn on', 'blubiq' ),
			} ) )
		) {
			return;
		}
		setBusy( protection.id );
		try {
			done(
				await hardeningApi.save( { [ protection.id ]: value } ),
				value
					? sprintf(
							/* translators: %s: Protection name. */
							__( '“%s” turned on.', 'blubiq' ),
							text.title
						)
					: sprintf(
							/* translators: %s: Protection name. */
							__( '“%s” turned off.', 'blubiq' ),
							text.title
						)
			);
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		} finally {
			setBusy( null );
		}
	};

	if ( error ) {
		return (
			<Card title={ __( 'Protections', 'blubiq' ) }>
				<div className="zz-sec-hd-empty" role="alert">
					<Icon name="triangle-alert" size={ 20 } />
					<p>{ error }</p>
					<Button variant="secondary" onClick={ () => void load() }>
						{ __( 'Try again', 'blubiq' ) }
					</Button>
				</div>
			</Card>
		);
	}
	if ( ! state ) {
		return (
			<Card title={ __( 'Protections', 'blubiq' ) }>
				<Skeleton
					shape="table"
					count={ 6 }
					label={ __(
						'Reading the protections and server files…',
						'blubiq'
					) }
				/>
			</Card>
		);
	}

	const texts = PROTECTIONS();
	const byId = ( id: ProtectionId ) =>
		state.protections.find( ( protection ) => protection.id === id );
	const usable = state.protections.filter(
		( protection ) => state.htaccess || 'server' !== protection.layer
	);
	const active = usable.filter( ( protection ) => protection.effective );
	const missing = usable.filter(
		( protection ) =>
			protection.recommended &&
			! protection.enabled &&
			! ( 'fileEditor' === protection.id && state.fileEditConstant ) &&
			( 'server' === protection.layer
				? state.htaccess && state.canWrite
				: true )
	);
	const pending = state.protections.some(
		( protection ) =>
			protection.enabled &&
			( 'pending' === protection.where ||
				'pending-php' === protection.where )
	);
	
	const notice = state.maintenance ? [] : [ ...problems ];
	if ( ! state.maintenance && ! notice.length && state.lastProblem ) {
		notice.push( state.lastProblem );
	}

	const enableRecommended = async () => {
		const names = missing.map(
			( protection ) => texts[ protection.id ].title
		);
		if (
			! ( await ask(
				sprintf(
					/* translators: %s: List of protections. */
					__(
						'Turning on these protections: %s. The server rules are written right away, with a copy of .htaccess first. Continue?',
						'blubiq'
					),
					names.join( ', ' )
				),
				{
					title: __(
						'Turn on the recommended protections?',
						'blubiq'
					),
					confirmLabel: __( 'Turn on', 'blubiq' ),
				}
			) )
		) {
			return;
		}
		setBusy( 'all' );
		try {
			const changes: Partial< Record< ProtectionId, boolean > > = {};
			missing.forEach( ( protection ) => {
				changes[ protection.id ] = true;
			} );
			done(
				await hardeningApi.save( changes ),
				__( 'Recommended protections turned on.', 'blubiq' )
			);
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		} finally {
			setBusy( null );
		}
	};

	const apply = async () => {
		try {
			done(
				await hardeningApi.apply(),
				__( 'Rules written and checked.', 'blubiq' )
			);
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		}
	};

	const remove = async () => {
		if (
			! ( await ask(
				__(
					'Removing all blubiq rules from .htaccess and turning off the server protections. The WordPress protections remain. Continue?',
					'blubiq'
				),
				{
					title: __( 'Remove blubiq’s rules?', 'blubiq' ),
					confirmLabel: __( 'Remove the rules', 'blubiq' ),
					tone: 'danger',
				}
			) )
		) {
			return;
		}
		try {
			done(
				await hardeningApi.remove(),
				__( 'Rules removed.', 'blubiq' )
			);
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		}
	};

	const row = ( id: ProtectionId ) => {
		const protection = byId( id );
		return protection ? (
			<ProtectionRow
				key={ id }
				protection={ protection }
				state={ state }
				busy={ busy === id || busy === 'all' }
				disabled={ null !== busy }
				onChange={ ( value ) => void change( protection, value ) }
				notify={ notify }
			/>
		) : null;
	};

	return (
		<div className="zz-sec-hd">
			<Card
				title={ __( 'Protections', 'blubiq' ) }
				sub={ __(
					'They close the doors that automated attacks try on every WordPress site. Every switch takes effect immediately.',
					'blubiq'
				) }
				actions={
					missing.length > 0 ? (
						<ActionButton
							variant="primary"
							icon="shield"
							onClick={ enableRecommended }
							disabled={ null !== busy }
						>
							{ sprintf(
								/* translators: %d: Number of protections. */
								__( 'Turn on the recommended (%d)', 'blubiq' ),
								missing.length
							) }
						</ActionButton>
					) : undefined
				}
			>
				<div className="zz-sec-hd-summary">
					<div className="zz-sec-hd-summary__count">
						<strong>
							{ active.length }/{ usable.length }
						</strong>
						<span>
							{ _n(
								'protection active',
								'protections active',
								active.length,
								'blubiq'
							) }
						</span>
					</div>
					<div className="zz-sec-hd-summary__meta">
						<Pill tone={ state.htaccess ? 'ok' : 'warn' }>
							{ sprintf(
								/* translators: %s: Web server name (Apache, Nginx…). */
								__( 'Server: %s', 'blubiq' ),
								state.serverLabel
							) }
						</Pill>
						{ state.htaccess && (
							<Pill
								tone={
									state.files.root.writable ? 'ok' : 'warn'
								}
							>
								{ state.files.root.writable
									? __( '.htaccess writable', 'blubiq' )
									: __( '.htaccess not writable', 'blubiq' ) }
							</Pill>
						) }
						{ 0 === missing.length && (
							<Pill tone="ok">
								{ __( 'Recommended all on', 'blubiq' ) }
							</Pill>
						) }
					</div>
				</div>
				{ state.removedOnDeactivation && state.htaccess && (
					<InlineResult
						result={ {
							status: 'warning',
							messages: [
								__(
									'The server rules were removed when blubiq was deactivated. Write them again to reactivate the server protections.',
									'blubiq'
								),
							],
						} }
					/>
				) }
				{ notice.length > 0 && ! state.htaccess && (
					<InlineResult
						result={ { status: 'warning', messages: notice } }
					/>
				) }
				{ state.htaccess && ! state.canWrite && (
					<InlineResult
						result={ {
							status: 'warning',
							messages: [
								__(
									'In a network of sites, .htaccess applies to all: server protections can only be changed by the network administrator.',
									'blubiq'
								),
							],
						} }
					/>
				) }
				{ state.maintenance && state.canWrite && (
					<div className="zz-sec-hd-pending">
						<p>
							{ __(
								"Maintenance is on: the site responds 503 to everyone, so blubiq can't check that the rules in .htaccess don't break it and doesn't write them. Turn maintenance off, write the rules and then turn it back on.",
								'blubiq'
							) }
						</p>
						<Button
							variant="secondary"
							href={ state.maintenanceUrl }
						>
							{ __( 'Go to maintenance', 'blubiq' ) }
						</Button>
					</div>
				) }
				{ pending &&
					state.htaccess &&
					state.canWrite &&
					! state.maintenance && (
						<div className="zz-sec-hd-pending">
							<p>
								{ __(
									'Some server protections are on but their rules are not in .htaccess yet.',
									'blubiq'
								) }
							</p>
							<ActionButton icon="refresh" onClick={ apply }>
								{ __( 'Write the rules', 'blubiq' ) }
							</ActionButton>
						</div>
					) }
			</Card>

			<Card
				title={ __( 'On the server', 'blubiq' ) }
				sub={
					state.htaccess
						? __(
								'Rules in .htaccess: the server applies them before WordPress, also to cached files and pages. Before writing them blubiq copies the file; afterwards it rereads the site and, if it responds with an error, puts it back as it was.',
								'blubiq'
							)
						: sprintf(
								/* translators: %s: Web server name. */
								__(
									'The server is %s and doesn’t read .htaccess: turn on the protections you want and copy the rules below into the server configuration (or send them to your hosting provider). WordPress sends headers and HSTS anyway.',
									'blubiq'
								),
								state.serverLabel
							)
				}
			>
				<div className="zz-sec-hd-list">{ SERVER_IDS.map( row ) }</div>
			</Card>

			<Card
				title={ __( 'In WordPress', 'blubiq' ) }
				sub={ __(
					'WordPress filters: they work on every server, right away.',
					'blubiq'
				) }
			>
				<div className="zz-sec-hd-list">{ PHP_IDS.map( row ) }</div>
			</Card>

			{ state.htaccess ? (
				<Card
					id={ RULES_ID }
					title={ __( 'Server rules', 'blubiq' ) }
					sub={ __(
						'The “blubiq Security” block in the two .htaccess files, as it is now. If a file can’t be written, copy the block yourself.',
						'blubiq'
					) }
					actions={
						state.canWrite ? (
							<>
								<ActionButton icon="refresh" onClick={ apply }>
									{ __( 'Rewrite the rules', 'blubiq' ) }
								</ActionButton>
								{ ( state.files.root.present ||
									state.files.uploads.present ) && (
									<ActionButton
										icon="trash"
										danger
										onClick={ remove }
									>
										{ __( 'Remove the rules', 'blubiq' ) }
									</ActionButton>
								) }
							</>
						) : undefined
					}
				>
					{ notice.length > 0 && (
						<InlineResult
							result={ { status: 'warning', messages: notice } }
						/>
					) }
					<FileState
						file={ state.files.root }
						label={ __( 'Site files', 'blubiq' ) }
						code={ state.preview.root }
						notify={ notify }
					/>
					<FileState
						file={ state.files.uploads }
						label={ __( 'Uploads folder', 'blubiq' ) }
						code={ state.preview.uploads }
						notify={ notify }
					/>
					{ ( state.files.root.backup ||
						state.files.uploads.backup ) && (
						<p className="zz-sec-hd-note">
							<Icon name="info" size={ 14 } />
							{ __(
								'Before every write blubiq saves the file as it was in .htaccess.blubiq-security-backup, in the same folder (the server doesn’t show it to the browser).',
								'blubiq'
							) }
						</p>
					) }
				</Card>
			) : (
				<Card
					title={ __( 'Rules for Nginx', 'blubiq' ) }
					sub={ __(
						'To put in the site’s server {} block, before the location that passes .php files to PHP; then reload Nginx. With no server protections on, these are the recommended ones.',
						'blubiq'
					) }
				>
					<CodeBlock
						code={ state.nginx }
						label="nginx.conf"
						notify={ notify }
					/>
					{ 'iis' === state.server && (
						<p className="zz-sec-hd-note">
							<Icon name="info" size={ 14 } />
							{ __(
								'On IIS the same rules must be written in web.config: ask your hosting provider.',
								'blubiq'
							) }
						</p>
					) }
				</Card>
			) }
		</div>
	);
}












function ProtectionRow( {
	protection,
	state,
	busy,
	disabled,
	onChange,
	notify,
}: {
	protection: Protection;
	state: HardeningState;
	busy: boolean;
	disabled: boolean;
	onChange: ( value: boolean ) => void;
	notify: HardeningViewProps[ 'notify' ];
} ) {
	const text = PROTECTIONS()[ protection.id ];
	const constant = 'fileEditor' === protection.id && state.fileEditConstant;
	const locked =
		constant ||
		( 'server' === protection.layer && state.htaccess && ! state.canWrite );
	const label = whereLabel( protection.where, protection.enabled );
	const notes: string[] = [];
	if (
		state.jetpack &&
		( 'xmlrpc' === protection.id || 'xmlrpcFile' === protection.id )
	) {
		notes.push(
			__(
				'Jetpack is active and uses XML-RPC: with this protection it stops connecting.',
				'blubiq'
			)
		);
	}
	if ( 'hsts' === protection.id && ! state.https ) {
		notes.push(
			__(
				'The site doesn’t use https: HSTS would not be sent.',
				'blubiq'
			)
		);
	}
	if ( 'registration' === protection.id && state.registrations ) {
		notes.push(
			__(
				'Registrations are open: as long as they stay open the page works as usual.',
				'blubiq'
			)
		);
	}
	if (
		'headers' === protection.id &&
		state.pageCache &&
		protection.enabled &&
		'server' !== protection.where
	) {
		notes.push(
			__(
				'Pages served from the page cache don’t go through WordPress: to have them there too you need the server rules.',
				'blubiq'
			)
		);
	}
	const code = state.htaccess ? protection.rules : protection.nginx;
	let codeLabel = 'nginx.conf';
	if ( state.htaccess ) {
		codeLabel =
			'uploadsPhp' === protection.id
				? state.files.uploads.path
				: state.files.root.path;
	}
	return (
		<div
			className={ `zz-sec-hd-row${
				protection.effective ? ' is-on' : ''
			}` }
		>
			<div className="zz-sec-hd-row__switch">
				{ busy ? (
					<Skeleton
						shape="block"
						height={ 22 }
						label={ _x(
							'Saving…',
							'first person, page settings',
							'blubiq'
						) }
					/>
				) : (
					<Switch
						checked={ protection.enabled || constant }
						onChange={ onChange }
						disabled={ disabled || locked }
						label={ text.title }
					/>
				) }
			</div>
			<div className="zz-sec-hd-row__body">
				<div className="zz-sec-hd-row__title">
					<strong>{ text.title }</strong>
					{ protection.recommended && (
						<span className="zz-sec-hd-tag">
							{ __( 'Recommended', 'blubiq' ) }
						</span>
					) }
					<InfoButton explain={ text.explain } />
				</div>
				<p className="zz-sec-hd-row__short">{ text.short }</p>
				{ notes.map( ( note ) => (
					<p key={ note } className="zz-sec-hd-row__note">
						<Icon name="triangle-alert" size={ 14 } />
						{ note }
					</p>
				) ) }
				{ '' !== code && (
					<Details
						defaultOpen={ false }
						className="zz-sec-hd-rules"
						summaryClassName="zz-sec-hd-rules__summary"
						summary={
							<>
								<Icon name="code" size={ 14 } />
								{ state.htaccess
									? __(
											'Rules it writes in .htaccess',
											'blubiq'
										)
									: __( 'Rules for Nginx', 'blubiq' ) }
							</>
						}
					>
						<CodeBlock
							code={ code }
							label={ codeLabel }
							notify={ notify }
						/>
					</Details>
				) }
			</div>
			<div className="zz-sec-hd-row__state">
				<Pill tone={ label.tone }>{ label.text }</Pill>
			</div>
		</div>
	);
}










function FileState( {
	file,
	label,
	code,
	notify,
}: {
	file: HtaccessFile;
	label: string;
	code: string;
	notify: HardeningViewProps[ 'notify' ];
} ) {
	let tone: 'ok' | 'warn' | 'error' | 'off' = 'off';
	let text: string = __( 'No rules to write', 'blubiq' );
	if ( file.needed && ! file.writable && ! file.current ) {
		tone = 'warn';
		text = __( 'Not writable: copy the block yourself', 'blubiq' );
	} else if ( file.needed && ! file.current ) {
		tone = 'warn';
		text = __( 'To write', 'blubiq' );
	} else if ( file.present && 'no' === file.verified ) {
		tone = 'error';
		text = __( 'Written, but the server ignores them', 'blubiq' );
	} else if ( file.present && 'yes' === file.verified ) {
		tone = 'ok';
		text = __( 'Written and checked', 'blubiq' );
	} else if ( file.present && file.needed ) {
		tone = 'ok';
		text = __( 'Written', 'blubiq' );
	}
	return (
		<div className="zz-sec-hd-file">
			<div className="zz-sec-hd-file__head">
				<div>
					<strong>{ label }</strong>
					<code>{ file.path }</code>
				</div>
				<Pill tone={ tone }>{ text }</Pill>
			</div>
			{ '' !== code && (
				<CodeBlock
					code={ code }
					label={ file.path }
					notify={ notify }
				/>
			) }
		</div>
	);
}









export function CodeBlock( {
	code,
	label,
}: {
	code: string;
	label: string;
	 
	notify?: HardeningViewProps[ 'notify' ];
} ) {
	return <CopyBlock label={ label } text={ code } />;
}
