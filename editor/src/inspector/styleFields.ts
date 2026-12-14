





import { __, _x } from '../i18n';
import type { PropDef } from '../api/types';
import type { Level } from '../document/levels';
import { can } from '../permissions';
import {
	type DeviceKey,
	type PathUpdate,
	updateFor,
} from '../document/responsive';
import type { FreeKind } from './freeValues';
import { textStyleOptions } from './textStyle';
import type { SliderRange, SliderUnit } from './units';
import { applyProFilter } from '../proSlots';
import {
	editorConfig,
	FREE_BACKGROUND,
	FREE_ENTRANCE,
	FREE_HOVER,
	type ProFeature,
} from '../config';

 
export interface StyleLock {
	feature: ProFeature;
	title: string;
	text?: string;
	 
	kept?: boolean;
}

 
export type StyleOption = NonNullable< PropDef[ 'options' ] >[ number ];

 
export function lockField(
	feature: ProFeature,
	title: string,
	kept: boolean,
	text?: string
): StyleDef {
	return {
		type: 'toggle',
		label: title,
		lock: { feature, title, text, kept },
	} as StyleDef;
}










function freeOptions(
	options: StyleOption[],
	free: string[],
	current: unknown
): StyleOption[] {
	const kept =
		( typeof current === 'string' && current !== '' ) ||
		typeof current === 'number';
	const list = options.filter(
		( option ) =>
			free.includes( String( option.value ) ) ||
			( kept && String( option.value ) === String( current ) )
	);
	return kept &&
		! list.some(
			( option ) => String( option.value ) === String( current )
		)
		? [
				...list,
				{ value: current as string | number, label: String( current ) },
			]
		: list;
}







export interface PaidStyleSpots {
	 
	imageEffect: Record< string, never >;
	 
	textEffect: Record< string, never >;
	 
	backgroundEffect: Record< string, never >;
	 
	motion: { ms: MotionTime };
}

 
export interface PaidGroupSpots {
	 
	motionEffects: Record< string, never >;
	 
	interactions: { page: boolean };
	 
	customCode: { type: string };
}

export type PaidStyleSpot = keyof PaidStyleSpots;
export type PaidGroupSpot = keyof PaidGroupSpots;

 
export type MotionTime = (
	label: string,
	presets: [ number, string ][],
	range: [ number, number ]
) => StyleDef;









function paidFields< S extends PaidStyleSpot >(
	spot: S,
	fields: Record< string, StyleDef >,
	context: PaidStyleSpots[ S ]
): Record< string, StyleDef > {
	return applyProFilter( 'style.fields', fields, spot, context );
}









function paidGroups< S extends PaidGroupSpot >(
	spot: S,
	groups: StyleGroup[],
	context: PaidGroupSpots[ S ]
): StyleGroup[] {
	return applyProFilter( 'style.groups', groups, spot, context );
}

export interface StyleDef extends PropDef {
	 
	lock?: StyleLock;
	 
	free?: FreeKind;
	 
	icons?: Record< string, string >;
	



	row?: string;
	 
	rowLabel?: string;
	 
	short?: string;
	



	prop?: string;
	



	preview?: string;
	 
	keys?: Record< 'top' | 'right' | 'bottom' | 'left', string >;
	 
	measure?: Measure;
	



	previewCss?: string;
	previewInner?: boolean;
	 
	grid?: boolean;
	



	when?: When | When[];
	 
	hideLabel?: boolean;
	 
	warning?: string;
	



	link?: string;
	





	requires?: string | string[];
	 
	nested?: boolean;
	



	onlyWith?: { key: string; values: string[] };
	 
	flexKeys?: { grow: string; shrink: string };
	 
	keepFalse?: boolean;
	 
	onlyIfSet?: boolean;
	



	heading?: string;
}

 
export interface When {
	field: string;
	values: string[];
}

 
export interface Measure {
	units: SliderUnit[];
	ranges?: Partial< Record< SliderUnit, SliderRange > >;
	 
	tokens?: 'spacing' | 'containers' | 'radius';
	 
	custom?: boolean;
}

 
export function fieldRows< T extends { row?: string } >(
	fields: [ string, T ][]
): [ string, T ][][] {
	const rows: [ string, T ][][] = [];
	for ( const field of fields ) {
		const last = rows[ rows.length - 1 ];
		if ( field[ 1 ].row && last?.[ 0 ][ 1 ].row === field[ 1 ].row ) {
			last.push( field );
		} else {
			rows.push( [ field ] );
		}
	}
	return rows;
}

export interface StyleGroup {
	title: string;
	 
	lock?: StyleLock;
	fields: Record< string, StyleDef >;
	 
	collapsed?: boolean;
	 
	advanced?: boolean;
	



	content?: boolean;
}

export interface StyleTokens {
	containers: string[];
	radius: string[];
	shadows: string[];
	fonts?: string[];
	spacing?: string[];
}

export const opts = ( pairs: [ string, string ][] ) =>
	pairs.map( ( [ value, label ] ) => ( { value, label } ) );

export function styleGroups(
	type: string,
	tokens: StyleTokens,
	level: Level = 'layout',
	style?: unknown,
	
	links: boolean = LINK_TYPES.includes( type )
): StyleGroup[] {
	
	
	const design = can( 'code', level ) || can( 'free_values', level );
	const layoutType = type === 'section' || type === 'container';
	
	const page = type === 'page';
	
	
	const textType = ! [
		'image',
		'video',
		'spacer',
		'divider',
		'icon',
		'page',
		'global',
	].includes( type );

	const groups: StyleGroup[] = [
		
		...( type === 'icon'
			? [
					{
						title: __( 'Icon', 'blubiq' ),
						fields: {
							color: {
								type: 'color',
								label: __( 'Icon color', 'blubiq' ),
								free: 'color',
								previewCss: 'color',
							} as StyleDef,
							'props.size': {
								type: 'slider',
								label: _x(
									'Size',
									'typography, font size',
									'blubiq'
								),
								prop: 'size',
								preview: '--zz-icon-size',
								level: 'layout',
								help: __(
									'Without a value, the icon is as big as the nearby text.',
									'blubiq'
								),
							} as StyleDef,
						},
					},
				]
			: [] ),
		
		...( type === 'button'
			? [
					{
						title: __( 'Inner space', 'blubiq' ),
						fields: {
							padding: {
								type: 'box',
								label: __( 'Padding', 'blubiq' ),
								responsive: true,
								free: 'length',
								help: __(
									'Inner space. Without a value, it uses the chosen size (S, M, L).',
									'blubiq'
								),
							} as StyleDef,
						},
					},
				]
			: [] ),
		
		...( type === 'form'
			? formGroups(
					tokens.fonts ?? [],
					tokens.shadows.map( ( key ) => ( {
						value: key,
						label: key,
					} ) )
				)
			: [] ),
		
		
		{
			title: _x( 'Spacing', 'style fields, plural', 'blubiq' ),
			advanced: true,
			fields: {
				margin: {
					type: 'box',
					label: __( 'Margin', 'blubiq' ),
					help: __(
						'Outer space: pushes the element away from its neighbors.',
						'blubiq'
					),
					responsive: true,
					free: 'length',
				},
				padding: {
					type: 'box',
					label: __( 'Padding', 'blubiq' ),
					help: __(
						'Inner space: between the element’s edge and its content.',
						'blubiq'
					),
					responsive: true,
					free: 'length',
				} as StyleDef,
			},
		},
		
		
		...( type === 'section' || page
			? []
			: [
					{
						title: __( 'In the container', 'blubiq' ),
						advanced: true,
						collapsed: true,
						fields: inContainer( design ),
					},
				] ),
	];

	if ( layoutType ) {
		groups.push( {
			title: __( 'Layout', 'blubiq' ),
			content: true,
			fields: layout( type, tokens, design ),
		} );
	} else if ( design && type === 'image' ) {
		
		groups.push( {
			title: __( 'Image', 'blubiq' ),
			fields: { ...imageSize(), ...imageLook() },
		} );
	} else if ( design ) {
		
		const link = { link: 'size' };
		groups.push( {
			title: __( 'Widget size', 'blubiq' ),
			collapsed: true,
			fields: {
				width: measure(
					__( 'Width', 'blubiq' ),
					{
						units: [ 'px', '%', 'vw', 'em', 'rem' ],
						ranges: { px: { min: 0, max: 1600, step: 1 } },
						custom: true,
					},
					'width',
					link
				),
				minHeight: measure(
					__( 'Minimum height', 'blubiq' ),
					{
						units: [ 'px', 'vh', 'em', 'rem' ],
						ranges: { px: { min: 0, max: 1200, step: 1 } },
						custom: true,
					},
					'min-height',
					link
				),
			},
		} );
	}

	if ( textType ) {
		groups.push( {
			title: __( 'Text', 'blubiq' ),
			fields: {
				
				textAlign: {
					type: 'select',
					label: __( 'Text alignment', 'blubiq' ),
					responsive: true,
					options: opts( [
						[ 'left', __( 'Start', 'blubiq' ) ],
						[
							'center',
							_x( 'Center', 'noun, grid position', 'blubiq' ),
						],
						[ 'right', __( 'Finish', 'blubiq' ) ],
						[ 'justify', __( 'Justify', 'blubiq' ) ],
					] ),
					icons: {
						left: 'text-align-start',
						center: 'text-align-center',
						right: 'text-align-end',
						justify: 'text-align-justify',
					},
				} as StyleDef,
				...hoverState( 'text.state' ),
				
				color: {
					type: 'color',
					label: __( 'Text color', 'blubiq' ),
					free: 'color',
					previewCss: 'color',
					responsive: true,
					when: NORMAL( 'text.state' ),
				},
				
				...( TEXT_EFFECT_TYPES.includes( type )
					? onlyWhen( NORMAL( 'text.state' ), textEffect( style ) )
					: {} ),
				
				...( links
					? onlyWhen( NORMAL( 'text.state' ), linkFields() )
					: {} ),
				'hover.color': {
					type: 'color',
					label: __( 'Text color', 'blubiq' ),
					free: 'color',
					when: HOVER( 'text.state' ),
				},
				'hover.text': {
					type: 'select',
					label: _x(
						'Text effect',
						'style fields, effect on text',
						'blubiq'
					),
					options: [
						{ value: '', label: __( 'None', 'blubiq' ) },
						...TEXT_HOVER_OPTIONS,
					],
					when: HOVER( 'text.state' ),
					help: __(
						'Added to the color: a rising underline, a gradient from the primary color to the accent, widening letters or a soft shadow.',
						'blubiq'
					),
				},
				'hover.duration': hoverDuration( 'text.state' ),
				...( links
					? onlyWhen( HOVER( 'text.state' ), linkHoverFields() )
					: {} ),
			},
		} );
	}

	if ( textType && design ) {
		groups.push( {
			title: __( 'Typography', 'blubiq' ),
			collapsed: true,
			fields: typography( tokens.fonts ?? [] ),
		} );
	}

	
	if ( type === 'image' ) {
		groups.push( {
			title: __( 'Image effect', 'blubiq' ),
			collapsed: true,
			fields: {
				
				...paidFields(
					'imageEffect',
					{
						'motion.image': lockField(
							'advanced_effects',
							__( 'Advanced effects', 'blubiq' ),
							getPath( style, 'motion.image' ) !== undefined,
							__(
								'Effect of the image when it enters the screen.',
								'blubiq'
							)
						),
					},
					{}
				),
				'motion.imageHover': {
					type: 'select',
					label: __( 'Hover effect', 'blubiq' ),
					options: [
						{ value: '', label: __( 'None', 'blubiq' ) },
						...IMAGE_HOVER_OPTIONS,
					],
					help: __(
						'The image moves inside its frame: zoom, black and white turning to color, blur coming into focus.',
						'blubiq'
					),
				},
			},
		} );
	}

	groups.push( {
		title: __( 'Background', 'blubiq' ),
		
		
		fields: background(
			layoutType,
			design,
			type !== 'image' ||
				getPath( style, 'background.image' ) !== undefined,
			! page,
			getPath( style, 'background.effect.type' )
		),
	} );
	
	if (
		layoutType ||
		getPath( style, 'background.overlay' ) !== undefined ||
		getPath( style, 'background.overlayGradient' ) !== undefined
	) {
		groups.push( {
			title: __( 'Overlay', 'blubiq' ),
			collapsed: true,
			fields: overlay( design ),
		} );
	}
	if ( layoutType && design ) {
		groups.push( {
			title: __( 'Shaped dividers', 'blubiq' ),
			collapsed: true,
			fields: shapes(),
		} );
	}
	const shadows = tokens.shadows.map( ( key ) => ( {
		value: key,
		label: key,
	} ) );
	groups.push( {
		title: __( 'Borders and effects', 'blubiq' ),
		fields: page
			? pageBorders( shadows, design )
			: {
					...hoverState( 'border.state' ),
					...onlyWhen( NORMAL( 'border.state' ), {
						
						radius: {
							type: 'radius',
							label: __( 'Border radius', 'blubiq' ),
							free: 'length',
						},
						shadow: shadowField( shadows ),
						...( design ? designEffects() : {} ),
					} ),
					'hover.border.color': {
						type: 'color',
						label: __( 'Border color', 'blubiq' ),
						free: 'color',
						when: HOVER( 'border.state' ),
					},
					...( design
						? {
								'hover.border.width': {
									...borderWidth(),
									when: HOVER( 'border.state' ),
								},
							}
						: {} ),
					'hover.shadow': {
						...shadowField( shadows ),
						when: HOVER( 'border.state' ),
					},
					'hover.duration': hoverDuration( 'border.state' ),
				},
	} );
	if ( design && ! page ) {
		groups.push( {
			title: __( 'Position', 'blubiq' ),
			collapsed: true,
			advanced: true,
			fields: position(),
		} );
	}
	if ( type !== 'page' ) {
		groups.push( {
			title: __( 'Animation', 'blubiq' ),
			collapsed: true,
			advanced: true,
			fields: motion(
				layoutType,
				design,
				getPath( style, 'motion.entrance' ) !== undefined,
				getPath( style, 'motion.text' ) !== undefined ||
					getPath( style, 'motion.image' ) !== undefined,
				style
			),
		} );
		groups.push( ...motionEffects( style ) );
	}
	if ( ! page ) {
		groups.push( {
			title: __( 'Visibility', 'blubiq' ),
			advanced: true,
			fields: {
				visibility: {
					type: 'visibility',
					label: __( 'Show on', 'blubiq' ),
				},
			},
		} );
	}
	if ( design ) {
		
		
		
		groups.push(
			...paidGroups(
				'interactions',
				[
					{
						title: __( 'Interactions', 'blubiq' ),
						lock: {
							feature: 'interactions',
							title: __( 'Interactions', 'blubiq' ),
							kept:
								getPath( style, 'interactions' ) !==
									undefined ||
								getPath( style, 'startHidden' ) !== undefined,
						},
						collapsed: true,
						advanced: true,
						
						fields: {
							interactions: lockField(
								'interactions',
								__( 'Interactions', 'blubiq' ),
								false
							),
						},
					},
				],
				{ page }
			)
		);
		
		groups.push(
			...paidGroups(
				'customCode',
				[
					{
						title: __( 'Custom code', 'blubiq' ),
						lock: {
							feature: 'custom_code',
							title: __( 'Custom code', 'blubiq' ),
							kept:
								getPath( style, 'customCss' ) !== undefined ||
								getPath( style, 'customJs' ) !== undefined,
						},
						collapsed: true,
						advanced: true,
						fields: {
							customCss: lockField(
								'custom_code',
								__( 'Custom code', 'blubiq' ),
								false
							),
						},
					},
				],
				{ type }
			)
		);
	}
	return groups;
}

function typography( fonts: string[] ): Record< string, StyleDef > {
	return {
		
		'typography.font': {
			type: 'font',
			label: __( 'Typeface', 'blubiq' ),
			options: opts( fonts.map( ( key ) => [ key, key ] ) ),
			
			previewCss: 'font-family',
		},
		'typography.size': measure(
			_x( 'Size', 'typography, font size', 'blubiq' ),
			{
				units: [ 'px', 'em', 'rem', 'vw', '%' ],
				ranges: {
					px: { min: 6, max: 160, step: 1 },
					em: { min: 0.5, max: 8, step: 0.05 },
					rem: { min: 0.5, max: 8, step: 0.05 },
					vw: { min: 0.5, max: 15, step: 0.1 },
					'%': { min: 50, max: 400, step: 1 },
				},
				custom: true,
			},
			'font-size'
		),
		
		'typography.weight': {
			type: 'select',
			label: __( 'Weight', 'blubiq' ),
			options: weightOptions(),
		},
		
		'typography.lineHeight': measure(
			__( 'Line height', 'blubiq' ),
			{
				units: [ 'none', 'px', 'em', 'rem' ],
				ranges: {
					none: { min: 0.8, max: 3, step: 0.05 },
					px: { min: 8, max: 200, step: 1 },
					em: { min: 0.8, max: 3, step: 0.05 },
					rem: { min: 0.5, max: 10, step: 0.05 },
				},
				
				custom: true,
			},
			'line-height'
		),
		'typography.letterSpacing': measure(
			__( 'Letter spacing', 'blubiq' ),
			{
				units: [ 'px', 'em' ],
				ranges: {
					px: { min: -5, max: 20, step: 0.1 },
					em: { min: -0.2, max: 1, step: 0.01 },
				},
				
				custom: true,
			},
			'letter-spacing'
		),
		'typography.wordSpacing': measure(
			__( 'Word spacing', 'blubiq' ),
			{
				units: [ 'px', 'em' ],
				ranges: {
					px: { min: -10, max: 40, step: 0.5 },
					em: { min: -0.5, max: 2, step: 0.05 },
				},
				
				custom: true,
			},
			'word-spacing'
		),
		
		'typography.textStyle': {
			type: 'textStyle',
			label: __( 'Style', 'blubiq' ),
			options: textStyleOptions(),
		},
		'typography.decoration': {
			type: 'select',
			label: __( 'Decoration', 'blubiq' ),
			previewCss: 'text-decoration',
			options: opts( [
				[ 'none', _x( 'None', 'feminine', 'blubiq' ) ],
				[ 'underline', __( 'Underline', 'blubiq' ) ],
				[ 'overline', __( 'Overline', 'blubiq' ) ],
				[ 'line-through', __( 'Strikethrough', 'blubiq' ) ],
			] ),
		},
	};
}

 
export function weightOptions(): { value: number; label: string }[] {
	const names: Record< number, string > = {
		100: __( 'Thin', 'blubiq' ),
		200: __( 'Extra light', 'blubiq' ),
		300: _x( 'Light', 'font weight, masculine', 'blubiq' ),
		400: __( 'Normal', 'blubiq' ),
		500: __( 'Medium', 'blubiq' ),
		600: __( 'Semi bold', 'blubiq' ),
		700: __( 'Bold', 'blubiq' ),
		800: __( 'Extra bold', 'blubiq' ),
		900: _x( 'Black', 'style color name', 'blubiq' ),
	};
	return Object.entries( names ).map( ( [ value, name ] ) => ( {
		value: Number( value ),
		label: `${ value } · ${ name }`,
	} ) );
}









function background(
	layered: boolean,
	design: boolean,
	image = true,
	hover = true,
	effect?: unknown
): Record< string, StyleDef > {
	const classic = { field: 'background.mode', values: [ 'classic' ] };
	
	const page = ! layered && ! hover;
	const fields: Record< string, StyleDef > = hover
		? hoverState( 'background.state' )
		: {};
	if ( design ) {
		fields[ 'background.mode' ] = {
			type: 'mode',
			label: __( 'Background type', 'blubiq' ),
			
			icons: {
				classic: 'bg-classic',
				gradient: 'bg-gradient',
				video: 'bg-video',
				slideshow: 'bg-slideshow',
				effect: 'sparkles',
			},
			options: opts( [
				[ 'classic', _x( 'Classic', 'masculine, style', 'blubiq' ) ],
				[ 'gradient', __( 'Gradient', 'blubiq' ) ],
				
				...( layered && ! inEmail()
					? ( [
							[ 'video', __( 'Video', 'blubiq' ) ],
							[ 'slideshow', __( 'Slideshow', 'blubiq' ) ],
							
							[ 'effect', __( 'Animated effect', 'blubiq' ) ],
						] as [ string, string ][] )
					: [] ),
				...( page && ! inEmail()
					? ( [ [ 'effect', __( 'Animated effect', 'blubiq' ) ] ] as [
							string,
							string,
						][] )
					: [] ),
			] ),
		};
	}
	fields[ 'background.color' ] = {
		type: 'color',
		label: __( 'Background color', 'blubiq' ),
		free: 'color',
		when: classic,
		previewCss: 'background-color',
	};
	fields[ 'background.image' ] = {
		type: 'image',
		label: __( 'Background image', 'blubiq' ),
		when: { field: 'background.mode', values: [ 'classic', 'video' ] },
		help: layered
			? __(
					'With a video, it works as the cover, and stays on phones and for anyone who turned on “Reduce motion” in the accessibility settings of their phone or computer.',
					'blubiq'
				)
			: undefined,
	};
	if ( design ) {
		
		const offset = ( label: string ) =>
			measure(
				label,
				{
					units: [ 'px', '%', 'vw', 'em', 'rem' ],
					ranges: {
						px: { min: -800, max: 800, step: 1 },
						'%': { min: -100, max: 100, step: 1 },
						vw: { min: -100, max: 100, step: 1 },
					},
				},
				undefined,
				{
					when: classic,
					requires: 'background.image',
					onlyWith: {
						key: 'background.position',
						values: [ 'custom' ],
					},
					nested: true,
				}
			);
		Object.assign( fields, {
			'background.resolution': {
				type: 'select',
				
				requires: 'background.image',
				label: __( 'Image resolution', 'blubiq' ),
				when: classic,
				options: opts( [
					[ 'full', __( 'Original (full)', 'blubiq' ) ],
					[ 'large', __( 'Large', 'blubiq' ) ],
					[ 'medium_large', __( 'Medium-large', 'blubiq' ) ],
					[ 'medium', __( 'Media', 'blubiq' ) ],
					[ 'thumbnail', __( 'Thumbnail', 'blubiq' ) ],
				] ),
				help: __(
					'Which version of the image to load: a smaller one weighs less and is faster, but looks less sharp on large screens.',
					'blubiq'
				),
			},
			'background.position': {
				type: 'select',
				
				requires: 'background.image',
				label: __( 'Position', 'blubiq' ),
				when: classic,
				options: opts( [
					[ 'center', __( 'Center', 'blubiq' ) ],
					[ 'top', __( 'At the top', 'blubiq' ) ],
					[ 'bottom', __( 'At the bottom', 'blubiq' ) ],
					[ 'left', __( 'Left', 'blubiq' ) ],
					[ 'right', __( 'Right', 'blubiq' ) ],
					[ 'top left', __( 'Top left', 'blubiq' ) ],
					[ 'top right', __( 'Top right', 'blubiq' ) ],
					[ 'bottom left', __( 'Bottom left', 'blubiq' ) ],
					[ 'bottom right', __( 'Bottom right', 'blubiq' ) ],
					[ 'custom', _x( 'Custom', 'feminine', 'blubiq' ) ],
				] ),
			},
			'background.x': offset( __( 'X position', 'blubiq' ) ),
			'background.y': offset( __( 'Y position', 'blubiq' ) ),
			'background.fixed': {
				type: 'select',
				
				requires: 'background.image',
				label: __( 'Attachment', 'blubiq' ),
				when: classic,
				options: [
					{
						value: '',
						label: __( 'Scrolls with the page', 'blubiq' ),
					},
					{
						value: true as unknown as string,
						label: _x( 'Fixed', 'style position, fixed', 'blubiq' ),
					},
				],
				help: __(
					'Fixed: the image stays still while the page scrolls, like a window (parallax effect). On phones some browsers scroll it anyway.',
					'blubiq'
				),
			},
			'background.repeat': {
				type: 'select',
				
				requires: 'background.image',
				label: __( 'Repeat', 'blubiq' ),
				when: classic,
				options: opts( [
					[ 'no-repeat', __( 'No repeat', 'blubiq' ) ],
					[ 'repeat', __( 'Redo', 'blubiq' ) ],
					[ 'repeat-x', __( 'Repeat horizontally', 'blubiq' ) ],
					[ 'repeat-y', __( 'Repeat vertically', 'blubiq' ) ],
					[ 'space', __( 'Repeat with equal spacing', 'blubiq' ) ],
					[ 'round', __( 'Repeat and fit', 'blubiq' ) ],
				] ),
			},
			'background.size': {
				type: 'select',
				
				requires: 'background.image',
				label: __( 'Display size', 'blubiq' ),
				when: classic,
				options: opts( [
					[
						'cover',
						_x( 'Cover', 'image fit, verb with hint', 'blubiq' ),
					],
					[ 'contain', __( 'Contain', 'blubiq' ) ],
					[ 'auto', __( 'Original', 'blubiq' ) ],
					[ 'custom', _x( 'Custom', 'feminine', 'blubiq' ) ],
				] ),
			},
			'background.width': measure(
				__( 'Image width', 'blubiq' ),
				{
					units: [ 'px', '%', 'vw', 'em', 'rem' ],
					ranges: { px: { min: 0, max: 2000, step: 1 } },
				},
				undefined,
				{
					when: classic,
					requires: 'background.image',
					onlyWith: { key: 'background.size', values: [ 'custom' ] },
					nested: true,
				}
			),
			'background.gradient': {
				type: 'gradient',
				label: __( 'Gradient', 'blubiq' ),
				when: { field: 'background.mode', values: [ 'gradient' ] },
				
				previewCss: 'background-image',
			},
		} );
		if ( layered ) {
			fields[ 'background.video' ] = {
				type: 'bgVideo',
				label: __( 'Background video', 'blubiq' ),
				when: { field: 'background.mode', values: [ 'video' ] },
			};
			Object.assign(
				fields,
				slideshow(),
				backgroundEffect( false, effect )
			);
		} else if ( page ) {
			Object.assign( fields, backgroundEffect( true, effect ) );
		}
	}
	if ( ! image ) {
		for ( const key of [
			'background.image',
			'background.resolution',
			'background.size',
			'background.width',
			'background.position',
			'background.x',
			'background.y',
			'background.repeat',
			'background.fixed',
		] ) {
			delete fields[ key ];
		}
	}
	
	if ( ! hover ) {
		return fields;
	}
	
	return {
		...onlyWhen( NORMAL( 'background.state' ), fields ),
		'hover.background.color': {
			type: 'color',
			label: __( 'Background color', 'blubiq' ),
			free: 'color',
			when: HOVER( 'background.state' ),
		},
		...( design
			? {
					'hover.background.gradient': {
						type: 'gradient',
						label: __( 'Gradient', 'blubiq' ),
						when: HOVER( 'background.state' ),
					} as StyleDef,
				}
			: {} ),
		'hover.fill': {
			type: 'select',
			label: __( 'How the color enters', 'blubiq' ),
			requires: 'hover.background',
			options: [
				{
					value: '',
					label: _x(
						'All at once',
						'style fields, together',
						'blubiq'
					),
				},
				...FILL_OPTIONS,
			],
			when: HOVER( 'background.state' ),
			help: __(
				'The hover color (or gradient) fills the element from one side, from the center, or in a circle from the point where the mouse enters.',
				'blubiq'
			),
		},
		'hover.duration': hoverDuration( 'background.state' ),
	};
}













function backgroundEffect(
	page = false,
	current?: unknown
): Record< string, StyleDef > {
	const paid =
		typeof current === 'string' &&
		current !== '' &&
		! FREE_BACKGROUND.includes( current );
	const when = { field: 'background.mode', values: [ 'effect' ] };
	const requires = 'background.effect.type';
	const level = ( label: string, help: string ): StyleDef => ( {
		type: 'number',
		label,
		help,
		min: 1,
		max: 10,
		step: 1,
		when,
		requires,
	} );
	return paidFields(
		'backgroundEffect',
		{
			'background.effect.type': {
				type: 'select',
				label: __( 'Effect', 'blubiq' ),
				when,
				help: page
					? __(
							'A motion behind the whole page, as big as the screen: it stays still while you scroll, so even a long page doesn’t get heavier. The last six respond to the mouse or to clicks. Anyone who turned on “Reduce motion” sees it still. It shows where sections have no color of their own; the page color, here, is replaced by the color behind the effect.',
							'blubiq'
						)
					: __(
							'A motion behind the content. The last six respond to the mouse (light, gradient, shapes, dots, trail) or to clicks (burst). Anyone who turned on “Reduce motion” in the accessibility settings of their phone or computer sees it still; canvases move only when the section is on screen.',
							'blubiq'
						),
				options: [
					{ value: '', label: __( 'None', 'blubiq' ) },
					...freeOptions(
						FREE_BACKGROUND_OPTIONS,
						FREE_BACKGROUND,
						current
					),
				],
			},
			
			'background.effect.lock': {
				...lockField(
					'advanced_effects',
					__( 'Advanced animated effects', 'blubiq' ),
					paid,
					__(
						'Animated gradient, patterns, diagonals and stripes are free: the other animated effects are paid.',
						'blubiq'
					)
				),
				when,
			},
			'background.effect.pattern': {
				type: 'select',
				label: __( 'Pattern', 'blubiq' ),
				when,
				onlyWith: {
					key: 'background.effect.type',
					values: [ 'pattern' ],
				},
				options: opts( [
					[ 'dots', __( 'Dots', 'blubiq' ) ],
					[ 'grid', __( 'Grid', 'blubiq' ) ],
					[ 'lines', __( 'Diagonal lines', 'blubiq' ) ],
					[
						'checks',
						_x( 'Checks', 'chessboard pattern, style', 'blubiq' ),
					],
					[ 'zigzag', _x( 'Zigzag', 'style field shape', 'blubiq' ) ],
					[ 'cross', __( 'Crosses', 'blubiq' ) ],
				] ),
			},
			'background.effect.color1': {
				type: 'color',
				label: __( 'First color', 'blubiq' ),
				free: 'color',
				when,
				requires,
			},
			'background.effect.color2': {
				type: 'color',
				label: __( 'Second color', 'blubiq' ),
				free: 'color',
				when,
				requires,
			},
			'background.effect.color3': {
				type: 'color',
				label: __( 'Third color', 'blubiq' ),
				free: 'color',
				when,
				requires,
			},
			'background.effect.background': {
				type: 'color',
				label: __( 'Color behind the effect', 'blubiq' ),
				help: page
					? __( 'Empty: the site background shows.', 'blubiq' )
					: __(
							'Empty: the section background shows (e.g. the color or image of Classic).',
							'blubiq'
						),
				free: 'color',
				when,
				requires,
			},
			'background.effect.speed': level(
				__( 'Speed', 'blubiq' ),
				__( 'From 1 (slow) to 10 (fast). Default 5.', 'blubiq' )
			),
			'background.effect.amount': {
				...level(
					__( 'Quantity', 'blubiq' ),
					__(
						'How many stars, particles, bubbles, lights, shapes or sparks, or how long the trail is: from 1 to 10. Default 5.',
						'blubiq'
					)
				),
				onlyWith: {
					key: 'background.effect.type',
					values: [
						'stars',
						'particles',
						'bokeh',
						'shooting',
						'floating',
						'trail',
						'burst',
					],
				},
			},
			'background.effect.size': level(
				_x( 'Size', 'design fonts, type scale', 'blubiq' ),
				__(
					'From 1 to 10: smaller or larger dots, waves, patterns and blobs. Default 5.',
					'blubiq'
				)
			),
			'background.effect.opacity': {
				type: 'number',
				label: __( 'Opacity (%)', 'blubiq' ),
				min: 5,
				max: 100,
				step: 5,
				when,
				requires,
				help: __( 'Default 100.', 'blubiq' ),
			},
			'background.effect.interactive': {
				type: 'toggle',
				label: __( 'Follows the mouse', 'blubiq' ),
				help: __(
					'The particles move away as the mouse passes.',
					'blubiq'
				),
				when,
				onlyWith: {
					key: 'background.effect.type',
					values: [ 'particles' ],
				},
			},
		},
		{}
	);
}

 
const FREE_BACKGROUND_OPTIONS = opts( [
	[ 'gradient', __( 'Animated gradient', 'blubiq' ) ],
	[ 'pattern', __( 'Patterns and textures', 'blubiq' ) ],
	[ 'diagonals', __( 'Scrolling diagonals', 'blubiq' ) ],
	[ 'stripes', __( 'Animated stripes', 'blubiq' ) ],
] );





function slideshow(): Record< string, StyleDef > {
	const when = { field: 'background.mode', values: [ 'slideshow' ] };
	return {
		'background.slideshow.images': {
			type: 'gallery',
			label: __( 'Images', 'blubiq' ),
			when,
		},
		'background.slideshow.duration': {
			type: 'number',
			label: __( 'Time per image (ms)', 'blubiq' ),
			min: 1000,
			max: 20000,
			step: 500,
			when,
			requires: 'background.slideshow.images',
			help: __( 'Default 5000 (5 seconds).', 'blubiq' ),
		},
		'background.slideshow.transition': {
			type: 'number',
			label: __( 'Fade (ms)', 'blubiq' ),
			min: 0,
			max: 5000,
			step: 100,
			when,
			requires: 'background.slideshow.images',
			help: __(
				'How long the change from one image to the next lasts. Default 1000.',
				'blubiq'
			),
		},
		'background.slideshow.kenBurns': {
			type: 'select',
			label: __( 'Slow zoom (Ken Burns)', 'blubiq' ),
			options: [
				{ value: '', label: __( 'None', 'blubiq' ) },
				...opts( [
					[ 'in', __( 'Zooms in', 'blubiq' ) ],
					[ 'out', __( 'Zooms out', 'blubiq' ) ],
				] ),
			],
			when,
			requires: 'background.slideshow.images',
		},
		'background.slideshow.size': {
			type: 'select',
			label: _x( 'Size', 'plural, style dimensions', 'blubiq' ),
			options: opts( [
				[
					'cover',
					_x( 'Cover', 'image fit, verb with hint', 'blubiq' ),
				],
				[ 'contain', __( 'Contain', 'blubiq' ) ],
			] ),
			when,
			requires: 'background.slideshow.images',
		},
	};
}








function pageBorders(
	shadows: { value: string; label: string }[],
	design: boolean
): Record< string, StyleDef > {
	return {
		radius: {
			type: 'radius',
			label: __( 'Border radius', 'blubiq' ),
			free: 'length',
		},
		shadow: shadowField( shadows ),
		...( design ? designEffects() : {} ),
	};
}







function shadowField( shadows: { value: string; label: string }[] ): StyleDef {
	return {
		type: 'shadow',
		label: __( 'Shadow', 'blubiq' ),
		options: shadows,
		free: 'shadow',
	};
}

 
function borderWidth(): StyleDef {
	return {
		type: 'box',
		label: __( 'Border thickness', 'blubiq' ),
		free: 'length',
		previewCss: 'border-width',
	};
}

 
 
const inEmail = (): boolean => !! editorConfig()?.email;

const NORMAL = ( field: string ): When => ( { field, values: [ 'normal' ] } );
const HOVER = ( field: string ): When => ( { field, values: [ 'hover' ] } );







function hoverState( field: string ): Record< string, StyleDef > {
	
	if ( inEmail() ) {
		return {};
	}
	return {
		[ field ]: {
			type: 'mode',
			label: __( 'Status', 'blubiq' ),
			hideLabel: true,
			options: opts( [
				[ 'normal', __( 'Normal', 'blubiq' ) ],
				[ 'hover', __( 'Hover', 'blubiq' ) ],
			] ),
		},
	};
}

 
function hoverDuration( field: string ): StyleDef {
	return {
		type: 'number',
		label: __( 'Transition duration (ms)', 'blubiq' ),
		min: 0,
		max: 3000,
		step: 50,
		when: HOVER( field ),
		help: __(
			'How long the change of colors and shadows lasts when the mouse enters and leaves, including the fill from a side or in a circle. Default 300.',
			'blubiq'
		),
	};
}

 
function onlyWhen(
	extra: When,
	fields: Record< string, StyleDef >
): Record< string, StyleDef > {
	return Object.fromEntries(
		Object.entries( fields ).map( ( [ key, def ] ) => [
			key,
			def.type === 'mode' && def.hideLabel
				? def
				: {
						...def,
						when: [ ...whenList( def ), extra ],
					},
		] )
	);
}

 
export const whenList = ( def: { when?: When | When[] } ): When[] => {
	if ( ! def.when ) {
		return [];
	}
	return Array.isArray( def.when ) ? def.when : [ def.when ];
};

 
function overlay( design: boolean ): Record< string, StyleDef > {
	const fields: Record< string, StyleDef > = {};
	if ( design ) {
		fields[ 'background.overlayMode' ] = {
			type: 'mode',
			label: __( 'Overlay type', 'blubiq' ),
			options: opts( [
				[ 'color', __( 'Color', 'blubiq' ) ],
				[ 'gradient', __( 'Gradient', 'blubiq' ) ],
			] ),
		};
	}
	fields[ 'background.overlay' ] = {
		type: 'color',
		label: __( 'Overlay color', 'blubiq' ),
		free: 'color',
		when: { field: 'background.overlayMode', values: [ 'color' ] },
	};
	if ( design ) {
		fields[ 'background.overlayGradient' ] = {
			type: 'gradient',
			label: __( 'Overlay gradient', 'blubiq' ),
			when: { field: 'background.overlayMode', values: [ 'gradient' ] },
		};
	}
	fields[ 'background.overlayOpacity' ] = design
		? {
				type: 'number',
				label: __( 'Overlay opacity', 'blubiq' ),
				min: 0,
				max: 1,
				step: 0.05,
			}
		: {
				type: 'select',
				label: __( 'Overlay intensity', 'blubiq' ),
				options: [ 0.2, 0.4, 0.6, 0.8 ].map( ( value ) => ( {
					value,
					label: `${ value * 100 }%`,
				} ) ),
			};
	return fields;
}

 
function shapes(): Record< string, StyleDef > {
	const fields: Record< string, StyleDef > = {
		'shapes.side': {
			type: 'mode',
			label: __( 'Border', 'blubiq' ),
			options: opts( [
				[ 'top', __( 'Above', 'blubiq' ) ],
				[ 'bottom', __( 'Below', 'blubiq' ) ],
			] ),
		},
	};
	for ( const side of [ 'top', 'bottom' ] ) {
		const when = { field: 'shapes.side', values: [ side ] };
		const requires = `shapes.${ side }.type`;
		Object.assign( fields, {
			[ `shapes.${ side }.type` ]: {
				type: 'shape',
				label: __( 'Shape', 'blubiq' ),
				when,
			},
			[ `shapes.${ side }.color` ]: {
				type: 'color',
				label: __( 'Color', 'blubiq' ),
				free: 'color',
				help: __(
					'Usually the one of the neighboring section. Without a choice: the site background.',
					'blubiq'
				),
				when,
				requires,
			},
			[ `shapes.${ side }.width` ]: {
				type: 'number',
				label: __( 'Width (%)', 'blubiq' ),
				min: 100,
				max: 300,
				step: 1,
				when,
				requires,
			},
			[ `shapes.${ side }.height` ]: {
				...measure( __( 'Height', 'blubiq' ), {
					units: [ 'px', 'vh', 'em', 'rem' ],
					ranges: { px: { min: 0, max: 500, step: 1 } },
				} ),
				when,
				requires,
			},
			[ `shapes.${ side }.flip` ]: {
				type: 'toggle',
				label: _x(
					'Flip horizontally',
					'style fields, mirror verb',
					'blubiq'
				),
				when,
				requires,
			},
			[ `shapes.${ side }.invert` ]: {
				type: 'toggle',
				label: __( 'Reverse', 'blubiq' ),
				when,
				requires,
			},
			[ `shapes.${ side }.front` ]: {
				type: 'toggle',
				label: __( 'In front of the content', 'blubiq' ),
				when,
				requires,
			},
		} );
	}
	return fields;
}






function inContainer( design: boolean ): Record< string, StyleDef > {
	return {
		alignSelf: {
			type: 'select',
			label: __( 'Align itself', 'blubiq' ),
			help: __(
				'Applies only to this element, instead of the container’s alignment.',
				'blubiq'
			),
			responsive: true,
			options: opts( [
				[ 'start', __( 'Start', 'blubiq' ) ],
				[ 'center', _x( 'Center', 'noun, grid position', 'blubiq' ) ],
				[ 'end', __( 'Finish', 'blubiq' ) ],
				[ 'stretch', __( 'Span', 'blubiq' ) ],
			] ),
		},
		...( design
			? {
					order: {
						type: 'order',
						label: __( 'Order', 'blubiq' ),
						help: __(
							'Changes the position only on the page, for example to put the image above the text on mobile.',
							'blubiq'
						),
						responsive: true,
					} as StyleDef,
					flexSize: {
						type: 'flexSize',
						label: _x( 'Size', 'typography, font size', 'blubiq' ),
						responsive: true,
						flexKeys: { grow: 'flexGrow', shrink: 'flexShrink' },
					} as StyleDef,
				}
			: {} ),
	};
}








function imageSize(): Record< string, StyleDef > {
	const units: SliderUnit[] = [ '%', 'px', 'vw', 'em', 'rem' ];
	const ranges = {
		'%': { min: 1, max: 100, step: 1 },
		px: { min: 1, max: 1000, step: 1 },
		vw: { min: 1, max: 100, step: 1 },
	};
	return {
		
		textAlign: {
			type: 'select',
			label: __( 'Alignment', 'blubiq' ),
			help: __(
				'Where the image sits when it is narrower than the container.',
				'blubiq'
			),
			responsive: true,
			options: opts( [
				[ 'left', __( 'Start', 'blubiq' ) ],
				[ 'center', _x( 'Center', 'noun, grid position', 'blubiq' ) ],
				[ 'right', __( 'Finish', 'blubiq' ) ],
			] ),
			icons: {
				left: 'justify-start-h',
				center: 'justify-center-h',
				right: 'justify-end-h',
			},
		},
		width: measure(
			__( 'Width', 'blubiq' ),
			{ units, ranges, custom: true },
			'width'
		),
		maxWidth: measure(
			__( 'Maximum width', 'blubiq' ),
			{ units, ranges, custom: true },
			'--zz-image-max'
		),
		height: measure(
			__( 'Height', 'blubiq' ),
			{
				units: [ 'px', 'vh', 'em', 'rem' ],
				ranges: {
					px: { min: 1, max: 500, step: 1 },
					vh: { min: 1, max: 100, step: 1 },
				},
				custom: true,
			},
			'--zz-image-height'
		),
		
		objectFit: {
			type: 'select',
			label: __( 'Object fit', 'blubiq' ),
			help: __(
				'Default and Fill stretch it, Cover crops it, Contain shows it whole, Scale down never enlarges it.',
				'blubiq'
			),
			responsive: true,
			requires: 'height',
			nested: true,
			options: opts( [
				[ '', __( 'Default', 'blubiq' ) ],
				[ 'fill', __( 'Fill', 'blubiq' ) ],
				[
					'cover',
					_x( 'Cover', 'native field, image fit keyword', 'blubiq' ),
				],
				[ 'contain', __( 'Contain', 'blubiq' ) ],
				[ 'scale-down', __( 'Scale down', 'blubiq' ) ],
			] ),
		},
		objectPosition: {
			type: 'select',
			label: __( 'Object position', 'blubiq' ),
			help: __( 'Where the photo is cropped from with Cover.', 'blubiq' ),
			responsive: true,
			requires: 'height',
			nested: true,
			onlyWith: { key: 'objectFit', values: [ 'cover' ] },
			options: opts( [
				[ '', __( 'Default', 'blubiq' ) ],
				[ 'center center', __( 'Center', 'blubiq' ) ],
				[ 'center left', __( 'Center left', 'blubiq' ) ],
				[ 'center right', __( 'Center right', 'blubiq' ) ],
				[ 'top center', __( 'Top center', 'blubiq' ) ],
				[ 'top left', __( 'Top left', 'blubiq' ) ],
				[ 'top right', __( 'Top right', 'blubiq' ) ],
				[ 'bottom center', __( 'Bottom center', 'blubiq' ) ],
				[ 'bottom left', __( 'Bottom left', 'blubiq' ) ],
				[ 'bottom right', __( 'Bottom right', 'blubiq' ) ],
			] ),
		},
		
		minHeight: {
			...measure(
				__( 'Minimum height', 'blubiq' ),
				{
					units: [ 'px', 'vh', 'em', 'rem' ],
					ranges: { px: { min: 0, max: 1200, step: 1 } },
					custom: true,
				},
				'min-height'
			),
			requires: 'minHeight',
		},
	};
}

 
function linkFields(): Record< string, StyleDef > {
	return {
		'links.color': {
			type: 'color',
			label: __( 'Link color', 'blubiq' ),
			heading: __( 'Link', 'blubiq' ),
			free: 'color',
			help: __(
				'The links written in the text. Without a choice, the site’s link color applies (Site settings › Typography).',
				'blubiq'
			),
		},
		'links.effect': {
			type: 'select',
			label: __( 'Link effect', 'blubiq' ),
			options: [
				{ value: '', label: __( 'As on the site', 'blubiq' ) },
				...LINK_EFFECT_OPTIONS,
			],
			help: __(
				'How the underline looks and what it does when the mouse passes over it: disappears, draws itself, becomes a highlighter.',
				'blubiq'
			),
		},
	};
}

 
function linkHoverFields(): Record< string, StyleDef > {
	return {
		'links.hover': {
			type: 'color',
			label: __( 'Link color', 'blubiq' ),
			heading: __( 'Link', 'blubiq' ),
			free: 'color',
		},
		'links.duration': {
			type: 'number',
			label: __( 'Link transition duration (ms)', 'blubiq' ),
			min: 0,
			max: 3000,
			step: 50,
			help: __(
				'How long the link’s color change and effect last. Without a value, the site’s applies (default 200).',
				'blubiq'
			),
		},
	};
}





function textEffect( style?: unknown ): Record< string, StyleDef > {
	
	return paidFields(
		'textEffect',
		{
			'motion.text': lockField(
				'advanced_effects',
				__( 'Advanced effects', 'blubiq' ),
				getPath( style, 'motion.text' ) !== undefined,
				__( 'Effect of the text when it enters the screen.', 'blubiq' )
			),
		},
		{}
	);
}

 
export function effectDuration(): StyleDef {
	return {
		type: 'number',
		label: __( 'Effect duration (ms)', 'blubiq' ),
		min: 100,
		
		max: 5000,
		step: 100,
		help: __(
			'How long the whole effect lasts, from the first to the last letter: higher is slower. Empty: the effect’s default speed.',
			'blubiq'
		),
	};
}





function imageLook(): Record< string, StyleDef > {
	const opacity = ( when: When ): StyleDef => ( {
		type: 'number',
		label: __( 'Opacity', 'blubiq' ),
		min: 0,
		max: 1,
		step: 0.05,
		when,
	} );
	const filter = ( when: When ): StyleDef => ( {
		type: 'filters',
		label: __( 'CSS filters', 'blubiq' ),
		when,
	} );
	return {
		...hoverState( 'image.state' ),
		'image.opacity': opacity( NORMAL( 'image.state' ) ),
		'image.filter': filter( NORMAL( 'image.state' ) ),
		'image.hover.opacity': opacity( HOVER( 'image.state' ) ),
		'image.hover.filter': filter( HOVER( 'image.state' ) ),
		'image.duration': {
			type: 'number',
			label: __( 'Transition duration (ms)', 'blubiq' ),
			min: 0,
			max: 3000,
			step: 50,
			when: HOVER( 'image.state' ),
			help: __(
				'How long the change of opacity and filters lasts when the mouse enters and leaves. Default 300.',
				'blubiq'
			),
		},
	};
}









function prefixed(
	prefix: string,
	fields: Record< string, StyleDef >
): Record< string, StyleDef > {
	const local = ( key: string ) =>
		key.endsWith( '.state' ) ? key : `${ prefix }${ key }`;
	return Object.fromEntries(
		Object.entries( fields ).map( ( [ key, def ] ) => {
			const { previewCss, preview, ...rest } = def;
			void previewCss;
			void preview;
			return [
				local( key ),
				{
					...rest,
					...( def.requires
						? {
								requires: Array.isArray( def.requires )
									? def.requires.map( local )
									: local( def.requires ),
							}
						: {} ),
					...( def.onlyWith
						? {
								onlyWith: {
									...def.onlyWith,
									key: local( def.onlyWith.key ),
								},
							}
						: {} ),
				} as StyleDef,
			];
		} )
	);
}

 
function partTypography( fonts: string[] ): Record< string, StyleDef > {
	const { 'typography.textStyle': textStyle, ...rest } = typography( fonts );
	void textStyle;
	return {
		...rest,
		'typography.transform': {
			type: 'select',
			label: __( 'Capitalization', 'blubiq' ),
			options: opts( [
				[ 'none', __( 'As written', 'blubiq' ) ],
				[ 'uppercase', __( 'ALL UPPERCASE', 'blubiq' ) ],
				[ 'lowercase', __( 'all lowercase', 'blubiq' ) ],
				[ 'capitalize', __( 'Capitalize Each Word', 'blubiq' ) ],
			] ),
		},
		'typography.style': {
			type: 'select',
			label: __( 'Style', 'blubiq' ),
			options: opts( [
				[ 'normal', __( 'Normal', 'blubiq' ) ],
				[ 'italic', __( 'Italic', 'blubiq' ) ],
				[ 'oblique', __( 'Oblique', 'blubiq' ) ],
			] ),
		},
	};
}

 
function partBox(
	shadows: { value: string; label: string }[]
): Record< string, StyleDef > {
	return {
		'background.color': {
			type: 'color',
			label: __( 'Background color', 'blubiq' ),
			free: 'color',
		},
		'border.width': borderWidth(),
		'border.style': {
			type: 'select',
			label: __( 'Border type', 'blubiq' ),
			options: opts( [
				[ 'solid', __( 'Solid', 'blubiq' ) ],
				[ 'dashed', __( 'Dashed', 'blubiq' ) ],
				[ 'dotted', __( 'Dotted', 'blubiq' ) ],
				[ 'none', __( 'None', 'blubiq' ) ],
			] ),
		},
		'border.color': {
			type: 'color',
			label: __( 'Border color', 'blubiq' ),
			free: 'color',
		},
		radius: {
			type: 'radius',
			label: __( 'Border radius', 'blubiq' ),
			free: 'length',
		},
		padding: {
			type: 'box',
			label: __( 'Padding', 'blubiq' ),
			responsive: true,
			free: 'length',
		},
		shadow: shadowField( shadows ),
	};
}









function formButton(
	part: string,
	fonts: string[],
	shadows: { value: string; label: string }[]
): Record< string, StyleDef > {
	const state = `parts.${ part }.state`;
	return {
		...hoverState( state ),
		...onlyWhen(
			NORMAL( state ),
			prefixed( `parts.${ part }.`, {
				color: {
					type: 'color',
					label: __( 'Text color', 'blubiq' ),
					free: 'color',
				},
				...partBox( shadows ),
				width: measure( __( 'Width', 'blubiq' ), {
					units: [ 'px', '%', 'em', 'rem' ],
					ranges: { px: { min: 0, max: 800, step: 1 } },
					custom: true,
				} ),
				...partTypography( fonts ),
			} )
		),
		...onlyWhen(
			HOVER( state ),
			prefixed( `parts.${ part }.`, {
				'hover.color': {
					type: 'color',
					label: __( 'Text color', 'blubiq' ),
					free: 'color',
				},
				'hover.background.color': {
					type: 'color',
					label: __( 'Background color', 'blubiq' ),
					free: 'color',
				},
				'hover.border.color': {
					type: 'color',
					label: __( 'Border color', 'blubiq' ),
					free: 'color',
				},
				'hover.shadow': shadowField( shadows ),
				'hover.duration': {
					type: 'number',
					label: __( 'Transition duration (ms)', 'blubiq' ),
					min: 0,
					max: 3000,
					step: 50,
				},
			} )
		),
	};
}










function formGroups(
	fonts: string[],
	shadows: { value: string; label: string }[]
): StyleGroup[] {
	const gap = ( label: string, help: string ): StyleDef => ( {
		...measure( label, {
			units: [ 'px', 'em', 'rem' ],
			ranges: { px: { min: 0, max: 80, step: 1 } },
			tokens: 'spacing',
			
			custom: true,
		} ),
		help,
	} );
	const field = 'parts.field.state';
	const message = 'parts.message.state';
	const messageFields = ( part: string ) =>
		prefixed( `parts.${ part }.`, {
			color: {
				type: 'color',
				label: __( 'Text color', 'blubiq' ),
				free: 'color',
			},
			'background.color': {
				type: 'color',
				label: __( 'Background color', 'blubiq' ),
				free: 'color',
			},
			'border.color': {
				type: 'color',
				label: __( 'Border color', 'blubiq' ),
				free: 'color',
			},
			radius: {
				type: 'radius',
				label: __( 'Border radius', 'blubiq' ),
				free: 'length',
			},
			padding: {
				type: 'box',
				label: __( 'Padding', 'blubiq' ),
				responsive: true,
				free: 'length',
			},
			...partTypography( fonts ),
		} );
	return [
		{
			title: __( 'Form layout', 'blubiq' ),
			fields: {
				'parts.layout.columnGap': gap(
					__( 'Space between columns', 'blubiq' ),
					__(
						'The space between two fields side by side (half width).',
						'blubiq'
					)
				),
				'parts.layout.rowGap': gap(
					__( 'Space between rows', 'blubiq' ),
					__(
						'The space between a field and the one below.',
						'blubiq'
					)
				),
				'parts.layout.labelGap': gap(
					__( 'Space below the label', 'blubiq' ),
					__(
						'The space between the label, the field and its help text.',
						'blubiq'
					)
				),
			},
		},
		{
			title: __( 'Labels', 'blubiq' ),
			collapsed: true,
			fields: prefixed( 'parts.label.', {
				color: {
					type: 'color',
					label: __( 'Text color', 'blubiq' ),
					free: 'color',
				},
				...partTypography( fonts ),
			} ),
		},
		{
			title: __( 'Fields', 'blubiq' ),
			collapsed: true,
			fields: {
				[ field ]: {
					type: 'mode',
					label: __( 'Status', 'blubiq' ),
					hideLabel: true,
					options: opts( [
						[ 'normal', __( 'Normal', 'blubiq' ) ],
						[
							'focus',
							_x( 'Focus', 'style effect option', 'blubiq' ),
						],
					] ),
				},
				...onlyWhen(
					{ field, values: [ 'normal' ] },
					prefixed( 'parts.field.', {
						color: {
							type: 'color',
							label: __( 'Text color', 'blubiq' ),
							free: 'color',
						},
						...partBox( shadows ),
						...partTypography( fonts ),
					} )
				),
				...onlyWhen(
					{ field, values: [ 'focus' ] },
					prefixed( 'parts.field.', {
						'focus.color': {
							type: 'color',
							label: __( 'Text color', 'blubiq' ),
							free: 'color',
							help: __(
								'The field while you type in it.',
								'blubiq'
							),
						},
						'focus.background.color': {
							type: 'color',
							label: __( 'Background color', 'blubiq' ),
							free: 'color',
						},
						'focus.border.color': {
							type: 'color',
							label: __( 'Border color', 'blubiq' ),
							free: 'color',
						},
						'focus.shadow': {
							...shadowField( shadows ),
							help: __(
								'Without a choice, the glow in the border color stays.',
								'blubiq'
							),
						},
					} )
				),
			},
		},
		{
			title: __( 'Submit button', 'blubiq' ),
			collapsed: true,
			fields: formButton( 'submit', fonts, shadows ),
		},
		{
			title: __( 'Step buttons', 'blubiq' ),
			collapsed: true,
			fields: {
				...formButton( 'steps', fonts, shadows ),
			},
		},
		{
			title: __( 'Messages', 'blubiq' ),
			collapsed: true,
			fields: {
				[ message ]: {
					type: 'mode',
					label: __( 'Message', 'blubiq' ),
					hideLabel: true,
					options: opts( [
						[ 'success', __( 'Success', 'blubiq' ) ],
						[ 'error', __( 'Error', 'blubiq' ) ],
					] ),
				},
				...onlyWhen(
					{ field: message, values: [ 'success' ] },
					messageFields( 'success' )
				),
				...onlyWhen(
					{ field: message, values: [ 'error' ] },
					messageFields( 'error' )
				),
			},
		},
		
		{
			title: __( 'Field colors (old)', 'blubiq' ),
			collapsed: true,
			fields: formFields(),
		},
	];
}

 
function formFields(): Record< string, StyleDef > {
	
	
	const color = (
		prop: string,
		label: string,
		preview: string
	): StyleDef => ( {
		type: 'color',
		label,
		prop,
		level: 'layout',
		free: 'color',
		preview,
		onlyIfSet: true,
	} );
	return {
		'props.fieldBackground': color(
			'fieldBackground',
			__( 'Field background', 'blubiq' ),
			'--zz-form-field-bg'
		),
		'props.fieldColor': color(
			'fieldColor',
			__( 'Text in fields', 'blubiq' ),
			'--zz-form-field-color'
		),
		'props.fieldBorder': color(
			'fieldBorder',
			__( 'Field border', 'blubiq' ),
			'--zz-form-field-border'
		),
		'props.fieldRadius': {
			...measure( __( 'Field border radius', 'blubiq' ), {
				units: [ 'px', '%', 'em', 'rem' ],
				ranges: { px: { min: 0, max: 40, step: 1 } },
				tokens: 'radius',
				custom: true,
			} ),
			prop: 'fieldRadius',
			level: 'layout',
			responsive: undefined,
			onlyIfSet: true,
		},
	};
}

 
export function measure(
	label: string,
	spec: Measure,
	previewCss?: string,
	extra: Partial< StyleDef > = {}
): StyleDef {
	return {
		type: 'measure',
		label,
		responsive: true,
		free: 'length',
		measure: spec,
		previewCss,
		...extra,
	};
}

const LENGTH = /^(-?\d*\.?\d+)([a-z%]*)$/i;







export function linkedMeasure(
	before: unknown,
	next: unknown,
	other: unknown
): unknown {
	if ( next === undefined || next === '' ) {
		return undefined;
	}
	const to = typeof next === 'string' ? LENGTH.exec( next.trim() ) : null;
	const from =
		typeof before === 'string' ? LENGTH.exec( before.trim() ) : null;
	const mate = typeof other === 'string' ? LENGTH.exec( other.trim() ) : null;
	if ( ! to || ! from || ! mate || Number( from[ 1 ] ) === 0 ) {
		return next;
	}
	const scaled =
		( Number( mate[ 1 ] ) * Number( to[ 1 ] ) ) / Number( from[ 1 ] );
	return `${ Math.round( scaled * 100 ) / 100 }${ mate[ 2 ] }`;
}







function layout(
	type: string,
	tokens: StyleTokens,
	design: boolean
): Record< string, StyleDef > {
	const section = type === 'section';
	const inner = section || undefined;
	const fields: Record< string, StyleDef > = {};
	if ( section ) {
		fields[ 'props.width' ] = {
			type: 'select',
			label: __( 'Content width', 'blubiq' ),
			prop: 'width',
			level: 'layout',
			default: 'content',
			options: opts( [
				[ 'narrow', __( 'Narrow', 'blubiq' ) ],
				[ 'content', __( 'Normal', 'blubiq' ) ],
				[ 'wide', __( 'Wide', 'blubiq' ) ],
				[ 'full', _x( 'Full', 'feminine, style field', 'blubiq' ) ],
			] ),
		};
		fields.contentWidth = {
			...measure(
				__( 'Custom content width', 'blubiq' ),
				{
					units: [ 'px', '%', 'vw', 'rem' ],
					ranges: { px: { min: 280, max: 1920, step: 10 } },
					tokens: 'containers',
					custom: true,
				},
				'max-width'
			),
			previewInner: true,
			help: __(
				'With a measure here, the width chosen above no longer applies.',
				'blubiq'
			),
		};
	} else {
		
		fields[ 'props.layout' ] = {
			type: 'containerType',
			label: __( 'Container type', 'blubiq' ),
			help: __(
				'Flexbox: a row or column that adapts to its contents (buttons, icon and text, menus). Grid: equal, aligned columns for similar elements (cards, products, galleries). More details in the Layout guide.',
				'blubiq'
			),
			prop: 'layout',
			level: 'layout',
			default: 'stack',
			options: opts( [
				[ 'flex', __( 'Flexbox', 'blubiq' ) ],
				[ 'grid', __( 'Grid', 'blubiq' ) ],
			] ),
		};
		fields[ 'props.columns' ] = {
			type: 'number',
			label: __( 'Grid columns', 'blubiq' ),
			prop: 'columns',
			level: 'layout',
			min: 1,
			max: 12,
			responsive: true,
			grid: true,
		};
		
		fields[ 'props.carousel' ] = {
			type: 'toggle',
			label: __( 'Carousel', 'blubiq' ),
			help: __(
				'The elements stay in a row that scrolls sideways, with arrows below: drag with the mouse, with a finger or use the keyboard arrows. Works with the row direction, even with a loop: the query’s elements scroll.',
				'blubiq'
			),
			prop: 'carousel',
			level: 'layout',
			grid: false,
		};
		fields[ 'props.perView' ] = {
			type: 'number',
			label: __( 'Visible elements', 'blubiq' ),
			help: __(
				'How many elements show together: their width adapts. Empty: each keeps its own width.',
				'blubiq'
			),
			prop: 'perView',
			level: 'layout',
			min: 1,
			max: 6,
			responsive: true,
			grid: false,
			requires: 'props.carousel',
			nested: true,
		};
		fields[ 'props.carouselDots' ] = {
			type: 'toggle',
			label: __( 'Navigation dots', 'blubiq' ),
			prop: 'carouselDots',
			level: 'layout',
			grid: false,
			requires: 'props.carousel',
			nested: true,
		};
		
		const carouselToggle = (
			prop: string,
			label: string,
			help: string,
			on: boolean,
			requires: string | string[] = 'props.carousel'
		): StyleDef => ( {
			type: 'toggle',
			label,
			help,
			prop,
			level: 'layout',
			grid: false,
			requires,
			nested: true,
			...( on ? { default: true } : {} ),
		} );
		const autoplayOn = [ 'props.carousel', 'props.carouselAutoplay' ];
		fields[ 'props.carouselArrows' ] = carouselToggle(
			'carouselArrows',
			__( 'Arrows', 'blubiq' ),
			__(
				'The arrows below the carousel to go forward and back. Without them, you scroll with your finger, the mouse, the keyboard or the dots.',
				'blubiq'
			),
			true
		);
		fields[ 'props.carouselLoop' ] = carouselToggle(
			'carouselLoop',
			__( 'Continuous loop', 'blubiq' ),
			__(
				"After the last item comes the first again, always in the same direction: the carousel doesn't scroll back through all the items.",
				'blubiq'
			),
			false
		);
		fields[ 'props.carouselDrag' ] = carouselToggle(
			'carouselDrag',
			__( 'Drag with the mouse', 'blubiq' ),
			__(
				'On a computer, you move it by holding the mouse down and dragging. With a finger it always scrolls.',
				'blubiq'
			),
			true
		);
		fields[ 'props.carouselAutoplay' ] = carouselToggle(
			'carouselAutoplay',
			_x( 'Autoplay', 'style fields, carousel autoscroll', 'blubiq' ),
			__(
				"Moves forward on its own at every interval; it stops with keyboard focus, while dragging and when the browser tab isn't in view. Without continuous loop it stops at the last item. Anyone who has turned on “Reduce motion” sees it still.",
				'blubiq'
			),
			false
		);
		fields[ 'props.carouselInterval' ] = {
			type: 'number',
			label: __( 'Interval (seconds)', 'blubiq' ),
			help: __(
				'How many seconds each item stays still before moving to the next, from 2 to 20.',
				'blubiq'
			),
			prop: 'carouselInterval',
			level: 'layout',
			min: 2,
			max: 20,
			step: 0.5,
			default: 5,
			grid: false,
			requires: autoplayOn,
			nested: true,
		};
		fields[ 'props.carouselPauseButton' ] = carouselToggle(
			'carouselPauseButton',
			__( 'Pause button', 'blubiq' ),
			__(
				'The button next to the arrows to stop and restart scrolling. Even without it, the carousel stops with the mouse over it (if “Pause on hover” is on) and with keyboard focus.',
				'blubiq'
			),
			true,
			autoplayOn
		);
		fields[ 'props.carouselPauseOnHover' ] = carouselToggle(
			'carouselPauseOnHover',
			__( 'Pause on hover', 'blubiq' ),
			__(
				'Scrolling stops while the mouse is over the carousel and restarts when it leaves.',
				'blubiq'
			),
			true,
			autoplayOn
		);
	}
	Object.assign( fields, {
		direction: {
			type: 'direction',
			label: __( 'Direction', 'blubiq' ),
			responsive: true,
			grid: false,
		},
		justify: {
			type: 'select',
			label: __( 'Distribution', 'blubiq' ),
			responsive: true,
			options: opts( [
				[ 'start', _x( 'Start', 'position, at the start', 'blubiq' ) ],
				[ 'center', __( 'Center', 'blubiq' ) ],
				[ 'end', __( 'End', 'blubiq' ) ],
				[ 'between', __( 'Space between', 'blubiq' ) ],
				[ 'around', __( 'Space around', 'blubiq' ) ],
				[ 'evenly', __( 'Space evenly', 'blubiq' ) ],
			] ),
		},
		align: {
			type: 'select',
			label: __( 'Alignment', 'blubiq' ),
			responsive: true,
			options: opts( [
				[ 'start', _x( 'Start', 'position, at the start', 'blubiq' ) ],
				[ 'center', __( 'Center', 'blubiq' ) ],
				[ 'end', __( 'End', 'blubiq' ) ],
				[ 'stretch', __( 'Span', 'blubiq' ) ],
			] ),
		},
		wrap: {
			type: 'toggle',
			keepFalse: true,
			label: __( 'Wrap', 'blubiq' ),
			help: __(
				'On, the elements that don’t fit in a row move below; off, they stay in a row and shrink.',
				'blubiq'
			),
			responsive: true,
			grid: false,
		},
		gap: {
			...measure(
				__( 'Space between elements', 'blubiq' ),
				{
					units: [ 'px', 'em', 'rem', '%', 'vw' ],
					ranges: { px: { min: 0, max: 200, step: 1 } },
					tokens: 'spacing',
					custom: true,
				},
				'gap'
			),
			previewInner: inner,
		},
		...( section || ! design
			? {}
			: {
					width: measure(
						__( 'Width', 'blubiq' ),
						{
							units: [ '%', 'px', 'vw', 'em', 'rem' ],
							ranges: { px: { min: 0, max: 1600, step: 1 } },
							custom: true,
						},
						'width'
					),
				} ),
		
		...( design
			? {
					minHeight: measure(
						__( 'Minimum height', 'blubiq' ),
						{
							units: [ 'px', 'vh', 'em', 'rem' ],
							ranges: { px: { min: 0, max: 1200, step: 1 } },
							custom: true,
						},
						'min-height'
					),
				}
			: {} ),
		maxWidth:
			section && inEmail()
				? {
						
						...measure(
							__( 'Section width', 'blubiq' ),
							{
								units: [ 'px' ],
								ranges: {
									px: { min: 280, max: 1000, step: 10 },
								},
								custom: true,
							},
							'max-width'
						),
						help: __(
							'You can also change it by dragging the section’s sides in the canvas. Empty: as wide as the email (600 px by default). The widest section sets the width of the whole email; narrower ones sit in the center. Between 600 and 700 px it reads well in Gmail and Outlook; on a phone the email fills the whole screen anyway.',
							'blubiq'
						),
					}
				: {
						...measure(
							section
								? __( 'Section width', 'blubiq' )
								: __( 'Maximum width', 'blubiq' ),
							{
								units: [ 'px', '%', 'vw', 'rem' ],
								ranges: {
									px: { min: 200, max: 1920, step: 10 },
								},
								tokens: 'containers',
								custom: true,
							},
							'max-width'
						),
						options: tokens.containers.map( ( key ) => ( {
							value: key,
							label: key,
						} ) ),
					},
	} );
	if ( section ) {
		fields[ 'props.fullHeight' ] = {
			type: 'toggle',
			label: __( 'Screen height', 'blubiq' ),
			help: __( 'The section fills the window height.', 'blubiq' ),
			prop: 'fullHeight',
			level: 'layout',
		};
	}
	
	for ( const key of [ 'direction', 'justify', 'align', 'wrap' ] ) {
		fields[ key ].previewInner = inner;
	}
	return fields;
}

function designEffects(): Record< string, StyleDef > {
	return {
		'border.style': {
			type: 'select',
			label: __( 'Border type', 'blubiq' ),
			options: opts( [
				[ 'solid', __( 'Solid', 'blubiq' ) ],
				[ 'dashed', __( 'Dashed', 'blubiq' ) ],
				[ 'dotted', __( 'Dotted', 'blubiq' ) ],
				[ 'none', __( 'None', 'blubiq' ) ],
			] ),
		},
		'border.width': borderWidth(),
		'border.color': {
			type: 'color',
			label: __( 'Border color', 'blubiq' ),
			free: 'color',
			previewCss: 'border-color',
		},
		
		'border.opacity': {
			type: 'number',
			label: __( 'Border opacity', 'blubiq' ),
			min: 0,
			max: 1,
			step: 0.05,
			requires: 'border.color',
			nested: true,
		},
		
		opacity: {
			type: 'number',
			label: __( 'Element opacity', 'blubiq' ),
			min: 0,
			max: 1,
			step: 0.05,
			previewCss: 'opacity',
			requires: 'opacity',
		},
		
		overflow: {
			type: 'select',
			label: __( 'Overflow (content beyond the edges)', 'blubiq' ),
			guide: 'overflow',
			options: opts( [
				[ 'visible', __( 'Visible', 'blubiq' ) ],
				[ 'hidden', __( 'Hidden', 'blubiq' ) ],
				[ 'auto', __( 'Scroll', 'blubiq' ) ],
				[ 'clip', __( 'Clipped', 'blubiq' ) ],
				[ 'ellipsis', __( 'Truncated (…)', 'blubiq' ) ],
			] ),
		},
	};
}

export const grouped = (
	group: string,
	pairs: [ string, string ][]
): { value: string; label: string; group: string }[] =>
	pairs.map( ( [ value, label ] ) => ( { value, label, group } ) );





const FREE_ENTRANCE_OPTIONS = [
	...grouped( __( 'Fade', 'blubiq' ), [
		[ 'fade', __( 'Fade', 'blubiq' ) ],
		[ 'fade-up', __( 'From the bottom', 'blubiq' ) ],
		[ 'fade-down', __( 'From the top', 'blubiq' ) ],
		[ 'fade-left', __( 'From the right', 'blubiq' ) ],
		[ 'fade-right', __( 'From the left', 'blubiq' ) ],
	] ),
	...grouped( __( 'Scroll', 'blubiq' ), [
		[ 'slide-up', __( 'Slides from the bottom', 'blubiq' ) ],
		[ 'slide-down', __( 'Slides from the top', 'blubiq' ) ],
		[ 'slide-left', __( 'Slides from the right', 'blubiq' ) ],
		[ 'slide-right', __( 'Slides from the left', 'blubiq' ) ],
	] ),
	...grouped( __( 'Zoom', 'blubiq' ), [
		[ 'zoom-in', __( 'Zoom in', 'blubiq' ) ],
		[ 'zoom-out', __( 'Zoom out', 'blubiq' ) ],
	] ),
];

 
export const TEXT_EFFECT_TYPES = [ 'heading', 'text', 'button' ];

 
export const LINK_TYPES = [ 'heading', 'text' ];









export function hasLinkText( props?: Record< string, PropDef > ): boolean {
	return Object.values( props ?? {} ).some(
		( def ) =>
			def.type === 'richtext' ||
			( ( def.type === 'text' || def.type === 'textarea' ) &&
				!! def.inline ) ||
			hasLinkText( def.fields )
	);
}

 
export const LINK_EFFECT_OPTIONS = opts( [
	[ 'underline', __( 'Underline', 'blubiq' ) ],
	[ 'none', __( 'No underline', 'blubiq' ) ],
	[ 'hover-underline', __( 'Underlined only on hover', 'blubiq' ) ],
	[ 'hover-none', __( 'The underline disappears on hover', 'blubiq' ) ],
	[ 'dashed', __( 'Dashed underline', 'blubiq' ) ],
	[ 'dotted', __( 'Dotted underline', 'blubiq' ) ],
	[ 'double', __( 'Double underline', 'blubiq' ) ],
	[ 'wavy', __( 'Wavy underline', 'blubiq' ) ],
	[ 'line-through', __( 'Strikethrough', 'blubiq' ) ],
	[ 'hover-line-through', __( 'Strikethrough on hover', 'blubiq' ) ],
	[ 'grow', __( 'Underline animated from the left', 'blubiq' ) ],
	[ 'grow-center', __( 'Underline animated from the center', 'blubiq' ) ],
	[ 'grow-right', __( 'Underline animated from the right', 'blubiq' ) ],
	[ 'shrink', __( 'Underline that retracts', 'blubiq' ) ],
	[ 'highlight', __( 'Rising highlighter', 'blubiq' ) ],
	[ 'fill', __( 'Fill from the bottom', 'blubiq' ) ],
] );

 
export const IMAGE_HOVER_OPTIONS = opts( [
	[ 'zoom', __( 'Zoom', 'blubiq' ) ],
	[ 'zoom-out', _x( 'Zoom out', 'style fields, zoom back', 'blubiq' ) ],
	[ 'zoom-rotate', __( 'Zoom and rotate', 'blubiq' ) ],
	[ 'grayscale', __( 'Black and white to color', 'blubiq' ) ],
	[ 'blur', __( 'Blurred to sharp', 'blubiq' ) ],
	[ 'darken', __( 'Darkens', 'blubiq' ) ],
] );

 
export const TEXT_HOVER_OPTIONS = opts( [
	[ 'underline', _x( 'Underline', 'noun, style field', 'blubiq' ) ],
	[ 'gradient', _x( 'Gradient', 'noun, style field', 'blubiq' ) ],
	[ 'spaced', __( 'Widening letters', 'blubiq' ) ],
	[ 'shadow', __( 'Soft shadow', 'blubiq' ) ],
] );

 
export const FILL_OPTIONS = opts( [
	[ 'left', __( 'From the left', 'blubiq' ) ],
	[ 'right', __( 'From the right', 'blubiq' ) ],
	[ 'up', __( 'From the bottom', 'blubiq' ) ],
	[ 'down', __( 'From the top', 'blubiq' ) ],
	[ 'center', __( 'From the center', 'blubiq' ) ],
	[ 'circle', __( 'Circle from the mouse', 'blubiq' ) ],
] );

 
const FREE_HOVER_OPTIONS = opts( [
	[ 'grow', __( 'Enlarge', 'blubiq' ) ],
	[ 'shrink', __( 'Shrink', 'blubiq' ) ],
	[ 'float', __( 'Float', 'blubiq' ) ],
	[ 'sink', __( 'Sink', 'blubiq' ) ],
	[ 'lift', __( 'Lifts with a shadow', 'blubiq' ) ],
] );








export function motionLength( label: string, min: number ): StyleDef {
	const span = ( max: number, step: number ) => ( {
		min: min < 0 ? -max : 0,
		max,
		step,
	} );
	return {
		...measure( label, {
			units: [ 'px', 'vh', '%', 'rem', 'em', 'vw' ],
			ranges: {
				px: span( 200, 5 ),
				vh: span( 50, 1 ),
				'%': span( 100, 1 ),
				rem: span( 15, 0.5 ),
				em: span( 15, 0.5 ),
				vw: span( 50, 1 ),
			},
		} ),
		responsive: undefined,
	};
}





function sticky(): Record< string, StyleDef > {
	return {
		'motion.sticky.position': {
			type: 'select',
			label: __( 'Stays attached to', 'blubiq' ),
			heading: __( 'Fixed while scrolling', 'blubiq' ),
			options: [
				{
					value: '',
					label: __( 'None', 'blubiq' ),
				},
				...opts( [
					[ 'top', __( 'Top edge', 'blubiq' ) ],
					[ 'bottom', __( 'Bottom edge', 'blubiq' ) ],
				] ),
			],
			help: __(
				'Stays still while the container that holds it is on screen. A container with hidden content or rounded corners prevents it.',
				'blubiq'
			),
		},
		'motion.sticky.offset': {
			...motionLength( __( 'Distance from the edge', 'blubiq' ), 0 ),
			requires: 'motion.sticky.position',
			nested: true,
		},
	};
}








function motionEffects( style?: unknown ): StyleGroup[] {
	return paidGroups(
		'motionEffects',
		[
			{
				title: __( 'On scroll', 'blubiq' ),
				collapsed: true,
				advanced: true,
				
				fields: {
					'motion.scroll.y': lockField(
						'advanced_effects',
						__( 'Advanced effects', 'blubiq' ),
						getPath( style, 'motion.scroll' ) !== undefined,
						__(
							'Movement, rotation, opacity, scale and blur while scrolling.',
							'blubiq'
						)
					),
					...sticky(),
				},
			},
			{
				title: __( 'With the mouse', 'blubiq' ),
				lock: {
					feature: 'advanced_effects',
					title: __( 'Advanced effects', 'blubiq' ),
					text: __( 'Follows the mouse and 3D tilt.', 'blubiq' ),
					kept: getPath( style, 'motion.mouse' ) !== undefined,
				},
				collapsed: true,
				advanced: true,
				
				fields: {
					'motion.mouse.track': lockField(
						'advanced_effects',
						__( 'Advanced effects', 'blubiq' ),
						false
					),
				},
			},
		],
		{}
	);
}






function motion(
	layoutType: boolean,
	design: boolean,
	hasEntrance: boolean,
	hasEffect = false,
	style?: unknown
): Record< string, StyleDef > {
	const ms: MotionTime = ( label, presets, [ min, max ] ) =>
		design
			? { type: 'number', label, min, max, step: 50 }
			: {
					type: 'select',
					label,
					options: [
						{
							value: '',
							label: __( 'Default', 'blubiq' ),
						},
						...presets.map( ( [ value, text ] ) => ( {
							value,
							label: text,
						} ) ),
					],
				};
	const fields: Record< string, StyleDef > = {
		'motion.entrance': {
			type: 'select',
			label: __( 'Entrance on the page', 'blubiq' ),
			options: [
				{ value: '', label: __( 'None', 'blubiq' ) },
				...freeOptions(
					FREE_ENTRANCE_OPTIONS,
					FREE_ENTRANCE,
					getPath( style, 'motion.entrance' )
				),
			],
			help: __(
				'Starts when the element enters the screen. Anyone who turned on “Reduce motion” in the accessibility settings of their phone or computer sees the element still.',
				'blubiq'
			),
		},
	};
	
	if ( hasEntrance ) {
		fields[ 'motion.duration' ] = ms(
			__( 'Duration', 'blubiq' ),
			[
				[ 400, __( 'Fast', 'blubiq' ) ],
				[ 700, __( 'Normal', 'blubiq' ) ],
				[ 1100, __( 'Slow', 'blubiq' ) ],
			],
			[ 100, 3000 ]
		);
	}
	
	
	if ( hasEntrance || hasEffect ) {
		fields[ 'motion.delay' ] = ms(
			__( 'Delay', 'blubiq' ),
			[ 100, 200, 300, 500, 800 ].map( ( value ) => [
				value,
				`${ String( value / 1000 ).replace( '.', ',' ) } s`,
			] ),
			[ 0, 3000 ]
		);
		if ( layoutType ) {
			fields[ 'motion.stagger' ] = {
				...ms(
					__( 'Inner elements one after another', 'blubiq' ),
					[
						[ 80, __( 'Quick', 'blubiq' ) ],
						[ 150, __( 'Normal', 'blubiq' ) ],
						[
							250,
							_x( 'Slow', 'masculine, style speed', 'blubiq' ),
						],
					],
					[ 0, 1000 ]
				),
				help: __(
					'Instead of entering all together, the inner elements enter in sequence.',
					'blubiq'
				),
			};
		}
		fields[ 'motion.repeat' ] = {
			type: 'toggle',
			label: __( 'Repeat every time it becomes visible again', 'blubiq' ),
			help: __(
				'The animation restarts when the element leaves the screen completely and comes back in, scrolling down or up.',
				'blubiq'
			),
		};
		
	}
	fields[ 'motion.hover' ] = {
		type: 'select',
		label: __( 'Hover effect', 'blubiq' ),
		options: [
			{ value: '', label: __( 'None', 'blubiq' ) },
			...freeOptions(
				FREE_HOVER_OPTIONS,
				FREE_HOVER,
				getPath( style, 'motion.hover' )
			),
		],
		help: __(
			'It only shows when you hover over the element and with keyboard focus. Anyone who has turned on “Reduce motion” in their phone or computer accessibility settings sees the element still.',
			'blubiq'
		),
	};
	
	fields[ 'motion.hoverDuration' ] = {
		type: 'number',
		label: __( 'Hover effect duration (ms)', 'blubiq' ),
		min: 50,
		max: 3000,
		step: 50,
		requires: 'motion.hover',
		help: __(
			'300 is the normal duration. Higher, the effect arrives more slowly; longer animations (wobbles, pulses) stretch proportionally.',
			'blubiq'
		),
	};
	fields[ 'motion.parallax' ] = design
		? ( {
				...measure( __( 'Parallax', 'blubiq' ), {
					units: [ 'px', 'vh', '%', 'rem', 'em', 'vw' ],
					ranges: {
						px: { min: -200, max: 200, step: 5 },
						vh: { min: -50, max: 50, step: 1 },
						'%': { min: -100, max: 100, step: 1 },
						rem: { min: -15, max: 15, step: 0.5 },
						em: { min: -15, max: 15, step: 0.5 },
						vw: { min: -50, max: 50, step: 1 },
					},
				} ),
				responsive: undefined,
				help: __(
					'While the page scrolls, the element moves vertically by this amount, first one way and then the other: positive is faster than the scroll, negative slower, and it adds depth. In vh the amount follows the screen height, in percent the element’s.',
					'blubiq'
				),
			} as StyleDef )
		: {
				type: 'select',
				label: __( 'Parallax', 'blubiq' ),
				options: [
					{ value: '', label: __( 'None', 'blubiq' ) },
					{
						value: -80,
						label: __( 'Slower, strong', 'blubiq' ),
					},
					{
						value: -40,
						label: __( 'Slower', 'blubiq' ),
					},
					{
						value: 40,
						label: __( 'Faster', 'blubiq' ),
					},
					{
						value: 80,
						label: __( 'Faster, strong', 'blubiq' ),
					},
				],
				help: __(
					'The element scrolls at a different speed from the page and adds depth.',
					'blubiq'
				),
			};
	
	
	
	return paidFields(
		'motion',
		{
			...fields,
			'motion.loop.y': lockField(
				'advanced_effects',
				__( 'Advanced effects', 'blubiq' ),
				[ 'scrub', 'every', 'loop' ].some(
					( key ) => getPath( style, `motion.${ key }` ) !== undefined
				),
				__(
					'Follows scrolling, repetition at intervals and continuous animation.',
					'blubiq'
				)
			),
		},
		{ ms }
	);
}

function position(): Record< string, StyleDef > {
	return {
		'position.type': {
			type: 'select',
			label: __( 'Positioning', 'blubiq' ),
			options: opts( [
				[ 'static', __( 'Normal', 'blubiq' ) ],
				[ 'relative', __( 'Relative', 'blubiq' ) ],
				[ 'absolute', __( 'Absolute', 'blubiq' ) ],
				[ 'sticky', __( 'Fixed while scrolling', 'blubiq' ) ],
				[ 'fixed', __( 'Fixed in the window', 'blubiq' ) ],
			] ),
		},
		
		'position.inset': {
			type: 'sides',
			label: __( 'Distance from the edges', 'blubiq' ),
			free: 'length',
			keys: {
				top: 'position.top',
				right: 'position.right',
				bottom: 'position.bottom',
				left: 'position.left',
			},
		},
		'position.zIndex': {
			type: 'number',
			label: __( 'Layer (z-index)', 'blubiq' ),
			min: -10,
			max: 1000,
		},
	};
}






export function styleUpdate(
	style: unknown,
	key: string,
	perDevice: boolean,
	device: DeviceKey,
	next: unknown
): PathUpdate {
	
	
	if ( key === 'background.effect.type' && ! next ) {
		return getPath( style, 'background.effect' ) === undefined
			? {}
			: { unset: [ 'style.background.effect' ] };
	}
	const current = getPath( style, key );
	const path = `style.${ key }`;
	let update: PathUpdate;
	if ( perDevice ) {
		update = updateFor( path, current, device, next );
	} else if ( next === undefined ) {
		update = current === undefined ? {} : { unset: [ path ] };
	} else {
		update = { set: { [ path ]: next } };
	}
	
	const followers = DEPENDENT[ key ]?.( style );
	if ( next === undefined && update.unset && followers?.length ) {
		const unset = [
			...update.unset,
			...followers
				.filter( ( k ) => getPath( style, k ) !== undefined )
				.map( ( k ) => `style.${ k }` ),
		];
		
		const parent = key.slice( 0, key.indexOf( '.' ) );
		const others = Object.keys(
			( getPath( style, parent ) as Record< string, unknown > ) ?? {}
		).filter(
			( k ) => ! [ key, ...followers ].includes( `${ parent }.${ k }` )
		);
		return {
			unset:
				parent && ! others.length
					? [ `style.${ parent }` ]
					: Array.from( new Set( unset ) ),
		};
	}
	
	const effect = /^(motion\.scroll\.(?:opacity|scale|blur))\.direction$/.exec(
		key
	);
	if ( effect && next === undefined ) {
		return styleUpdate( style, effect[ 1 ], perDevice, device, undefined );
	}
	
	const shape = /^shapes\.(top|bottom)\.type$/.exec( key );
	if ( shape && next === undefined ) {
		const other = shape[ 1 ] === 'top' ? 'bottom' : 'top';
		return getPath( style, `shapes.${ other }` ) === undefined
			? { unset: [ 'style.shapes' ] }
			: { unset: [ `style.shapes.${ shape[ 1 ] }` ] };
	}
	
	let removed = key;
	let removedPath = path;
	for (
		let dot = removed.lastIndexOf( '.' );
		dot > 0 && update.unset?.includes( removedPath );
		dot = removed.lastIndexOf( '.' )
	) {
		const parentKey = removed.slice( 0, dot );
		const parent = getPath( style, parentKey );
		const others =
			parent && typeof parent === 'object'
				? Object.keys( parent ).filter(
						( k ) => k !== removed.slice( dot + 1 )
					)
				: [];
		if ( others.length ) {
			break;
		}
		const parentPath = `style.${ parentKey }`;
		update = {
			...update,
			unset: update.unset!.map( ( p ) =>
				p === removedPath ? parentPath : p
			),
		};
		removed = parentKey;
		removedPath = parentPath;
	}
	return update;
}







const DEPENDENT: Record< string, ( style: unknown ) => string[] > = {
	'background.image': () => [
		'background.resolution',
		'background.position',
		'background.x',
		'background.y',
		'background.size',
		'background.width',
		'background.repeat',
		'background.fixed',
	],
	'motion.entrance': ( style ) =>
		getPath( style, 'motion.text' ) !== undefined ||
		getPath( style, 'motion.image' ) !== undefined
			? [ 'motion.duration', 'motion.stagger', 'motion.scrub' ]
			: [
					'motion.duration',
					'motion.delay',
					'motion.stagger',
					'motion.repeat',
					'motion.every',
					'motion.scrub',
				],
	'motion.text': ( style ) => [
		'motion.textDuration',
		'motion.effectColor',
		...( getPath( style, 'motion.entrance' ) === undefined
			? [ 'motion.delay', 'motion.repeat', 'motion.every' ]
			: [] ),
	],
	'motion.image': ( style ) => [
		'motion.imageDuration',
		'motion.effectColor',
		...( getPath( style, 'motion.entrance' ) === undefined
			? [ 'motion.delay', 'motion.repeat', 'motion.every' ]
			: [] ),
	],
	'border.color': () => [ 'border.opacity' ],
};

 
export function getPath( source: unknown, path: string ): unknown {
	return path
		.split( '.' )
		.reduce< unknown >(
			( value, key ) =>
				value && typeof value === 'object'
					? ( value as Record< string, unknown > )[ key ]
					: undefined,
			source
		);
}
