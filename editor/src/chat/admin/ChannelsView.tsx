





import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, TextControl, TextareaControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { InfoToggle } from '../../ui/InfoTip';
import { SearchField } from '../../ui/controls';
import { Card, SaveBar } from '../../pixels/admin/ui';
import {
	ChannelIcon,
	ColorField,
	MediaField,
	useDraft,
	useSave,
} from './parts';
import type { ChannelInfo, ChatChannel, ViewProps } from './types';

 
const INPUT_TYPE: Record< string, 'tel' | 'email' | 'url' > = {
	phone: 'tel',
	email: 'email',
	url: 'url',
};






export function newChannel( type: string ): ChatChannel {
	return {
		uid: `${ type }-${ Math.random().toString( 36 ).slice( 2, 8 ) }`,
		type,
		value: '',
		label: '',
		message: '',
		desktop: true,
		mobile: true,
		color: '',
		qr: '',
		popup: {
			enabled: false,
			name: '',
			role: '',
			avatar: '',
			greeting: '',
			button: '',
		},
	};
}








export function moveItem< T >( list: T[], from: number, delta: number ): T[] {
	const to = from + delta;
	if ( to < 0 || to >= list.length ) {
		return list;
	}
	const next = [ ...list ];
	const [ item ] = next.splice( from, 1 );
	next.splice( to, 0, item );
	return next;
}

export function ChannelsView( {
	state,
	onState,
	onDirty,
	onPreview,
	focus,
}: ViewProps & { focus: string } ) {
	const initial = useMemo( () => state.settings.channels, [ state ] );
	const [ draft, setDraft, dirty ] = useDraft(
		initial,
		onDirty,
		onPreview,
		'channels'
	);
	const { busy, result, save } = useSave(
		onState,
		__( 'Channels saved.', 'blubiq' )
	);
	const [ open, setOpen ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	
	const [ dragFrom, setDragFrom ] = useState< number | null >( null );
	const [ dragOver, setDragOver ] = useState< number | null >( null );
	const endDrag = () => {
		setDragFrom( null );
		setDragOver( null );
	};
	
	const dragClass = ( index: number ): string => {
		if ( dragFrom === index ) {
			return ' is-dragging';
		}
		if ( dragOver !== index || dragFrom === null ) {
			return '';
		}
		return dragOver > dragFrom ? ' is-drop-after' : ' is-drop-before';
	};
	const catalog = useMemo(
		() =>
			Object.fromEntries(
				state.channels.map( ( channel ) => [ channel.id, channel ] )
			),
		[ state.channels ]
	);
	const list = useRef< HTMLUListElement >( null );
	
	const suggestions = state.fromSeo.filter(
		( item ) =>
			catalog[ item.type ] &&
			! draft.some( ( channel ) => channel.type === item.type )
	);

	const add = ( type: string ) => {
		if ( draft.length >= state.limits.channels ) {
			return;
		}
		const channel = newChannel( type );
		setDraft( [ ...draft, channel ] );
		setOpen( channel.uid );
		window.requestAnimationFrame( () =>
			list.current
				?.querySelector( `[data-uid="${ channel.uid }"] input` )
				?.closest( 'li' )
				?.scrollIntoView( { block: 'center', behavior: 'smooth' } )
		);
	};

	
	const handled = useRef( false );
	useEffect( () => {
		if ( handled.current || ! focus || ! catalog[ focus ] ) {
			return;
		}
		handled.current = true;
		const existing = draft.find( ( channel ) => channel.type === focus );
		if ( existing ) {
			setOpen( existing.uid );
		} else {
			add( focus );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Una volta sola, all'arrivo.
	}, [ focus ] );

	const change = ( uid: string, changes: Partial< ChatChannel > ) =>
		setDraft(
			draft.map( ( channel ) =>
				channel.uid === uid ? { ...channel, ...changes } : channel
			)
		);
	const changePopup = (
		channel: ChatChannel,
		changes: Partial< ChatChannel[ 'popup' ] >
	) => change( channel.uid, { popup: { ...channel.popup, ...changes } } );

	const query = search.trim().toLowerCase();
	const groups = Object.entries( state.groups ).map( ( [ id, label ] ) => ( {
		id,
		label,
		items: state.channels.filter(
			( channel ) =>
				channel.group === id &&
				( ! query || channel.name.toLowerCase().includes( query ) )
		),
	} ) );

	return (
		<div className="zz-px-view">
			<Card
				title={ __( 'Channels in the widget', 'blubiq' ) }
				sub={ __(
					'In the widget order: the first is the closest to the button. Drag them to change the order. With a single channel the button opens it right away.',
					'blubiq'
				) }
			>
				{ ! draft.length ? (
					<p className="zz-px-empty">
						{ __(
							'No channels yet: choose an app below.',
							'blubiq'
						) }
					</p>
				) : (
					<ul className="zz-chat-channels" ref={ list }>
						{ draft.map( ( channel, index ) => {
							const info = catalog[ channel.type ];
							if ( ! info ) {
								return null;
							}
							const expanded = open === channel.uid;
							return (
								<li
									key={ channel.uid }
									data-uid={ channel.uid }
									className={ `zz-chat-channel zz-rise${
										expanded ? ' is-open' : ''
									}${ dragClass( index ) }` }
									
									draggable={ ! expanded }
									onDragStart={ ( event ) => {
										setDragFrom( index );
										event.dataTransfer.effectAllowed =
											'move';
										event.dataTransfer.setData(
											'text/plain',
											channel.uid
										);
									} }
									onDragOver={ ( event ) => {
										if ( dragFrom === null ) {
											return;
										}
										event.preventDefault();
										event.dataTransfer.dropEffect = 'move';
										if ( dragOver !== index ) {
											setDragOver( index );
										}
									} }
									onDrop={ ( event ) => {
										event.preventDefault();
										if (
											dragFrom !== null &&
											dragFrom !== index
										) {
											setDraft(
												moveItem(
													draft,
													dragFrom,
													index - dragFrom
												)
											);
										}
										endDrag();
									} }
									onDragEnd={ endDrag }
									style={
										{
											'--zz-i': Math.min( index, 8 ),
										} as React.CSSProperties
									}
								>
									<div className="zz-chat-channel__row">
										<span
											className="zz-chat-channel__grip"
											aria-hidden="true"
										>
											<Icon name="grip" size={ 16 } />
										</span>
										<ChannelIcon
											icon={ state.icons[ channel.type ] }
											size={ 36 }
										/>
										<button
											type="button"
											className="zz-chat-channel__name"
											aria-expanded={ expanded }
											onClick={ () =>
												setOpen(
													expanded ? '' : channel.uid
												)
											}
										>
											<strong>
												{ channel.label || info.name }
											</strong>
											<span className="zz-px-muted">
												{ channel.value ||
													( info.field === 'none'
														? info.help
														: __(
																'To fill in',
																'blubiq'
															) ) }
											</span>
										</button>
										<div className="zz-chat-channel__tools">
											<Button
												size="small"
												icon={
													<Icon
														name="chevron-up"
														size={ 16 }
													/>
												}
												label={ __(
													'Closest to the button',
													'blubiq'
												) }
												disabled={ index === 0 }
												onClick={ () =>
													setDraft(
														moveItem(
															draft,
															index,
															-1
														)
													)
												}
											/>
											<Button
												size="small"
												icon={
													<Icon
														name="chevron-down"
														size={ 16 }
													/>
												}
												label={ __(
													'Farthest from the button',
													'blubiq'
												) }
												disabled={
													index === draft.length - 1
												}
												onClick={ () =>
													setDraft(
														moveItem(
															draft,
															index,
															1
														)
													)
												}
											/>
											<Button
												size="small"
												isDestructive
												icon={
													<Icon
														name="trash"
														size={ 16 }
													/>
												}
												label={ __(
													'Remove the channel',
													'blubiq'
												) }
												onClick={ () =>
													setDraft(
														draft.filter(
															( item ) =>
																item.uid !==
																channel.uid
														)
													)
												}
											/>
										</div>
									</div>
									<Collapse open={ expanded }>
										<ChannelFields
											channel={ channel }
											info={ info }
											colors={ state.colors }
											onChange={ ( changes ) =>
												change( channel.uid, changes )
											}
											onPopup={ ( changes ) =>
												changePopup( channel, changes )
											}
										/>
									</Collapse>
								</li>
							);
						} ) }
					</ul>
				) }
			</Card>

			{ suggestions.length > 0 && (
				<Card
					title={ __( 'From bqSEO data', 'blubiq' ) }
					sub={ __(
						'Phone, email, address and social profiles you already wrote in bqSEO › Organization: add them without rewriting.',
						'blubiq'
					) }
					actions={
						<Button
							variant="secondary"
							onClick={ () =>
								setDraft(
									[
										...draft,
										...suggestions.map( ( item ) => ( {
											...newChannel( item.type ),
											value: item.value,
										} ) ),
									].slice( 0, state.limits.channels )
								)
							}
						>
							{ __( 'Add all', 'blubiq' ) }
						</Button>
					}
				>
					<ul className="zz-chat-summary">
						{ suggestions.map( ( item ) => (
							<li key={ item.type }>
								<ChannelIcon
									icon={ state.icons[ item.type ] }
									size={ 32 }
								/>
								<span>
									<strong>
										{ catalog[ item.type ]?.name ??
											item.type }
									</strong>
									<code>{ item.value }</code>
								</span>
								<Button
									variant="tertiary"
									icon={ <Icon name="plus" size={ 16 } /> }
									disabled={
										draft.length >= state.limits.channels
									}
									onClick={ () =>
										setDraft( [
											...draft,
											{
												...newChannel( item.type ),
												value: item.value,
											},
										] )
									}
								>
									{ __( 'Add', 'blubiq' ) }
								</Button>
							</li>
						) ) }
					</ul>
				</Card>
			) }

			<Card
				title={ __( 'Add a channel', 'blubiq' ) }
				sub={ sprintf(
					/* translators: %d: Maximum number of channels. */
					__(
						'The most used messaging apps, with their official icons. Up to %d channels.',
						'blubiq'
					),
					state.limits.channels
				) }
				actions={
					<SearchField
						value={ search }
						onChange={ setSearch }
						label={ __( 'Search an app', 'blubiq' ) }
						placeholder={ __( 'Search an app', 'blubiq' ) }
					/>
				}
			>
				{ groups.map(
					( group ) =>
						group.items.length > 0 && (
							<section key={ group.id } className="zz-chat-group">
								<h3>{ group.label }</h3>
								<div className="zz-px-tiles">
									{ group.items.map( ( item ) => {
										const used = draft.some(
											( channel ) =>
												channel.type === item.id
										);
										return (
											<button
												key={ item.id }
												type="button"
												className="zz-px-tile zz-glow"
												disabled={
													draft.length >=
														state.limits.channels ||
													( item.id === 'livechat' &&
														used )
												}
												onClick={ () => add( item.id ) }
											>
												<ChannelIcon
													icon={
														state.icons[ item.id ]
													}
													size={ 34 }
												/>
												<span className="zz-px-tile__name">
													{ item.name }
												</span>
												{ used && (
													<span className="zz-px-tile__meta">
														{ __(
															'Already in the widget',
															'blubiq'
														) }
													</span>
												) }
											</button>
										);
									} ) }
								</div>
							</section>
						)
				) }
			</Card>

			<SaveBar
				label={ __( 'Save the channels', 'blubiq' ) }
				busy={ busy }
				dirty={ dirty }
				result={ result }
				onSave={ () => void save( { channels: draft } ) }
				onReset={ () => setDraft( initial ) }
			/>
		</div>
	);
}











function ChannelFields( {
	channel,
	info,
	colors,
	onChange,
	onPopup,
}: {
	channel: ChatChannel;
	info: ChannelInfo;
	colors: ViewProps[ 'state' ][ 'colors' ];
	onChange: ( changes: Partial< ChatChannel > ) => void;
	onPopup: ( changes: Partial< ChatChannel[ 'popup' ] > ) => void;
} ) {
	const windowed = channel.type !== 'link' && channel.type !== 'livechat';
	return (
		<div className="zz-chat-channel__fields">
			{ info.field !== 'none' && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={
						{
							phone: __( 'Number', 'blubiq' ),
							user: __( 'Username', 'blubiq' ),
							email: __( 'Email', 'blubiq' ),
							url: __( 'Link', 'blubiq' ),
							text: __( 'ID', 'blubiq' ),
							address: __( 'Address', 'blubiq' ),
						}[ info.field ] ?? __( 'Value', 'blubiq' )
					}
					type={ INPUT_TYPE[ info.field ] ?? 'text' }
					help={ info.help }
					placeholder={ info.example }
					value={ channel.value }
					onChange={ ( value ) => onChange( { value } ) }
				/>
			) }
			{ info.field === 'none' && (
				<p className="zz-px-muted">{ info.help }</p>
			) }
			<div className="zz-px-fields">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Name in the widget', 'blubiq' ) }
					placeholder={ info.name }
					help={ __(
						'E.g. “Message us on WhatsApp” or the name of whoever replies.',
						'blubiq'
					) }
					value={ channel.label }
					onChange={ ( label ) => onChange( { label } ) }
				/>
				{ ! info.brand && (
					<ColorField
						label={ __( 'Icon color', 'blubiq' ) }
						value={ channel.color }
						colors={ colors }
						empty={ __( 'Like the button', 'blubiq' ) }
						onChange={ ( color ) => onChange( { color } ) }
					/>
				) }
			</div>
			{ info.prefill && (
				<TextareaControl
					__nextHasNoMarginBottom
					label={ __( 'Pre-written message', 'blubiq' ) }
					help={
						channel.type === 'email'
							? __( 'It becomes the email subject.', 'blubiq' )
							: __(
									'The visitor finds it ready in the app and changes it if they want. E.g. “Hi, I’d like some information”.',
									'blubiq'
								)
					}
					rows={ 2 }
					value={ channel.message }
					onChange={ ( message ) => onChange( { message } ) }
				/>
			) }
			{ channel.type === 'wechat' && (
				<MediaField
					label={ __( 'WeChat QR code', 'blubiq' ) }
					help={ __(
						'In WeChat: Me › your name › My QR code › Save the image.',
						'blubiq'
					) }
					value={ channel.qr }
					onChange={ ( qr ) => onChange( { qr } ) }
				/>
			) }
			<div className="zz-px-toggles">
				<InfoToggle
					label={ __( 'On computer', 'blubiq' ) }
					checked={ channel.desktop }
					onChange={ ( desktop ) => onChange( { desktop } ) }
				/>
				<InfoToggle
					label={ __( 'On mobile', 'blubiq' ) }
					info={
						[ 'phone', 'sms', 'imessage', 'viber' ].includes(
							channel.type
						)
							? __(
									'Calls and messages are handy mostly from a phone: on computer you can turn the channel off.',
									'blubiq'
								)
							: undefined
					}
					checked={ channel.mobile }
					onChange={ ( mobile ) => onChange( { mobile } ) }
				/>
			</div>
			{ windowed && channel.type !== 'wechat' && (
				<div className="zz-chat-popup">
					<InfoToggle
						label={ __( 'Chat window on the site', 'blubiq' ) }
						info={ __(
							'On click a window like the app’s opens inside the page, with who replies and the greeting. The visitor writes the message there and with Send moves to the app with the text ready.',
							'blubiq'
						) }
						checked={ channel.popup.enabled }
						onChange={ ( enabled ) => onPopup( { enabled } ) }
					/>
					<Collapse open={ channel.popup.enabled }>
						<div className="zz-chat-popup__fields">
							<div className="zz-px-fields">
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Who replies', 'blubiq' ) }
									placeholder={ info.name }
									value={ channel.popup.name }
									onChange={ ( name ) => onPopup( { name } ) }
								/>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Under the name', 'blubiq' ) }
									placeholder={ __(
										'Usually replies within a few minutes',
										'blubiq'
									) }
									value={ channel.popup.role }
									onChange={ ( role ) => onPopup( { role } ) }
								/>
							</div>
							<TextareaControl
								__nextHasNoMarginBottom
								label={ __( 'Greeting', 'blubiq' ) }
								placeholder={ __(
									'Hi! How can we help you?',
									'blubiq'
								) }
								rows={ 2 }
								value={ channel.popup.greeting }
								onChange={ ( greeting ) =>
									onPopup( { greeting } )
								}
							/>
							<div className="zz-px-fields">
								<MediaField
									label={ __( 'Photo or logo', 'blubiq' ) }
									help={ __(
										'Empty: the app icon.',
										'blubiq'
									) }
									value={ channel.popup.avatar }
									onChange={ ( avatar ) =>
										onPopup( { avatar } )
									}
								/>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={ __( 'Button text', 'blubiq' ) }
									placeholder={ sprintf(
										/* translators: %s: App name. */
										__( 'Open %s', 'blubiq' ),
										info.name
									) }
									value={ channel.popup.button }
									onChange={ ( button ) =>
										onPopup( { button } )
									}
								/>
							</div>
						</div>
					</Collapse>
				</div>
			) }
		</div>
	);
}
