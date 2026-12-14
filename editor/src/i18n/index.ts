










 
export interface LocaleHeader {
	domain?: string;
	lang?: string;
	plural_forms?: string;
	'plural-forms'?: string;
	'Plural-Forms'?: string;
}

 
export type LocaleData = Record< string, string[] | LocaleHeader | undefined >;

type Plural = ( n: number ) => number;

const strings: Record< string, Record< string, string[] > > = {};
const plurals: Record< string, Plural > = {};

 
const singularOrPlural: Plural = ( n ) => ( n === 1 ? 0 : 1 );







export function setLocaleData(
	data: LocaleData | undefined,
	domain = 'default'
): void {
	if ( ! data ) {
		return;
	}
	const target = ( strings[ domain ] ??= {} );
	for ( const [ key, value ] of Object.entries( data ) ) {
		if ( key === '' ) {
			const header = value as LocaleHeader;
			const forms =
				header[ 'Plural-Forms' ] ??
				header[ 'plural-forms' ] ??
				header.plural_forms;
			const rule = forms ? pluralRule( forms ) : null;
			if ( rule ) {
				plurals[ domain ] = rule;
			}
		} else if ( Array.isArray( value ) ) {
			target[ key ] = value;
		}
	}
}

 
export function resetLocaleData(): void {
	for ( const key of Object.keys( strings ) ) {
		delete strings[ key ];
	}
	for ( const key of Object.keys( plurals ) ) {
		delete plurals[ key ];
	}
}

function translate(
	domain: string | undefined,
	context: string | undefined,
	single: string,
	plural?: string,
	count?: number
): string {
	const name = domain ?? 'default';
	const key = context ? `${ context }\u0004${ single }` : single;
	const index =
		plural === undefined
			? 0
			: ( plurals[ name ] ?? singularOrPlural )( count ?? 1 );
	const found = strings[ name ]?.[ key ]?.[ index ];
	if ( found ) {
		return found;
	}
	if ( plural === undefined ) {
		return single;
	}
	return singularOrPlural( count ?? 1 ) === 0 ? single : plural;
}







export function __( text: string, domain?: string ): string {
	return translate( domain, undefined, text );
}








export function _x( text: string, context: string, domain?: string ): string {
	return translate( domain, context, text );
}









export function _n(
	single: string,
	plural: string,
	count: number,
	domain?: string
): string {
	return translate( domain, undefined, single, plural, count );
}










export function _nx(
	single: string,
	plural: string,
	count: number,
	context: string,
	domain?: string
): string {
	return translate( domain, context, single, plural, count );
}









export function sprintf(
	format: string,
	...args: Array< string | number | boolean | null | undefined >
): string {
	let next = 0;
	let failed = false;
	const out = format.replace(
		/%(?:(\d+)\$)?([sdi%])/g,
		( match, position: string | undefined, type: string ) => {
			if ( type === '%' && position === undefined ) {
				return '%';
			}
			const value = position
				? args[ Number( position ) - 1 ]
				: args[ next++ ];
			if ( type === 's' ) {
				return String( value );
			}
			if ( type === '%' ) {
				return match;
			}
			const number = parseInt( String( value ), 10 );
			if ( Number.isNaN( number ) ) {
				failed = true;
				return match;
			}
			return String( number );
		}
	);
	return failed ? format : out;
}








export function pluralRule( forms: string ): Plural | null {
	const match = /plural\s*=\s*([^;]+)/.exec( forms );
	if ( ! match ) {
		return null;
	}
	try {
		const tokens = match[ 1 ].match(
			/\d+|n|\|\||&&|[=!<>]=|[<>?:()%*/+\-!]/g
		);
		if (
			! tokens ||
			tokens.join( '' ) !== match[ 1 ].replace( /\s/g, '' )
		) {
			return null;
		}
		const expression = parse( tokens );
		return ( n ) => Number( expression( n ) );
	} catch {
		return null;
	}
}

type Expression = ( n: number ) => number;

const BINARY: Array< Record< string, ( a: number, b: number ) => number > > = [
	{ '||': ( a, b ) => Number( a || b ) },
	{ '&&': ( a, b ) => Number( a && b ) },
	{
		'==': ( a, b ) => Number( a === b ),
		'!=': ( a, b ) => Number( a !== b ),
	},
	{
		'<': ( a, b ) => Number( a < b ),
		'<=': ( a, b ) => Number( a <= b ),
		'>': ( a, b ) => Number( a > b ),
		'>=': ( a, b ) => Number( a >= b ),
	},
	{ '+': ( a, b ) => a + b, '-': ( a, b ) => a - b },
	{
		'*': ( a, b ) => a * b,
		'/': ( a, b ) => Math.trunc( a / b ),
		'%': ( a, b ) => a % b,
	},
];

function parse( tokens: string[] ): Expression {
	let at = 0;
	const peek = () => tokens[ at ];
	const take = ( expected?: string ) => {
		const token = tokens[ at++ ];
		if ( token === undefined || ( expected && token !== expected ) ) {
			throw new Error( 'plural' );
		}
		return token;
	};

	const ternary = (): Expression => {
		const test = binary( 0 );
		if ( peek() !== '?' ) {
			return test;
		}
		take( '?' );
		const yes = ternary();
		take( ':' );
		const no = ternary();
		return ( n ) => ( test( n ) ? yes( n ) : no( n ) );
	};

	const binary = ( level: number ): Expression => {
		if ( level === BINARY.length ) {
			return unary();
		}
		let left = binary( level + 1 );
		while ( peek() !== undefined && BINARY[ level ][ peek() ] ) {
			const apply = BINARY[ level ][ take() ];
			const a = left;
			const b = binary( level + 1 );
			left = ( n ) => apply( a( n ), b( n ) );
		}
		return left;
	};

	const unary = (): Expression => {
		const token = take();
		if ( token === '!' ) {
			const inner = unary();
			return ( n ) => Number( ! inner( n ) );
		}
		if ( token === '(' ) {
			const inner = ternary();
			take( ')' );
			return inner;
		}
		if ( token === 'n' ) {
			return ( n ) => n;
		}
		if ( /^\d+$/.test( token ) ) {
			const value = Number( token );
			return () => value;
		}
		throw new Error( 'plural' );
	};

	const expression = ternary();
	if ( at !== tokens.length ) {
		throw new Error( 'plural' );
	}
	return expression;
}
