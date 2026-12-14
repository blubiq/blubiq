



import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { ToggleControl } from '../ui/Switch';
import { __, sprintf, _x } from '../i18n';
import { Choice } from '../ui/controls';
import { FieldLabel } from '../ui/InfoTip';
import { Select } from '../ui/Select';
import { Tooltip } from '../ui/Tooltip';
import { DebouncedText } from './DebouncedText';
import { Field, type FieldProps } from './Field';
import { Icon } from '../ui/Icon';
import { chooseMedia, chooseMediaList, mediaUrl } from './media';
import { colorValue, schemeOf } from '../design/colorChoices';
import { colorCss } from '../canvas/instantStyle';
import { pathTo } from '../document/tree';
import { useEditorStore } from '../store';
import { editorConfig } from '../config';

export interface Gradient {
	type?: 'linear' | 'radial';
	angle?: number;
	position?: string;
	stops: { color: string; at?: number }[];
}

 
export const DEFAULT_GRADIENT: Gradient = {
	type: 'linear',
	angle: 180,
	stops: [
		{ color: 'primary', at: 0 },
		{ color: 'accent', at: 100 },
	],
};

 
export function withGradient(
	gradient: Gradient,
	change: Partial< Gradient >
): Gradient {
	const next: Gradient = { ...gradient, ...change };
	if ( next.type === 'radial' ) {
		delete next.angle;
	} else {
		delete next.position;
	}
	return next;
}

const POSITIONS: [ string, string ][] = [
	[ 'center', __( 'Center', 'blubiq' ) ],
	[ 'top', __( 'At the top', 'blubiq' ) ],
	[ 'bottom', __( 'At the bottom', 'blubiq' ) ],
	[ 'left', __( 'Left', 'blubiq' ) ],
	[ 'right', __( 'Right', 'blubiq' ) ],
	[ 'top left', __( 'Top left', 'blubiq' ) ],
	[ 'top right', __( 'Top right', 'blubiq' ) ],
	[ 'bottom left', __( 'Bottom left', 'blubiq' ) ],
	[ 'bottom right', __( 'Bottom right', 'blubiq' ) ],
];

 
export function gradientCss(
	gradient: Gradient,
	color: ( token: string ) => string
): string {
	const head =
		gradient.type === 'radial'
			? `radial-gradient(circle at ${ gradient.position ?? 'center' }`
			: `linear-gradient(${ gradient.angle ?? 180 }deg`;
	const stops = gradient.stops.map(
		( stop ) =>
			`${ color( stop.color ) }${
				stop.at === undefined ? '' : ` ${ stop.at }%`
			}`
	);
	return `${ head }, ${ stops.join( ', ' ) })`;
}






function CompactRange( {
	label,
	value,
	min,
	max,
	unit,
	onLive,
	onCommit,
}: {
	label: string;
	value: number;
	min: number;
	max: number;
	unit: string;
	onLive: ( value: number ) => void;
	onCommit: ( value: number ) => void;
} ) {
	const [ local, setLocal ] = useState( value );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	useEffect( () => setLocal( value ), [ value ] );
	useEffect( () => () => clearTimeout( timer.current ), [] );
	const clamp = ( n: number ) => Math.min( max, Math.max( min, n ) );
	return (
		<div className="zz-gradient__range">
			<span className="zz-gradient__range-label">{ label }</span>
			<input
				type="range"
				min={ min }
				max={ max }
				step={ 1 }
				value={ local }
				onChange={ ( event ) => {
					const next = Number( event.target.value );
					setLocal( next );
					onLive( next );
				} }
				onPointerUp={ () => onCommit( local ) }
				onKeyUp={ () => onCommit( local ) }
			/>
			<span className="zz-gradient__range-number">
				<input
					type="number"
					min={ min }
					max={ max }
					value={ local }
					aria-label={ label }
					onChange={ ( event ) => {
						if ( event.target.value === '' ) {
							return;
						}
						const next = clamp( Number( event.target.value ) );
						setLocal( next );
						onLive( next );
						clearTimeout( timer.current );
						timer.current = setTimeout(
							() => onCommit( next ),
							400
						);
					} }
				/>
				{ unit }
			</span>
		</div>
	);
}







export function GradientField( {
	name,
	def,
	value,
	onChange,
	onPreview,
}: FieldProps ) {
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens );
	const scheme = useEditorStore( ( s ) =>
		schemeOf( pathTo( s.document?.root, s.selectedId ) )
	);
	const gradient =
		value &&
		typeof value === 'object' &&
		Array.isArray( ( value as Gradient ).stops )
			? ( value as Gradient )
			: null;
	if ( ! gradient ) {
		return (
			<div className="zz-field">
				<span className="zz-field__label">{ def.label }</span>
				<Button
					variant="secondary"
					onClick={ () => onChange( DEFAULT_GRADIENT ) }
				>
					{ __( 'Add a gradient', 'blubiq' ) }
				</Button>
			</div>
		);
	}
	const set = ( change: Partial< Gradient > ) =>
		onChange( withGradient( gradient, change ) );
	
	const swatch = ( token: string ) =>
		colorValue(
			{ colors: tokens?.colors ?? {}, schemes: tokens?.schemes },
			scheme,
			token
		);
	const live = ( change: Partial< Gradient > ) =>
		onPreview?.(
			gradientCss(
				withGradient( gradient, change ),
				( token ) => colorCss( token ) ?? token
			)
		);
	const stopsWith = (
		index: number,
		change: Partial< Gradient[ 'stops' ][ number ] >
	) =>
		gradient.stops.map( ( stop, i ) =>
			i === index ? { ...stop, ...change } : stop
		);
	return (
		<div className="zz-field zz-gradient">
			<div className="zz-gradient__head">
				<span className="zz-field__label">{ def.label }</span>
				<Choice
					label={ __( 'Shape', 'blubiq' ) }
					hideLabel
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'linear',
							label: __( 'Linear', 'blubiq' ),
						},
						{
							value: 'radial',
							label: __( 'Radial', 'blubiq' ),
						},
					] }
					value={ gradient.type ?? 'linear' }
					onChange={ ( next ) =>
						set( { type: next as Gradient[ 'type' ] } )
					}
				/>
			</div>
			<div
				className="zz-gradient__preview"
				style={ { background: gradientCss( gradient, swatch ) } }
				aria-hidden="true"
			/>
			{ gradient.stops.slice( 0, 2 ).map( ( stop, index ) => (
				<div className="zz-gradient__stop" key={ index }>
					<Field
						name={ `${ name }.stops.${ index }` }
						def={ {
							type: 'color',
							label:
								index === 0
									? __( 'First color', 'blubiq' )
									: __( 'Second color', 'blubiq' ),
							required: true,
						} }
						free="color"
						value={ stop.color }
						onChange={ ( next ) =>
							typeof next === 'string' &&
							set( {
								stops: stopsWith( index, { color: next } ),
							} )
						}
						onPreview={ ( css ) =>
							css &&
							live( {
								stops: stopsWith( index, { color: css } ),
							} )
						}
					/>
					<CompactRange
						label={ __( 'Position', 'blubiq' ) }
						value={ stop.at ?? ( index === 0 ? 0 : 100 ) }
						min={ 0 }
						max={ 100 }
						unit="%"
						onLive={ ( at ) =>
							live( { stops: stopsWith( index, { at } ) } )
						}
						onCommit={ ( at ) =>
							at !== stop.at &&
							set( { stops: stopsWith( index, { at } ) } )
						}
					/>
				</div>
			) ) }
			{ gradient.type === 'radial' ? (
				<Select
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ _x( 'Center', 'noun, grid position', 'blubiq' ) }
					value={ gradient.position ?? 'center' }
					options={ POSITIONS.map( ( [ key, label ] ) => ( {
						value: key,
						label,
					} ) ) }
					onChange={ ( next ) => set( { position: next } ) }
				/>
			) : (
				<CompactRange
					label={ __( 'Corner', 'blubiq' ) }
					value={ gradient.angle ?? 180 }
					min={ 0 }
					max={ 360 }
					unit="°"
					onLive={ ( angle ) => live( { angle } ) }
					onCommit={ ( angle ) =>
						angle !== ( gradient.angle ?? 180 ) && set( { angle } )
					}
				/>
			) }
			<Button
				variant="link"
				isDestructive
				onClick={ () => onChange( undefined ) }
			>
				{ __( 'Remove the gradient', 'blubiq' ) }
			</Button>
		</div>
	);
}

interface BackgroundVideo {
	id?: number;
	url?: string;
	mobile?: boolean;
	 
	start?: number;
	end?: number;
	once?: boolean;
	privacy?: boolean;
}

 
export function BackgroundVideoField( { def, value, onChange }: FieldProps ) {
	const video = (
		value && typeof value === 'object' ? value : {}
	) as BackgroundVideo;
	const has = video.id !== undefined || !! video.url;
	const set = ( change: Partial< BackgroundVideo > ) => {
		const next: BackgroundVideo = { ...video, ...change };
		for ( const key of Object.keys(
			next
		) as ( keyof BackgroundVideo )[] ) {
			
			if (
				next[ key ] === undefined ||
				next[ key ] === '' ||
				( next[ key ] === false && key !== 'privacy' )
			) {
				delete next[ key ];
			}
		}
		onChange( next.id !== undefined || next.url ? next : undefined );
	};
	const pick = async () => {
		const media = await chooseMedia(
			__( 'Choose the background video', 'blubiq' ),
			'video'
		);
		if ( media ) {
			set( { id: media.id, url: undefined } );
		}
	};
	return (
		<div className="zz-field zz-bg-video">
			{   }
			<FieldLabel
				label={ def.label }
				info={ __(
					'The video starts muted and restarts from the beginning (or from the chosen start). YouTube, Vimeo, Dailymotion, VideoPress or an .mp4/.webm file, even on S3. People who turned on “Reduce motion” in their phone or computer accessibility settings (iPhone, Android, Windows, Mac) see the cover image.',
					'blubiq'
				) }
			/>
			{ video.id !== undefined ? (
				<p className="zz-field__help">
					{ sprintf(
						/* translators: %d: Video ID in the media library. */
						__( 'Video from the media library (ID %d).', 'blubiq' ),
						video.id
					) }
				</p>
			) : (
				<DebouncedText
					label={ __( 'Video address', 'blubiq' ) }
					help={ __(
						'YouTube, Vimeo, Dailymotion, VideoPress or an .mp4 or .webm file (even on S3).',
						'blubiq'
					) }
					placeholder="https://www.youtube.com/watch?v=…"
					value={ video.url ?? '' }
					validate={ ( next ) =>
						next === '' || /^https?:\/\//i.test( next )
							? null
							: __(
									'Write an address that starts with https://',
									'blubiq'
								)
					}
					onChange={ ( next ) => set( { url: next || undefined } ) }
				/>
			) }
			<div className="zz-bg-video__actions">
				<Button variant="secondary" onClick={ () => void pick() }>
					{ _x(
						'Choose from the media library',
						'background fields, loanword',
						'blubiq'
					) }
				</Button>
				{ has && (
					<Button
						variant="link"
						isDestructive
						onClick={ () => onChange( undefined ) }
					>
						{ _x(
							'Remove the video',
							'background and field, remove',
							'blubiq'
						) }
					</Button>
				) }
			</div>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'On phones too', 'blubiq' ) }
				help={ __(
					'On phones the cover image usually shows: less data to download.',
					'blubiq'
				) }
				checked={ !! video.mobile }
				disabled={ ! has }
				onChange={ ( mobile ) => set( { mobile } ) }
			/>
			{   }
			{ has && (
				<>
					<Field
						name="background.video.start"
						def={ {
							type: 'duration',
							label: __( 'Start', 'blubiq' ),
							help: __(
								'Where it starts: seconds (45), minutes and seconds (1:30) or hours, minutes and seconds.',
								'blubiq'
							),
						} }
						value={ video.start }
						onChange={ ( start ) =>
							set( { start: start as number | undefined } )
						}
					/>
					<Field
						name="background.video.end"
						def={ {
							type: 'duration',
							label: __( 'Finish', 'blubiq' ),
							help: __(
								'Where it restarts (or stops, with “Only once”). Empty: to the end.',
								'blubiq'
							),
						} }
						value={ video.end }
						onChange={ ( end ) =>
							set( { end: end as number | undefined } )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Only once', 'blubiq' ) }
						help={ __(
							'The video doesn’t restart: it stays frozen on the last frame.',
							'blubiq'
						) }
						checked={ !! video.once }
						onChange={ ( once ) => set( { once } ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Privacy mode', 'blubiq' ) }
						help={ __(
							'YouTube from youtube-nocookie.com and Vimeo without tracking: no cookies for people viewing the page.',
							'blubiq'
						) }
						checked={ video.privacy !== false }
						onChange={ ( privacy ) =>
							set( { privacy: privacy ? undefined : false } )
						}
					/>
				</>
			) }
		</div>
	);
}

 
export function ShapeField( { def, value, onChange }: FieldProps ) {
	const shapes = editorConfig()?.shapes ?? [];
	return (
		<div className="zz-field zz-shapes">
			<span className="zz-field__label">{ def.label }</span>
			<div
				className="zz-shapes__grid"
				role="radiogroup"
				aria-label={ def.label }
			>
				<button
					type="button"
					role="radio"
					aria-checked={ value === undefined }
					className={ `zz-shapes__item${
						value === undefined ? ' is-selected' : ''
					}` }
					onClick={ () => onChange( undefined ) }
				>
					<span className="zz-shapes__none">
						{ _x( 'None', 'feminine', 'blubiq' ) }
					</span>
				</button>
				{ shapes.map( ( shape ) => (
					<Tooltip key={ shape.name } text={ shape.label } contents>
						<button
							type="button"
							role="radio"
							aria-checked={ value === shape.name }
							aria-label={ shape.label }
							className={ `zz-shapes__item${
								value === shape.name ? ' is-selected' : ''
							}` }
							onClick={ () => onChange( shape.name ) }
						>
							<span
								className="zz-shapes__svg"
								
								dangerouslySetInnerHTML={ {
									__html: shape.svg,
								} }
							/>
						</button>
					</Tooltip>
				) ) }
			</div>
		</div>
	);
}






export function GalleryField( { def, value, onChange }: FieldProps ) {
	const images = Array.isArray( value )
		? ( value as { id?: number; url?: string }[] )
		: [];
	const [ urls, setUrls ] = useState< Record< number, string > >( {} );
	const ids = images.map( ( image ) => image.id ?? 0 ).join( ',' );
	useEffect( () => {
		let active = true;
		for ( const image of images ) {
			if ( image.id && ! urls[ image.id ] ) {
				const id = image.id;
				void mediaUrl( id ).then(
					( url ) =>
						active &&
						url &&
						setUrls( ( prev ) => ( { ...prev, [ id ]: url } ) )
				);
			}
		}
		return () => {
			active = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Solo quando cambiano le immagini.
	}, [ ids ] );
	const add = async () => {
		const picked = await chooseMediaList(
			sprintf(
				/* translators: %s: Field name. */
				__( 'Choose: %s', 'blubiq' ),
				def.label
			)
		);
		if ( ! picked?.length ) {
			return;
		}
		setUrls( ( prev ) => ( {
			...prev,
			...Object.fromEntries( picked.map( ( p ) => [ p.id, p.url ] ) ),
		} ) );
		onChange(
			[ ...images, ...picked.map( ( p ) => ( { id: p.id } ) ) ].slice(
				0,
				12
			)
		);
	};
	return (
		<div className="zz-field zz-gallery">
			<span className="zz-field__label">{ def.label }</span>
			{ images.length > 0 && (
				<ul className="zz-gallery__list">
					{ images.map( ( image, index ) => {
						const src =
							( image.id && urls[ image.id ] ) || image.url || '';
						return (
							<li key={ `${ image.id ?? image.url }-${ index }` }>
								{ src ? <img src={ src } alt="" /> : <span /> }
								<Tooltip text={ __( 'Remove', 'blubiq' ) }>
									<button
										type="button"
										className="zz-gallery__remove"
										aria-label={ sprintf(
											/* translators: %d: Image number. */
											__( 'Remove image %d', 'blubiq' ),
											index + 1
										) }
										onClick={ () => {
											const next = images.filter(
												( _, i ) => i !== index
											);
											onChange(
												next.length ? next : undefined
											);
										} }
									>
										<Icon name="x" size={ 12 } />
									</button>
								</Tooltip>
							</li>
						);
					} ) }
				</ul>
			) }
			<Button
				variant="secondary"
				icon={ <Icon name="plus" size={ 16 } /> }
				disabled={ images.length >= 12 }
				onClick={ add }
			>
				{ images.length
					? __( 'Add images', 'blubiq' )
					: __( 'Choose the images', 'blubiq' ) }
			</Button>
		</div>
	);
}
