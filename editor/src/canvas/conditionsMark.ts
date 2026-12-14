









import { EyeOff, Lock } from 'lucide-static';

 
export const CONDITIONS_MARK = 'zz-has-conditions';

const VIOLET = '#a184ce';
const OFF_WHITE = '#f8f8f4';

 
export function iconUrl( svg: string, color: string ): string {
	const clean = svg
		.trim()
		.replace( /\s+/g, ' ' )
		.replace( /currentColor/g, color );
	return `url("data:image/svg+xml,${ encodeURIComponent( clean ) }")`;
}






export function conditionsMarkCss( previewClass: string ): string {
	const on = `html:not(.${ previewClass }) .${ CONDITIONS_MARK }`;
	return `
/* «Mostra solo se» (ZB-1561): tratteggio e lucchetto; position solo se l'elemento non ne ha già una (:where, specificità zero). */
:where(${ on }) { position: relative; }
${ on } { outline: 1px dashed ${ VIOLET }; outline-offset: -1px; }
${ on }::after { content: ""; position: absolute; top: 4px; right: 4px; z-index: 3; width: 20px; height: 20px; border-radius: 6px; background: ${ VIOLET } ${ iconUrl(
		Lock,
		OFF_WHITE
	) } center / 12px 12px no-repeat; pointer-events: none; }
${ on }.zz-locked::after { background-image: ${ iconUrl( EyeOff, OFF_WHITE ) }; }
`;
}
