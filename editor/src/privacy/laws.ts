





import { __ } from '../i18n';
import type { LawId, Settings } from './types';

 
export const LAWS: LawId[] = [ 'ch', 'uk' ];

 
const HOME: Record< LawId, string > = { ch: 'CH', uk: 'GB' };

 
export const EEA = [
	'AT',
	'BE',
	'BG',
	'CY',
	'CZ',
	'DE',
	'DK',
	'EE',
	'ES',
	'FI',
	'FR',
	'GR',
	'HR',
	'HU',
	'IE',
	'IS',
	'IT',
	'LI',
	'LT',
	'LU',
	'LV',
	'MT',
	'NL',
	'NO',
	'PL',
	'PT',
	'RO',
	'SE',
	'SI',
	'SK',
];

 
export const REPRESENTATIVE_GROUPS = {
	eu: 'representative',
	ch: 'chRepresentative',
	uk: 'ukRepresentative',
} as const;

export type RepresentativeLaw = keyof typeof REPRESENTATIVE_GROUPS;

const code = ( country: string ): string => country.trim().toUpperCase();

 
export const lawForced = ( law: LawId, country: string ): boolean =>
	code( country ) === HOME[ law ];

 
export const lawActive = (
	law: LawId,
	laws: Partial< Settings[ 'laws' ] > | undefined,
	country: string
): boolean => Boolean( laws?.[ law ] ) || lawForced( law, country );

 
export const activeLaws = (
	laws: Partial< Settings[ 'laws' ] > | undefined,
	country: string
): LawId[] => LAWS.filter( ( law ) => lawActive( law, laws, country ) );

 
export const inEea = ( country: string ): boolean =>
	EEA.includes( code( country ) );






export const needsRepresentative = (
	law: RepresentativeLaw,
	laws: Partial< Settings[ 'laws' ] > | undefined,
	country: string
): boolean => {
	if ( ! /^[A-Za-z]{2}$/.test( country.trim() ) ) {
		return false;
	}
	if ( law === 'eu' ) {
		return ! inEea( country );
	}
	return lawActive( law, laws, country ) && ! lawForced( law, country );
};

 
export const lawTexts = (
	law: LawId
): {
	label: string;
	help: string;
	forced: string;
	representative: string;
	representativeHelp: string;
} =>
	law === 'ch'
		? {
				label: __(
					'Switzerland: Federal Act on Data Protection (FADP)',
					'blubiq'
				),
				help: __(
					'If the site is also aimed at people in Switzerland: for example you sell or ship there, have Swiss customers or a version of the site for Switzerland. The privacy notice adds the Swiss authority (FDPIC), rights with the FADP articles and transfers according to the Federal Council’s list.',
					'blubiq'
				),
				forced: __(
					'The registered office is in Switzerland: the FADP always applies.',
					'blubiq'
				),
				representative: __( 'Representative in Switzerland', 'blubiq' ),
				representativeHelp: __(
					'Needed only in particular cases (Art. 14 FADP): extensive and regular processing of data of people in Switzerland, with a high risk for them. For most sites it stays empty.',
					'blubiq'
				),
			}
		: {
				label: __(
					'United Kingdom: UK GDPR and Data Protection Act 2018',
					'blubiq'
				),
				help: __(
					'If the site is also aimed at people in the United Kingdom: for example you sell or ship there or have British customers. The privacy notice adds the British authority (ICO), the complaint to the controller, transfers according to UK rules and the representative.',
					'blubiq'
				),
				forced: __(
					'The registered office is in the United Kingdom: the UK GDPR always applies.',
					'blubiq'
				),
				representative: __(
					'Representative in the United Kingdom',
					'blubiq'
				),
				representativeHelp: __(
					'It is generally needed by those not based in the United Kingdom who offer goods or services to people living there (Art. 27 UK GDPR), except for occasional, low-risk processing.',
					'blubiq'
				),
			};






export function bannerNote( laws: LawId[] ): string {
	const ch = laws.includes( 'ch' );
	const uk = laws.includes( 'uk' );
	if ( ch && uk ) {
		return __(
			'Switzerland and the United Kingdom: the banner is the same for all visitors, without recognizing the country. In Switzerland informing and allowing refusal would be enough (Art. 45c TCA); in the United Kingdom consent is needed for cookies that are not strictly necessary (PECR), with some exceptions in the Data (Use and Access) Act 2025 that the banner doesn’t use. Asking everyone for consent first is fine in both countries; the cookie policy explains it.',
			'blubiq'
		);
	}
	if ( ch ) {
		return __(
			'Switzerland: for cookies, informing and allowing refusal would be enough (Art. 45c TCA). The banner asks all visitors for consent first, which is stricter and works there too; the cookie policy explains it.',
			'blubiq'
		);
	}
	if ( uk ) {
		return __(
			'United Kingdom: consent is needed for cookies that are not strictly necessary (PECR), as in the EU. The Data (Use and Access) Act 2025 provides some exceptions (for example certain statistics) that the banner doesn’t use: it asks all visitors for consent; the cookie policy explains it.',
			'blubiq'
		);
	}
	return '';
}
