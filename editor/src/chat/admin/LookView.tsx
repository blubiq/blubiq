





import { useMemo, useState } from 'react';
import { TextControl } from '@wordpress/components';
import { __ } from '../../i18n';
import { Choice } from '../../ui/controls';
import { InfoLabel, InfoToggle } from '../../ui/InfoTip';
import { Select } from '../../ui/Select';
import { Icon } from '../../ui/Icon';
import { Card, SaveBar } from '../../pixels/admin/ui';
import { BuilderIcon, IconPickerModal } from '../../inspector/IconField';
import {
	ColorField,
	ChannelIcon,
	useDraft,
	useSave,
	whole,
	widgetColors,
} from './parts';
import type { ViewProps, WidgetSettings } from './types';

 
const SUGGESTED = [ 'chat', 'chats', 'livechat', 'headset', 'help' ];

 
const isBuilderIcon = ( icon: string ) => icon.includes( ':' );









function CornerPicker( {
	value,
	onChange,
}: {
	value: WidgetSettings[ 'side' ];
	onChange: ( side: WidgetSettings[ 'side' ] ) => void;
} ) {
	const options: { value: WidgetSettings[ 'side' ]; label: string }[] = [
		{ value: 'left', label: __( 'Bottom left', 'blubiq' ) },
		{ value: 'right', label: __( 'Bottom right', 'blubiq' ) },
	];
	return (
		<div className="zz-chat-corner">
			<span className="zz-chat-corner__label">
				{ __( 'Corner', 'blubiq' ) }
			</span>
			<div
				className="zz-chat-corner__options"
				role="radiogroup"
				aria-label={ __( 'Corner', 'blubiq' ) }
			>
				{ options.map( ( option ) => (
					<button
						key={ option.value }
						type="button"
						role="radio"
						aria-checked={ value === option.value }
						className="zz-chat-corner__item zz-glow"
						onClick={ () => onChange( option.value ) }
					>
						<span
							className={ `zz-chat-corner__screen is-${ option.value }` }
							aria-hidden="true"
						>
							<i />
							<i />
							<i />
							<b />
						</span>
						<span>{ option.label }</span>
					</button>
				) ) }
			</div>
		</div>
	);
}

export function LookView( { state, onState, onDirty, onPreview }: ViewProps ) {
	const initial = useMemo( () => state.settings.widget, [ state ] );
	const [ draft, setDraft, dirty ] = useDraft(
		initial,
		onDirty,
		onPreview,
		'widget'
	);
	const { busy, result, save } = useSave(
		onState,
		__( 'Appearance saved.', 'blubiq' )
	);
	const [ picking, setPicking ] = useState( false );
	const change = ( changes: Partial< WidgetSettings > ) =>
		setDraft( { ...draft, ...changes } );
	const number = (
		key:
			| 'offsetX'
			| 'offsetY'
			| 'size'
			| 'shadowX'
			| 'shadowY'
			| 'shadowBlur'
			| 'shadowSpread',
		label: string,
		min: number,
		max: number
	) => (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			type="number"
			min={ min }
			max={ max }
			label={ label }
			value={ String( draft[ key ] ) }
			onChange={ ( text ) =>
				change( { [ key ]: whole( text, min, max ) } )
			}
		/>
	);
	const names: Record< string, string > = {
		chat: __( 'Speech bubble', 'blubiq' ),
		chats: __( 'Two speech bubbles', 'blubiq' ),
		livechat: __( 'Speech bubble with dots', 'blubiq' ),
		headset: __( 'Headset', 'blubiq' ),
		help: __( 'Question mark', 'blubiq' ),
	};
	const firstType = state.settings.channels[ 0 ]?.type ?? 'whatsapp';
	const custom = isBuilderIcon( draft.icon );
	const stack = draft.layout === 'stack';

	return (
		<div
			className="zz-px-view"
			style={ widgetColors( draft, state.colors ) }
		>
			<Card
				title={ __( 'Button', 'blubiq' ) }
				sub={ __(
					'Default with the design system colors: it follows the site style even when you change the colors.',
					'blubiq'
				) }
			>
				<CornerPicker
					value={ draft.side }
					onChange={ ( side ) => change( { side } ) }
				/>
				<div className="zz-px-fields zz-chat-fields-3">
					{ number( 'size', __( 'Size (px)', 'blubiq' ), 40, 80 ) }
					{ number(
						'offsetX',
						__( 'Distance from the side (px)', 'blubiq' ),
						0,
						200
					) }
					{ number(
						'offsetY',
						__( 'Distance from the bottom (px)', 'blubiq' ),
						0,
						200
					) }
				</div>
				<div className="zz-px-fields">
					<ColorField
						label={ __( 'Button color', 'blubiq' ) }
						value={ draft.background }
						colors={ state.colors }
						onChange={ ( background ) => change( { background } ) }
					/>
					<ColorField
						label={ __( 'Icon color', 'blubiq' ) }
						value={ draft.color }
						colors={ state.colors }
						onChange={ ( color ) => change( { color } ) }
					/>
				</div>
				<InfoToggle
					label={ __( 'App colors', 'blubiq' ) }
					info={ __(
						"On: with an app icon (a single-channel button or “First channel icon”) the button, the channel icons and the chat windows take the app's colors, for example WhatsApp green. Off: the colors chosen above and the channels' colors apply.",
						'blubiq'
					) }
					checked={ draft.brandColors }
					onChange={ ( brandColors ) => change( { brandColors } ) }
				/>
				<InfoToggle
					label={ __( 'First channel icon', 'blubiq' ) }
					info={ __(
						'The button shows the app icon of the first channel, for example WhatsApp, and its colors if “App colors” is on.',
						'blubiq'
					) }
					checked={ draft.channelIcon }
					onChange={ ( channelIcon ) => change( { channelIcon } ) }
				/>
				{ draft.channelIcon ? (
					<p className="zz-chat-inline">
						<ChannelIcon
							icon={ state.icons[ firstType ] }
							size={ 36 }
						/>
					</p>
				) : (
					<div
						className="zz-chat-icons"
						role="radiogroup"
						aria-label={ __( 'Button icon', 'blubiq' ) }
					>
						{ SUGGESTED.map( ( icon ) => (
							<button
								key={ icon }
								type="button"
								role="radio"
								aria-checked={ draft.icon === icon }
								aria-label={ names[ icon ] }
								className="zz-chat-icons__item zz-glow"
								title={ names[ icon ] }
								onClick={ () => change( { icon } ) }
							>
								<ChannelIcon
									icon={ state.icons[ icon ] }
									size={ 36 }
								/>
							</button>
						) ) }
						<button
							type="button"
							role="radio"
							aria-checked={ custom }
							className="zz-chat-icons__item zz-chat-icons__custom zz-glow"
							onClick={ () => setPicking( true ) }
						>
							<span
								className="zz-chat-icons__own"
								aria-hidden="true"
							>
								{ custom ? (
									<BuilderIcon name={ draft.icon } />
								) : (
									<Icon name="plus" />
								) }
							</span>
							<span>{ __( 'Custom icon', 'blubiq' ) }</span>
						</button>
					</div>
				) }
				{ picking && (
					<IconPickerModal
						value={ custom ? draft.icon : '' }
						onPick={ ( icon ) => {
							change( { icon } );
							setPicking( false );
						} }
						onClose={ () => setPicking( false ) }
					/>
				) }
				<InfoToggle
					label={ __( 'Shadow', 'blubiq' ) }
					checked={ draft.shadow }
					onChange={ ( shadow ) => change( { shadow } ) }
				/>
				{ draft.shadow && (
					<div className="zz-chat-shadow">
						<ColorField
							label={ __( 'Shadow color', 'blubiq' ) }
							value={ draft.shadowColor }
							colors={ state.colors }
							onChange={ ( shadowColor ) =>
								change( { shadowColor } )
							}
						/>
						<div className="zz-px-fields zz-chat-fields-4">
							{ number(
								'shadowX',
								__( 'Horizontal (px)', 'blubiq' ),
								-40,
								40
							) }
							{ number(
								'shadowY',
								__( 'Vertical (px)', 'blubiq' ),
								-40,
								40
							) }
							{ number(
								'shadowBlur',
								__( 'Blur (px)', 'blubiq' ),
								0,
								80
							) }
							{ number(
								'shadowSpread',
								__( 'Spread (px)', 'blubiq' ),
								-20,
								40
							) }
						</div>
					</div>
				) }
			</Card>

			<Card
				title={ __( 'Channels', 'blubiq' ) }
				sub={ __( 'How the channels open from the button.', 'blubiq' ) }
			>
				<Choice
					label={ __( 'List', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ draft.layout }
					options={ [
						{
							value: 'stack',
							label: __( 'Icons only', 'blubiq' ),
						},
						{
							value: 'panel',
							label: __( 'Panel with names', 'blubiq' ),
						},
					] }
					onChange={ ( layout ) =>
						change( {
							layout: layout as WidgetSettings[ 'layout' ],
						} )
					}
				/>
				{ stack ? (
					<>
						<Choice
							label={ __( 'They open', 'blubiq' ) }
							variant="segmented"
							allowUnset={ false }
							value={ draft.direction }
							options={ [
								{
									value: 'vertical',
									label: __( 'Vertically', 'blubiq' ),
								},
								{
									value: 'horizontal',
									label: __( 'Horizontally', 'blubiq' ),
								},
							] }
							onChange={ ( direction ) =>
								change( {
									direction:
										direction as WidgetSettings[ 'direction' ],
								} )
							}
						/>
						<div className="zz-px-fields">
							<Choice
								label={ __( 'Channel names', 'blubiq' ) }
								variant="segmented"
								allowUnset={ false }
								value={ draft.labels }
								options={ [
									{
										value: 'hover',
										label: __( 'On hover', 'blubiq' ),
									},
									{
										value: 'always',
										label: __( 'Always', 'blubiq' ),
									},
								] }
								onChange={ ( labels ) =>
									change( {
										labels: labels as WidgetSettings[ 'labels' ],
									} )
								}
							/>
							{ draft.direction === 'horizontal' ? (
								<Choice
									label={ __( 'Names position', 'blubiq' ) }
									variant="segmented"
									allowUnset={ false }
									value={ draft.labelsAt }
									options={ [
										{
											value: 'above',
											label: __( 'Above', 'blubiq' ),
										},
										{
											value: 'below',
											label: __( 'Below', 'blubiq' ),
										},
									] }
									onChange={ ( labelsAt ) =>
										change( {
											labelsAt:
												labelsAt as WidgetSettings[ 'labelsAt' ],
										} )
									}
								/>
							) : (
								<p className="zz-px-muted zz-chat-note">
									{ draft.side === 'right'
										? __(
												'Vertically, names sit to the left of the icons, on the side opposite the edge.',
												'blubiq'
											)
										: __(
												'Vertically, names sit to the right of the icons, on the side opposite the edge.',
												'blubiq'
											) }
								</p>
							) }
						</div>
					</>
				) : (
					<div className="zz-px-fields">
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Title', 'blubiq' ) }
							placeholder={ __( 'Contact us', 'blubiq' ) }
							value={ draft.title }
							onChange={ ( title ) => change( { title } ) }
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Subtitle', 'blubiq' ) }
							placeholder={ __(
								'Choose how you prefer to write to us',
								'blubiq'
							) }
							value={ draft.subtitle }
							onChange={ ( subtitle ) => change( { subtitle } ) }
						/>
					</div>
				) }
				{ stack && (
					<div className="zz-px-fields">
						<ColorField
							label={ __( 'Names text color', 'blubiq' ) }
							value={ draft.labelColor }
							colors={ state.colors }
							empty={ __( 'Like the site text', 'blubiq' ) }
							onChange={ ( labelColor ) =>
								change( { labelColor } )
							}
						/>
						<ColorField
							label={ __( 'Names background', 'blubiq' ) }
							value={ draft.labelBg }
							colors={ state.colors }
							empty={ __( 'Like the site background', 'blubiq' ) }
							onChange={ ( labelBg ) => change( { labelBg } ) }
						/>
					</div>
				) }
				<div className="zz-px-fields">
					<Select
						label={ __( 'Channel effect', 'blubiq' ) }
						value={ draft.itemsEffect }
						options={ [
							{
								value: 'rise',
								label: __(
									'They rise with a bounce',
									'blubiq'
								),
							},
							{
								value: 'fade',
								label: __( 'Fade', 'blubiq' ),
							},
							{
								value: 'scale',
								label: __( 'They grow', 'blubiq' ),
							},
							{
								value: 'slide',
								label: __(
									'They slide in from the side',
									'blubiq'
								),
							},
							{
								value: 'pop',
								label: __( 'They pop', 'blubiq' ),
							},
							{
								value: 'flip',
								label: __( 'They flip', 'blubiq' ),
							},
							{
								value: 'blur',
								label: __( 'From blur', 'blubiq' ),
							},
							{ value: 'none', label: __( 'None', 'blubiq' ) },
						] }
						onChange={ ( itemsEffect ) =>
							change( { itemsEffect } )
						}
					/>
					<Select
						label={ __( 'Chat window effect', 'blubiq' ) }
						value={ draft.windowEffect }
						options={ [
							{
								value: 'rise',
								label: __(
									'They rise with a bounce',
									'blubiq'
								),
							},
							{
								value: 'fade',
								label: __( 'Fade', 'blubiq' ),
							},
							{
								value: 'scale',
								label: __( 'They grow', 'blubiq' ),
							},
							{
								value: 'slide',
								label: __(
									'They slide in from the side',
									'blubiq'
								),
							},
							{
								value: 'blur',
								label: __( 'From blur', 'blubiq' ),
							},
							{ value: 'none', label: __( 'None', 'blubiq' ) },
						] }
						onChange={ ( windowEffect ) =>
							change( { windowEffect } )
						}
					/>
				</div>
				<InfoToggle
					label={ __(
						'With a single channel the button opens it right away',
						'blubiq'
					) }
					info={ __(
						'The button takes the app icon and, with “App colors” on, its colors. Off, the channel opens from the list like the others.',
						'blubiq'
					) }
					checked={ draft.direct }
					onChange={ ( direct ) => change( { direct } ) }
				/>
				<InfoToggle
					label={ __( 'Opens on hover', 'blubiq' ) }
					info={ __(
						'Only on computers with a mouse: on mobile it always opens with a tap.',
						'blubiq'
					) }
					checked={ draft.hover }
					onChange={ ( hover ) => change( { hover } ) }
				/>
			</Card>

			<Card
				title={ __( 'Invitation and attention', 'blubiq' ) }
				sub={ __(
					'A bubble next to the button and a small movement now and then help visitors notice it. Anyone who has asked their system for less animation sees everything still.',
					'blubiq'
				) }
			>
				<div className="zz-px-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Invitation', 'blubiq' ) }
						placeholder={ __(
							'Need help? Write to us!',
							'blubiq'
						) }
						value={ draft.cta }
						onChange={ ( cta ) => change( { cta } ) }
					/>
					<Select
						label={ __( 'When it’s visible', 'blubiq' ) }
						value={ draft.ctaMode }
						options={ [
							{
								value: 'until-click',
								label: __(
									'Until the visitor opens the widget',
									'blubiq'
								),
							},
							{
								value: 'always',
								label: __(
									'Always, with the widget closed',
									'blubiq'
								),
							},
							{
								value: 'hover',
								label: __( 'On hover', 'blubiq' ),
							},
							{ value: 'never', label: __( 'Never', 'blubiq' ) },
						] }
						onChange={ ( ctaMode ) =>
							change( {
								ctaMode: ctaMode as WidgetSettings[ 'ctaMode' ],
							} )
						}
					/>
				</div>
				<Select
					label={ __( 'Effect', 'blubiq' ) }
					value={ draft.effect }
					options={ [
						{ value: 'none', label: __( 'None', 'blubiq' ) },
						{
							value: 'pulse',
							label: __( 'Pulse', 'blubiq' ),
						},
						{
							value: 'bounce',
							label: __( 'Bounce', 'blubiq' ),
						},
						{ value: 'shake', label: __( 'Shake', 'blubiq' ) },
						{
							value: 'waggle',
							label: __( 'Sway', 'blubiq' ),
						},
						{
							value: 'sheen',
							label: __( 'Shine', 'blubiq' ),
						},
						{ value: 'spin', label: __( 'Spin', 'blubiq' ) },
						{
							value: 'blink',
							label: __( 'Blink', 'blubiq' ),
						},
						{
							value: 'float',
							label: __( 'Float', 'blubiq' ),
						},
					] }
					onChange={ ( effect ) => change( { effect } ) }
				/>
				<InfoToggle
					label={ __( 'New messages indicator', 'blubiq' ) }
					info={ __(
						'A dot with a number on the button, until the visitor opens it: it encourages them to write to you.',
						'blubiq'
					) }
					checked={ draft.badgeOn }
					onChange={ ( badgeOn ) => change( { badgeOn } ) }
				/>
				{ draft.badgeOn && (
					<div className="zz-px-fields zz-chat-attention">
						<div className="zz-chat-number">
							<InfoLabel
								label={ __( 'Messages to read', 'blubiq' ) }
								info={ __(
									'The number in the dot, from 1 to 9.',
									'blubiq'
								) }
								htmlFor="zz-chat-badge"
							/>
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								id="zz-chat-badge"
								type="number"
								min={ 1 }
								max={ 9 }
								label={ __( 'Messages to read', 'blubiq' ) }
								hideLabelFromVision
								value={ String( draft.badge ) }
								onChange={ ( text ) =>
									change( { badge: whole( text, 1, 9 ) } )
								}
							/>
						</div>
						<ColorField
							label={ __( 'Indicator color', 'blubiq' ) }
							value={ draft.badgeColor }
							colors={ state.colors }
							onChange={ ( badgeColor ) =>
								change( { badgeColor } )
							}
						/>
						<ColorField
							label={ __( 'Number color', 'blubiq' ) }
							value={ draft.badgeText }
							colors={ state.colors }
							onChange={ ( badgeText ) =>
								change( { badgeText } )
							}
						/>
					</div>
				) }
			</Card>

			<SaveBar
				label={ __( 'Save the appearance', 'blubiq' ) }
				busy={ busy }
				dirty={ dirty }
				result={ result }
				onSave={ () => void save( { widget: draft } ) }
				onReset={ () => setDraft( initial ) }
			/>
		</div>
	);
}
