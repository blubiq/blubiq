






import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { __, sprintf, _x } from '../i18n';
import type {
	EmailCatalogEntry as CatalogEntry,
	EmailPreview as Preview,
	EmailSendResult as SendResult,
} from '../api/types';
import { getEditorStore, useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { Tabs } from '../ui/controls';
import { EmailsField, emailsOf } from '../ui/RecipientsField';
import { Tooltip } from '../ui/Tooltip';
import { simulate, type MailClient } from './clientSim';
import { darkPreview } from './darkSim';
import { Switch } from '../ui/Switch';
import { editorConfig } from '../config';
import './test-email.css';

 
const CLIENTS: Array< { key: MailClient; label: string; help: string } > = [
	{
		key: 'original',
		label: __( 'As is', 'blubiq' ),
		help: __( 'The email as blubiq writes it.', 'blubiq' ),
	},
	{
		key: 'gmail',
		label: 'Gmail',
		help: __(
			'Gmail on the web and in apps: no gradients, shadows or site fonts; it clips above 102 KB.',
			'blubiq'
		),
	},
	{
		key: 'outlook',
		label: 'Outlook',
		help: __(
			'Outlook comes in two versions: classic for Windows uses Word’s engine (blubiq redraws backgrounds and corners in VML for it), while the new Outlook, Outlook for Mac and Outlook.com use the browser’s.',
			'blubiq'
		),
	},
	{
		key: 'yahoo',
		label: 'Yahoo Mail',
		help: __(
			'Yahoo Mail and AOL: almost everything as in the browser, without the site fonts.',
			'blubiq'
		),
	},
	{
		key: 'apple',
		label: 'Apple Mail',
		help: __(
			'Apple Mail on Mac, iPhone and iPad: reads almost everything, even the site fonts.',
			'blubiq'
		),
	},
];







const tabOf = ( client: MailClient ): MailClient =>
	client === 'outlook-new' ? 'outlook' : client;

 
const OUTLOOKS: Array< { key: MailClient; label: string; help: string } > = [
	{
		key: 'outlook',
		label: __( 'Classic for Windows', 'blubiq' ),
		help: __(
			'Outlook 2016, 2019, 2021 and classic Microsoft 365 on the computer: Word’s engine, reads the Outlook-only parts and VML drawings.',
			'blubiq'
		),
	},
	{
		key: 'outlook-new',
		label: __( 'New, Mac and Outlook.com', 'blubiq' ),
		help: __(
			'The new Outlook for Windows, Outlook for Mac, Outlook.com and the apps: browser engine, they see the normal version.',
			'blubiq'
		),
	},
];

 
const FRAME_HEIGHT = 760;

 
export const DEVICE_WIDTHS = { desktop: 1000, tablet: 768, mobile: 375 };
type Device = keyof typeof DEVICE_WIDTHS;






export function initials( name: string ): string {
	const words = name.trim().split( /\s+/ ).filter( Boolean );
	return (
		words
			.slice( 0, 2 )
			.map( ( word ) => word[ 0 ] )
			.join( '' )
			.toUpperCase() || '@'
	);
}








function DeviceFrame( { html, device }: { html: string; device: Device } ) {
	const box = useRef< HTMLDivElement >( null );
	const [ room, setRoom ] = useState( 0 );
	useEffect( () => {
		const el = box.current;
		if ( ! el ) {
			return;
		}
		const observer = new window.ResizeObserver( () =>
			setRoom( el.clientWidth )
		);
		observer.observe( el );
		setRoom( el.clientWidth );
		return () => observer.disconnect();
	}, [] );
	const width = DEVICE_WIDTHS[ device ];
	const scale = room ? Math.min( 1, room / width ) : 1;
	return (
		<div className="zz-email-test__stage" ref={ box }>
			<div
				className={ `zz-email-test__device is-${ device }` }
				style={ {
					width: width * scale,
					height: FRAME_HEIGHT * scale,
				} }
			>
				<iframe
					title={ __( 'Email preview', 'blubiq' ) }
					srcDoc={ html }
					sandbox="allow-same-origin"
					style={ {
						width,
						height: FRAME_HEIGHT,
						transform: `scale(${ scale })`,
					} }
				/>
			</div>
		</div>
	);
}







function Inbox( { preview }: { preview: Preview } ) {
	const name = preview.from.name || preview.from.email;
	return (
		<div
			className="zz-email-test__inbox"
			aria-label={ __( 'Inbox', 'blubiq' ) }
		>
			<div className="zz-email-test__mail is-other" aria-hidden="true">
				<span className="zz-email-test__avatar" />
				<span className="zz-email-test__lines">
					<span />
					<span />
				</span>
			</div>
			<div className="zz-email-test__mail is-ours">
				<span className="zz-email-test__avatar">
					{ initials( name ) }
				</span>
				<span className="zz-email-test__text">
					<span className="zz-email-test__row">
						<strong className="zz-email-test__from">
							{ name }
						</strong>
						<span className="zz-email-test__time">
							{ __( 'now', 'blubiq' ) }
						</span>
					</span>
					<span className="zz-email-test__subject">
						{ preview.subject || __( '(no subject)', 'blubiq' ) }
					</span>
					<span className="zz-email-test__preheader">
						{ preview.preheader }
					</span>
				</span>
			</div>
			<div className="zz-email-test__mail is-other" aria-hidden="true">
				<span className="zz-email-test__avatar" />
				<span className="zz-email-test__lines">
					<span />
					<span />
				</span>
			</div>
			<p className="zz-email-test__address">
				{ sprintf(
					/* translators: %s: Sender address. */
					__( 'Sender: %s', 'blubiq' ),
					preview.from.email
				) }
			</p>
		</div>
	);
}

export function TestEmailModal( { onClose }: { onClose: () => void } ) {
	const postId = useEditorStore( ( s ) => s.postId );
	const api = useEditorStore( ( s ) => s.api );
	const [ catalog, setCatalog ] = useState< Record< string, CatalogEntry > >(
		{}
	);
	const [ email, setEmail ] = useState( '' );
	const [ device, setDevice ] = useState< Device >( 'desktop' );
	const [ preview, setPreview ] = useState< Preview | null >( null );
	const [ error, setError ] = useState( '' );
	const [ to, setTo ] = useState( editorConfig()?.email?.userEmail ?? '' );
	const [ sending, setSending ] = useState( false );
	const [ results, setResults ] = useState< SendResult[] | null >( null );
	const [ saved, setSaved ] = useState( false );
	const [ client, setClient ] = useState< MailClient >( 'original' );
	
	const [ dark, setDark ] = useState( false );
	const shown = useMemo( () => {
		if ( ! preview ) {
			return null;
		}
		const simulated = simulate( preview.html, client );
		if ( ! dark ) {
			return { ...simulated, darkNote: '' };
		}
		const night = darkPreview( simulated.html, client );
		return { ...simulated, html: night.html, darkNote: night.note };
	}, [ preview, client, dark ] );
	const logos = editorConfig()?.email?.clients ?? {};

	
	useEffect( () => {
		void getEditorStore()
			.getState()
			.saveDraft( true )
			.finally( () => setSaved( true ) );
		
		api.emailCatalog?.()
			.then( setCatalog )
			.catch( () => setCatalog( {} ) );
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	useEffect( () => {
		if ( ! saved || ! api.previewEmail ) {
			return;
		}
		setError( '' );
		api.previewEmail( postId, email )
			.then( setPreview )
			.catch( ( e: { message?: string } ) =>
				setError( e.message ?? __( 'Preview failed.', 'blubiq' ) )
			);
	}, [ saved, email, postId, api ] );

	const options = useMemo(
		() => [
			{ value: '', label: __( 'Generic email', 'blubiq' ) },
			...Object.entries( catalog ).map( ( [ key, entry ] ) => ( {
				value: key,
				label: `${ entry.group } › ${ entry.label }`,
			} ) ),
		],
		[ catalog ]
	);

	const send = async () => {
		setSending( true );
		setResults( null );
		setError( '' );
		try {
			if ( api.sendTestEmail ) {
				setResults(
					await api.sendTestEmail( postId, emailsOf( to ), email )
				);
			}
		} catch ( e ) {
			setError(
				( e as { message?: string } ).message ??
					__( 'Sending failed.', 'blubiq' )
			);
		} finally {
			setSending( false );
		}
	};

	const count = emailsOf( to ).length;
	return (
		<Modal
			title={ __( 'Send a test', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-modal zz-email-test"
			size="fill"
		>
			<div className="zz-email-test__bar">
				<Select
					label={ __( 'Sample values', 'blubiq' ) }
					info={ __(
						'Placeholders ({{reset_url}}, {{order_number}}…) take the sample values of the chosen email, and the subject is that email’s.',
						'blubiq'
					) }
					value={ email }
					options={ options }
					onChange={ setEmail }
				/>
				<Tabs< Device >
					label={ __( 'Device', 'blubiq' ) }
					value={ device }
					onChange={ setDevice }
					tabs={ [
						[ 'desktop', __( 'Desktop', 'blubiq' ), 'monitor' ],
						[ 'tablet', __( 'Tablet', 'blubiq' ), 'tablet' ],
						[ 'mobile', __( 'Phone', 'blubiq' ), 'smartphone' ],
					] }
				/>
				<div className="zz-email-test__dark">
					<Switch
						id="zz-email-test-dark"
						checked={ dark }
						onChange={ setDark }
					/>
					<label htmlFor="zz-email-test-dark">
						{ __( 'Dark theme', 'blubiq' ) }
					</label>
				</div>
			</div>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-email-test__body">
				<div className="zz-email-test__preview">
					<div
						className="zz-email-test__clients"
						role="tablist"
						aria-label={ __( 'Email client', 'blubiq' ) }
					>
						{ CLIENTS.map( ( item ) => (
							<Tooltip key={ item.key } text={ item.help } wrap>
								<button
									type="button"
									role="tab"
									aria-selected={
										tabOf( client ) === item.key
									}
									className={ `zz-email-test__client${
										tabOf( client ) === item.key
											? ' is-on'
											: ''
									}` }
									onClick={ () => setClient( item.key ) }
								>
									{ item.key === 'original' ? (
										<Icon name="mail" size={ 16 } />
									) : (
										<span
											className="zz-email-test__logo"
											aria-hidden="true"
											
											dangerouslySetInnerHTML={ {
												__html: logos[ item.key ] ?? '',
											} }
										/>
									) }
									<span>{ item.label }</span>
								</button>
							</Tooltip>
						) ) }
					</div>
					{ tabOf( client ) === 'outlook' && (
						<div
							className="zz-email-test__versions zz-view-in"
							role="group"
							aria-label={ __( 'Outlook version', 'blubiq' ) }
						>
							{ OUTLOOKS.map( ( item ) => (
								<Tooltip
									key={ item.key }
									text={ item.help }
									wrap
								>
									<button
										type="button"
										aria-pressed={ client === item.key }
										className={ `zz-email-test__version${
											client === item.key ? ' is-on' : ''
										}` }
										onClick={ () => setClient( item.key ) }
									>
										{ item.label }
									</button>
								</Tooltip>
							) ) }
						</div>
					) }
					{ shown ? (
						<DeviceFrame html={ shown.html } device={ device } />
					) : (
						<div className="zz-email-test__wait" />
					) }
					{ shown?.darkNote && (
						<p className="zz-email-test__dark-note zz-view-in">
							<Icon name="moon" size={ 14 } />
							{ shown.darkNote }
						</p>
					) }
					{ client !== 'original' && shown && (
						<div className="zz-email-test__notes zz-view-in">
							<h4>
								{ sprintf(
									/* translators: %s: Mail client. */
									__(
										'What changes in %s and why',
										'blubiq'
									),
									[ ...CLIENTS, ...OUTLOOKS ]
										.filter( ( c ) => c.key === client )
										.map( ( c ) =>
											c.key.startsWith( 'outlook' )
												? `Outlook (${ c.label.toLowerCase() })`
												: c.label
										)[ 0 ] ?? ''
								) }
							</h4>
							{ shown.notes.length ? (
								<ul>
									{ shown.notes.map( ( note ) => (
										<li
											key={ note.key }
											className={ `is-${ note.tone }` }
										>
											<Icon
												name={
													note.tone === 'warn'
														? 'triangle-alert'
														: 'info'
												}
												size={ 14 }
											/>
											{ note.text }
										</li>
									) ) }
								</ul>
							) : (
								<p>
									{ __(
										'Nothing important: it looks like the original.',
										'blubiq'
									) }
								</p>
							) }
							<p className="zz-email-test__sim">
								{ __(
									'It’s a simulation based on each client’s known rules (caniemail.com and the providers’ guides). To be sure, send the test to a mailbox of that client.',
									'blubiq'
								) }
							</p>
						</div>
					) }
				</div>
				<aside className="zz-email-test__side">
					<h3>{ __( 'In the inbox', 'blubiq' ) }</h3>
					{ preview ? (
						<Inbox preview={ preview } />
					) : (
						<div className="zz-email-test__wait is-short" />
					) }
					<h3>{ __( 'Send to', 'blubiq' ) }</h3>
					<EmailsField
						label={ __( 'Addresses', 'blubiq' ) }
						info={ __(
							'Up to 10 addresses: use mailboxes from different providers (Gmail, Outlook, Yahoo, Apple Mail) to see the email in each.',
							'blubiq'
						) }
						value={ to }
						onChange={ setTo }
					/>
					<Button
						variant="primary"
						icon={ <Icon name="send" size={ 16 } /> }
						disabled={ ! count || count > 10 || sending || ! saved }
						isBusy={ sending }
						onClick={ () => void send() }
					>
						{ count > 1
							? sprintf(
									/* translators: %d: Number of addresses. */
									__( 'Send to %d addresses', 'blubiq' ),
									count
								)
							: __( 'Send the test', 'blubiq' ) }
					</Button>
					{ results && (
						<ul className="zz-email-test__results">
							{ results.map( ( result ) => (
								<li
									key={ result.to }
									className={
										result.sent ? 'is-sent' : 'is-failed'
									}
								>
									<Icon
										name={ result.sent ? 'check' : 'x' }
										size={ 14 }
									/>
									<span>{ result.to }</span>
									<small>
										{ result.sent
											? _x(
													'Sent',
													'feminine, test email started',
													'blubiq'
												)
											: __( 'Not sent', 'blubiq' ) }
									</small>
								</li>
							) ) }
						</ul>
					) }
					<p className="zz-email-test__note">
						{ __(
							'The draft is sent as it is now, with the sample values. Real emails use the published version.',
							'blubiq'
						) }
					</p>
				</aside>
			</div>
		</Modal>
	);
}
