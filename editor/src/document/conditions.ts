




import { __, sprintf, _x } from '../i18n';
import type { ConditionRule, TemplateConditions } from '../config';

 
export type RuleGroup = 'include' | 'exclude' | 'require';

 
export const MAX_RULES = 30;

 
export type UrlMatch = NonNullable< ConditionRule[ 'match' ] >;





export function simpleRules( shop = false ): { type: string; label: string }[] {
	const rules = [
		{ type: 'all', label: __( 'Whole site', 'blubiq' ) },
		{ type: 'front', label: __( 'Home page', 'blubiq' ) },
		{ type: 'blog', label: __( 'Posts page', 'blubiq' ) },
		{
			type: 'archive',
			label: __( 'Archives (blog, categories…)', 'blubiq' ),
		},
		{ type: 'date_archive', label: __( 'Date archives', 'blubiq' ) },
		{
			type: 'search',
			label: __( 'Search results', 'blubiq' ),
		},
		{ type: 'not_found', label: __( '404 page', 'blubiq' ) },
	];
	if ( ! shop ) {
		return rules;
	}
	return [
		...rules,
		{
			type: 'shop',
			label: __( 'Shop and product categories', 'blubiq' ),
		},
		{ type: 'cart', label: __( 'Cart', 'blubiq' ) },
		{ type: 'checkout', label: __( 'Checkout', 'blubiq' ) },
		{ type: 'account', label: __( 'My account', 'blubiq' ) },
	];
}

 
export interface RuleKind {
	 
	value: string;
	label: string;
	 
	category: string;
	 
	form?: boolean;
}

 
export interface KindOptions {
	shop?: boolean;
	postTypes: { name: string; label: string }[];
	 
	taxonomies?: boolean;
	 
	pageTemplates?: boolean;
	 
	memberships?: boolean;
	 
	courses?: boolean;
}

 
export function ruleKinds(
	group: RuleGroup,
	options: KindOptions
): RuleKind[] {
	if ( group === 'require' ) {
		const visitor = __( 'Visitor', 'blubiq' );
		const address = __( 'Address', 'blubiq' );
		const time = __( 'Date and time', 'blubiq' );
		const kinds: RuleKind[] = [
			{
				value: 'logged_in',
				label: __( 'Logged in or not…', 'blubiq' ),
				category: visitor,
				form: true,
			},
			{
				value: 'role',
				label: __( 'With a role…', 'blubiq' ),
				category: visitor,
				form: true,
			},
			{
				value: 'referrer',
				label: __( 'Coming from a site…', 'blubiq' ),
				category: visitor,
				form: true,
			},
			{
				value: 'query_param',
				label: __( 'With a parameter in the address…', 'blubiq' ),
				category: address,
				form: true,
			},
			{
				value: 'schedule',
				label: __( 'In a period…', 'blubiq' ),
				category: time,
				form: true,
			},
			{
				value: 'weekdays',
				label: __( 'On certain days and times…', 'blubiq' ),
				category: time,
				form: true,
			},
		];
		
		if ( options.memberships ) {
			kinds.splice( 2, 0, {
				value: 'membership',
				label: __( 'Has a subscription…', 'blubiq' ),
				category: visitor,
				form: true,
			} );
		}
		if ( options.courses ) {
			kinds.splice( options.memberships ? 3 : 2, 0, {
				value: 'course',
				label: __( 'Enrolled in a course…', 'blubiq' ),
				category: visitor,
				form: true,
			} );
		}
		return kinds;
	}
	const general = __( 'General', 'blubiq' );
	const single = __( 'Single content', 'blubiq' );
	const archives = __( 'Archives', 'blubiq' );
	const simple = ( type: string, category: string ): RuleKind => ( {
		value: type,
		label: ruleLabel( { type }, [] ),
		category,
	} );
	const kinds: RuleKind[] = [
		simple( 'all', general ),
		simple( 'front', general ),
		simple( 'blog', general ),
		simple( 'search', general ),
		simple( 'not_found', general ),
		...options.postTypes.map( ( t ) => ( {
			value: `post_type:${ t.name }`,
			label: ruleLabel(
				{ type: 'post_type', postType: t.name },
				options.postTypes
			),
			category: single,
		} ) ),
		{
			value: 'posts',
			label: __( 'Specific content…', 'blubiq' ),
			category: single,
			form: true,
		},
		{
			value: 'child_of',
			label: __( 'Child pages of…', 'blubiq' ),
			category: single,
			form: true,
		},
		{
			value: 'author',
			label: __( 'Content by an author…', 'blubiq' ),
			category: single,
			form: true,
		},
	];
	if ( options.taxonomies ) {
		kinds.push( {
			value: 'term',
			label: __( 'Category or tag (posts and archive)…', 'blubiq' ),
			category: single,
			form: true,
		} );
	}
	if ( options.pageTemplates ) {
		kinds.push( {
			value: 'page_template',
			label: __( 'With a page template…', 'blubiq' ),
			category: single,
			form: true,
		} );
	}
	kinds.push( {
		value: 'archive',
		label: __( 'All archives', 'blubiq' ),
		category: archives,
	} );
	if ( options.taxonomies ) {
		kinds.push( {
			value: 'tax_archive',
			label: __( 'Archives of a taxonomy…', 'blubiq' ),
			category: archives,
			form: true,
		} );
	}
	kinds.push(
		{
			value: 'author_archive',
			label: __( 'Author archives…', 'blubiq' ),
			category: archives,
			form: true,
		},
		simple( 'date_archive', archives )
	);
	if ( options.shop ) {
		const shop = __( 'Shop', 'blubiq' );
		kinds.push(
			simple( 'shop', shop ),
			simple( 'cart', shop ),
			simple( 'checkout', shop ),
			simple( 'account', shop )
		);
	}
	kinds.push( {
		value: 'url',
		label: __( 'Page address…', 'blubiq' ),
		category: __( 'Address', 'blubiq' ),
		form: true,
	} );
	return kinds;
}

 
export interface TermLabels {
	taxonomies: { name: string; label: string }[];
	names: Record< string, string >;
}

 
export interface RuleNames {
	authors?: Record< number, string >;
	roles?: { name: string; label: string }[];
	pageTemplates?: { value: string; label: string }[];
	 
	plans?: Record< string, string >;
	 
	courses?: Record< string, string >;
}

 
export function formatMoment( value: string ): string {
	const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}:\d{2})$/.exec( value );
	return match
		? `${ match[ 3 ] }/${ match[ 2 ] }/${ match[ 1 ] } ${ match[ 4 ] }`
		: value;
}

 
export function dayNames(): Record< number, string > {
	return {
		1: __( 'Mon', 'blubiq' ),
		2: __( 'Tue', 'blubiq' ),
		3: __( 'Wed', 'blubiq' ),
		4: __( 'Thu', 'blubiq' ),
		5: __( 'Fri', 'blubiq' ),
		6: __( 'Sat', 'blubiq' ),
		7: __( 'Sun', 'blubiq' ),
	};
}

 
export function daysLabel( days: number[] ): string {
	const sorted = [ ...new Set( days ) ].sort( ( a, b ) => a - b );
	if ( sorted.length === 7 ) {
		return _x( 'Every day', 'condition, all days', 'blubiq' );
	}
	const names = dayNames();
	const parts: string[] = [];
	for ( let i = 0; i < sorted.length; i++ ) {
		let end = i;
		while (
			end + 1 < sorted.length &&
			sorted[ end + 1 ] === sorted[ end ] + 1
		) {
			end++;
		}
		if ( end - i >= 2 ) {
			parts.push(
				`${ names[ sorted[ i ] ] }–${ names[ sorted[ end ] ] }`
			);
			i = end;
		} else {
			parts.push( names[ sorted[ i ] ] );
		}
	}
	const text = parts.join( ', ' );
	return text.charAt( 0 ).toUpperCase() + text.slice( 1 );
}

 
function weekLabel( rule: ConditionRule ): string {
	const days = daysLabel( rule.days ?? [] );
	if ( rule.from && rule.to ) {
		return sprintf(
			/* translators: 1: Days, 2: Start time, 3: End time. */
			__( '%1$s from %2$s to %3$s', 'blubiq' ),
			days,
			rule.from,
			rule.to
		);
	}
	if ( rule.from ) {
		/* translators: 1: Days, 2: Start time. */
		return sprintf( __( '%1$s from %2$s', 'blubiq' ), days, rule.from );
	}
	if ( rule.to ) {
		/* translators: 1: Days, 2: End time. */
		return sprintf( __( '%1$s until %2$s', 'blubiq' ), days, rule.to );
	}
	return days;
}

 
function urlLabel( rule: ConditionRule ): string {
	const value = `«${ String( rule.value ?? '' ) }»`;
	switch ( rule.match ) {
		case 'starts':
			return sprintf(
				/* translators: %s: Part of an address, e.g. /blog. */
				__( 'URL starting with %s', 'blubiq' ),
				value
			);
		case 'ends':
			return sprintf(
				/* translators: %s: Part of an address, e.g. .pdf. */
				__( 'URL ending with %s', 'blubiq' ),
				value
			);
		case 'exact':
			/* translators: %s: Address, e.g. /contact/. */
			return sprintf( __( 'URL %s', 'blubiq' ), value );
		case 'regex':
			return sprintf(
				/* translators: %s: Regular expression. */
				__( 'URL matching %s', 'blubiq' ),
				value
			);
	}
	/* translators: %s: Part of an address, e.g. /blog. */
	return sprintf( __( 'URL containing %s', 'blubiq' ), value );
}





export function ruleLabel(
	rule: ConditionRule,
	postTypes: { name: string; label: string }[],
	titles: Record< number, string > = {},
	terms: TermLabels = { taxonomies: [], names: {} },
	names: RuleNames = {}
): string {
	const simple = simpleRules( true ).find( ( r ) => r.type === rule.type );
	if ( simple ) {
		return simple.label;
	}
	const ids = rule.ids ?? [];
	const posts = () =>
		ids.map( ( id ) => titles[ id ] ?? `#${ id }` ).join( ', ' );
	const authors = () =>
		ids.map( ( id ) => names.authors?.[ id ] ?? `#${ id }` ).join( ', ' );
	const taxonomy = () =>
		terms.taxonomies.find( ( t ) => t.name === rule.taxonomy )?.label ??
		rule.taxonomy ??
		'';
	switch ( rule.type ) {
		case 'post_type':
			return sprintf(
				/* translators: %s: Content type in the plural, e.g. Pages. */
				__( 'All: %s', 'blubiq' ),
				postTypes.find( ( t ) => t.name === rule.postType )?.label ??
					rule.postType ??
					''
			);
		case 'posts':
			return posts();
		case 'child_of':
			if ( rule.deep ) {
				return sprintf(
					/* translators: %s: Parent page titles. */
					__( 'Children and descendants of: %s', 'blubiq' ),
					posts()
				);
			}
			/* translators: %s: Parent page titles. */
			return sprintf( __( 'Children of: %s', 'blubiq' ), posts() );
		case 'author':
			/* translators: %s: Author names. */
			return sprintf( __( 'Author: %s', 'blubiq' ), authors() );
		case 'page_template':
			return sprintf(
				/* translators: %s: Page template name, e.g. Full width. */
				__( 'Page template: %s', 'blubiq' ),
				names.pageTemplates?.find( ( t ) => t.value === rule.template )
					?.label ??
					rule.template ??
					''
			);
		case 'term':
			return `${ taxonomy() }: ${ ids
				.map(
					( id ) =>
						terms.names[ `${ rule.taxonomy }:${ id }` ] ??
						`#${ id }`
				)
				.join( ', ' ) }`;
		case 'tax_archive':
			/* translators: %s: Taxonomy in the plural, e.g. Categories. */
			return sprintf( __( 'Archives: %s', 'blubiq' ), taxonomy() );
		case 'author_archive':
			if ( ! ids.length ) {
				return __( 'Author archives', 'blubiq' );
			}
			return sprintf(
				/* translators: %s: Author names. */
				__( 'Author archives: %s', 'blubiq' ),
				authors()
			);
		case 'url':
			return urlLabel( rule );
		case 'logged_in':
			return rule.value
				? __( 'Logged-in visitors', 'blubiq' )
				: __( 'Logged-out visitors', 'blubiq' );
		case 'role':
			return sprintf(
				/* translators: %s: Role names, e.g. Editor. */
				__( 'Role: %s', 'blubiq' ),
				( rule.roles ?? [] )
					.map(
						( role ) =>
							names.roles?.find( ( r ) => r.name === role )
								?.label ?? role
					)
					.join( ', ' )
			);
		case 'schedule':
			if ( rule.from && rule.to ) {
				return sprintf(
					/* translators: 1: Start date and time, 2: End date and time. */
					__( 'From %1$s to %2$s', 'blubiq' ),
					formatMoment( rule.from ),
					formatMoment( rule.to )
				);
			}
			if ( rule.from ) {
				return sprintf(
					/* translators: %s: Date and time. */
					_x( 'From %s', 'start date, masculine', 'blubiq' ),
					formatMoment( rule.from )
				);
			}
			return sprintf(
				/* translators: %s: Date and time. */
				__( 'Until %s', 'blubiq' ),
				formatMoment( rule.to ?? '' )
			);
		case 'weekdays':
			return weekLabel( rule );
		case 'query_param':
			return sprintf(
				/* translators: %s: Address parameter, e.g. promo=christmas. */
				__( 'URL parameter: %s', 'blubiq' ),
				rule.value
					? `${ rule.name }=${ String( rule.value ) }`
					: ( rule.name ?? '' )
			);
		case 'referrer':
			return sprintf(
				/* translators: %s: Part of the referrer address, e.g. google. */
				__( 'Coming from: %s', 'blubiq' ),
				rule.contains ?? ''
			);
		case 'membership':
			return membershipLabel( rule, names.plans ?? {} );
		case 'course':
			return courseLabel( rule, names.courses ?? {} );
	}
	return rule.type;
}

 
function membershipLabel(
	rule: ConditionRule,
	plans: Record< string, string >
): string {
	const without = rule.value === false;
	if ( ! rule.plans?.length ) {
		return without
			? __( 'Without an active subscription', 'blubiq' )
			: __( 'With an active subscription', 'blubiq' );
	}
	const names = rule.plans
		.map( ( plan ) => plans[ plan ] ?? plan )
		.join( ', ' );
	if ( without ) {
		/* translators: %s: Subscription plan names. */
		return sprintf( __( 'Without the subscription: %s', 'blubiq' ), names );
	}
	/* translators: %s: Subscription plan names. */
	return sprintf( __( 'With the subscription: %s', 'blubiq' ), names );
}

 
function courseLabel(
	rule: ConditionRule,
	courses: Record< string, string >
): string {
	const without = rule.value === false;
	if ( ! rule.courses?.length ) {
		return without
			? __( 'Not enrolled in the page’s course', 'blubiq' )
			: __( 'Enrolled in the page’s course', 'blubiq' );
	}
	const names = rule.courses
		.map( ( id ) => courses[ String( id ) ] ?? `#${ id }` )
		.join( ', ' );
	if ( without ) {
		/* translators: %s: Course titles. */
		return sprintf( __( 'Not enrolled in: %s', 'blubiq' ), names );
	}
	/* translators: %s: Course titles. */
	return sprintf( __( 'Enrolled in: %s', 'blubiq' ), names );
}





export function ruleProblem( rule: ConditionRule ): string {
	switch ( rule.type ) {
		case 'posts':
		case 'child_of':
			return rule.ids?.length
				? ''
				: __( 'Choose at least one page.', 'blubiq' );
		case 'author':
			return rule.ids?.length
				? ''
				: __( 'Choose at least one author.', 'blubiq' );
		case 'page_template':
			return rule.template
				? ''
				: __( 'Choose a page template.', 'blubiq' );
		case 'tax_archive':
			return rule.taxonomy ? '' : __( 'Choose a taxonomy.', 'blubiq' );
		case 'url': {
			const value = String( rule.value ?? '' ).trim();
			if ( ! value ) {
				return __( 'Write part of the address.', 'blubiq' );
			}
			if ( rule.match === 'regex' ) {
				if ( value.length > 200 ) {
					return __(
						'Expression too long (200 characters at most).',
						'blubiq'
					);
				}
				try {
					
					new RegExp( value );
				} catch {
					return __(
						'The regular expression isn’t valid.',
						'blubiq'
					);
				}
			}
			return '';
		}
		case 'role':
			return rule.roles?.length
				? ''
				: __( 'Choose at least one role.', 'blubiq' );
		case 'schedule':
			if ( ! rule.from && ! rule.to ) {
				return __( 'Choose at least the start or the end.', 'blubiq' );
			}
			return rule.from && rule.to && rule.from > rule.to
				? __( 'The end comes before the start.', 'blubiq' )
				: '';
		case 'weekdays':
			if ( ! rule.days?.length ) {
				return __( 'Choose at least one day.', 'blubiq' );
			}
			return rule.from && rule.from === rule.to
				? __( 'Start and end are at the same time.', 'blubiq' )
				: '';
		case 'query_param':
			return /^[A-Za-z0-9_-]+$/.test( rule.name ?? '' )
				? ''
				: __(
						'Write the parameter name: letters, numbers, - and _.',
						'blubiq'
					);
		case 'referrer':
			return rule.contains?.trim()
				? ''
				: __( 'Write part of the referrer address.', 'blubiq' );
	}
	return '';
}

 
export const groupRules = (
	conditions: TemplateConditions,
	group: RuleGroup
): ConditionRule[] => conditions[ group ] ?? [];

 
const sameRule = ( a: ConditionRule, b: ConditionRule ): boolean => {
	
	const key = ( rule: ConditionRule ) =>
		JSON.stringify(
			Object.keys( rule )
				.filter( ( k ) => k !== 'or' )
				.sort()
				.map( ( k ) => [ k, rule[ k as keyof ConditionRule ] ] )
		);
	return key( a ) === key( b );
};

 
const firstWithoutOr = ( list: ConditionRule[] ): ConditionRule[] => {
	if ( ! list[ 0 ]?.or ) {
		return list;
	}
	const { or: _or, ...first } = list[ 0 ];
	return [ first, ...list.slice( 1 ) ];
};









export function setJoin(
	conditions: TemplateConditions,
	index: number,
	or: boolean
): TemplateConditions {
	const list = groupRules( conditions, 'require' );
	if ( index < 1 || ! list[ index ] ) {
		return conditions;
	}
	return {
		...conditions,
		require: list.map( ( rule, i ) => {
			if ( i !== index ) {
				return rule;
			}
			const { or: _or, ...rest } = rule;
			return or ? { ...rest, or: true } : rest;
		} ),
	};
}





export function setTermRule(
	conditions: TemplateConditions,
	group: RuleGroup,
	taxonomy: string,
	ids: number[]
): TemplateConditions {
	const list = groupRules( conditions, group );
	const index = list.findIndex(
		( r ) => r.type === 'term' && r.taxonomy === taxonomy
	);
	const rule: ConditionRule = { type: 'term', taxonomy, ids };
	let next: ConditionRule[];
	if ( index < 0 ) {
		next = ids.length ? [ ...list, rule ] : list;
	} else if ( ids.length ) {
		next = list.map( ( r, i ) => ( i === index ? rule : r ) );
	} else {
		next = list.filter( ( _, i ) => i !== index );
	}
	return { ...conditions, [ group ]: next };
}





export function addRule(
	conditions: TemplateConditions,
	group: RuleGroup,
	rule: ConditionRule
): TemplateConditions {
	const list = [ ...groupRules( conditions, group ) ];
	if ( rule.type === 'posts' ) {
		const existing = list.findIndex( ( r ) => r.type === 'posts' );
		if ( existing >= 0 ) {
			const ids = [
				...new Set( [
					...( list[ existing ].ids ?? [] ),
					...( rule.ids ?? [] ),
				] ),
			];
			list[ existing ] = { type: 'posts', ids };
			return { ...conditions, [ group ]: list };
		}
	}
	if (
		list.length >= MAX_RULES ||
		list.some( ( r ) => sameRule( r, rule ) )
	) {
		return conditions;
	}
	return { ...conditions, [ group ]: [ ...list, rule ] };
}





export function replaceRule(
	conditions: TemplateConditions,
	group: RuleGroup,
	index: number,
	rule: ConditionRule
): TemplateConditions {
	const list = groupRules( conditions, group );
	const twin = list.some( ( r, i ) => i !== index && sameRule( r, rule ) );
	
	const keep = ( r: ConditionRule ) =>
		r.or && ! rule.or ? { ...rule, or: true } : rule;
	const next = twin
		? list.filter( ( _, i ) => i !== index )
		: list.map( ( r, i ) => ( i === index ? keep( r ) : r ) );
	return {
		...conditions,
		[ group ]: group === 'require' ? firstWithoutOr( next ) : next,
	};
}

 
export function removeRule(
	conditions: TemplateConditions,
	group: RuleGroup,
	index: number,
	postId?: number
): TemplateConditions {
	let list = [ ...groupRules( conditions, group ) ];
	const rule = list[ index ];
	if ( rule?.type === 'posts' && postId !== undefined ) {
		const ids = ( rule.ids ?? [] ).filter( ( id ) => id !== postId );
		list[ index ] = { type: 'posts', ids };
		if ( ! ids.length ) {
			list = list.filter( ( _, i ) => i !== index );
		}
	} else {
		list = list.filter( ( _, i ) => i !== index );
	}
	return {
		...conditions,
		[ group ]: group === 'require' ? firstWithoutOr( list ) : list,
	};
}





export function blankRequireRule( type: string ): ConditionRule {
	switch ( type ) {
		case 'role':
			return { type, roles: [] };
		case 'logged_in':
		case 'membership':
		case 'course':
			return { type, value: true };
		case 'weekdays':
			return { type, days: [ 1, 2, 3, 4, 5 ] };
		case 'query_param':
			return { type, name: '', value: '' };
		case 'referrer':
			return { type, contains: '' };
	}
	return { type };
}

 
export function tidyRule( rule: ConditionRule ): ConditionRule {
	const out: Record< string, unknown > = {};
	for ( const [ key, value ] of Object.entries( rule ) ) {
		const clean = typeof value === 'string' ? value.trim() : value;
		if (
			clean === undefined ||
			clean === '' ||
			( Array.isArray( clean ) && ! clean.length ) ||
			( key === 'deep' && ! clean )
		) {
			continue;
		}
		out[ key ] = clean;
	}
	return out as unknown as ConditionRule;
}
