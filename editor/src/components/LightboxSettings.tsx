








import { Notice } from '../ui/Notice';
import { RangeControl } from '../ui/RangeControl';
import { __, _x } from '../i18n';
import { ColorControl } from '../inspector/ColorControl';
import { Details } from '../ui/Collapse';
import { InfoToggle } from '../ui/InfoTip';
import { Select } from '../ui/Select';
import { Guide } from './EffectsSettings';
import { GroupGuide } from './GroupGuide';
import { useEffectsSettings } from './useEffectsSettings';

export interface Lightbox {
	enabled: boolean;
	images: 'links' | 'all';
	group: boolean;
	counter: boolean;
	fullscreen: boolean;
	zoom: boolean;
	download: boolean;
	caption: 'none' | 'alt' | 'caption' | 'auto';
	animation: 'zoom' | 'fade' | 'slide' | 'none';
	background: string;
	opacity: number;
	ui: string;
	uiHover: string;
	text: string;
	iconSize: number;
}









export function SettingsGroup( {
	title,
	open,
	children,
}: {
	title: string;
	open: boolean;
	children: React.ReactNode;
} ) {
	return (
		<Details
			className="zz-style__group"
			summaryClassName="zz-style__title"
			summary={ title }
			aside={ <GroupGuide title={ title } /> }
			defaultOpen={ open }
		>
			<div className="zz-style__fields zz-stagger">{ children }</div>
		</Details>
	);
}

 
export function LightboxSettings( {
	value,
	onChange,
}: {
	 
	value: Partial< Lightbox > | undefined;
	 
	onChange: ( next: Lightbox ) => void;
} ) {
	const [ base, loadError ] = useEffectsSettings();
	if ( loadError ) {
		return (
			<Notice status="error" isDismissible={ false }>
				{ loadError }
			</Notice>
		);
	}
	if ( ! base ) {
		return null;
	}
	const box = {
		...base.lightbox,
		...( value ?? {} ),
	} as unknown as Lightbox;
	const set = ( patch: Partial< Lightbox > ) =>
		onChange( { ...box, ...patch } );
	return (
		<div className="zz-effects-settings zz-site-effects">
			<InfoToggle
				label={ __( 'Lightbox on the site', 'blubiq' ) }
				extra={
					<Guide
						title={ __( 'What the lightbox is', 'blubiq' ) }
						lines={ [
							__(
								'The lightbox is the window that opens over the page when you click an image: it shows it large, on a dark background, without leaving the page. It closes with the X, with Esc or by clicking the background.',
								'blubiq'
							),
							__(
								'It’s useful for photos, galleries, portfolios and product pages: the visitor sees the details and browses the other images with the arrows (or with a finger on mobile), without opening another page with just the file.',
								'blubiq'
							),
							__(
								'It works on its own with links that lead to an image file (for example an image with the link “to the file” or WordPress galleries) and, if you choose, with all the Image widget’s images that have no link. To exclude an image, add the attribute data-zz-lightbox="off" to its element.',
								'blubiq'
							),
							__(
								'It shows on the site and in the preview, not in the editor canvas.',
								'blubiq'
							),
						] }
					/>
				}
				checked={ box.enabled }
				onChange={ ( enabled ) => set( { enabled } ) }
			/>
			<div className="zz-style">
				<SettingsGroup title={ __( 'Which images', 'blubiq' ) } open>
					<Select
						label={ __( 'Opens with', 'blubiq' ) }
						value={ box.images }
						options={ [
							{
								value: 'links',
								label: __( 'Links to images', 'blubiq' ),
							},
							{
								value: 'all',
								label: __(
									'Also images without a link',
									'blubiq'
								),
							},
						] }
						onChange={ ( images ) =>
							set( { images: images as Lightbox[ 'images' ] } )
						}
					/>
					<InfoToggle
						label={ __( 'Browse the other images', 'blubiq' ) }
						info={ __(
							'With the arrows you move to the other images of the same gallery or, outside galleries, to those on the page. Off: one image at a time.',
							'blubiq'
						) }
						checked={ box.group }
						onChange={ ( group ) => set( { group } ) }
					/>
				</SettingsGroup>
				<SettingsGroup
					title={ __( 'Buttons and caption', 'blubiq' ) }
					open={ false }
				>
					<InfoToggle
						label={ __( 'Counter', 'blubiq' ) }
						info={ __(
							'At the top left, which image you’re looking at, for example “3 of 8”.',
							'blubiq'
						) }
						checked={ box.counter }
						onChange={ ( counter ) => set( { counter } ) }
					/>
					<InfoToggle
						label={ __( 'Zoom', 'blubiq' ) }
						info={ __(
							'The magnifier (or a click on the image) enlarges it twice; by moving the mouse you look at the details.',
							'blubiq'
						) }
						checked={ box.zoom }
						onChange={ ( zoom ) => set( { zoom } ) }
					/>
					<InfoToggle
						label={ __( 'Full screen', 'blubiq' ) }
						info={ __(
							'A button takes the lightbox to full screen, without the browser bars.',
							'blubiq'
						) }
						checked={ box.fullscreen }
						onChange={ ( fullscreen ) => set( { fullscreen } ) }
					/>
					<InfoToggle
						label={ __( 'Download', 'blubiq' ) }
						info={ __(
							'A button to download the image. Leave it off if you don’t want to make copying photos easier.',
							'blubiq'
						) }
						checked={ box.download }
						onChange={ ( download ) => set( { download } ) }
					/>
					<Select
						label={ __( 'Caption', 'blubiq' ) }
						value={ box.caption }
						options={ [
							{
								value: 'auto',
								label: __(
									'The caption, otherwise the alt text',
									'blubiq'
								),
							},
							{
								value: 'caption',
								label: __( 'Caption only', 'blubiq' ),
							},
							{
								value: 'alt',
								label: __( 'Alt text only', 'blubiq' ),
							},
							{
								value: 'none',
								label: _x( 'None', 'feminine', 'blubiq' ),
							},
						] }
						onChange={ ( caption ) =>
							set( { caption: caption as Lightbox[ 'caption' ] } )
						}
					/>
					<Select
						label={ __( 'Opening', 'blubiq' ) }
						value={ box.animation }
						options={ [
							{
								value: 'zoom',
								label: __( 'Scales up', 'blubiq' ),
							},
							{
								value: 'fade',
								label: __( 'Fade', 'blubiq' ),
							},
							{
								value: 'slide',
								label: __( 'Rises from the bottom', 'blubiq' ),
							},
							{
								value: 'none',
								label: __( 'No animation', 'blubiq' ),
							},
						] }
						onChange={ ( animation ) =>
							set( {
								animation: animation as Lightbox[ 'animation' ],
							} )
						}
					/>
				</SettingsGroup>
				<SettingsGroup
					title={ __( 'Lightbox colors', 'blubiq' ) }
					open={ false }
				>
					<ColorControl
						label={ _x(
							'Background',
							'lightbox or booking style, bottom',
							'blubiq'
						) }
						value={ box.background }
						free
						required
						onChange={ ( background ) =>
							set( { background: background ?? 'text' } )
						}
					/>
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Background opacity (%)', 'blubiq' ) }
						min={ 50 }
						max={ 100 }
						value={ box.opacity }
						onChange={ ( opacity ) =>
							set( { opacity: opacity ?? 92 } )
						}
					/>
					<ColorControl
						label={ __( 'Buttons', 'blubiq' ) }
						value={ box.ui }
						free
						required
						onChange={ ( ui ) => set( { ui: ui ?? 'background' } ) }
					/>
					<ColorControl
						label={ __( 'Buttons on mouse over', 'blubiq' ) }
						value={ box.uiHover }
						free
						required
						onChange={ ( uiHover ) =>
							set( { uiHover: uiHover ?? 'accent' } )
						}
					/>
					<ColorControl
						label={ __( 'Text', 'blubiq' ) }
						help={ __( 'The counter and the caption.', 'blubiq' ) }
						value={ box.text }
						free
						required
						onChange={ ( text ) =>
							set( { text: text ?? 'background' } )
						}
					/>
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Icon size (px)', 'blubiq' ) }
						min={ 16 }
						max={ 48 }
						value={ box.iconSize }
						onChange={ ( iconSize ) =>
							set( { iconSize: iconSize ?? 24 } )
						}
					/>
				</SettingsGroup>
			</div>
		</div>
	);
}
