import { emailMode, isEmailMode, styleAllowed } from '../email/mode';
import { exclusiveBackground } from '../email/background';
import { useEffect, useMemo, useState } from 'react';
import { __, sprintf } from '../i18n';
import type { DocNode, Operation, PropDef } from '../api/types';
import type { Level } from '../document/levels';
import { can } from '../permissions';
import { type Access, propAccess, styleAccess } from '../document/permissions';
import { type DeviceKey, updateFor, valueFor } from '../document/responsive';
import { describeNode, isResponsive, locate, pathTo } from '../document/tree';
import { typeLabel } from '../canvas/nodes';
import { GroupGuide } from './GroupGuide';
import { ElementConditionsPanel } from './ElementConditionsPanel';
import { EmailConditionsPanel } from './EmailConditionsPanel';
import { DeviceMark, ResponsiveField } from './DeviceMark';
import { DimensionsControl, type Side, SIDES } from '../inspector/Dimensions';
import { canvasNode } from '../canvas/frame';
import {
	applyInstant,
	instantCss,
	previewInstant,
	settleInstant,
} from '../canvas/instantStyle';
import { fontStack } from '../design/fonts';
import { Field } from '../inspector/Field';
import { FlexSizeField } from '../inspector/FlexItemFields';
import { ConvertToVariable } from '../variables/ConvertToVariable';
import { LabelExtraContext } from '../ui/InfoTip';
import type { ConvertField } from '../variables/convert';
import {
	fieldRows,
	getPath,
	hasLinkText,
	LINK_TYPES,
	linkedMeasure,
	type StyleDef,
	styleGroups,
	styleUpdate,
	whenList,
} from '../inspector/styleFields';
import { useBreakpoints } from '../document/useBreakpoints';
import { Details } from '../ui/Collapse';
import { Choice } from '../ui/controls';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { ProLock } from '../ui/ProLock';
import { getEditorStore, useEditorStore } from '../store';
import {
	fitRow,
	inRow as sideBySide,
	rowOf,
	rowOperations,
} from '../inspector/rowWidths';
import { parseNumber } from '../inspector/units';
import {
	type CanvasDefaults,
	useCanvasDefaults,
} from '../inspector/canvasDefaults';
import { useFontWeights } from '../inspector/fontWeights';
import { useProSlots } from '../proSlots';
import {
	type TextStyleChoice,
	textStyleCss,
	textStyleOf,
	textStyleValues,
} from '../inspector/textStyle';

 
export type StyleTab = 'content' | 'style' | 'advanced';

const tabOf = ( group: {
	advanced?: boolean;
	content?: boolean;
} ): StyleTab => {
	if ( group.content ) {
		return 'content';
	}
	return group.advanced ? 'advanced' : 'style';
};

interface StylePanelProps {
	node: DocNode;
	device: DeviceKey;
	run: ( operations: Operation[], label: string ) => void;
	 
	hint: ( current: unknown, onReset: () => void ) => React.ReactNode;
	



	tab?: StyleTab;
	



	scope?: 'node' | 'theme' | 'class';
	 
	only?: string[];
	



	fromClass?: ( key: string ) => string | undefined;
}









export function themeField( key: string, def: StyleDef ): boolean {
	return ! (
		key.startsWith( 'motion.' ) ||
		key === 'hover.text' ||
		key === 'hover.fill' ||
		key === 'customCss' ||
		key === 'customJs' ||
		key.startsWith( 'background.video' ) ||
		key.startsWith( 'background.slideshow' ) ||
		!! def.prop
	);
}

 
export function directionOf(
	node: DocNode,
	device: DeviceKey,
	bp: Parameters< typeof valueFor >[ 2 ]
): string {
	const own = valueFor( node.style?.direction, device, bp ).value;
	if ( typeof own === 'string' ) {
		return own;
	}
	return node.type === 'container' && node.props?.layout === 'row'
		? 'row'
		: 'column';
}







export function directionUpdate(
	node: DocNode,
	device: DeviceKey,
	next: string | undefined
): { set?: Record< string, unknown >; unset?: string[] } {
	const current = node.style?.direction;
	if ( device !== 'desktop' || node.type !== 'container' ) {
		return updateFor( 'style.direction', current, device, next );
	}
	const row = next === 'row' || next === 'row-reverse';
	const reverse = next === 'row-reverse' || next === 'column-reverse';
	const style =
		current === undefined && ! reverse
			? {}
			: updateFor(
					'style.direction',
					current,
					'desktop',
					reverse ? next : undefined
				);
	const set = { ...( style.set ?? {} ) };
	const unset = [ ...( style.unset ?? [] ) ];
	if ( next !== undefined && row ) {
		set[ 'props.layout' ] = 'row';
	} else if ( node.props?.layout !== undefined ) {
		unset.push( 'props.layout' );
	}
	return {
		...( Object.keys( set ).length ? { set } : {} ),
		...( unset.length ? { unset } : {} ),
	};
}

 
const modeIcons = ( def: StyleDef ) => def.icons;

 
const MOTION_WARNED = [
	'motion.entrance',
	'motion.duration',
	'motion.delay',
	'motion.stagger',
	'motion.repeat',
	'motion.every',
	'motion.text',
	'motion.image',
];

 
const MODE_KEYS: Record< string, Record< string, string[] > > = {
	'background.mode': {
		classic: [ 'background.color', 'background.image' ],
		gradient: [ 'background.gradient' ],
		video: [ 'background.video' ],
		slideshow: [ 'background.slideshow' ],
		effect: [ 'background.effect' ],
	},
	
	'text.state': {
		normal: [ 'color', 'motion.text', 'links.color', 'links.effect' ],
		hover: [ 'hover.color', 'hover.text', 'links.hover', 'links.duration' ],
	},
	
	'image.state': {
		normal: [ 'image.opacity', 'image.filter' ],
		hover: [ 'image.hover', 'image.duration' ],
	},
	'background.state': {
		normal: [ 'background' ],
		hover: [ 'hover.background', 'hover.fill' ],
	},
	'border.state': {
		normal: [ 'border', 'radius', 'shadow' ],
		hover: [ 'hover.border', 'hover.shadow' ],
	},
	'background.overlayMode': {
		color: [ 'background.overlay' ],
		gradient: [ 'background.overlayGradient' ],
	},
	'shapes.side': {
		top: [ 'shapes.top' ],
		bottom: [ 'shapes.bottom' ],
	},
};





export function initialMode( field: string, style: unknown ): string {
	const modes = Object.entries( MODE_KEYS[ field ] ?? {} );
	
	if ( field.endsWith( '.state' ) ) {
		return modes[ 0 ]?.[ 0 ] ?? '';
	}
	const used = modes.filter( ( [ , keys ] ) =>
		keys.some( ( key ) => getPath( style, key ) !== undefined )
	);
	const pick = field === 'shapes.side' ? used[ 0 ] : used.pop();
	return ( pick ?? modes[ 0 ] )?.[ 0 ] ?? '';
}

 
const layoutIcons = (
	key: 'justify' | 'align',
	direction: string
): Record< string, string > => {
	const row = direction.startsWith( 'row' );
	
	const axis = ( key === 'justify' ) === row ? 'h' : 'v';
	const values =
		key === 'justify'
			? [ 'start', 'center', 'end', 'between', 'around', 'evenly' ]
			: [ 'start', 'center', 'end', 'stretch' ];
	return Object.fromEntries(
		values.map( ( value ) => [ value, `${ key }-${ value }-${ axis }` ] )
	);
};

 
const styleKeysOf = ( key: string, def: StyleDef ): string[] => {
	if ( def.keys ) {
		return Object.values( def.keys );
	}
	if ( def.flexKeys ) {
		return Object.values( def.flexKeys );
	}
	
	return def.prop || def.type === 'mode' ? [] : [ key ];
};

 
export function layoutStyleKeys(
	type: string,
	links?: boolean
): Set< string > {
	return new Set(
		styleGroups(
			type,
			{ containers: [], radius: [], shadows: [] },
			'layout',
			
			{ motion: { entrance: 'fade' } },
			links
		).flatMap( ( group ) =>
			Object.entries( group.fields ).flatMap( ( [ key, def ] ) =>
				styleKeysOf( key, def )
			)
		)
	);
}





function fieldAccess(
	level: Level,
	node: DocNode,
	key: string,
	def: StyleDef,
	layoutKeys: Set< string >
): Access {
	
	if ( ! styleAllowed( emailMode(), styleKeysOf( key, def ), def.prop ) ) {
		return 'hidden';
	}
	if ( def.prop ) {
		return propAccess( level, node, def.prop, def );
	}
	const all = styleKeysOf( key, def ).map( ( each ) =>
		styleAccess(
			level,
			node,
			each,
			layoutKeys.has( each ) ? 'layout' : 'design'
		)
	);
	if ( all.includes( 'hidden' ) ) {
		return 'hidden';
	}
	return all.includes( 'locked' ) ? 'locked' : 'edit';
}





export function hasStyleFields( level: Level, node: DocNode ): boolean {
	if ( can( 'tokens', level ) || can( 'code', level ) ) {
		return true;
	}
	return Array.from( layoutStyleKeys( node.type ) ).some(
		( key ) => styleAccess( level, node, key, 'layout' ) !== 'hidden'
	);
}





export function styleTabs(
	level: Level,
	node: DocNode
): { style: boolean; advanced: boolean } {
	const layoutKeys = layoutStyleKeys( node.type );
	const groups = styleGroups(
		node.type,
		{ containers: [], radius: [], shadows: [] },
		level,
		node.style
	);
	const visible = ( fields: Record< string, StyleDef > ) =>
		Object.entries( fields ).some(
			( [ key, def ] ) =>
				def.type !== 'mode' &&
				fieldAccess( level, node, key, def, layoutKeys ) !== 'hidden'
		);
	return {
		style: groups.some(
			( g ) => tabOf( g ) === 'style' && visible( g.fields )
		),
		advanced: groups.some(
			( g ) => tabOf( g ) === 'advanced' && visible( g.fields )
		),
	};
}

 
export function StylePanel( {
	node,
	device,
	run,
	hint,
	tab = 'style',
	scope = 'node',
	only,
	fromClass,
}: StylePanelProps ) {
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens );
	const level = useEditorStore( ( s ) => s.level );
	const bp = useBreakpoints();
	
	const animatedParent = useEditorStore( ( s ) =>
		pathTo( s.document?.root, node.id )
			.slice( 0, -1 )
			.reverse()
			.find(
				( each ) =>
					each.type !== 'page' &&
					( each.style as { motion?: { entrance?: string } } )?.motion
						?.entrance
			)
	);
	const motionWarning = animatedParent
		? sprintf(
				/* translators: %s: Container name, e.g. Section. */
				__(
					'“%s”, which contains this element, already has an entrance animation: the two add up and the element moves twice. Usually one is enough.',
					'blubiq'
				),
				describeNode( animatedParent, typeLabel )
			)
		: undefined;
	
	const starts = useCanvasDefaults( node.id, [ node, device ] );
	 
	const startOf = ( key: string, def: StyleDef ) => {
		
		if ( def.type === 'font' ) {
			return font.family || undefined;
		}
		const start = starts[ key as keyof CanvasDefaults ];
		return def.type === 'box' && typeof start === 'string'
			? { top: start, right: start, bottom: start, left: start }
			: start;
	};
	
	const font = useFontWeights( node.id, [ node.style?.typography, device ] );
	
	const design = can( 'free_values', level );
	
	const components = useEditorStore( ( s ) => s.library.components );
	const linkText = useMemo(
		() =>
			node.type === 'component'
				? hasLinkText(
						components.find(
							( c ) =>
								`${ c.name }@${ c.version }` === node.component
						)?.props
					)
				: LINK_TYPES.includes( node.type ),
		[ node.type, node.component, components ]
	);
	
	const proVersion = useProSlots();
	const groups = useMemo(
		() =>
			styleGroups(
				node.type,
				{
					containers: Object.keys( tokens?.containers ?? {} ),
					radius: Object.keys( tokens?.radius ?? {} ),
					shadows: Object.keys( tokens?.shadows ?? {} ),
					fonts: Object.keys( tokens?.typography.fonts ?? {} ),
					spacing: Object.keys( tokens?.spacing ?? {} ),
				},
				level,
				node.style,
				linkText
			),
		// eslint-disable-next-line react-hooks/exhaustive-deps -- proVersion: l'estensione si è registrata (ZB-2121).
		[ node.type, tokens, level, node.style, linkText, proVersion ]
	);
	
	const fieldsFor = useMemo( () => {
		const cache = new Map< string, Record< string, ConvertField > >();
		return ( type: string ) => {
			if ( ! cache.has( type ) ) {
				cache.set(
					type,
					Object.assign(
						{},
						...styleGroups(
							type,
							{
								containers: Object.keys(
									tokens?.containers ?? {}
								),
								radius: Object.keys( tokens?.radius ?? {} ),
								shadows: Object.keys( tokens?.shadows ?? {} ),
								fonts: Object.keys(
									tokens?.typography.fonts ?? {}
								),
								spacing: Object.keys( tokens?.spacing ?? {} ),
							},
							level
						).map( ( group ) => group.fields )
					) as Record< string, ConvertField >
				);
			}
			return cache.get( type )!;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- proVersion: l'estensione si è registrata (ZB-2121).
	}, [ tokens, level, proVersion ] );
	
	const layoutKeys = useMemo(
		() => layoutStyleKeys( node.type, linkText ),
		// eslint-disable-next-line react-hooks/exhaustive-deps -- proVersion: l'estensione si è registrata (ZB-2121).
		[ node.type, linkText, proVersion ]
	);
	const accessOf = ( key: string, def: StyleDef ) =>
		fieldAccess( level, node, key, def, layoutKeys );

	
	const perDevice = ( def: PropDef, current: unknown ) =>
		def.type !== 'visibility' &&
		( !! def.responsive || isResponsive( current ) );

	const valueAt = ( key: string, def: PropDef ) => {
		const current = getPath( node.style, key );
		
		if ( key === 'background.repeat' && current === true ) {
			return 'repeat';
		}
		return perDevice( def, current )
			? valueFor( current, device, bp ).value
			: current;
	};

	
	
	
	const [ pending, setPending ] = useState< {
		id: string;
		device: DeviceKey;
		values: Record< string, { value: unknown; at: number } >;
	} >( { id: node.id, device, values: {} } );
	useEffect( () => {
		setPending( ( prev ) => {
			if ( prev.id !== node.id || prev.device !== device ) {
				return { id: node.id, device, values: {} };
			}
			
			const values = Object.fromEntries(
				Object.entries( prev.values ).filter(
					( [ key, entry ] ) =>
						Date.now() - entry.at < 5000 &&
						JSON.stringify( entry.value ) !==
							JSON.stringify(
								valueAt( key, { type: '', label: '' } )
							)
				)
			);
			return Object.keys( values ).length ===
				Object.keys( prev.values ).length
				? prev
				: { ...prev, values };
		} );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- si ricontrolla quando arriva lo stile salvato.
	}, [ node.id, node.style, device ] );
	const remember = ( key: string, value: unknown ) =>
		setPending( ( prev ) => ( {
			id: node.id,
			device,
			values: {
				...( prev.id === node.id && prev.device === device
					? prev.values
					: {} ),
				[ key ]: { value, at: Date.now() },
			},
		} ) );

	 
	const siteFont = ( fontKey: string ) => {
		const token = (
			tokens?.typography.fonts as
				| Record< string, { family: string; fallback?: string } >
				| undefined
		 )?.[ fontKey ];
		return token ? fontStack( token.family, token.fallback ) : undefined;
	};

	const change = ( key: string, def: PropDef, chosen: unknown ) => {
		let next = chosen;
		
		let others: Operation[] = [];
		const percent = parseNumber( chosen );
		const located =
			key === 'width' &&
			node.type === 'container' &&
			percent?.unit === '%'
				? locate( getEditorStore().getState().document, node.id )
				: null;
		const el = located?.parent ? canvasNode( node.id ) : null;
		if ( located?.parent && el && sideBySide( el ) ) {
			const row = rowOf( located.parent, located.index, device, bp );
			const fitted = fitRow( percent!.amount, row );
			next = `${ fitted.value }%`;
			others = rowOperations(
				located.parent,
				row,
				fitted.widths,
				device
			);
		}
		let update = styleUpdate(
			node.style,
			key,
			perDevice( def, getPath( node.style, key ) ),
			device,
			next
		);
		
		const mate = linkedMate( key, def as StyleDef );
		if ( mate ) {
			const [ mateKey, mateDef ] = mate;
			const other = styleUpdate(
				node.style,
				mateKey,
				perDevice( mateDef, getPath( node.style, mateKey ) ),
				device,
				linkedMeasure(
					valueAt( key, def ),
					next,
					valueAt( mateKey, mateDef )
				)
			);
			const set = { ...update.set, ...other.set };
			const unset = [
				...( update.unset ?? [] ),
				...( other.unset ?? [] ),
			];
			update = {
				...( Object.keys( set ).length ? { set } : {} ),
				...( unset.length ? { unset } : {} ),
			};
		}
		
		if ( isEmailMode() && key.startsWith( 'background.' ) ) {
			const extra = exclusiveBackground( node.style, key, next );
			if ( extra.set || extra.unset ) {
				const set = { ...update.set, ...extra.set };
				const unset = [
					...( update.unset ?? [] ),
					...( extra.unset ?? [] ),
				];
				update = {
					...( Object.keys( set ).length ? { set } : {} ),
					...( unset.length ? { unset } : {} ),
				};
			}
		}
		if ( update.set || update.unset ) {
			remember( key, next );
			
			settleInstant( node.id, key );
			if ( mate ) {
				settleInstant( node.id, mate[ 0 ] );
			}
			
			const instant = instantCss( key, next, node.type, siteFont );
			if ( instant ) {
				applyInstant(
					node.id,
					instant,
					!! ( def as StyleDef ).previewInner &&
						node.type === 'section'
				);
			}
			run(
				[ { op: 'update', nodeId: node.id, ...update }, ...others ],
				sprintf(
					/* translators: %s: Style field name. */
					__( 'Style: %s', 'blubiq' ),
					def.label
				)
			);
		}
	};

	 
	const changeProp = ( prop: string, def: PropDef, next: unknown ) => {
		const path = `props.${ prop }`;
		const current = node.props?.[ prop ];
		if ( next === undefined && current === undefined ) {
			return;
		}
		const update = updateFor(
			path,
			current,
			def.responsive || isResponsive( current ) ? device : 'desktop',
			next
		);
		if ( ! update.set && ! update.unset ) {
			return;
		}
		run(
			[ { op: 'update', nodeId: node.id, ...update } ],
			sprintf(
				/* translators: %s: Style field name. */
				__( 'Style: %s', 'blubiq' ),
				def.label
			)
		);
	};

	 
	const changeSides = (
		def: StyleDef,
		changes: Partial< Record< Side, string | undefined > >
	) => {
		const set: Record< string, unknown > = {};
		const unset: string[] = [];
		for ( const [ side, next ] of Object.entries( changes ) ) {
			const key = def.keys![ side as Side ];
			const update = styleUpdate( node.style, key, false, device, next );
			Object.assign( set, update.set );
			unset.push( ...( update.unset ?? [] ) );
			settleInstant( node.id, key );
			const instant = instantCss( key, next, node.type );
			if ( instant ) {
				applyInstant( node.id, instant );
			}
		}
		if ( Object.keys( set ).length || unset.length ) {
			run(
				[
					{
						op: 'update',
						nodeId: node.id,
						...( Object.keys( set ).length ? { set } : {} ),
						...( unset.length ? { unset } : {} ),
					},
				],
				sprintf(
					/* translators: %s: Style field name. */
					__( 'Style: %s', 'blubiq' ),
					def.label
				)
			);
		}
	};

	 
	
	
	
	const [ inUse, setInUse ] = useState< { id: string; keys: string[] } >( {
		id: node.id,
		keys: [],
	} );
	const using = ( key: string ) =>
		inUse.id === node.id && inUse.keys.includes( key );
	const markUse = ( key: string, active: boolean ) =>
		setInUse( ( prev ) => {
			const keys = prev.id === node.id ? prev.keys : [];
			if ( prev.id === node.id && keys.includes( key ) === active ) {
				return prev;
			}
			return {
				id: node.id,
				keys: active
					? [ ...keys, key ]
					: keys.filter( ( each ) => each !== key ),
			};
		} );
	const withUse = (
		key: string,
		preview: ( ( next: unknown ) => void ) | undefined
	) =>
		preview
			? ( next: unknown ) => {
					preview( next );
					markUse( key, next !== undefined );
				}
			: undefined;

	const previewStyle = ( key: string, def: StyleDef ) => {
		const own = previewCss( key, def );
		const mate = linkedMate( key, def );
		if ( ! own || ! mate ) {
			return own;
		}
		const other = previewCss( mate[ 0 ], mate[ 1 ] )!;
		const before = valueAt( key, def );
		const otherValue = valueAt( mate[ 0 ], mate[ 1 ] );
		return ( next: unknown ) => {
			own( next );
			const scaled = linkedMeasure( before, next, otherValue );
			other( typeof scaled === 'string' ? scaled : undefined );
		};
	};

	








	const previewCss = ( key: string, def: StyleDef ) => {
		
		if ( key.startsWith( 'hover.' ) ) {
			return undefined;
		}
		const inner = !! def.previewInner && node.type === 'section';
		return ( next: unknown ) => {
			if ( def.previewCss === 'background-image' ) {
				backgroundPreview( def, inner, next );
				return;
			}
			let decls =
				next === undefined
					? null
					: instantCss( key, next, node.type, siteFont );
			if ( ! decls && def.previewCss && typeof next === 'string' ) {
				decls = { [ def.previewCss ]: next };
			}
			previewInstant( node.id, key, decls, inner );
		};
	};

	 
	const backgroundPreview = (
		def: StyleDef,
		inner: boolean,
		next: unknown
	) => {
		const el = canvasNode( node.id );
		const target = inner
			? el?.querySelector< HTMLElement >( ':scope > .zz-section__inner' )
			: el;
		if ( ! target ) {
			return;
		}
		if ( typeof next !== 'string' ) {
			target.style.removeProperty( def.previewCss! );
			return;
		}
		const urls = (
			target.ownerDocument.defaultView
				?.getComputedStyle( target )
				.backgroundImage.match( /url\([^)]*\)/g ) ?? []
		).join( ', ' );
		target.style.setProperty(
			'background-image',
			urls ? `${ next }, ${ urls }` : next
		);
	};

	const layoutProp = node.props?.layout;
	const direction = directionOf( node, device, bp );
	
	const parent = locate(
		getEditorStore().getState().document,
		node.id
	)?.parent;
	const parentDirection =
		! parent || parent.props?.layout === 'grid'
			? 'column'
			: directionOf( parent, device, bp );

	
	const [ links, setLinks ] = useState< Record< string, boolean > >( {} );
	const isLinked = ( link: string ) => !! links[ `${ node.id }:${ link }` ];
	 
	function linkedMate(
		key: string,
		def: StyleDef
	): [ string, StyleDef ] | null {
		if ( ! def.link || ! isLinked( def.link ) ) {
			return null;
		}
		for ( const group of groups ) {
			for ( const [ other, otherDef ] of Object.entries(
				group.fields
			) ) {
				if (
					other !== key &&
					otherDef.link === def.link &&
					accessOf( other, otherDef ) === 'edit'
				) {
					return [ other, otherDef ];
				}
			}
		}
		return null;
	}
	const linkToggle = ( link: string ) => (
		<div key={ `${ node.id }-link-${ link }` } className="zz-style__link">
			<span className="zz-field__label">
				{ __( 'Width and height together', 'blubiq' ) }
			</span>
			<Button
				size="small"
				icon={ <Icon name={ isLinked( link ) ? 'link' : 'unlink' } /> }
				isPressed={ isLinked( link ) }
				label={
					isLinked( link )
						? __( 'Unlink width and height', 'blubiq' )
						: __(
								'Link width and height: they change together, in the same proportion',
								'blubiq'
							)
				}
				onClick={ () =>
					setLinks( ( prev ) => ( {
						...prev,
						[ `${ node.id }:${ link }` ]: ! isLinked( link ),
					} ) )
				}
			/>
		</div>
	);

	
	const [ modes, setModes ] = useState< Record< string, string > >( {} );
	
	const modeOf = ( field: string, def?: StyleDef ) =>
		modes[ `${ node.id }:${ field }` ] ??
		( initialMode( field, node.style ) ||
			String( def?.options?.[ 0 ]?.value ?? '' ) );
	const shownByMode = ( def: StyleDef, fields: Record< string, StyleDef > ) =>
		whenList( def ).every( ( when ) =>
			when.values.includes(
				fields[ when.field ]
					? modeOf( when.field, fields[ when.field ] )
					: initialMode( when.field, undefined )
			)
		);
	const modeField = ( key: string, def: StyleDef ) => (
		<div key={ `${ node.id }-${ key }` } className="zz-style__field">
			<Choice
				label={ def.label }
				hideLabel={ def.hideLabel }
				variant={ modeIcons( def ) ? 'icons' : 'segmented' }
				allowUnset={ false }
				options={ ( def.options ?? [] ).map( ( o ) => ( {
					value: String( o.value ),
					icon: modeIcons( def )?.[ String( o.value ) ],
					
					label: (
						MODE_KEYS[ key ]?.[ String( o.value ) ] ?? []
					).some(
						( each ) => getPath( node.style, each ) !== undefined
					)
						? `${ o.label } •`
						: o.label,
				} ) ) }
				value={ modeOf( key, def ) }
				onChange={ ( next ) =>
					setModes( ( prev ) => ( {
						...prev,
						[ `${ node.id }:${ key }` ]: next,
					} ) )
				}
			/>
		</div>
	);

	 
	 
	const flexSizeField = ( def: StyleDef, locked: boolean ) => {
		const keys = def.flexKeys!;
		const at = ( key: string ) =>
			valueFor( getPath( node.style, key ), device, bp ).value;
		return (
			<fieldset
				key={ `${ node.id }-flexSize-${ device }` }
				className={ locked ? 'zz-field-locked' : 'zz-style__field' }
				disabled={ locked }
			>
				<FlexSizeField
					label={ def.label }
					grow={ at( keys.grow ) }
					shrink={ at( keys.shrink ) }
					onChange={ ( next ) => {
						const updates = (
							[
								[ keys.grow, next.grow ],
								[ keys.shrink, next.shrink ],
							] as const
						 ).map( ( [ key, value ] ) =>
							styleUpdate( node.style, key, true, device, value )
						);
						const set = Object.assign(
							{},
							...updates.map( ( u ) => u.set ?? {} )
						);
						const unset = updates.flatMap( ( u ) => u.unset ?? [] );
						if ( Object.keys( set ).length || unset.length ) {
							run(
								[
									{
										op: 'update',
										nodeId: node.id,
										...( Object.keys( set ).length
											? { set }
											: {} ),
										...( unset.length ? { unset } : {} ),
									},
								],
								sprintf(
									/* translators: %s: Style field name. */
									__( 'Style: %s', 'blubiq' ),
									def.label
								)
							);
						}
					} }
				/>
			</fieldset>
		);
	};

	 
	const textStyleField = ( key: string, def: StyleDef, locked: boolean ) => (
		<fieldset
			key={ `${ node.id }-${ key }` }
			className={ locked ? 'zz-field-locked' : 'zz-style__field' }
			disabled={ locked }
		>
			<Field
				name={ key }
				def={ { ...def, type: 'select' } }
				value={ textStyleOf( node.style?.typography ) || undefined }
				onChange={ ( next ) => {
					const choice = ( next ?? '' ) as TextStyleChoice;
					const values = textStyleValues( choice );
					const updates = (
						[ 'transform', 'style', 'italic' ] as const
					 ).map( ( part ) =>
						styleUpdate(
							node.style,
							`typography.${ part }`,
							false,
							device,
							values[ part ]
						)
					);
					const set = Object.assign(
						{},
						...updates.map( ( u ) => u.set ?? {} )
					);
					const unset = updates.flatMap( ( u ) => u.unset ?? [] );
					if ( ! Object.keys( set ).length && ! unset.length ) {
						return;
					}
					const instant = textStyleCss( choice );
					if ( instant ) {
						applyInstant( node.id, instant );
					}
					run(
						[
							{
								op: 'update',
								nodeId: node.id,
								...( Object.keys( set ).length ? { set } : {} ),
								...( unset.length ? { unset } : {} ),
							},
						],
						sprintf(
							/* translators: %s: Style field name. */
							__( 'Style: %s', 'blubiq' ),
							def.label
						)
					);
				} }
			/>
		</fieldset>
	);

	 
	const weightDef = ( def: StyleDef, current: unknown ): StyleDef => {
		if ( ! font.weights || font.weights.length === 9 ) {
			return def;
		}
		const has = font.weights;
		return {
			...def,
			options: ( def.options ?? [] ).filter(
				( o ) =>
					has.includes( Number( o.value ) ) || o.value === current
			),
			help: sprintf(
				/* translators: 1: Font name, 2: Weights, e.g. 400, 700. */
				__( '%1$s only has these weights: %2$s.', 'blubiq' ),
				font.family,
				has.join( ', ' )
			),
		};
	};

	const layoutField = ( key: string, def: StyleDef, locked: boolean ) => {
		if ( def.type === 'containerType' ) {
			return (
				<fieldset
					key={ `${ node.id }-${ key }` }
					className={ locked ? 'zz-field-locked' : 'zz-style__field' }
					disabled={ locked }
				>
					<Choice
						label={ def.label }
						variant="segmented"
						allowUnset={ false }
						options={ ( def.options ?? [] ).map( ( o ) => ( {
							value: String( o.value ),
							label: o.label,
						} ) ) }
						value={ layoutProp === 'grid' ? 'grid' : 'flex' }
						onChange={ ( next ) => {
							if ( next === 'grid' ) {
								changeProp( 'layout', def, 'grid' );
							} else if ( layoutProp === 'grid' ) {
								changeProp( 'layout', def, undefined );
							}
						} }
					/>
				</fieldset>
			);
		}
		const current = node.style?.direction;
		return (
			<fieldset
				key={ `${ node.id }-${ key }-${ device }` }
				className={ locked ? 'zz-field-locked' : 'zz-style__field' }
				disabled={ locked }
			>
				<Choice
					label={ def.label }
					variant="icons"
					allowUnset={ false }
					options={ [
						{
							value: 'row',
							label: __( 'In a row', 'blubiq' ),
							icon: 'arrow-right',
						},
						{
							value: 'column',
							label: __( 'In a column', 'blubiq' ),
							icon: 'arrow-down',
						},
						{
							value: 'row-reverse',
							label: __( 'In a row, reversed', 'blubiq' ),
							icon: 'arrow-left',
						},
						{
							value: 'column-reverse',
							label: __(
								'In a column, from the bottom',
								'blubiq'
							),
							icon: 'arrow-up',
						},
					] }
					value={ direction }
					onChange={ ( next ) => {
						const update = directionUpdate(
							node,
							device,
							next || undefined
						);
						if ( update.set || update.unset ) {
							const instant = instantCss(
								'direction',
								next,
								node.type
							);
							if ( instant ) {
								applyInstant(
									node.id,
									instant,
									node.type === 'section'
								);
							}
							run(
								[
									{
										op: 'update',
										nodeId: node.id,
										...update,
									},
								],
								sprintf(
									/* translators: %s: Style field name. */
									__( 'Style: %s', 'blubiq' ),
									def.label
								)
							);
						}
					} }
				/>
				{ device !== 'desktop' &&
					hint( current, () =>
						run(
							[
								{
									op: 'update',
									nodeId: node.id,
									...updateFor(
										'style.direction',
										current,
										device,
										undefined
									),
								},
							],
							def.label
						)
					) }
			</fieldset>
		);
	};

	 
	const isPerDevice = ( key: string, def: StyleDef ): boolean => {
		if ( def.type === 'mode' || def.type === 'containerType' ) {
			return false;
		}
		if ( def.flexKeys || def.type === 'direction' ) {
			return true;
		}
		if ( def.prop ) {
			return (
				!! def.responsive || isResponsive( node.props?.[ def.prop ] )
			);
		}
		if ( def.keys || def.type === 'textStyle' ) {
			return false;
		}
		return perDevice( def, getPath( node.style, key ) );
	};

	const field = ( key: string, def: StyleDef, inRow: boolean ) => {
		
		if ( def.lock ) {
			return (
				<ProLock key={ `${ node.id }-${ key }-lock` } { ...def.lock } />
			);
		}
		const control = inRow ? (
			fieldControl( key, def, inRow )
		) : (
			<ResponsiveField
				key={ `${ node.id }-${ key }-device` }
				active={ isPerDevice( key, def ) }
				
				perDevice={ isResponsive(
					def.prop
						? node.props?.[ def.prop ]
						: getPath( node.style, key )
				) }
			>
				{ fieldControl( key, def, inRow ) }
			</ResponsiveField>
		);
		
		return def.heading
			? [
					<h4
						key={ `${ node.id }-${ key }-heading` }
						className="zz-style__subtitle"
					>
						{ def.heading }
					</h4>,
					control,
				]
			: control;
	};

	const fieldControl = ( key: string, def: StyleDef, inRow: boolean ) => {
		const locked = accessOf( key, def ) === 'locked';
		if ( def.type === 'mode' ) {
			return modeField( key, def );
		}
		if ( def.type === 'containerType' || def.type === 'direction' ) {
			return layoutField( key, def, locked );
		}
		if ( def.flexKeys ) {
			return flexSizeField( def, locked );
		}
		if ( def.type === 'textStyle' ) {
			return textStyleField( key, def, locked );
		}
		
		let shown: StyleDef = def;
		if ( key === 'justify' || key === 'align' ) {
			shown = {
				...def,
				icons: layoutIcons(
					key,
					layoutProp === 'grid' ? 'row' : direction
				),
			} as StyleDef;
		} else if ( key === 'alignSelf' ) {
			shown = {
				...def,
				icons: layoutIcons( 'align', parentDirection ),
			} as StyleDef;
		}
		if ( motionWarning && MOTION_WARNED.includes( key ) ) {
			shown = { ...shown, warning: motionWarning };
		}
		if ( key === 'typography.weight' ) {
			shown = weightDef( def, getPath( node.style, key ) );
		}
		if ( def.prop || def.keys ) {
			const keys = def.keys;
			const propValue = def.prop
				? ( ( def.responsive || isResponsive( node.props?.[ def.prop ] )
						? valueFor( node.props?.[ def.prop ], device, bp ).value
						: node.props?.[ def.prop ] ) ?? def.default )
				: undefined;
			return (
				<fieldset
					key={ `${ node.id }-${ key }-${ device }` }
					className={ locked ? 'zz-field-locked' : 'zz-style__field' }
					disabled={ locked }
				>
					{ keys ? (
						<DimensionsControl
							label={ def.label }
							values={
								Object.fromEntries(
									SIDES.map( ( side ) => [
										side,
										getPath( node.style, keys[ side ] ),
									] )
								) as Record< Side, unknown >
							}
							tokens={ [] }
							free={ design }
							onChange={ ( changes ) =>
								changeSides( def, changes )
							}
							onPreview={ ( changes ) => {
								
								for ( const [ side, next ] of Object.entries(
									changes
								) ) {
									const sideKey = keys[ side as Side ];
									previewInstant(
										node.id,
										sideKey,
										next === undefined
											? null
											: instantCss(
													sideKey,
													next,
													node.type
												)
									);
								}
							} }
						/>
					) : (
						<Field
							name={ key }
							def={ def }
							free={ design ? def.free : undefined }
							value={ propValue }
							onChange={ ( next ) =>
								changeProp( def.prop!, def, next )
							}
							onPreview={
								def.preview
									? ( next ) => {
											const el = canvasNode( node.id );
											if ( next === undefined ) {
												el?.style.removeProperty(
													def.preview!
												);
											} else {
												el?.style.setProperty(
													def.preview!,
													next
												);
											}
										}
									: undefined
							}
						/>
					) }
					{ def.prop &&
						( def.responsive ||
							isResponsive( node.props?.[ def.prop ] ) ) &&
						hint( node.props?.[ def.prop ], () =>
							changeProp( def.prop!, def, undefined )
						) }
				</fieldset>
			);
		}
		const current = getPath( node.style, key );
		const chosen =
			pending.id === node.id && pending.device === device
				? pending.values[ key ]
				: undefined;
		let value = perDevice( def, current )
			? valueFor( current, device, bp ).value
			: current;
		if ( chosen ) {
			value = chosen.value;
		}
		return (
			<fieldset
				key={ `${ node.id }-${ key }-${ device }` }
				className={ `${ locked ? 'zz-field-locked' : 'zz-style__field' }${
					def.nested ? ' zz-style__field--nested' : ''
				}` }
				disabled={ locked }
			>
				{   }
				<LabelExtraContext.Provider
					value={
						design && scope !== 'theme' && ! locked ? (
							<ConvertToVariable
								fieldKey={ key }
								type={ def.type }
								label={ shown.label }
								value={ value }
								nodeId={ scope === 'node' ? node.id : null }
								fieldsFor={ fieldsFor }
								onConvert={ ( ref ) => change( key, def, ref ) }
								run={ run }
							/>
						) : null
					}
				>
					<Field
						name={ key }
						
						def={
							inRow && shown.short
								? { ...shown, label: shown.short }
								: shown
						}
						free={ design ? def.free : undefined }
						value={ value }
						placeholder={ startOf( key, def ) }
						onChange={ ( next ) => change( key, def, next ) }
						onPreview={ withUse( key, previewStyle( key, def ) ) }
						onPreviewBox={ withUse(
							key,
							previewStyle( key, def )
						) }
					/>
				</LabelExtraContext.Provider>
				{ perDevice( def, current ) &&
					hint( current, () => change( key, def, undefined ) ) }
				{ value === undefined && fromClass?.( key ) && (
					
					<span className="zz-class-mark">
						{ sprintf(
							/* translators: %s: Class name, e.g. card. */
							__( 'From the class .%s', 'blubiq' ),
							fromClass( key ) ?? ''
						) }
					</span>
				) }
			</fieldset>
		);
	};

	return (
		<div className="zz-style">
			{ groups
				.filter(
					( group ) =>
						tabOf( group ) === tab &&
						( ! only || only.includes( group.title ) )
				)
				.map( ( group ) => ( {
					...group,
					fields: Object.fromEntries(
						Object.entries( group.fields ).filter(
							( [ key, def ] ) =>
								accessOf( key, def as StyleDef ) !== 'hidden' &&
								
								! (
									( def as StyleDef ).onlyIfSet &&
									( def as StyleDef ).prop &&
									node.props?.[
										( def as StyleDef ).prop!
									] === undefined
								) &&
								
								( scope === 'node' ||
									themeField( key, def as StyleDef ) ) &&
								
								( ( def as StyleDef ).grid === undefined ||
									( def as StyleDef ).grid ===
										( layoutProp === 'grid' ) ) &&
								
								! (
									key === 'props.columns' &&
									node.props?.columns === undefined &&
									styleAccess(
										level,
										node,
										'grid',
										'design'
									) === 'edit'
								) &&
								shownByMode(
									def as StyleDef,
									group.fields as Record< string, StyleDef >
								) &&
								( ! ( def as StyleDef ).onlyWith ||
									(
										def as StyleDef
									 ).onlyWith!.values.includes(
										String(
											valueFor(
												getPath(
													node.style,
													( def as StyleDef )
														.onlyWith!.key
												),
												device,
												bp
											).value
										)
									) ) &&
								
								( [] as string[] )
									.concat(
										( def as StyleDef ).requires ?? []
									)
									.every(
										( path ) =>
											using( path ) ||
											
											getPath(
												path.startsWith( 'props.' )
													? node
													: node.style,
												path
											) !== undefined
									)
						)
					),
				} ) )
				
				.filter( ( group ) =>
					Object.values( group.fields ).some(
						( def ) => def.type !== 'mode'
					)
				)
				.map( ( group, index ) => [
					<Details
						key={ `${ node.id }-${ group.title }` }
						className="zz-style__group"
						summaryClassName="zz-style__title"
						summary={ group.title }
						
						aside={ <GroupGuide title={ group.title } /> }
						
						
						defaultOpen={
							index === 0 &&
							! ( isEmailMode() && node.type === 'page' )
						}
					>
						{ group.lock && (
							<ProLock
								key={ `${ node.id }-group-lock` }
								{ ...group.lock }
							/>
						) }
						<div className="zz-style__fields zz-stagger">
							{ ! group.lock &&
								fieldRows(
									Object.entries( group.fields ) as [
										string,
										StyleDef,
									][]
								).map( ( row ) => {
									const first = row[ 0 ][ 1 ];
									if ( ! first.row ) {
										const [ key ] = row[ 0 ];
										
										const pair = first.link
											? Object.entries(
													group.fields
												).filter(
													( [ , each ] ) =>
														( each as StyleDef )
															.link === first.link
												)
											: [];
										if (
											pair.length > 1 &&
											pair[ 0 ][ 0 ] === key
										) {
											return [
												linkToggle( first.link! ),
												field( key, first, false ),
											];
										}
										return field( key, first, false );
									}
									const label = first.rowLabel;
									return (
										<div
											key={ `${ node.id }-row-${ first.row }` }
											className="zz-style__row"
											role="group"
											aria-label={ label }
										>
											{ label && (
												<span className="zz-field__label zz-style__row-label">
													{ label }
													{   }
													{ row.some(
														( [ key, def ] ) =>
															isPerDevice(
																key,
																def
															)
													) && <DeviceMark /> }
												</span>
											) }
											<div
												className="zz-style__row-fields"
												style={ {
													gridTemplateColumns: `repeat(${ row.length }, minmax(0, 1fr))`,
												} }
											>
												{ row.map( ( [ key, def ] ) =>
													field( key, def, true )
												) }
											</div>
										</div>
									);
								} ) }
						</div>
					</Details>,
					
					scope === 'node' &&
						'visibility' in group.fields &&
						( isEmailMode() ? (
							
							<EmailConditionsPanel
								key={ `${ node.id }-conditions` }
								node={ node }
							/>
						) : (
							<ElementConditionsPanel
								key={ `${ node.id }-conditions` }
								node={ node }
							/>
						) ),
				] ) }
		</div>
	);
}
