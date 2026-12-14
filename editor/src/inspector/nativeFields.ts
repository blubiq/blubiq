




import { __, _x } from '../i18n';
import type { PropDef } from '../api/types';
import { SECTION_KINDS, sectionKindLabel } from '../seo/labels';
import { textStyleName } from '../design/textStyles';
import { bqvideoConfig } from './bqvideo';

const options = ( values: ( string | number )[], labels?: string[] ) =>
	values.map( ( value, i ) => ( {
		value,
		label: labels?.[ i ] ?? String( value ),
	} ) );

const ratio = (): PropDef => ( {
	type: 'select',
	label: __( 'Aspect ratio', 'blubiq' ),
	level: 'layout',
	default: 'auto',
	options: options(
		[
			'auto',
			'1/1',
			'4/3',
			'3/2',
			'16/9',
			'21/9',
			'3/4',
			'2/3',
			'9/16',
			'custom',
		],
		[
			_x( 'Original', 'masculine plural, native fields', 'blubiq' ),
			'1:1',
			'4:3',
			'3:2',
			'16:9',
			'21:9',
			'3:4',
			'2:3',
			'9:16',
			_x( 'Custom', 'feminine plural', 'blubiq' ),
		]
	),
} );






const ratioFields = (
	props?: Record< string, unknown >
): Record< string, PropDef > => ( {
	aspectRatio: ratio(),
	...( props?.aspectRatio === 'custom'
		? {
				customRatio: {
					type: 'text',
					label: __( 'Custom aspect ratio', 'blubiq' ),
					help: __(
						'Width and height separated by / or :, for example 5/4 or 2.35:1.',
						'blubiq'
					),
					level: 'layout',
					default: '5/4',
				},
			}
		: {} ),
} );





function headerFields(
	schemes: string[],
	shadows: string[],
	props: Record< string, unknown > = {}
): Record< string, PropDef > {
	return {
		sticky: {
			type: 'toggle',
			label: __( 'Stays at the top while scrolling', 'blubiq' ),
			level: 'layout',
		},
		overlay: {
			type: 'toggle',
			label: __( 'Transparent over the next section', 'blubiq' ),
			help: __(
				'For a hero with an image: the header becomes solid as soon as you scroll. The hero must be the first thing on the page (“Full width” template or global header).',
				'blubiq'
			),
			level: 'layout',
		},
		hideOnScroll: {
			type: 'toggle',
			label: __( 'Hides when scrolling down', 'blubiq' ),
			help: __(
				'Reappears as soon as you scroll up. With “Stays at the top”.',
				'blubiq'
			),
			level: 'layout',
		},
		scrolledScheme: {
			type: 'select',
			label: __( 'Colors after scrolling', 'blubiq' ),
			level: 'layout',
			options: [
				{ value: '', label: __( 'Equal', 'blubiq' ) },
				{ value: 'base', label: __( 'Base', 'blubiq' ) },
				...options( schemes ),
			],
		},
		
		scrolledShadow: {
			type: 'shadow',
			label: __( 'Shadow after scrolling', 'blubiq' ),
			level: 'layout',
			options: options( shadows ),
		},
		scrolledCompact: {
			type: 'toggle',
			label: __( 'Shorter after scrolling', 'blubiq' ),
			level: 'layout',
		},
		
		...( props.scrolledCompact
			? {
					scrolledPadding: {
						type: 'space',
						label: __(
							'Space above and below after scrolling',
							'blubiq'
						),
						help: __(
							"Empty: the site's smallest (2xs).",
							'blubiq'
						),
						level: 'layout',
					},
				}
			: {} ),
	};
}







const grouped = (
	group: string,
	fields: Record< string, PropDef >
): Record< string, PropDef > =>
	Object.fromEntries(
		Object.entries( fields ).map( ( [ key, def ] ) => [
			key,
			{ ...def, group },
		] )
	);





export function nativeFields(
	type: string,
	presets: string[],
	schemes: string[],
	props: Record< string, unknown > = {},
	shadows: string[] = []
): Record< string, PropDef > {
	const preset: PropDef = {
		type: 'select',
		label: __( 'Text style', 'blubiq' ),
		level: 'layout',
		guide: 'textStyle',
		options: [
			{ value: '', label: __( 'Default', 'blubiq' ) },
			
			...options( presets, presets.map( textStyleName ) ),
		],
	};
	const link: PropDef = {
		type: 'link',
		label: __( 'Link', 'blubiq' ),
	};
	
	const linkGroup = __( 'Links and popups', 'blubiq' );
	const groupedLink: PropDef = { ...link, group: linkGroup };

	switch ( type ) {
		case 'section':
			return {
				scheme: {
					type: 'select',
					label: __( 'Color scheme', 'blubiq' ),
					level: 'layout',
					options: [
						{ value: '', label: __( 'Base', 'blubiq' ) },
						...options( schemes ),
					],
				},
				
				
				...grouped( __( 'Anchor and scrolling', 'blubiq' ), {
					anchor: {
						type: 'text',
						label: __( 'Anchor (for # links)', 'blubiq' ),
						help: __(
							'The name after # in links that lead to this section: with “contacts”, a link to #contacts scrolls here.',
							'blubiq'
						),
						level: 'layout',
					},
					...( props.tag === 'header'
						? headerFields( schemes, shadows, props )
						: {} ),
				} ),
				
				kind: {
					type: 'select',
					label: __( 'Section type (SEO)', 'blubiq' ),
					help: __(
						'Used for structured data and SEO tips: library sections already have it.',
						'blubiq'
					),
					level: 'layout',
					options: [
						{
							value: '',
							label: __( 'Not specified', 'blubiq' ),
						},
						...SECTION_KINDS.map( ( kind ) => ( {
							value: kind,
							label: sectionKindLabel( kind ),
						} ) ),
					],
				},
				tag: {
					type: 'select',
					label: __( 'HTML tag', 'blubiq' ),
					level: 'design',
					default: 'section',
					options: options( [
						'section',
						'header',
						'footer',
						'aside',
						'main',
						'div',
					] ),
				},
			};
		case 'container':
			return {
				
				
				link: groupedLink,
				
				query: {
					type: 'loop',
					label: __( 'Repeat children (loop)', 'blubiq' ),
					level: 'layout',
					group: __( 'Loop and query', 'blubiq' ),
				},
				loopEmpty: {
					type: 'toggle',
					label: __( 'Only if the loop is empty', 'blubiq' ),
					help: __(
						'Inside a loop: this container only shows when the loop finds nothing, in place of the elements.',
						'blubiq'
					),
					level: 'layout',
					group: __( 'Loop and query', 'blubiq' ),
				},
				tag: {
					type: 'select',
					label: __( 'HTML tag', 'blubiq' ),
					level: 'design',
					default: 'div',
					options: options( [
						'div',
						'article',
						'aside',
						'nav',
						'ul',
						'li',
						'figure',
					] ),
				},
			};
		case 'heading':
			return {
				text: {
					type: 'text',
					label: __( 'Text', 'blubiq' ),
					required: true,
					
					inline: true,
				},
				level: {
					type: 'select',
					label: __( 'Level', 'blubiq' ),
					level: 'layout',
					guide: 'headingLevel',
					options: options(
						[ 1, 2, 3, 4, 5, 6 ],
						[ 'H1', 'H2', 'H3', 'H4', 'H5', 'H6' ]
					),
				},
				preset,
			};
		case 'text':
			return {
				html: {
					type: 'richtext',
					label: __( 'Text', 'blubiq' ),
					required: true,
				},
				preset,
			};
		case 'image':
			return {
				image: {
					type: 'image',
					label: __( 'Image', 'blubiq' ),
					required: true,
				},
				caption: {
					type: 'text',
					label: __( 'Caption', 'blubiq' ),
					
					inline: true,
				},
				
				linkMedia: {
					type: 'toggle',
					label: __(
						'Link to the image file (Media file)',
						'blubiq'
					),
					group: linkGroup,
				},
				...( props?.linkMedia ? {} : { link: groupedLink } ),
				...ratioFields( props ),
				fit: {
					type: 'select',
					label: __( 'Fit', 'blubiq' ),
					default: 'cover',
					level: 'layout',
					options: options(
						[ 'cover', 'contain' ],
						[
							_x(
								'Cover',
								'native field, image fit keyword',
								'blubiq'
							),
							__( 'Contain', 'blubiq' ),
						]
					),
				},
				size: {
					type: 'select',
					label: __( 'File size', 'blubiq' ),
					help: __(
						'Which copy of the image the browser downloads: WordPress prepares several sizes on upload. It’s the maximum: on small screens the browser picks a lighter copy by itself. Large is fine almost always; Original only for full-screen images.',
						'blubiq'
					),
					default: 'large',
					level: 'design',
					options: options(
						[ 'medium', 'medium_large', 'large', 'full' ],
						[
							__( 'Medium (up to 300 px)', 'blubiq' ),
							__( 'Medium large (up to 768 px)', 'blubiq' ),
							__( 'Large (up to 1024 px)', 'blubiq' ),
							__( 'Original (the uploaded file)', 'blubiq' ),
						]
					),
				},
				loading: {
					type: 'select',
					label: __( 'Loading', 'blubiq' ),
					help: __(
						'Deferred: the image only downloads when it’s about to enter the screen, and the page opens sooner. Immediate: it downloads with the page; use it for images visible as soon as the page opens (the first one at the top), which would otherwise appear late.',
						'blubiq'
					),
					default: 'lazy',
					level: 'design',
					options: options(
						[ 'lazy', 'eager' ],
						[
							__( 'Deferred', 'blubiq' ),
							__( 'Immediate (top images)', 'blubiq' ),
						]
					),
				},
			};
		case 'button': {
			
			const lookGroup = __( 'Style and alignment', 'blubiq' );
			const iconGroup = __( 'Icon', 'blubiq' );
			return {
				text: {
					type: 'text',
					label: __( 'Text', 'blubiq' ),
					required: true,
					
					inline: true,
				},
				link: { ...link, required: true, group: linkGroup },
				variant: {
					type: 'select',
					label: __( 'Style', 'blubiq' ),
					level: 'layout',
					default: 'primary',
					group: lookGroup,
					options: options(
						[ 'primary', 'secondary', 'outline', 'ghost', 'link' ],
						[
							__( 'Primary', 'blubiq' ),
							__( 'Secondary', 'blubiq' ),
							__( 'Border', 'blubiq' ),
							__( 'Transparent', 'blubiq' ),
							__( 'Link', 'blubiq' ),
						]
					),
				},
				align: {
					type: 'select',
					label: __( 'Alignment', 'blubiq' ),
					help: __(
						'Where the button sits in its container. Justified stretches it to all the space.',
						'blubiq'
					),
					level: 'layout',
					responsive: true,
					group: lookGroup,
					options: options(
						[ 'left', 'center', 'right', 'justify' ],
						[
							__( 'Left', 'blubiq' ),
							__( 'Center', 'blubiq' ),
							__( 'Right', 'blubiq' ),
							__( 'Justified', 'blubiq' ),
						]
					),
					icons: {
						left: 'justify-start-h',
						center: 'justify-center-h',
						right: 'justify-end-h',
						justify: 'align-stretch-v',
					},
				},
				
				
				size: {
					type: 'select',
					label: _x( 'Size', 'typography, font size', 'blubiq' ),
					level: 'layout',
					default: 'm',
					group: lookGroup,
					onlyIfSet: true,
					options: options( [ 's', 'm', 'l' ], [ 'S', 'M', 'L' ] ),
				},
				icon: {
					type: 'icon',
					label: __( 'Icon', 'blubiq' ),
					group: iconGroup,
				},
				iconPosition: {
					type: 'select',
					label: __( 'Icon position', 'blubiq' ),
					default: 'end',
					group: iconGroup,
					options: options(
						[ 'end', 'start' ],
						[
							__( 'After the text', 'blubiq' ),
							__( 'Before the text', 'blubiq' ),
						]
					),
					icons: {
						start: 'arrow-left',
						end: 'arrow-right',
					},
				},
				iconSpacing: {
					type: 'measure',
					label: __( 'Distance from the text', 'blubiq' ),
					level: 'design',
					responsive: true,
					group: iconGroup,
					
					measure: {
						units: [ 'px', 'em', 'rem' ],
						ranges: {
							px: { min: 0, max: 60, step: 1 },
							em: { min: 0, max: 4, step: 0.05 },
							rem: { min: 0, max: 4, step: 0.05 },
						},
						tokens: 'spacing',
					},
				} as PropDef,
			};
		}
		case 'icon':
			return {
				icon: {
					type: 'icon',
					label: __( 'Icon', 'blubiq' ),
					required: true,
				},
				
				label: {
					type: 'text',
					label: __(
						'Description for screen readers (empty if decorative)',
						'blubiq'
					),
				},
				link: groupedLink,
			};
		case 'video': {
			
			const source = String( props?.source ?? 'youtube' );
			
			const bq = source === 'bqvideo';
			const embed = ! [ 'file', 'external', 'bqvideo' ].includes(
				source
			);
			
			const withBq = bq || bqvideoConfig() !== null;
			const video = __( 'Video options', 'blubiq' );
			const fields: Record< string, PropDef > = {
				source: {
					type: 'select',
					label: __( 'Source', 'blubiq' ),
					default: 'youtube',
					options: options(
						[
							'youtube',
							'vimeo',
							'dailymotion',
							'videopress',
							'external',
							'file',
							...( withBq ? [ 'bqvideo' ] : [] ),
						],
						[
							'YouTube',
							'Vimeo',
							'Dailymotion',
							'VideoPress',
							__( 'External source', 'blubiq' ),
							__( 'Files', 'blubiq' ),
							...( withBq ? [ 'bqVideo' ] : [] ),
						]
					),
				},
			};
			if ( bq ) {
				fields.bqvideo = {
					type: 'bqvideo',
					label: __( 'bqVideo video', 'blubiq' ),
				};
			} else if ( source === 'file' ) {
				fields.file = {
					type: 'videoFile',
					label: __( 'Video file', 'blubiq' ),
					help: __(
						'An .mp4 or .webm video from the media library.',
						'blubiq'
					),
				};
			} else {
				fields.url = {
					type: 'text',
					label: __( 'Video address', 'blubiq' ),
					help:
						source === 'external'
							? __(
									'The direct address of an .mp4 or .webm file, even on storage like Amazon S3, Cloudflare R2 or Bunny (public or with a signed link).',
									'blubiq'
								)
							: __(
									'Copy the video page address and paste it here.',
									'blubiq'
								),
				};
			}
			fields.poster = {
				type: 'image',
				label: __( 'Cover image', 'blubiq' ),
				...( bq
					? {
							help: __(
								'In place of the video’s cover. Empty: bqVideo’s.',
								'blubiq'
							),
						}
					: {} ),
			};
			if ( bq ) {
				fields.playerTheme = {
					type: 'select',
					label: __( 'Player colors', 'blubiq' ),
					default: 'scuro',
					options: options(
						[ 'scuro', 'chiaro', 'colore' ],
						[
							__( 'Dark', 'blubiq' ),
							__( 'Light', 'blubiq' ),
							__( 'Color', 'blubiq' ),
						]
					),
				};
				if ( props?.playerTheme === 'colore' ) {
					
					fields.color = {
						type: 'color',
						label: __( 'Bar color', 'blubiq' ),
						help: __(
							'Empty: the design system’s main color.',
							'blubiq'
						),
					};
				}
				
				const skins = bqvideoConfig()?.skins ?? [];
				const skin = String( props?.playerSkin ?? '' );
				if ( skins.length || skin ) {
					const known = skins.some( ( item ) => item.slug === skin );
					fields.playerSkin = {
						type: 'select',
						label: __( 'Player style', 'blubiq' ),
						help: __(
							'Styles are created in bqVideo’s Player tab.',
							'blubiq'
						),
						default: '',
						options: options(
							[
								'',
								...skins.map( ( item ) => item.slug ),
								...( skin && ! known ? [ skin ] : [] ),
							],
							[
								__( 'Base style', 'blubiq' ),
								...skins.map( ( item ) => item.name ),
								...( skin && ! known
									? [
											__(
												'Style removed: the base one applies',
												'blubiq'
											),
										]
									: [] ),
							]
						),
					};
				}
			}
			
			fields.facade = {
				type: 'toggle',
				label: embed
					? __( 'Load the video on click', 'blubiq' )
					: __( 'Download the video on play', 'blubiq' ),
				help: embed
					? __(
							'Shows the cover with the play button and loads the player only when the visitor presses it: the page opens sooner and there are no service cookies until the click. Without a cover image, a background with the theme’s colors. It doesn’t apply with autoplay.',
							'blubiq'
						)
					: __(
							'The file only downloads when the visitor presses play: the page opens sooner. It shows the cover image, if there is one.',
							'blubiq'
						),
			};
			fields.sticky = {
				type: 'select',
				label: __( 'Video pinned in the corner', 'blubiq' ),
				help: embed
					? __(
							'Once the video has started, when it leaves the screen it stays small in the corner, with a button to close it. With “Load the video on click” it starts on play; without, after a click in the player. In the editor it stays in place.',
							'blubiq'
						)
					: __(
							'Once the video has started, when it leaves the screen it stays small in the corner, with a button to close it. In the editor it stays in place.',
							'blubiq'
						),
				default: 'none',
				options: options(
					[ 'none', 'bottom-right', 'bottom-left' ],
					[
						__( 'No', 'blubiq' ),
						__( 'Bottom right', 'blubiq' ),
						__( 'Bottom left', 'blubiq' ),
					]
				),
			};
			fields.aspectRatio = ratio();
			fields.start = {
				type: 'duration',
				label: __( 'Start', 'blubiq' ),
				help: __(
					'Where the video starts: seconds (45), minutes and seconds (1:30) or hours, minutes and seconds (1:02:03).',
					'blubiq'
				),
				group: video,
			};
			if ( source !== 'vimeo' ) {
				fields.end = {
					type: 'duration',
					label: __( 'Finish', 'blubiq' ),
					help: __(
						'Where it stops, even before the video’s real end. Empty: to the end.',
						'blubiq'
					),
					group: video,
				};
			}
			fields.autoplay = {
				type: 'toggle',
				label: __( 'Autoplay', 'blubiq' ),
				help: __(
					'It starts on its own. Browsers (Chrome first) only autostart videos without sound: with autoplay the video starts muted.',
					'blubiq'
				),
				group: video,
			};
			fields.muted = {
				type: 'toggle',
				label: _x( 'Muted', 'native field, silent', 'blubiq' ),
				group: video,
			};
			fields.loop = {
				type: 'toggle',
				label: __( 'Loop', 'blubiq' ),
				help: __( 'When it ends, it starts over.', 'blubiq' ),
				group: video,
			};
			fields.controls = {
				type: 'toggle',
				label: __( 'Player controls', 'blubiq' ),
				default: true,
				group: video,
			};
			if ( source === 'youtube' || source === 'dailymotion' ) {
				fields.captions = {
					type: 'toggle',
					label: __( 'Captions', 'blubiq' ),
					help: __(
						'Subtitles turned on at start, if the video has them.',
						'blubiq'
					),
					group: video,
				};
			}
			if ( source === 'youtube' || source === 'vimeo' ) {
				fields.privacy = {
					type: 'toggle',
					label: __( 'Privacy mode', 'blubiq' ),
					help:
						source === 'youtube'
							? __(
									'No cookies until play is pressed: the video comes from youtube-nocookie.com and YouTube doesn’t record who views the page without starting it.',
									'blubiq'
								)
							: __(
									'Vimeo doesn’t record the visit or set tracking cookies.',
									'blubiq'
								),
					group: video,
				};
			}
			fields.lazy = {
				type: 'toggle',
				label: __( 'Lazy load', 'blubiq' ),
				help: __(
					'The player only loads when the video reaches the screen: the page opens sooner.',
					'blubiq'
				),
				default: true,
				group: video,
			};
			fields.playsinline = {
				type: 'toggle',
				label: __( 'Inline on phones', 'blubiq' ),
				help: __(
					'On phones the video stays in the page instead of opening full screen.',
					'blubiq'
				),
				default: true,
				group: video,
			};
			if ( source === 'youtube' || source === 'dailymotion' ) {
				fields.related = {
					type: 'select',
					label: __( 'Suggested videos', 'blubiq' ),
					help: __(
						'At the end of the video: videos from any channel or only from the same channel.',
						'blubiq'
					),
					default: 'any',
					options: options(
						[ 'any', 'channel' ],
						[
							__( 'Any video', 'blubiq' ),
							__( 'Current video channel', 'blubiq' ),
						]
					),
					group: video,
				};
			}
			if ( source === 'vimeo' || source === 'dailymotion' ) {
				fields.color = {
					type: 'text',
					label: __( 'Controls color', 'blubiq' ),
					help: __( 'A hex color, e.g. #6b4fa0.', 'blubiq' ),
					group: video,
				};
			}
			if ( ! embed ) {
				fields.download = {
					type: 'toggle',
					label: __( 'Download button', 'blubiq' ),
					help: __(
						'In the player controls, the button to download the video file.',
						'blubiq'
					),
					group: video,
				};
			}
			if ( bq ) {
				
				for ( const key of [ 'facade', 'lazy', 'playsinline' ] ) {
					delete fields[ key ];
				}
				
				if ( fields.download ) {
					fields.download = {
						...fields.download,
						help: __(
							'In the player controls, the button to download the video. It only applies if “Allow download” is on in the video’s Details, in bqVideo.',
							'blubiq'
						),
					};
				}
				fields.controls = {
					...fields.controls,
					help: __(
						'Off: the video with no bar or buttons, for example in a hero that starts on its own, muted and looping.',
						'blubiq'
					),
				};
			}
			return fields;
		}
		case 'spacer':
			return {
				size: {
					type: 'space',
					label: __( 'Height', 'blubiq' ),
					level: 'layout',
					responsive: true,
				},
			};
		case 'divider':
			return {
				variant: {
					type: 'select',
					label: __( 'Style', 'blubiq' ),
					level: 'layout',
					default: 'solid',
					options: options(
						[ 'solid', 'dashed', 'dotted' ],
						[
							__( 'Solid', 'blubiq' ),
							__( 'Dashed', 'blubiq' ),
							__( 'Dotted', 'blubiq' ),
						]
					),
				},
				thickness: {
					type: 'text',
					label: __( 'Thickness (e.g. 1px)', 'blubiq' ),
					level: 'design',
				},
			};
		case 'html':
			return {
				html: {
					type: 'code',
					language: 'html',
					label: __( 'HTML', 'blubiq' ),
					level: 'design',
				},
			};
		default:
			return {};
	}
}
