











import { useCallback, useEffect, useState } from 'react';
import { __, _n, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { SliderMark, useSlider } from '../../ui/motion';
import { NavToggle, useNavCollapse } from '../../ui/NavCollapse';
import { guardMove, NavChanges, useUnsavedChanges } from '../../ui/NavChanges';
import { useLeaveGuard } from '../../ui/useLeaveGuard';
import { ModuleProLock } from '../../ui/ProLock';
import { ProSlot } from '../../proSlots';
import { ChannelsView } from './ChannelsView';
import { LookView } from './LookView';
import { Overview } from './Overview';
import { Preview } from './Preview';
import { widgetColors } from './parts';
import { RulesView } from './RulesView';
import type { ChatAdminConfig, ChatSettings, ChatState, View } from './types';

const VIEWS: View[] = [
	'overview',
	'channels',
	'assistant',
	'inbox',
	'files',
	'look',
	'rules',
	'live',
];






export function viewFromHash( hash: string ): { view: View; focus: string } {
	const [ view = '', focus = '' ] = hash.replace( /^#/, '' ).split( '/' );
	return VIEWS.includes( view as View )
		? { view: view as View, focus }
		: { view: 'overview', focus: '' };
}

export function ChatApp( { config }: { config: ChatAdminConfig } ) {
	const [ state, setState ] = useState< ChatState >( config.state );
	const [ { view, focus }, setRoute ] = useState( () =>
		viewFromHash( window.location.hash )
	);
	const [ dirty, setDirty ] = useState( false );
	const [ draft, setDraft ] = useState< Partial< ChatSettings > | null >(
		null
	);
	const onDirty = useCallback( ( value: boolean ) => setDirty( value ), [] );
	const onPreview = useCallback(
		( value: Partial< ChatSettings > | null ) => setDraft( value ),
		[]
	);

	const unsaved = useUnsavedChanges();
	const go = useCallback(
		( next: View, nextFocus = '' ) => {
			const move = () => {
				setDirty( false );
				setRoute( { view: next, focus: nextFocus } );
				window.history.replaceState(
					null,
					'',
					`#${ next }${ nextFocus ? `/${ nextFocus }` : '' }`
				);
			};
			
			if ( next !== view ) {
				guardMove( move, dirty );
				return;
			}
			move();
		},
		[ dirty, view ]
	);

	
	useLeaveGuard( dirty );

	useEffect( () => {
		const follow = () => {
			setDirty( false );
			setRoute( viewFromHash( window.location.hash ) );
		};
		window.addEventListener( 'hashchange', follow );
		return () => window.removeEventListener( 'hashchange', follow );
	}, [] );

	const items: {
		view: View;
		label: string;
		icon: string;
		 
		badge?: number;
	}[] = [
		{
			view: 'overview',
			label: __( 'Overview', 'blubiq' ),
			icon: 'layout-grid',
		},
		{
			view: 'channels',
			label: __( 'Channels', 'blubiq' ),
			icon: 'message-circle',
		},
		{
			view: 'assistant',
			label: __( 'Assistant', 'blubiq' ),
			icon: 'bot',
		},
		{
			view: 'inbox',
			label: __( 'Conversations', 'blubiq' ),
			icon: 'messages-square',
			
			badge: state.unread,
		},
		{
			view: 'files',
			label: __( 'Attachments', 'blubiq' ),
			icon: 'paperclip',
		},
		{ view: 'look', label: __( 'Appearance', 'blubiq' ), icon: 'palette' },
		{
			view: 'rules',
			label: __( 'When it appears', 'blubiq' ),
			icon: 'calendar-clock',
		},
		{
			view: 'live',
			label: __( 'Live chat', 'blubiq' ),
			icon: 'headset',
		},
	];
	const props = { state, onState: setState, onDirty, onPreview };
	
	const assistantLock = (
		<div className="zz-px-view">
			<ModuleProLock
				locks={ config.locks }
				feature="chat_assistant"
				title={ __( 'AI assistant and conversations', 'blubiq' ) }
				text={ __(
					'A real chat inside the site: the AI assistant answers, a person on Telegram or from this page, or both, with the conversations and attachments here.',
					'blubiq'
				) }
			/>
		</div>
	);
	const navCollapse = useNavCollapse();
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [ view ] );

	return (
		<div className="zz-px zz-chat-admin">
			<div className={ `zz-px__layout ${ navCollapse.className }` }>
				<nav
					id="zz-chat-nav"
					ref={ navCollapse.navRef }
					className="zz-px-nav zz-cache-nav zz-navc__nav"
					aria-label={ __( 'Chat sections', 'blubiq' ) }
				>
					<NavToggle { ...navCollapse } controls="zz-chat-nav" />
					<div ref={ navRef } className="zz-cache-nav__list">
						<SliderMark
							box={ navBox }
							className="zz-cache-nav__mark"
						/>
						{ items.map( ( item ) => (
							<button
								key={ item.view }
								type="button"
								className="zz-px-nav__item zz-navc__item"
								aria-current={
									view === item.view ? 'page' : undefined
								}
								onClick={ () => go( item.view ) }
							>
								<Icon name={ item.icon } size={ 18 } />
								<span className="zz-navc__label">
									{ item.label }
								</span>
								<NavChanges
									show={ unsaved && view === item.view }
								/>
								{ !! item.badge && (
									<span
										className="zz-admin-nav__badge zz-navc__badge zz-pop"
										aria-label={ sprintf(
											/* translators: %d: Conversations. */
											_n(
												'%d conversation is waiting for a reply',
												'%d conversations are waiting for a reply',
												item.badge,
												'blubiq'
											),
											item.badge
										) }
									>
										{ item.badge }
									</span>
								) }
							</button>
						) ) }
					</div>
				</nav>
				<main
					className="zz-px__main zz-chat-split"
					style={ widgetColors(
						state.settings.widget,
						state.colors
					) }
				>
					<div
						className="zz-chat-split__views zz-view-in"
						key={ view }
					>
						{ view === 'overview' && (
							<Overview
								state={ state }
								config={ config }
								onState={ setState }
								go={ go }
							/>
						) }
						{ view === 'channels' && (
							<ChannelsView { ...props } focus={ focus } />
						) }
						{ view === 'assistant' && (
							<ProSlot
								name="chat.assistant"
								fallback={ assistantLock }
								locks={ config.locks }
								{ ...props }
								config={ config }
							/>
						) }
						{ view === 'inbox' && (
							<ProSlot
								name="chat.inbox"
								fallback={ assistantLock }
								locks={ config.locks }
								state={ state }
								onState={ setState }
								focus={ focus }
							/>
						) }
						{ view === 'files' && (
							<ProSlot
								name="chat.files"
								fallback={ assistantLock }
								locks={ config.locks }
								onOpen={ ( talk: number ) =>
									go( 'inbox', String( talk ) )
								}
							/>
						) }
						{ view === 'look' && <LookView { ...props } /> }
						{ view === 'rules' && <RulesView { ...props } /> }
						{ view === 'live' && (
							<ProSlot
								name="chat.live"
								fallback={
									<div className="zz-px-view">
										<ModuleProLock
											locks={ config.locks }
											feature="chat_live"
											title={ __(
												'Live chat',
												'blubiq'
											) }
											text={ __(
												'tawk.to, Crisp, Tidio, Intercom, Zendesk, LiveChat and the others, inside the site widget: they load only after cookie consent.',
												'blubiq'
											) }
										/>
									</div>
								}
								locks={ config.locks }
								{ ...props }
								config={ config }
							/>
						) }
					</div>
					<Preview state={ state } draft={ draft } />
				</main>
			</div>
		</div>
	);
}
