





import { __ } from '../i18n';

export type TextStyleChoice =
	| ''
	| 'uppercase'
	| 'lowercase'
	| 'capitalize'
	| 'italic'
	| 'oblique'
	| 'normal';

export const textStyleOptions = (): { value: string; label: string }[] => [
	{ value: 'uppercase', label: __( 'Uppercase', 'blubiq' ) },
	{ value: 'lowercase', label: __( 'Lowercase', 'blubiq' ) },
	{ value: 'capitalize', label: __( 'Capitalize', 'blubiq' ) },
	{ value: 'italic', label: __( 'Italic', 'blubiq' ) },
	{ value: 'oblique', label: __( 'Oblique', 'blubiq' ) },
	{ value: 'normal', label: __( 'Normal', 'blubiq' ) },
];

interface Typography {
	transform?: unknown;
	style?: unknown;
	italic?: unknown;
}

 
export function textStyleOf( typography: unknown ): TextStyleChoice {
	const t = ( typography ?? {} ) as Typography;
	if (
		t.transform === 'uppercase' ||
		t.transform === 'lowercase' ||
		t.transform === 'capitalize'
	) {
		return t.transform;
	}
	if ( t.style === 'italic' || t.style === 'oblique' ) {
		return t.style;
	}
	if ( t.italic === true ) {
		return 'italic';
	}
	return t.transform === 'none' || t.style === 'normal' ? 'normal' : '';
}

 
export function textStyleValues(
	choice: TextStyleChoice
): Record< 'transform' | 'style' | 'italic', string | undefined > {
	switch ( choice ) {
		case 'uppercase':
		case 'lowercase':
		case 'capitalize':
			return { transform: choice, style: undefined, italic: undefined };
		case 'italic':
		case 'oblique':
			return { transform: undefined, style: choice, italic: undefined };
		case 'normal':
			return { transform: 'none', style: 'normal', italic: undefined };
		default:
			return {
				transform: undefined,
				style: undefined,
				italic: undefined,
			};
	}
}

 
export function textStyleCss(
	choice: TextStyleChoice
): Record< string, string > | null {
	if ( ! choice ) {
		return null;
	}
	const values = textStyleValues( choice );
	return {
		'text-transform': values.transform ?? 'none',
		'font-style': values.style ?? 'normal',
	};
}
