









import { DEVICES, deviceIcon, type Device } from '../document/responsive';
import { Icon } from '../ui/Icon';
import { flagUrl, languageFlag } from '../ui/flags';

export { languageFlag };







export function flagSvg( code: string ): string {
	const url = flagUrl( code );
	if ( url ) {
		return `<img src="${ url }" alt="" width="20" height="15" loading="lazy" decoding="async">`;
	}
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 16" width="20" height="14" focusable="false"><rect width="24" height="16" rx="2" fill="#d9dbe1"/><text x="12" y="11.4" font-family="sans-serif" font-size="8.5" font-weight="700" text-anchor="middle" fill="#4a4d57">${ code
		.slice( 0, 2 )
		.toUpperCase() }</text></svg>`;
}







export const flagImage = ( code: string ): string =>
	flagUrl( code ) ||
	`data:image/svg+xml;charset=utf-8,${ encodeURIComponent(
		flagSvg( code )
	) }`;

 
const CHROME =
	'<path d="M12 12L2.47 6.5A11 11 0 0 1 21.53 6.5Z" fill="#EA4335"/>' +
	'<path d="M12 12L21.53 6.5A11 11 0 0 1 12 23Z" fill="#FBBC05"/>' +
	'<path d="M12 12L12 23A11 11 0 0 1 2.47 6.5Z" fill="#34A853"/>' +
	'<circle cx="12" cy="12" r="5.3" fill="#fff"/><circle cx="12" cy="12" r="4" fill="#4285F4"/>';

const APPLE =
	'<path d="M12 7.6c-1.2-1.4-4.6-1.4-5.9 1.6-1.3 3 .9 8.4 3 9 1 .3 1.7-.4 2.9-.4s1.9.7 2.9.4c2.1-.6 4.3-6 3-9-1.3-3-4.7-3-5.9-1.6z"/>' +
	'<path d="M12 7.3c0-2 1-3.4 2.6-4 .1 2-1 3.5-2.6 4z"/>';

 
const LOGOS: Record< string, string > = {
	Chrome: CHROME,
	ChromeOS: CHROME,
	Firefox:
		'<circle cx="12" cy="12" r="11" fill="#FF7139"/><circle cx="11.2" cy="13.2" r="7.6" fill="#7542E5"/><circle cx="14.2" cy="9.6" r="5.6" fill="#FF7139"/><circle cx="14.6" cy="9.2" r="2.6" fill="#FFBD4F"/>',
	Safari: '<circle cx="12" cy="12" r="11" fill="#0A84FF"/><circle cx="12" cy="12" r="9" fill="none" stroke="#fff" stroke-width=".8" stroke-dasharray=".6 1.9"/><polygon points="12,12 15.4,8.6 13.8,13.8" fill="#FF3B30"/><polygon points="12,12 8.6,15.4 10.2,10.2" fill="#fff"/><polygon points="12,12 13.8,13.8 8.6,15.4" fill="#d9d9de"/>',
	Edge: '<circle cx="12" cy="12" r="11" fill="#0F7DC2"/><path d="M17.6 12H6.6a5.5 5.5 0 1 1 1.7 3.9" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/><path d="M4 14.5a8 8 0 0 0 14 3" fill="none" stroke="#3DD68C" stroke-width="2" stroke-linecap="round"/>',
	Opera: '<circle cx="12" cy="12" r="11" fill="#FF1B2D"/><ellipse cx="12" cy="12" rx="3.4" ry="6" fill="none" stroke="#fff" stroke-width="2.4"/>',
	'Samsung Internet':
		'<circle cx="12" cy="12" r="11" fill="#6C4CF1"/><ellipse cx="12" cy="12" rx="6.5" ry="3.3" transform="rotate(-30 12 12)" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="1.9" fill="#fff"/>',
	Brave: '<path d="M12 1.8l7.4 2.6-1.1 11L12 22.2l-6.3-6.8-1.1-11z" fill="#FB542B"/><path d="M12 7l3.2 1.4-.5 4.2L12 15.4l-2.7-2.8-.5-4.2z" fill="#fff"/>',
	Windows:
		'<path fill="#0078D4" d="M2 4.2l8.7-1.2v8H2zM11.8 2.9L22 1.5v9.5H11.8zM2 12.9h8.7v8L2 19.8zM11.8 12.9H22v9.6l-10.2-1.4z"/>',
	macOS: `<g fill="#6e6e78">${ APPLE }</g>`,
	iOS: `<rect x="1" y="1" width="22" height="22" rx="6" fill="#0A84FF"/><g fill="#fff" transform="translate(4.8 4.8) scale(.6)">${ APPLE }</g>`,
	Android:
		'<path d="M4.5 15.5a7.5 7.5 0 0 1 15 0z" fill="#3DDC84"/><path d="M7.2 6.4L5.6 3.6M16.8 6.4l1.6-2.8" stroke="#3DDC84" stroke-width="1.3" stroke-linecap="round"/><circle cx="9.2" cy="11.8" r=".95" fill="#fff"/><circle cx="14.8" cy="11.8" r=".95" fill="#fff"/><rect x="4.5" y="16.5" width="15" height="4" rx="2" fill="#3DDC84"/>',
	Linux: '<ellipse cx="12" cy="13.6" rx="6.2" ry="8.2" fill="#2b2b30" stroke="#8d8d96" stroke-width=".7"/><ellipse cx="12" cy="15.6" rx="3.5" ry="5.2" fill="#f2f2f5"/><circle cx="9.9" cy="8.8" r="1.3" fill="#fff"/><circle cx="14.1" cy="8.8" r="1.3" fill="#fff"/><circle cx="10.1" cy="8.9" r=".55" fill="#000"/><circle cx="13.9" cy="8.9" r=".55" fill="#000"/><polygon points="10.2,10.6 13.8,10.6 12,12.6" fill="#F5B800"/><ellipse cx="8.4" cy="21.4" rx="2.8" ry="1.3" fill="#F5B800"/><ellipse cx="15.6" cy="21.4" rx="2.8" ry="1.3" fill="#F5B800"/>',
};

const logoSvg = ( inner: string ) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" focusable="false">${ inner }</svg>`;

 
const countryCode = ( value: string ): string =>
	/^[A-Za-z]{2}$/.test( value ) ? value.toUpperCase() : '';








export function ValueIcon( { part, value }: { part: string; value: string } ) {
	let html = '';
	let icon = '';
	switch ( part ) {
		case 'browser':
			html = LOGOS[ value ] ? logoSvg( LOGOS[ value ] ) : '';
			icon = html ? '' : 'globe';
			break;
		case 'os':
			html = LOGOS[ value ] ? logoSvg( LOGOS[ value ] ) : '';
			icon = html ? '' : 'monitor';
			break;
		case 'device':
			icon = ( DEVICES as string[] ).includes( value )
				? deviceIcon( value as Device )
				: 'devices';
			break;
		case 'country': {
			const code = countryCode( value );
			if ( code ) {
				html = flagSvg( code );
			} else {
				icon = 'globe';
			}
			break;
		}
		case 'language':
		case 'sitelang': {
			const code = languageFlag( value );
			if ( code ) {
				html = flagSvg( code );
			} else {
				icon = 'globe';
			}
			break;
		}
		default:
			return null;
	}
	return (
		<span
			className={ `zz-stats-vicon${
				part === 'country' || part === 'language' || part === 'sitelang'
					? ' is-flag'
					: ''
			}` }
			aria-hidden="true"
		>
			{ html ? (
				<span
					className="zz-stats-vicon__svg"
					
					dangerouslySetInnerHTML={ { __html: html } }
				/>
			) : (
				<Icon name={ icon } size={ 16 } />
			) }
		</span>
	);
}










export function WithIcon( {
	part,
	value,
	children,
}: {
	part: string;
	value: string;
	children: React.ReactNode;
} ) {
	return (
		<span className="zz-stats-withicon">
			<ValueIcon part={ part } value={ value } />
			{ children }
		</span>
	);
}
