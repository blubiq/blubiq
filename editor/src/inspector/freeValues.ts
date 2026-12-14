



import { __ } from '../i18n';

 
export type FreeKind = 'length' | 'shadow' | 'color' | 'lineHeight';


const LENGTH =
	/^(0|-?\d+(\.\d+)?(px|rem|em|%|vw|vh|svh|dvh|ch|fr)|auto|(clamp|min|max|calc)\(.+\)|var\(--zz-v-[a-z][a-z0-9-]{0,39}\))$/;

export const isLength = ( value: string ) =>
	value.length <= 120 && LENGTH.test( value );

export const isColorLiteral = ( value: string ) =>
	value.length <= 80 &&
	( /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(
		value
	) ||
		/^(rgb|rgba|hsl|hsla|oklch)\(.+\)$/.test( value ) ||
		/^var\(--zz-v-[a-z][a-z0-9-]{0,39}\)$/.test( value ) );

 
export const isShadow = ( value: string ) =>
	value.length <= 200 && ! /[;{}<>\\]/.test( value );

const NUMBER = /^\d+(\.\d+)?$/;

 
export function freeValueError( kind: FreeKind, value: string ): string | null {
	if ( value === '' ) {
		return null;
	}
	switch ( kind ) {
		case 'length':
			return isLength( value )
				? null
				: __(
						'Invalid size: use for example 24px, 1.5rem, 50%, auto or clamp().',
						'blubiq'
					);
		case 'lineHeight':
			return NUMBER.test( value ) || isLength( value )
				? null
				: __(
						'Use a number (e.g. 1.5) or a size (e.g. 28px).',
						'blubiq'
					);
		case 'shadow':
			return isShadow( value )
				? null
				: __(
						'Invalid shadow: use for example 0 4px 12px rgb(0 0 0 / 15%).',
						'blubiq'
					);
		case 'color':
			return isColorLiteral( value )
				? null
				: __( 'Use #rrggbb, rgb(), hsl() or oklch().', 'blubiq' );
	}
}

 
export function parseFreeValue( kind: FreeKind, value: string ): unknown {
	if ( value === '' ) {
		return undefined;
	}
	return kind === 'lineHeight' && NUMBER.test( value )
		? Number( value )
		: value;
}

export const freeValuePlaceholder: Record< FreeKind, string > = {
	length: '24px',
	lineHeight: '1.5',
	shadow: '0 4px 12px rgb(0 0 0 / 15%)',
	color: '#1f4bff',
};
