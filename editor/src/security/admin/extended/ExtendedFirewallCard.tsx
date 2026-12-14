












import { useCallback, useEffect, useState } from 'react';
import { Notice } from '@wordpress/components';
import { __, sprintf, _x } from '../../../i18n';
import { Details } from '../../../ui/Collapse';
import { Icon } from '../../../ui/Icon';
import { InfoToggle } from '../../../ui/InfoTip';
import { zzConfirm } from '../../../ui/confirm';
import { dateTime } from '../../../cache/admin/common';
import { Card, Pill } from '../../../pixels/admin/ui';
import { errorText } from '../api';
import { ActionButton } from '../parts';
import { extendedApi, type ExtendedAction } from './api';
import { ExtendedInfo } from './ExtendedInfo';
import {
	dotTone,
	shouldPoll,
	stateLabel,
	stateTone,
	type ExtendedStatus,
} from './state';
import './extended.css';

 
const POLL_MS = 30000;

export function ExtendedFirewallCard() {
	const [ status, setStatus ] = useState< ExtendedStatus | null >( null );
	const [ loadError, setLoadError ] = useState( '' );
	const [ info, setInfo ] = useState( false );
	const [ busy, setBusy ] = useState( false );

	const load = useCallback( async () => {
		try {
			setStatus( await extendedApi.status() );
			setLoadError( '' );
		} catch ( failure ) {
			setLoadError(
				errorText( failure, __( 'I can’t read the status.', 'blubiq' ) )
			);
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load ] );

	
	useEffect( () => {
		if ( ! shouldPoll( status ) ) {
			return undefined;
		}
		const timer = window.setTimeout( () => void load(), POLL_MS );
		return () => window.clearTimeout( timer );
	}, [ status, load ] );

	




	const change = async ( action: ExtendedAction ) => {
		setBusy( true );
		setLoadError( '' );
		try {
			setStatus( await extendedApi.change( action ) );
		} catch ( failure ) {
			setLoadError(
				errorText(
					failure,
					__( 'It could not be changed: try again.', 'blubiq' )
				)
			);
		} finally {
			setBusy( false );
		}
	};

	const toggle = async ( on: boolean ) => {
		if ( ! on ) {
			await change( 'disable' );
			return;
		}
		const ok = await zzConfirm( {
			title: __( 'Turn on extended protection?', 'blubiq' ),
			text: __(
				'blubiq writes a line in .user.ini (or in .htaccess) so the server loads its firewall before WordPress. If the site responds with an error, it removes the line on its own. Read the risks with the “i” next to the title: you need to be able to access the site files via FTP.',
				'blubiq'
			),
			confirmLabel: __( 'Turn on', 'blubiq' ),
			tone: 'warning',
		} );
		if ( ok ) {
			await change( 'enable' );
		}
	};

	const state = status?.state ?? 'off';
	const manual = status !== null && status.manual;
	const showLines =
		status !== null &&
		status.directive !== '' &&
		( manual || ( status.state === 'error' && status.supported ) );

	return (
		<Card
			id="zz-sec-extended"
			className="zz-sec-waf"
			title={ __( 'Extended protection (before WordPress)', 'blubiq' ) }
			status={ status ? dotTone( state ) : 'off' }
			sub={ __(
				'The server loads the firewall before WordPress: it also protects direct requests to plugin PHP files that don’t load WordPress, and blocks earlier and faster. Off by default.',
				'blubiq'
			) }
			actions={
				<button
					type="button"
					className="zz-sec-waf__info"
					aria-haspopup="dialog"
					aria-label={ __(
						'Risks of extended protection and what to do',
						'blubiq'
					) }
					title={ __(
						'Risks of extended protection and what to do',
						'blubiq'
					) }
					onClick={ () => setInfo( true ) }
				>
					<Icon name="info" size={ 16 } />
				</button>
			}
		>
			{ info && (
				<ExtendedInfo
					status={ status }
					onClose={ () => setInfo( false ) }
				/>
			) }
			{ loadError && (
				<p className="zz-sec-waf__problem" role="alert">
					{ loadError }
				</p>
			) }
			{ status && (
				<>
					<InfoToggle
						label={ __(
							'Load the firewall before WordPress',
							'blubiq'
						) }
						info={ __(
							'Writes wp-content/blubiq-waf.php and a line to load it in .user.ini (PHP-FPM, CGI, LiteSpeed) or in .htaccess (Apache with mod_php). Turning it on and off takes up to 5 minutes.',
							'blubiq'
						) }
						checked={ status.enabled }
						disabled={
							busy || ( ! status.supported && ! status.enabled )
						}
						onChange={ ( on ) => void toggle( on ) }
					/>
					<div className="zz-sec-waf__state" aria-live="polite">
						<Pill tone={ stateTone( state ) }>
							{ stateLabel( state ) }
						</Pill>
						{ status.message && (
							<span className="zz-sec-waf__message">
								{ status.message }
							</span>
						) }
					</div>
					{ ! status.supported && ! status.enabled && (
						<p className="zz-px-muted">{ status.unsupported }</p>
					) }
					{ status.conflict && ! status.enabled && (
						<Notice status="warning" isDismissible={ false }>
							{ sprintf(
								/* translators: %s: File or place where auto_prepend_file is already set. */
								__(
									'Another file is already loaded before WordPress (%s), for example the one from Wordfence or the hosting provider. You can only have one: extended protection cannot be turned on.',
									'blubiq'
								),
								status.conflict
							) }
						</Notice>
					) }
					{ status.error && (
						<Notice status="error" isDismissible={ false }>
							{ status.error }
						</Notice>
					) }
					{ status.leftover && ! status.enabled && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'blubiq’s line is still in a server file and I couldn’t remove it: remove it by hand (see the “i” at the top).',
								'blubiq'
							) }
						</Notice>
					) }
					{ status.enabled && status.method && (
						<dl className="zz-sec-waf__facts">
							<div>
								<dt>{ __( 'Method', 'blubiq' ) }</dt>
								<dd>{ status.methodLabel }</dd>
							</div>
							<div>
								<dt>{ __( 'Server file', 'blubiq' ) }</dt>
								<dd>
									<code>{ status.serverPath }</code>
								</dd>
							</div>
							<div>
								<dt>{ __( 'Firewall file', 'blubiq' ) }</dt>
								<dd>
									<code>{ status.paths.waf }</code>
								</dd>
							</div>
							{ status.lastHit > 0 && (
								<div>
									<dt>
										{ __(
											'Last blocked request',
											'blubiq'
										) }
									</dt>
									<dd>{ dateTime( status.lastHit ) }</dd>
								</div>
							) }
						</dl>
					) }
					{ showLines && (
						<Details
							defaultOpen={ manual }
							className="zz-sec-waf__lines"
							summaryClassName="zz-sec-waf__lines-summary"
							summary={ __(
								'Lines for the server file',
								'blubiq'
							) }
						>
							<div className="zz-sec-waf__lines-body">
								<p>
									{ sprintf(
										/* translators: %s: File path. */
										__(
											'Add these lines at the top of %s:',
											'blubiq'
										),
										status.serverPath ||
											status.paths.userIni
									) }
								</p>
								<pre className="zz-sec-waf__code">
									<code>{ status.directive }</code>
								</pre>
								{ manual && (
									<p className="zz-px-muted">
										{ __(
											'The firewall file is already ready: after adding the lines, click “Check now”.',
											'blubiq'
										) }
									</p>
								) }
							</div>
						</Details>
					) }
					{ ( status.enabled || status.state === 'error' ) && (
						<div className="zz-sec-waf__actions">
							<ActionButton
								variant="secondary"
								icon="refresh"
								disabled={ busy }
								onClick={ () => change( 'retry' ) }
							>
								{ status.state === 'error'
									? __( 'Try again', 'blubiq' )
									: _x(
											'Check now',
											'firewall card, run check',
											'blubiq'
										) }
							</ActionButton>
							{ ! status.enabled && status.state === 'error' && (
								<ActionButton
									variant="tertiary"
									disabled={ busy }
									onClick={ () => change( 'disable' ) }
								>
									{ __( 'Close the notice', 'blubiq' ) }
								</ActionButton>
							) }
							{ status.checked > 0 && (
								<span className="zz-sec-waf__checked">
									{ sprintf(
										/* translators: %s: Date and time of the last check. */
										__( 'Last check: %s', 'blubiq' ),
										dateTime( status.checked )
									) }
								</span>
							) }
						</div>
					) }
				</>
			) }
		</Card>
	);
}
