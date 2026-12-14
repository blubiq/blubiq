




import { Button } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { zzConfirm } from '../../ui/confirm';
import { Card, Pill, SaveBar } from '../../pixels/admin/ui';
import { ChannelIcon, useSave } from './parts';
import type { ChatAdminConfig, ChatState, View } from './types';

 
const START = [
	'whatsapp',
	'messenger',
	'instagram',
	'telegram',
	'phone',
	'email',
	'viber',
	'assistant',
	'livechat',
	'googlemaps',
	'link',
];

export function Overview( {
	state,
	config,
	onState,
	go,
}: {
	state: ChatState;
	config: ChatAdminConfig;
	onState: ( state: ChatState ) => void;
	go: ( view: View, focus?: string ) => void;
} ) {
	const { settings } = state;
	const { busy, result, save } = useSave(
		onState,
		__( 'Widget updated.', 'blubiq' )
	);
	const names = Object.fromEntries(
		state.channels.map( ( channel ) => [ channel.id, channel.name ] )
	);
	const live = state.live.find(
		( item ) => item.id === settings.live.provider
	);
	const days = Object.values( settings.schedule.days ).filter(
		( day ) => day.on
	).length;
	const ready = settings.channels.length > 0 || state.liveReady;
	let mode: 'on' | 'testing' | 'off' = 'off';
	if ( settings.enabled ) {
		mode = 'on';
	} else if ( settings.testing ) {
		mode = 'testing';
	}

	
	const showAll = async () => {
		const ok = await zzConfirm( {
			title: __( 'Show the widget to all visitors?', 'blubiq' ),
			text: __(
				'It appears on the pages chosen in “When it appears”. If you haven’t yet, try it first: only you can see it.',
				'blubiq'
			),
			confirmLabel: __( 'Show to everyone', 'blubiq' ),
			tone: 'info',
		} );
		if ( ok ) {
			await save( { enabled: true, testing: false } );
		}
	};
	const hide = async () => {
		const ok = await zzConfirm( {
			title: __( 'Hide the widget?', 'blubiq' ),
			text: __(
				'It no longer appears anywhere and the live chat doesn’t load. The settings stay.',
				'blubiq'
			),
			confirmLabel: __( 'Hide', 'blubiq' ),
			tone: 'warning',
		} );
		if ( ok ) {
			await save( { enabled: false, testing: false } );
		}
	};
	const test = async () => {
		const next = await save( { testing: true } );
		if ( next ) {
			window.open( config.siteUrl, '_blank', 'noopener' );
		}
	};

	return (
		<div className="zz-px-view">
			<Card
				title={ __( 'Widget on the site', 'blubiq' ) }
				status={ mode !== 'off' && ready ? 'ok' : 'off' }
				sub={ __(
					'A fixed button in a corner of all pages: the visitor chooses the app they prefer and writes to you in a tap. The page stays fast: the widget weighs a few KB and doesn’t call other sites.',
					'blubiq'
				) }
			>
				<p className="zz-chat-inline">
					<Pill tone={ mode === 'off' ? 'off' : 'ok' }>
						{
							{
								on: __( 'Visible to everyone', 'blubiq' ),
								testing: __(
									'Testing: only you see it',
									'blubiq'
								),
								off: __( 'Hidden', 'blubiq' ),
							}[ mode ]
						}
					</Pill>
					<span className="zz-px-muted">
						{ mode === 'testing'
							? __(
									'Open the site while logged in: the widget is there, other visitors don’t see it.',
									'blubiq'
								)
							: __(
									'Before showing it to everyone you can try it on the site: only you see it, while logged in.',
									'blubiq'
								) }
					</span>
				</p>
				<div className="zz-px-actions">
					{ mode !== 'on' && (
						<Button
							variant="primary"
							disabled={ busy || ! ready }
							onClick={ () => void showAll() }
						>
							{ __( 'Show to everyone', 'blubiq' ) }
						</Button>
					) }
					{ mode === 'off' && (
						<Button
							variant="secondary"
							disabled={ busy || ! ready }
							onClick={ () => void test() }
						>
							{ __( 'Try it on the site', 'blubiq' ) }
						</Button>
					) }
					{ mode !== 'off' && (
						<Button
							variant="secondary"
							href={ config.siteUrl }
							target="_blank"
							rel="noopener"
						>
							{ __( 'Open the site', 'blubiq' ) }
						</Button>
					) }
					{ mode === 'testing' && (
						<Button
							variant="tertiary"
							disabled={ busy }
							onClick={ () =>
								void save( { enabled: false, testing: false } )
							}
						>
							{ __( 'End the test', 'blubiq' ) }
						</Button>
					) }
					{ mode === 'on' && (
						<Button
							variant="tertiary"
							disabled={ busy }
							onClick={ () => void hide() }
						>
							{ __( 'Hide', 'blubiq' ) }
						</Button>
					) }
				</div>
				{ ! ready && (
					<p className="zz-px-error">
						{ __(
							'Without channels the widget doesn’t appear: add one, then try it or show it to everyone.',
							'blubiq'
						) }
					</p>
				) }
			</Card>

			{ ! settings.channels.length ? (
				<Card
					status="off"
					title={ __( 'Add the first channel', 'blubiq' ) }
					sub={ __(
						'Choose the app: we’ll tell you what to write. You can add as many as you like, even two WhatsApp numbers.',
						'blubiq'
					) }
				>
					<div className="zz-px-tiles">
						{ START.filter( ( id ) => names[ id ] ).map( ( id ) => (
							<button
								key={ id }
								type="button"
								className="zz-px-tile zz-glow"
								onClick={ () => go( 'channels', id ) }
							>
								<ChannelIcon
									icon={ state.icons[ id ] }
									size={ 34 }
								/>
								<span className="zz-px-tile__name">
									{ names[ id ] }
								</span>
							</button>
						) ) }
					</div>
				</Card>
			) : (
				<Card
					title={ __( 'Channels', 'blubiq' ) }
					status="ok"
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'channels' ) }
						>
							{ __( 'Manage', 'blubiq' ) }
						</Button>
					}
				>
					<ul className="zz-chat-summary">
						{ settings.channels.map( ( channel ) => (
							<li key={ channel.uid }>
								<ChannelIcon
									icon={ state.icons[ channel.type ] }
									size={ 32 }
								/>
								<span>
									<strong>
										{ channel.label ||
											names[ channel.type ] }
									</strong>
									{ channel.value && (
										<code>{ channel.value }</code>
									) }
								</span>
								{ channel.popup.enabled && (
									<Pill tone="ok">
										{ __( 'Chat window', 'blubiq' ) }
									</Pill>
								) }
								{ ! channel.desktop && (
									<Pill tone="off">
										{ _x(
											'Mobile only',
											'overview, short form',
											'blubiq'
										) }
									</Pill>
								) }
								{ ! channel.mobile && (
									<Pill tone="off">
										{ __( 'Desktop only', 'blubiq' ) }
									</Pill>
								) }
							</li>
						) ) }
					</ul>
				</Card>
			) }

			<div className="zz-px-grid">
				<Card
					title={ __( 'Live chat', 'blubiq' ) }
					status={ state.liveReady ? 'ok' : 'off' }
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'live' ) }
						>
							{ state.liveReady
								? __( 'Manage', 'blubiq' )
								: __( 'Connect', 'blubiq' ) }
						</Button>
					}
				>
					{ live && state.liveReady ? (
						<p className="zz-chat-inline">
							<ChannelIcon
								icon={ state.icons[ live.id ] }
								size={ 28 }
							/>
							<strong>{ live.name }</strong>
							<span className="zz-px-muted">
								{ settings.live.mode === 'channel'
									? __( 'opens from the widget', 'blubiq' )
									: __( 'with its own button', 'blubiq' ) }
							</span>
						</p>
					) : (
						<p className="zz-px-muted">
							{ __(
								'tawk.to, Crisp, Tidio, Intercom, Zendesk, LiveChat and the others: the conversation stays inside the site, and loads only after cookie consent.',
								'blubiq'
							) }
						</p>
					) }
				</Card>
				<Card
					title={ __( 'When it appears', 'blubiq' ) }
					status="ok"
					actions={
						<Button
							variant="secondary"
							onClick={ () => go( 'rules' ) }
						>
							{ __( 'Change', 'blubiq' ) }
						</Button>
					}
				>
					<ul className="zz-chat-facts">
						<li>
							{ settings.triggers.delay ||
							settings.triggers.scroll ||
							settings.triggers.exit
								? __(
										'After a wait, a scroll or on exit',
										'blubiq'
									)
								: __(
										'Immediately, as soon as the page opens',
										'blubiq'
									) }
						</li>
						<li>
							{ settings.schedule.enabled
								? sprintf(
										/* translators: %d: Days with opening hours. */
										_n(
											'Only during hours, %d day a week',
											'Only during hours, %d days a week',
											days,
											'blubiq'
										),
										days
									)
								: __( 'Every day, at all hours', 'blubiq' ) }
						</li>
						<li>
							{
								{
									all: __( 'On all pages', 'blubiq' ),
									only: __( 'Only on some pages', 'blubiq' ),
									except: __(
										'On all pages except some',
										'blubiq'
									),
								}[ settings.pages.mode ]
							}
						</li>
					</ul>
				</Card>
				<Card
					title={ __( 'Channel clicks', 'blubiq' ) }
					sub={ __(
						'Clicks on WhatsApp, phone and email are counted automatically in bqStatistics and go out as Contact to the bqPixel pixels. With Google Tag Manager the blubiq_chat_click event with the channel also arrives.',
						'blubiq'
					) }
				>
					<div className="zz-px-actions">
						<Button variant="secondary" href={ config.statsUrl }>
							{ __( 'Open bqStatistics', 'blubiq' ) }
						</Button>
						<Button variant="tertiary" href={ config.pixelUrl }>
							{ __( 'Open bqPixel', 'blubiq' ) }
						</Button>
					</div>
				</Card>
			</div>
			<SaveBar
				label={ __( 'Save', 'blubiq' ) }
				busy={ busy }
				dirty={ false }
				result={ result }
				onSave={ () => undefined }
			/>
		</div>
	);
}
