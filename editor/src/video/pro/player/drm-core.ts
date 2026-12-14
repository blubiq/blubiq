








import { __ } from '../../../i18n';

 
export type DrmSystem = 'widevine' | 'fairplay';

 
export interface DrmLicenses {
	widevine: string;
	fairplay: { license: string; certificate: string };
	 
	expires: number;
	 
	token: string;
	 
	tokenExpires: number;
}

 
export const RENEW_BEFORE = 2 * 60 * 1000;

 
export const FAIRPLAY_CONFIG: MediaKeySystemConfiguration = {
	initDataTypes: [ 'skd' ],
	videoCapabilities: [
		{ contentType: 'application/vnd.apple.mpegurl', robustness: '' },
	],
	distinctiveIdentifier: 'not-allowed',
	persistentState: 'not-allowed',
	sessionTypes: [ 'temporary' ],
};






export function widevineConfig(
	robustness: string
): MediaKeySystemConfiguration {
	return {
		initDataTypes: [ 'cenc' ],
		videoCapabilities: [
			{
				contentType: 'video/mp4; codecs="avc1.42E01E"',
				robustness: robustness || 'SW_SECURE_CRYPTO',
			},
		],
		audioCapabilities: [
			{
				contentType: 'audio/mp4; codecs="mp4a.40.2"',
				robustness: 'SW_SECURE_CRYPTO',
			},
		],
	};
}

 
const https = ( value: unknown ): value is string =>
	typeof value === 'string' && /^https:\/\//i.test( value );






export function normalizeLicenses( raw: unknown ): DrmLicenses | null {
	const value = ( raw ?? {} ) as Record< string, unknown >;
	const fairplay = ( value.fairplay ?? {} ) as Record< string, unknown >;
	if (
		! https( value.widevine ) ||
		! https( fairplay.license ) ||
		! https( fairplay.certificate )
	) {
		return null;
	}
	const expires = Number( value.expires );
	const tokenExpires = Number( value.tokenExpires );
	return {
		widevine: value.widevine,
		fairplay: {
			license: fairplay.license,
			certificate: fairplay.certificate,
		},
		expires: Number.isFinite( expires ) ? expires * 1000 : 0,
		token: typeof value.token === 'string' ? value.token : '',
		tokenExpires: Number.isFinite( tokenExpires ) ? tokenExpires * 1000 : 0,
	};
}







export function needsRenewal( expires: number, now: number ): boolean {
	return ! expires || expires - now < RENEW_BEFORE;
}








export function chooseSystem(
	widevine: boolean,
	fairplay: boolean
): DrmSystem | null {
	if ( widevine ) {
		return 'widevine';
	}
	return fairplay ? 'fairplay' : null;
}

 
export interface DrmEnvironment {
	 
	secure: boolean;
	 
	eme: boolean;
	 
	firefox: boolean;
}






export function unsupportedMessage( env: DrmEnvironment ): string {
	if ( ! env.secure ) {
		return __(
			'This video is DRM-protected and can only be watched from an https page.',
			'blubiq'
		);
	}
	if ( env.firefox ) {
		return __(
			'This video is DRM-protected: in Firefox turn on “Play DRM-controlled content” in Settings (General) and reload the page. It may not work in private windows.',
			'blubiq'
		);
	}
	return __(
		'This browser does not play DRM-protected videos (Widevine or FairPlay): try an up-to-date Chrome, Edge, Firefox or Safari, outside private windows.',
		'blubiq'
	);
}

 
export function hdcpMessage(): string {
	return __(
		'The connected screen is not protected (HDCP) and the protected video can’t be shown there: use the computer’s screen, or a screen and cable with HDCP.',
		'blubiq'
	);
}

 
export function licenseMessage(): string {
	return __(
		'The permission to watch the protected video (the DRM license) did not arrive: reload the page; if it happens again, contact whoever manages the site.',
		'blubiq'
	);
}







export function explainError( details: string ): string {
	switch ( details ) {
		case 'keySystemStatusOutputRestricted':
			return hdcpMessage();
		case 'keySystemNoAccess':
		case 'keySystemNoKeys':
		case 'keySystemNoSession':
			return __(
				'This device does not have the protection the video requires (DRM): try another browser or device.',
				'blubiq'
			);
		case 'keySystemLicenseRequestFailed':
		case 'keySystemServerCertificateRequestFailed':
		case 'keySystemServerCertificateUpdateFailed':
		case 'keySystemSessionUpdateFailed':
		case 'keySystemNoConfiguredLicense':
			return licenseMessage();
		default:
			return details.startsWith( 'keySystem' )
				? __(
						'The protected video did not open (DRM): reload the page.',
						'blubiq'
					)
				: '';
	}
}
