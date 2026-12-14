





import { __, _n, sprintf } from '../i18n';
import { isColorValue, ratioOf } from './appearance';
import {
	needsRepresentative,
	REPRESENTATIVE_GROUPS,
	type RepresentativeLaw,
} from './laws';
import type {
	BannerColorKey,
	ButtonOffset,
	ProcessingKey,
	Settings,
	ToolbarColorKey,
} from './types';
import { uiLocale } from '../ui/locale';

export type FieldErrors = Record< string, string >;

 
export type ValidatedStep = 'owner' | 'site' | 'banner';

 
export interface ValidationContext {
	detected?: Partial< Record< ProcessingKey, boolean > >;
	 
	consentNeeded?: boolean;
	 
	otherCmp?: boolean;
}

type Groups = Partial< Settings >;

const BUSINESS = [ 'company', 'individual', 'professional' ];
const TEXT_CONTRAST = 4.5;
const NONTEXT_CONTRAST = 3;

const str = ( value: unknown ): string =>
	typeof value === 'string' || typeof value === 'number'
		? String( value )
		: '';

 
export function textError( value: unknown, max: number ): string {
	const text = str( value );
	if ( /[<>]/.test( text ) ) {
		return __(
			"Remove the < and > characters: HTML can't be written here.",
			'blubiq'
		);
	}

	if ( /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test( text ) ) {
		return __(
			"There are characters that aren't allowed: retype the text instead of pasting it.",
			'blubiq'
		);
	}
	if ( [ ...text ].length > max ) {
		return sprintf(
			/* translators: %d: Characters. */
			_n(
				'At most %d character.',
				'At most %d characters.',
				max,
				'blubiq'
			),
			max
		);
	}
	return '';
}

 
export const isEmail = ( value: string ): boolean =>
	/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(
		value
	) && ! /\.\.|^\.|\.@|@-|-\./.test( value );

 
function luhnIt( digits: string ): boolean {
	let sum = 0;
	for ( let i = 0; i < 10; i++ ) {
		let digit = Number( digits[ i ] );
		if ( i % 2 === 1 ) {
			digit *= 2;
			digit = digit > 9 ? digit - 9 : digit;
		}
		sum += digit;
	}
	return ( 10 - ( sum % 10 ) ) % 10 === Number( digits[ 10 ] );
}

 
export function vatError( value: string, country: string ): string {
	const vat = value.replace( /[\s.-]/g, '' ).toUpperCase();
	if ( country === 'IT' || vat.startsWith( 'IT' ) ) {
		const digits = vat.startsWith( 'IT' ) ? vat.slice( 2 ) : vat;
		if ( ! /^\d{11}$/.test( digits ) ) {
			return __(
				'The Italian VAT number has 11 digits (no letters, apart from IT at the start).',
				'blubiq'
			);
		}
		return luhnIt( digits )
			? ''
			: __(
					'The VAT number doesn’t exist: the last (check) digit doesn’t match. Check that you copied it correctly.',
					'blubiq'
				);
	}
	return /^[A-Z]{0,2}[A-Z0-9+*]{2,13}$/.test( vat )
		? ''
		: __( 'The VAT number can only contain letters and digits.', 'blubiq' );
}

const ODD = [
	1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16,
	10, 22, 25, 24, 23,
];

 
export function taxCodeError( value: string ): string {
	const code = value.replace( /\s/g, '' ).toUpperCase();
	if ( /^\d{11}$/.test( code ) ) {
		return luhnIt( code )
			? ''
			: __(
					'The tax code doesn’t exist: the last (check) digit doesn’t match.',
					'blubiq'
				);
	}
	if (
		! /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(
			code
		)
	) {
		return __(
			'The tax code has 16 characters (e.g. RSSMRA85T10A562S) or, for companies and organizations, 11 digits.',
			'blubiq'
		);
	}
	let sum = 0;
	for ( let i = 0; i < 15; i++ ) {
		const char = code[ i ];
		const index = /\d/.test( char )
			? Number( char )
			: char.charCodeAt( 0 ) - 65;
		sum += i % 2 === 0 ? ODD[ index ] : index;
	}
	return String.fromCharCode( 65 + ( sum % 26 ) ) === code[ 15 ]
		? ''
		: __(
				'The tax code doesn’t exist: the last (check) letter doesn’t match. Check that you copied it correctly.',
				'blubiq'
			);
}

 
export function contrast( a: string, b: string ): number {
	const luminance = ( hex: string ): number => {
		let value = hex.replace( '#', '' );
		if ( value.length === 3 ) {
			value = value
				.split( '' )
				.map( ( c ) => c + c )
				.join( '' );
		}
		const channel = ( part: string ) => {
			const v = parseInt( part, 16 ) / 255;
			return v <= 0.03928 ? v / 12.92 : ( ( v + 0.055 ) / 1.055 ) ** 2.4;
		};
		return (
			0.2126 * channel( value.slice( 0, 2 ) ) +
			0.7152 * channel( value.slice( 2, 4 ) ) +
			0.0722 * channel( value.slice( 4, 6 ) )
		);
	};
	const [ high, low ] = [ luminance( a ), luminance( b ) ].sort(
		( x, y ) => y - x
	);
	return ( high + 0.05 ) / ( low + 0.05 );
}

 
const ratio = ( value: number ): string =>
	( Math.floor( value * 10 ) / 10 ).toLocaleString( uiLocale(), {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	} );

 
const BANNER_COLORS: BannerColorKey[] = [
	'accent',
	'background',
	'text',
	'close',
	'acceptBg',
	'acceptText',
	'acceptBorder',
	'rejectBg',
	'rejectText',
	'rejectBorder',
	'customizeBg',
	'customizeText',
	'customizeBorder',
	'prefsBackground',
	'prefsText',
	'prefsClose',
	'prefsSwitch',
	'prefsAcceptBg',
	'prefsAcceptText',
	'prefsAcceptBorder',
	'prefsRejectBg',
	'prefsRejectText',
	'prefsRejectBorder',
	'prefsSaveBg',
	'prefsSaveText',
	'prefsSaveBorder',
	'floatBg',
	'floatFg',
	'floatBorder',
];

 
const TOOLBAR_COLORS: ToolbarColorKey[] = [
	'accent',
	'toggleBg',
	'toggleIcon',
	'toggleBorder',
	'panelBg',
	'panelText',
	'panelClose',
	'tileBg',
	'tileText',
	'tileBorder',
	'activeBg',
	'activeText',
	'activeBorder',
];









export function validateSettings(
	changes: Groups,
	step?: ValidatedStep,
	context: ValidationContext = {}
): FieldErrors {
	const errors: FieldErrors = {};
	const put = ( path: string, message: string ) => {
		if ( message && ! errors[ path ] ) {
			errors[ path ] = message;
		}
	};
	const texts = (
		group: string,
		values: Record< string, unknown >,
		limits: Record< string, number >
	) => {
		for ( const [ key, max ] of Object.entries( limits ) ) {
			if ( key in values ) {
				put( `${ group }.${ key }`, textError( values[ key ], max ) );
			}
		}
	};
	const email = ( path: string, value: unknown ) => {
		const text = str( value ).trim();
		if ( text && ! isEmail( text ) ) {
			put(
				path,
				__(
					'The email is not valid: check the @ and the domain, e.g. name@domain.com.',
					'blubiq'
				)
			);
		}
	};
	const phone = ( path: string, value: unknown ) => {
		const text = str( value ).trim();
		if ( ! text ) {
			return;
		}
		const digits = text.replace( /\D/g, '' ).length;
		if ( ! /^\+?[0-9 ().\/-]+$/.test( text ) ) {
			put(
				path,
				__(
					'The phone number can only contain digits, spaces, a leading +, hyphens, periods and parentheses.',
					'blubiq'
				)
			);
		} else if ( digits < 6 || digits > 15 ) {
			put(
				path,
				__( 'The phone number must have 6 to 15 digits.', 'blubiq' )
			);
		}
	};
	const country = ( path: string, value: unknown ) => {
		const text = str( value ).trim();
		if ( text && ! /^[A-Za-z]{2}$/.test( text ) ) {
			put(
				path,
				__(
					'Enter the country with the two-letter code, e.g. IT, FR, DE.',
					'blubiq'
				)
			);
		}
	};
	const date = ( path: string, value: unknown ) => {
		const text = str( value );
		if ( ! text ) {
			return;
		}
		const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec( text );
		const parsed = match
			? new Date(
					Date.UTC(
						Number( match[ 1 ] ),
						Number( match[ 2 ] ) - 1,
						Number( match[ 3 ] )
					)
				)
			: null;
		if (
			! match ||
			! parsed ||
			parsed.getUTCDate() !== Number( match[ 3 ] ) ||
			parsed.getUTCMonth() !== Number( match[ 2 ] ) - 1
		) {
			put( path, __( "The date isn't valid.", 'blubiq' ) );
		}
	};
	const color = ( path: string, value: unknown ) => {
		const text = str( value );
		if ( text && ! isColorValue( text ) ) {
			put(
				path,
				__(
					"The color must be written in hexadecimal, e.g. #1d4ed8, or chosen from the site's colors.",
					'blubiq'
				)
			);
		}
	};
	
	const readable = ( path: string, text: string, background: string ) => {
		const value = text && background ? ratioOf( text, background ) : 0;
		if ( value > 0 && value < TEXT_CONTRAST && ! errors[ path ] ) {
			put(
				path,
				sprintf(
					/* translators: 1: Current contrast, e.g. 3.2. 2: Minimum contrast. */
					__(
						'Text is hard to read against the background: the contrast is %1$s:1, at least %2$s:1 is needed (WCAG 1.4.3). Darken the text or lighten the background.',
						'blubiq'
					),
					ratio( value ),
					ratio( TEXT_CONTRAST )
				)
			);
		}
	};
	const range = (
		path: string,
		value: unknown,
		min: number,
		max: number,
		message: string
	) => {
		const number = Number( value );
		if ( ! Number.isInteger( number ) || number < min || number > max ) {
			put( path, message );
		}
	};
	const required = (
		group: string,
		values: Record< string, unknown >,
		messages: Record< string, string >
	) => {
		for ( const [ key, message ] of Object.entries( messages ) ) {
			if ( ! str( values[ key ] ).trim() ) {
				put( `${ group }.${ key }`, message );
			}
		}
	};

	
	const owner = changes.owner;
	if ( owner ) {
		texts( 'owner', owner as unknown as Record< string, unknown >, {
			name: 160,
			legalForm: 60,
			street: 160,
			city: 80,
			province: 40,
			shareCapital: 60,
			professionalBody: 160,
			professionalTitle: 120,
			professionalRules: 300,
		} );
		const code = ( owner.country || 'IT' ).toUpperCase();
		country( 'owner.country', code );
		const italy = code === 'IT';
		const postal = owner.postalCode.trim();
		if ( postal && italy && ! /^\d{5}$/.test( postal ) ) {
			put(
				'owner.postalCode',
				__(
					'The Italian postal code has 5 digits, e.g. 20121.',
					'blubiq'
				)
			);
		} else if (
			postal &&
			! italy &&
			! /^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test( postal )
		) {
			put(
				'owner.postalCode',
				__(
					'The postal code can only contain letters, digits, spaces and hyphens.',
					'blubiq'
				)
			);
		}
		const province = owner.province.trim();
		if ( italy && province && ! /^[A-Za-z]{2}$/.test( province ) ) {
			put(
				'owner.province',
				__(
					'Enter the province abbreviation: two letters, e.g. MI.',
					'blubiq'
				)
			);
		}
		if ( owner.vatId.trim() ) {
			put( 'owner.vatId', vatError( owner.vatId, code ) );
		}
		if ( owner.taxCode.trim() ) {
			put(
				'owner.taxCode',
				italy
					? taxCodeError( owner.taxCode )
					: ( ! /^[A-Za-z0-9 .\/-]{4,20}$/.test( owner.taxCode ) &&
							__(
								'The tax code can only contain letters, digits, spaces, periods, hyphens and slashes.',
								'blubiq'
							) ) ||
							''
			);
		}
		if (
			owner.rea.trim() &&
			! /^[A-Za-z]{2}\s*[-–]?\s*\d{1,8}$/.test( owner.rea.trim() )
		) {
			put(
				'owner.rea',
				__(
					'The REA number is the province abbreviation and a number, e.g. MI-1234567.',
					'blubiq'
				)
			);
		}
		email( 'owner.email', owner.email );
		email( 'owner.pec', owner.pec );
		email( 'owner.privacyEmail', owner.privacyEmail );
		phone( 'owner.phone', owner.phone );
	}
	if ( changes.dpo ) {
		texts( 'dpo', changes.dpo, { name: 120 } );
		email( 'dpo.email', changes.dpo.email );
	}
	
	for ( const group of Object.values( REPRESENTATIVE_GROUPS ) ) {
		const representative = changes[ group ];
		if ( representative ) {
			texts(
				group,
				representative as unknown as Record< string, unknown >,
				{
					name: 120,
					address: 200,
				}
			);
			email( `${ group }.email`, representative.email );
		}
	}
	if ( changes.hosting ) {
		texts( 'hosting', changes.hosting, { name: 160 } );
		country( 'hosting.country', changes.hosting.country );
	}
	if ( changes.shop ) {
		const shop = changes.shop;
		texts( 'shop', shop as unknown as Record< string, unknown >, {
			returnAddress: 200,
			deliveryDays: 120,
			shipsTo: 200,
			shippingCosts: 600,
			commercialGuarantee: 2000,
			adrBody: 200,
			subscriptionPeriods: 120,
			cancelHow: 200,
		} );
		if (
			shop.adrUrl &&
			! /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test( shop.adrUrl )
		) {
			put(
				'shop.adrUrl',
				__( 'Enter a full address, starting with https://.', 'blubiq' )
			);
		}
		range(
			'shop.withdrawalDays',
			shop.withdrawalDays,
			14,
			365,
			__(
				'The withdrawal period lasts at least 14 days (art. 52 Consumer Code) and at most 365.',
				'blubiq'
			)
		);
		range(
			'shop.minAge',
			shop.minAge,
			14,
			21,
			__( 'The minimum age ranges from 14 to 21 years.', 'blubiq' )
		);
		
		if ( shop.goods === false && ! shop.digital && ! shop.services ) {
			put(
				'shop.goods',
				__(
					'Choose at least one thing you sell: physical products, digital content or services, or services.',
					'blubiq'
				)
			);
		}
	}
	const a11y = changes.accessibility;
	if ( a11y ) {
		texts( 'accessibility', a11y as unknown as Record< string, unknown >, {
			service: 2000,
			issues: 3000,
			burden: 2000,
			alternatives: 2000,
			evaluator: 160,
			methods: 300,
		} );
		email( 'accessibility.contactEmail', a11y.contactEmail );
		phone( 'accessibility.contactPhone', a11y.contactPhone );
		date( 'accessibility.date', a11y.date );
		date( 'accessibility.reviewDate', a11y.reviewDate );
		range(
			'accessibility.responseDays',
			a11y.responseDays,
			1,
			60,
			__( 'Enter a number of days from 1 to 60 (usually 30).', 'blubiq' )
		);
		const agid = ( a11y.agidUrl ?? '' ).trim();
		if (
			agid &&
			! agid.toLowerCase().startsWith( 'https://form.agid.gov.it/' )
		) {
			put(
				'accessibility.agidUrl',
				__(
					'Paste the address of the statement published on form.agid.gov.it (it starts with https://form.agid.gov.it/).',
					'blubiq'
				)
			);
		}
		if ( a11y.enabled ) {
			if ( ! a11y.contactEmail.trim() && ! a11y.contactPhone.trim() ) {
				put(
					'accessibility.contactEmail',
					__(
						'Enter an email (or a phone) for reports: the statement must say how to ask for help or report a problem.',
						'blubiq'
					)
				);
			}
			if ( ! a11y.date ) {
				put(
					'accessibility.date',
					__(
						'Enter the date of the assessment: the statement must say when it was done.',
						'blubiq'
					)
				);
			}
			if ( a11y.evaluation === 'third' && ! a11y.evaluator.trim() ) {
				put(
					'accessibility.evaluator',
					__( 'Enter who did the assessment.', 'blubiq' )
				);
			}
		}
	}
	if ( changes.ai ) {
		texts( 'ai', changes.ai as unknown as Record< string, unknown >, {
			chatName: 80,
			chatProvider: 160,
			tools: 300,
			notes: 2000,
		} );
		
		( changes.ai.toolList ?? [] ).forEach( ( item, i ) => {
			const path = `ai.toolList.${ i }`;
			texts( path, item as unknown as Record< string, unknown >, {
				name: 80,
				purpose: 200,
			} );
			if ( item.tool === 'custom' && ! item.name.trim() ) {
				put(
					`${ path }.name`,
					__( "Enter the tool's name.", 'blubiq' )
				);
			}
		} );
	}
	
	const offsets = ( path: string, offset: ButtonOffset | undefined ) => {
		if ( ! offset?.custom ) {
			return;
		}
		for ( const key of [ 'x', 'y', 'mobileX', 'mobileY' ] as const ) {
			if ( ! validLength( offset[ key ] ?? '' ) ) {
				put(
					`${ path }.${ key }`,
					__(
						'Enter a measure like 16px, 1.5rem or 5%, without the minus.',
						'blubiq'
					)
				);
			}
		}
	};
	const toolbar = changes.toolbar;
	if ( toolbar ) {
		offsets( 'toolbar.offset', toolbar.offset );
		for ( const key of TOOLBAR_COLORS ) {
			color( `toolbar.${ key }`, toolbar[ key ] );
		}
		readable( 'toolbar.panelText', toolbar.panelText, toolbar.panelBg );
		readable( 'toolbar.tileText', toolbar.tileText, toolbar.tileBg );
		readable( 'toolbar.activeText', toolbar.activeText, toolbar.activeBg );
	}
	const banner = changes.banner;
	if ( banner ) {
		texts( 'banner', banner as unknown as Record< string, unknown >, {
			title: 120,
			message: 1200,
			prefsTitle: 120,
			prefsIntro: 600,
			acceptLabel: 40,
			rejectLabel: 40,
			customizeLabel: 40,
			saveLabel: 40,
		} );
		
		for ( const [ category, item ] of Object.entries(
			banner.categoryTexts ?? {}
		) ) {
			if ( item ) {
				texts(
					`banner.categoryTexts.${ category }`,
					item as unknown as Record< string, unknown >,
					{ title: 60, text: 600 }
				);
			}
		}
		offsets( 'banner.floatingOffset', banner.floatingOffset );
		for ( const key of BANNER_COLORS ) {
			color( `banner.${ key }`, banner[ key ] );
		}
		
		const pairs: Array< [ BannerColorKey, BannerColorKey ] > = [
			[ 'text', 'background' ],
			[ 'acceptText', 'acceptBg' ],
			[ 'rejectText', 'rejectBg' ],
			[ 'customizeText', 'customizeBg' ],
			[ 'prefsText', 'prefsBackground' ],
			[ 'prefsAcceptText', 'prefsAcceptBg' ],
			[ 'prefsRejectText', 'prefsRejectBg' ],
			[ 'prefsSaveText', 'prefsSaveBg' ],
		];
		for ( const [ text, background ] of pairs ) {
			readable(
				`banner.${ text }`,
				banner[ text ],
				banner[ background ]
			);
		}
		const accent =
			banner.accent && banner.background
				? ratioOf( banner.accent, banner.background )
				: 0;
		if (
			accent > 0 &&
			accent < NONTEXT_CONTRAST &&
			! errors[ 'banner.accent' ]
		) {
			put(
				'banner.accent',
				sprintf(
					/* translators: 1: Current contrast. 2: Minimum contrast. */
					__(
						'The button color is hard to tell apart from the background: the contrast is %1$s:1, at least %2$s:1 is needed (WCAG 1.4.11).',
						'blubiq'
					),
					ratio( accent ),
					ratio( NONTEXT_CONTRAST )
				)
			);
		}
	}

	
	if ( step === 'owner' && owner ) {
		const messages: Record< string, string > = {
			name:
				owner.type === 'person'
					? __( 'Enter first and last name.', 'blubiq' )
					: __( 'Enter the name or company name.', 'blubiq' ),
			email: __(
				'Enter an email: visitors need it to contact the controller.',
				'blubiq'
			),
		};
		if ( owner.type !== 'person' ) {
			messages.street = __(
				'Enter the registered office address.',
				'blubiq'
			);
			messages.postalCode = __( 'Enter the postal code.', 'blubiq' );
			messages.city = __( 'Enter the city.', 'blubiq' );
			if ( ( owner.country || 'IT' ).toUpperCase() === 'IT' ) {
				messages.province = __(
					'Enter the province abbreviation, e.g. MI.',
					'blubiq'
				);
			}
		}
		if ( BUSINESS.includes( owner.type ) ) {
			messages.vatId = __(
				'Enter the VAT number: it goes in the legal notice and on the homepage (art. 35 DPR 633/1972).',
				'blubiq'
			);
		}
		if ( owner.type === 'association' && ! owner.vatId.trim() ) {
			messages.taxCode = __(
				'Enter the association’s tax code (or the VAT number, if it has one).',
				'blubiq'
			);
		}
		required(
			'owner',
			owner as unknown as Record< string, unknown >,
			messages
		);
		if ( changes.dpo?.name.trim() ) {
			required( 'dpo', changes.dpo, {
				email: __(
					'Enter the DPO’s email: the privacy notice must say how to contact them (Art. 13 GDPR).',
					'blubiq'
				),
			} );
		}
	}
	if ( step === 'owner' ) {
		
		
		const ownerCountry = changes.owner?.country ?? '';
		for ( const [ law, group ] of Object.entries(
			REPRESENTATIVE_GROUPS
		) ) {
			const representative = changes[ group ];
			const shown =
				law === 'eu' ||
				needsRepresentative(
					law as RepresentativeLaw,
					changes.laws,
					ownerCountry
				);
			if ( shown && representative?.name.trim() ) {
				required(
					group,
					representative as unknown as Record< string, unknown >,
					{
						address: __(
							'Enter the representative’s address.',
							'blubiq'
						),
						email: __(
							'Enter the representative’s email.',
							'blubiq'
						),
					}
				);
			}
		}
	}
	if ( step === 'site' ) {
		const hosting = changes.hosting;
		if ( hosting && ! hosting.service ) {
			if ( ! hosting.name.trim() ) {
				put(
					'hosting.service',
					__(
						'Choose the hosting provider from the list or write its name next to it: it processes all the site’s data (Art. 28 GDPR).',
						'blubiq'
					)
				);
			} else if ( ! hosting.country.trim() ) {
				put(
					'hosting.country',
					__(
						'Enter the server country: it is needed to say whether data leaves the EU.',
						'blubiq'
					)
				);
			}
		}
		const on = ( key: ProcessingKey ) =>
			Boolean(
				changes.processing?.[ key ] ??
				context.detected?.[ key ] ??
				false
			);
		if (
			changes.ai &&
			on( 'aiChat' ) &&
			! changes.ai.chatProvider.trim()
		) {
			put(
				'ai.chatProvider',
				__(
					'Enter who provides the assistant, e.g. “OpenAI (ChatGPT)”: it goes into the artificial intelligence notice.',
					'blubiq'
				)
			);
		}
		if ( changes.ai && on( 'aiContent' ) && ! changes.ai.content.length ) {
			put(
				'ai.content',
				__(
					'Choose which content you generate or modify with artificial intelligence.',
					'blubiq'
				)
			);
		}
	}
	if (
		step === 'banner' &&
		banner &&
		! banner.enabled &&
		context.consentNeeded &&
		! context.otherCmp
	) {
		put(
			'banner.enabled',
			__(
				'The site uses services that require consent: turn on the banner, otherwise they fire without consent (art. 122 Privacy Code).',
				'blubiq'
			)
		);
	}
	return errors;
}

 
export function serverErrors( error: unknown ): FieldErrors {
	const data = ( error as { data?: { errors?: unknown } } )?.data;
	const errors = data?.errors;
	if ( ! errors || typeof errors !== 'object' || Array.isArray( errors ) ) {
		return {};
	}
	const out: FieldErrors = {};
	for ( const [ key, value ] of Object.entries( errors ) ) {
		if ( typeof value === 'string' ) {
			out[ key ] = value;
		}
	}
	return out;
}

 
export const groupErrors = (
	errors: FieldErrors,
	group: string
): FieldErrors =>
	Object.fromEntries(
		Object.entries( errors )
			.filter( ( [ key ] ) => key.startsWith( `${ group }.` ) )
			.map( ( [ key, value ] ) => [
				key.slice( group.length + 1 ),
				value,
			] )
	);

 
export function clearChanged(
	errors: FieldErrors,
	group: string,
	before: object,
	after: object
): FieldErrors {
	const changed = Object.keys( after ).filter(
		( key ) =>
			JSON.stringify( ( before as Record< string, unknown > )[ key ] ) !==
			JSON.stringify( ( after as Record< string, unknown > )[ key ] )
	);
	if ( ! changed.length ) {
		return errors;
	}
	const next = { ...errors };
	for ( const key of changed ) {
		delete next[ `${ group }.${ key }` ];
	}
	return next;
}

 
 
const LENGTH = /^(?:0|\d{1,4}(?:\.\d{1,2})?(?:px|rem|em|%|vw|vh))$/;






export function validLength( value: string ): boolean {
	const clean = value.trim().toLowerCase();
	return '' === clean || LENGTH.test( clean );
}

export function focusFirstError( root: ParentNode = document ): void {
	window.requestAnimationFrame( () => {
		const field = root.querySelector< HTMLElement >(
			'.zz-pv-field.has-error'
		);
		const control = field?.querySelector< HTMLElement >(
			'input, textarea, select, button, [tabindex="0"]'
		);
		field?.scrollIntoView( { block: 'center', behavior: 'smooth' } );
		control?.focus( { preventScroll: true } );
	} );
}
