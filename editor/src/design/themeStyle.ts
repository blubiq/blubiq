





type Values = Record< string, unknown >;

 
export const THEME_WIDGETS = {
	buttons: 'button',
	images: 'image',
	fields: 'form',
} as const;

export type ThemeWidgetGroup = keyof typeof THEME_WIDGETS;

const isObject = ( value: unknown ): value is Values =>
	!! value && typeof value === 'object' && ! Array.isArray( value );








function setAt( target: Values, path: string, value: unknown ): void {
	const keys = path.split( '.' );
	let at = target;
	for ( const key of keys.slice( 0, -1 ) ) {
		if ( ! isObject( at[ key ] ) ) {
			at[ key ] = {};
		}
		at = at[ key ] as Values;
	}
	at[ keys[ keys.length - 1 ] ] = value;
}







function unsetAt( target: Values, path: string ): void {
	const keys = path.split( '.' );
	const trail: [ Values, string ][] = [];
	let at: unknown = target;
	for ( const key of keys ) {
		if ( ! isObject( at ) ) {
			return;
		}
		trail.push( [ at, key ] );
		at = at[ key ];
	}
	for ( let i = trail.length - 1; i >= 0; i-- ) {
		const [ parent, key ] = trail[ i ];
		if ( i === trail.length - 1 ) {
			delete parent[ key ];
		} else if (
			isObject( parent[ key ] ) &&
			! Object.keys( parent[ key ] as Values ).length
		) {
			delete parent[ key ];
		}
	}
}











export function applyStyleUpdate(
	style: Values | undefined,
	update: { set?: Record< string, unknown >; unset?: string[] }
): Values | undefined {
	if ( update.unset?.includes( 'style' ) ) {
		return undefined;
	}
	const next: Values = JSON.parse( JSON.stringify( style ?? {} ) );
	for ( const path of update.unset ?? [] ) {
		if ( path.startsWith( 'style.' ) ) {
			unsetAt( next, path.slice( 6 ) );
		}
	}
	for ( const [ path, value ] of Object.entries( update.set ?? {} ) ) {
		if ( path.startsWith( 'style.' ) ) {
			setAt( next, path.slice( 6 ), value );
		}
	}
	return Object.keys( next ).length ? next : undefined;
}









export function themeWidgetStyle(
	group: ThemeWidgetGroup,
	values: Values | undefined
): Values | undefined {
	if ( ! values ) {
		return undefined;
	}
	if ( isObject( values.style ) ) {
		return values.style;
	}
	const style: Values = {};
	const copy = ( from: string, to: string ) => {
		if ( values[ from ] !== undefined && values[ from ] !== '' ) {
			setAt( style, to, values[ from ] );
		}
	};
	if ( group === 'buttons' ) {
		copy( 'background', 'background.color' );
		copy( 'text', 'color' );
		copy( 'radius', 'radius' );
		copy( 'borderWidth', 'border.width' );
		copy( 'weight', 'typography.weight' );
		copy( 'transform', 'typography.transform' );
		if ( values.paddingY !== undefined || values.paddingX !== undefined ) {
			style.padding = {
				...( values.paddingY !== undefined
					? { top: values.paddingY, bottom: values.paddingY }
					: {} ),
				...( values.paddingX !== undefined
					? { right: values.paddingX, left: values.paddingX }
					: {} ),
			};
		}
	} else if ( group === 'images' ) {
		copy( 'radius', 'radius' );
		copy( 'shadow', 'shadow' );
	} else {
		copy( 'background', 'parts.field.background.color' );
		copy( 'text', 'parts.field.color' );
		copy( 'border', 'parts.field.border.color' );
		copy( 'focus', 'parts.field.focus.border.color' );
		copy( 'radius', 'parts.field.radius' );
		copy( 'borderWidth', 'parts.field.border.width' );
	}
	return Object.keys( style ).length ? style : undefined;
}
