






// eslint-disable-next-line camelcase -- variabile di webpack.
declare let __webpack_public_path__: string | undefined;

 
const FILES = new Set(
	(
		'ad ae af ag ai al am ao aq ar arab as at au aw ax az ba bb bd be bf bg ' +
		'bh bi bj bl bm bn bo bq br bs bt bv bw by bz ca cc cd cefta cf cg ch ' +
		'ci ck cl cm cn co cp cr cu cv cw cx cy cz de dg dj dk dm do dz eac ec ' +
		'ee eg eh er es-ct es-ga es-pv es et eu fi fj fk fm fo fr ga gb-eng ' +
		'gb-nir gb-sct gb-wls gb gd ge gf gg gh gi gl gm gn gp gq gr gs gt gu gw ' +
		'gy hk hm hn hr ht hu ic id ie il im in io iq ir is it je jm jo jp ke ' +
		'kg kh ki km kn kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc ' +
		'md me mf mg mh mk ml mm mn mo mp mq mr ms mt mu mv mw mx my mz na nc ' +
		'ne nf ng ni nl no np nr nu nz om pa pc pe pf pg ph pk pl pm pn pr ps ' +
		'pt pw py qa re ro rs ru rw sa sb sc sd se sg sh-ac sh-hl sh-ta sh si ' +
		'sj sk sl sm sn so sr ss st sv sx sy sz tc td tf tg th tj tk tl tm tn ' +
		'to tr tt tv tw tz ua ug um un us uy uz va vc ve vg vi vn vu wf ws xk ' +
		'ye yt za zm zw'
	).split( ' ' )
);





const LANGUAGE_FLAG: Record< string, string > = {
	en: 'gb',
	it: 'it',
	fr: 'fr',
	de: 'de',
	es: 'es',
	pt: 'pt',
	nl: 'nl',
	ru: 'ru',
	pl: 'pl',
	ja: 'jp',
	zh: 'cn',
	ko: 'kr',
	ar: 'arab',
	fa: 'ir',
	tr: 'tr',
	sv: 'se',
	da: 'dk',
	nb: 'no',
	no: 'no',
	nn: 'no',
	fi: 'fi',
	el: 'gr',
	cs: 'cz',
	hu: 'hu',
	ro: 'ro',
	uk: 'ua',
	he: 'il',
	hi: 'in',
	bn: 'bd',
	ur: 'pk',
	id: 'id',
	ms: 'my',
	th: 'th',
	vi: 'vn',
	tl: 'ph',
	bg: 'bg',
	hr: 'hr',
	bs: 'ba',
	sk: 'sk',
	sl: 'si',
	sr: 'rs',
	mk: 'mk',
	sq: 'al',
	lt: 'lt',
	lv: 'lv',
	et: 'ee',
	is: 'is',
	ga: 'ie',
	mt: 'mt',
	ca: 'es-ct',
	eu: 'es-pv',
	gl: 'es-ga',
	cy: 'gb-wls',
	ka: 'ge',
	hy: 'am',
	az: 'az',
	kk: 'kz',
	be: 'by',
	sw: 'ke',
	af: 'za',
};






export function flagUrl( code: string ): string {
	const key = code.toLowerCase();
	if ( ! FILES.has( key ) ) {
		return '';
	}
	
	/* eslint-disable camelcase -- variabile di webpack. */
	const base =
		typeof __webpack_public_path__ === 'string'
			? __webpack_public_path__
			: '';
	/* eslint-enable camelcase */
	return `${ base }flags/${ key }.svg`;
}






export const languageFlag = ( lang: string ): string =>
	LANGUAGE_FLAG[ lang.toLowerCase().split( /[-_]/ )[ 0 ] ] ?? '';

 
const REGION_NAMES: Record< string, string > = {
	'es-ct': 'Catalunya',
	'es-ga': 'Galicia',
	'es-pv': 'Euskadi',
	'gb-eng': 'England',
	'gb-nir': 'Northern Ireland',
	'gb-sct': 'Scotland',
	'gb-wls': 'Cymru',
	eu: 'European Union',
};







export function flagChoices(
	locale: string
): { code: string; name: string }[] {
	let names: Intl.DisplayNames | null = null;
	try {
		names = new Intl.DisplayNames( [ locale, 'en' ], { type: 'region' } );
	} catch {
		names = null;
	}
	const out: { code: string; name: string }[] = [];
	for ( const code of FILES ) {
		if ( REGION_NAMES[ code ] ) {
			out.push( { code, name: REGION_NAMES[ code ] } );
		} else if ( /^[a-z]{2}$/.test( code ) && code !== 'eu' ) {
			const name = names?.of( code.toUpperCase() );
			if ( name && name.toUpperCase() !== code.toUpperCase() ) {
				out.push( { code, name } );
			}
		}
	}
	return out.sort( ( a, b ) => a.name.localeCompare( b.name, locale ) );
}
