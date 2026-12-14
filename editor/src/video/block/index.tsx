









import apiFetch from '@wordpress/api-fetch';
import {
	CustomSelectControl,
	PanelBody,
	Placeholder,
	SearchControl,
	Spinner,
	TextControl,
	ToggleControl,
	ToolbarButton,
	ToolbarGroup,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis -- Le schede a segmenti dei temi; stabili da anni nell'editor.
	__experimentalToggleGroupControl as ToggleGroupControl,
	// eslint-disable-next-line @wordpress/no-unsafe-wp-apis
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
} from '@wordpress/components';
import { type ReactNode, type ComponentType, useEffect, useState } from 'react';
import { __, sprintf, _x } from '../../i18n';
import type { PlayerTheme } from '../player/types';
import { formatTime, parseTime } from './time';
import './block.css';

 
interface WpBlockEditor {
	useBlockProps: (
		props?: Record< string, unknown >
	) => Record< string, unknown >;
	InspectorControls: ComponentType< { children?: ReactNode } >;
	BlockControls: ComponentType< { children?: ReactNode } >;
	PanelColorSettings: ComponentType< {
		title: string;
		colorSettings: {
			value?: string;
			onChange: ( value?: string ) => void;
			label: string;
		}[];
	} >;
}

 
interface WpEditorGlobals {
	blocks?: {
		registerBlockType: (
			name: string,
			settings: Record< string, unknown >
		) => unknown;
	};
	blockEditor?: WpBlockEditor;
}

interface Attributes {
	id: number;
	theme: PlayerTheme;
	accent: string;
	autoplay: boolean;
	muted: boolean;
	loop: boolean;
	start: number;
	end: number;
	 
	skin: string;
	 
	download: boolean;
}

 
interface Skin {
	slug: string;
	name: string;
}

 
interface VideoItem {
	id: number;
	title: string;
	status: string;
	poster: string;
	duration: number;
	qualities: string[];
	 
	badges?: { label: string }[];
}

const BASE = '/bqvideo/v1/videos';

const globals = window as unknown as {
	wp?: WpEditorGlobals;
	 
	bqVideoBlock?: { libraryUrl: string; skins?: Skin[] };
};









function SkinField( {
	value,
	onChange,
}: {
	value: string;
	onChange: ( slug: string ) => void;
} ) {
	const skins = globals.bqVideoBlock?.skins ?? [];
	if ( ! skins.length && ! value ) {
		return null;
	}
	const options = [
		{ key: '', name: __( 'Base style', 'blubiq' ) },
		...skins.map( ( skin ) => ( { key: skin.slug, name: skin.name } ) ),
	];
	if ( value && ! skins.some( ( skin ) => skin.slug === value ) ) {
		options.push( {
			key: value,
			name: __( 'Style removed: the base one applies', 'blubiq' ),
		} );
	}
	return (
		<CustomSelectControl
			__next40pxDefaultSize
			label={ __( 'Player style', 'blubiq' ) }
			options={ options }
			value={ options.find( ( option ) => option.key === value ) }
			onChange={ ( { selectedItem } ) =>
				onChange( selectedItem?.key ?? '' )
			}
		/>
	);
}







function Picker( { onChoose }: { onChoose: ( id: number ) => void } ) {
	const [ search, setSearch ] = useState( '' );
	const [ items, setItems ] = useState< VideoItem[] | null >( null );
	const [ error, setError ] = useState( '' );

	useEffect( () => {
		let live = true;
		const timer = window.setTimeout( () => {
			const query = new URLSearchParams( {
				status: 'ready',
				per_page: '24',
			} );
			if ( search.trim() ) {
				query.set( 'search', search.trim() );
			}
			apiFetch< { items: VideoItem[] } >( {
				path: `${ BASE }?${ query.toString() }`,
			} )
				.then( ( response ) => {
					if ( live ) {
						setItems( response.items );
						setError( '' );
					}
				} )
				.catch( ( reason: { message?: string } ) => {
					if ( live ) {
						setError(
							reason?.message ||
								__( 'The videos did not load.', 'blubiq' )
						);
					}
				} );
		}, 300 );
		return () => {
			live = false;
			window.clearTimeout( timer );
		};
	}, [ search ] );

	const library = globals.bqVideoBlock?.libraryUrl ?? '';
	return (
		<div className="bqvideo-block-picker">
			<SearchControl
				__nextHasNoMarginBottom
				label={ __( 'Search videos', 'blubiq' ) }
				value={ search }
				onChange={ setSearch }
			/>
			{ error && <p className="bqvideo-block-picker__note">{ error }</p> }
			{ ! error && null === items && <Spinner /> }
			{ items && 0 === items.length && (
				<p className="bqvideo-block-picker__note">
					{ search
						? __( 'No ready video with this title.', 'blubiq' )
						: __(
								'There are no ready videos yet: upload them to the bqVideo library.',
								'blubiq'
							) }{ ' ' }
					{ ! search && library && (
						<a href={ library }>
							{ __( 'Open the library', 'blubiq' ) }
						</a>
					) }
				</p>
			) }
			{ items && items.length > 0 && (
				<ul className="bqvideo-block-picker__list">
					{ items.map( ( item ) => (
						<li key={ item.id }>
							<button
								type="button"
								className="bqvideo-block-picker__item"
								onClick={ () => onChoose( item.id ) }
							>
								<span className="bqvideo-block-picker__cover">
									{ item.poster && (
										<img src={ item.poster } alt="" />
									) }
									{ item.badges?.[ 0 ] && (
										<span className="bqvideo-block-picker__badge">
											{ item.badges[ 0 ].label }
										</span>
									) }
								</span>
								<span className="bqvideo-block-picker__title">
									{ item.title ||
										__( 'Untitled video', 'blubiq' ) }
								</span>
								{ item.duration > 0 && (
									<span className="bqvideo-block-picker__meta">
										{ formatTime( item.duration ) }
									</span>
								) }
							</button>
						</li>
					) ) }
				</ul>
			) }
		</div>
	);
}







function Preview( { video }: { video: VideoItem } ) {
	return (
		<div className="bqvideo-block-preview">
			{ video.poster ? (
				<img
					className="bqvideo-block-preview__poster"
					src={ video.poster }
					alt=""
				/>
			) : (
				<span className="bqvideo-block-preview__poster" />
			) }
			<span className="bqvideo-block-preview__play" aria-hidden="true">
				<svg viewBox="0 0 24 24" width="28" height="28">
					<path d="M8 5.5v13l11-6.5z" fill="currentColor" />
				</svg>
			</span>
			<span className="bqvideo-block-preview__caption">
				<strong>{ video.title }</strong>
				{ video.duration > 0 && (
					<span>{ formatTime( video.duration ) }</span>
				) }
				{ video.qualities[ 0 ] && (
					<span>{ video.qualities[ 0 ] }</span>
				) }
			</span>
		</div>
	);
}









function TimeField( {
	label,
	value,
	onChange,
}: {
	label: string;
	value: number;
	onChange: ( seconds: number ) => void;
} ) {
	const [ text, setText ] = useState( value > 0 ? formatTime( value ) : '' );
	return (
		<TextControl
			__nextHasNoMarginBottom
			__next40pxDefaultSize
			label={ label }
			value={ text }
			placeholder="0:00"
			help={ __( 'Minutes and seconds, e.g. 1:30.', 'blubiq' ) }
			onChange={ setText }
			onBlur={ () => {
				const seconds = parseTime( text );
				onChange( seconds );
				setText( seconds > 0 ? formatTime( seconds ) : '' );
			} }
		/>
	);
}








function Edit( {
	attributes,
	setAttributes,
}: {
	attributes: Attributes;
	setAttributes: ( next: Partial< Attributes > ) => void;
} ) {
	const editor = globals.wp?.blockEditor as WpBlockEditor;
	const { useBlockProps, InspectorControls, BlockControls } = editor;
	const { PanelColorSettings } = editor;
	const blockProps = useBlockProps();
	const [ video, setVideo ] = useState< VideoItem | null >( null );
	const [ missing, setMissing ] = useState( '' );

	useEffect( () => {
		setVideo( null );
		setMissing( '' );
		if ( ! attributes.id ) {
			return;
		}
		let live = true;
		apiFetch< VideoItem >( { path: `${ BASE }/${ attributes.id }` } )
			.then( ( item ) => {
				if ( live ) {
					setVideo( item );
				}
			} )
			.catch( ( reason: { message?: string } ) => {
				if ( live ) {
					setMissing(
						reason?.message ||
							__( 'The video did not load.', 'blubiq' )
					);
				}
			} );
		return () => {
			live = false;
		};
	}, [ attributes.id ] );

	if ( ! attributes.id ) {
		return (
			<div { ...blockProps }>
				<Placeholder
					icon="video-alt3"
					label={ __( 'bqVideo video', 'blubiq' ) }
					instructions={ __(
						'Choose a ready video from the library.',
						'blubiq'
					) }
				>
					<Picker onChoose={ ( id ) => setAttributes( { id } ) } />
				</Placeholder>
			</div>
		);
	}

	let body: ReactNode = <Spinner />;
	if ( missing ) {
		body = <p className="bqvideo-block-picker__note">{ missing }</p>;
	} else if ( video && 'ready' !== video.status ) {
		body = (
			<p className="bqvideo-block-picker__note">
				{ sprintf(
					/* translators: %s: Video title. */
					__(
						'“%s” is still being prepared: it shows up on the site when it is ready.',
						'blubiq'
					),
					video.title
				) }
			</p>
		);
	} else if ( video ) {
		body = <Preview video={ video } />;
	}

	return (
		<>
			<BlockControls>
				<ToolbarGroup>
					<ToolbarButton onClick={ () => setAttributes( { id: 0 } ) }>
						{ __( 'Change video', 'blubiq' ) }
					</ToolbarButton>
				</ToolbarGroup>
			</BlockControls>
			<InspectorControls>
				<PanelBody title={ __( 'Appearance', 'blubiq' ) }>
					<ToggleGroupControl
						__nextHasNoMarginBottom
						__next40pxDefaultSize
						isBlock
						label={ __( 'Color theme', 'blubiq' ) }
						value={ attributes.theme }
						onChange={ ( theme ) =>
							setAttributes( {
								theme: ( theme as PlayerTheme ) || 'scuro',
							} )
						}
					>
						<ToggleGroupControlOption
							value="scuro"
							label={ __( 'Dark', 'blubiq' ) }
						/>
						<ToggleGroupControlOption
							value="chiaro"
							label={ __( 'Light', 'blubiq' ) }
						/>
						<ToggleGroupControlOption
							value="colore"
							label={ __( 'Color', 'blubiq' ) }
						/>
					</ToggleGroupControl>
					<SkinField
						value={ attributes.skin ?? '' }
						onChange={ ( skin ) => setAttributes( { skin } ) }
					/>
				</PanelBody>
				{ 'colore' === attributes.theme && (
					<PanelColorSettings
						title={ __( 'Player color', 'blubiq' ) }
						colorSettings={ [
							{
								value: attributes.accent || undefined,
								onChange: ( accent ) =>
									setAttributes( { accent: accent ?? '' } ),
								label: __(
									'Bar, sliders and active items',
									'blubiq'
								),
							},
						] }
					/>
				) }
				<PanelBody title={ __( 'Playback', 'blubiq' ) }>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ _x(
							'Autoplay',
							'index, starts alone',
							'blubiq'
						) }
						help={ __(
							'Without sound: browsers only allow it this way.',
							'blubiq'
						) }
						checked={ attributes.autoplay }
						onChange={ ( autoplay ) =>
							setAttributes( { autoplay } )
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Without sound', 'blubiq' ) }
						checked={ attributes.muted || attributes.autoplay }
						disabled={ attributes.autoplay }
						onChange={ ( muted ) => setAttributes( { muted } ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Redo', 'blubiq' ) }
						checked={ attributes.loop }
						onChange={ ( loop ) => setAttributes( { loop } ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Download button', 'blubiq' ) }
						help={ __(
							'Applies if “Allow download” is on in the video Details, in bqVideo.',
							'blubiq'
						) }
						checked={ attributes.download }
						onChange={ ( download ) =>
							setAttributes( { download } )
						}
					/>
					<TimeField
						label={ __( 'Start at', 'blubiq' ) }
						value={ attributes.start }
						onChange={ ( start ) => setAttributes( { start } ) }
					/>
					<TimeField
						label={ __( 'Stop at', 'blubiq' ) }
						value={ attributes.end }
						onChange={ ( end ) => setAttributes( { end } ) }
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>{ body }</div>
		</>
	);
}

if ( globals.wp?.blocks && globals.wp?.blockEditor ) {
	globals.wp.blocks.registerBlockType( 'bqvideo/video', {
		edit: Edit,
		
		save: () => null,
	} );
}
