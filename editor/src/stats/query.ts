



import type { Filters, Part } from './types';

 
export function withQuery(
	path: string,
	args: Record< string, string | number | undefined >
): string {
	const query = new URLSearchParams();
	for ( const [ key, value ] of Object.entries( args ) ) {
		if ( value !== undefined && value !== '' ) {
			query.append( key, String( value ) );
		}
	}
	const text = query.toString();
	return text ? `${ path }?${ text }` : path;
}

export interface ReportQuery {
	from: string;
	to: string;
	parts: Part[];
	filters: Filters;
	 
	compare?: boolean | 'year';
	limit?: number;
	 
	counts?: boolean;
}

 
export interface RangeQuery {
	from: string;
	to: string;
	filters: Filters;
}






export function rangeArgs(
	query: RangeQuery
): Record< string, string | number > {
	const args: Record< string, string | number > = {
		from: query.from,
		to: query.to,
	};
	for ( const [ key, value ] of Object.entries( query.filters ) ) {
		if ( value !== undefined ) {
			args[ `filter[${ key }]` ] = value;
		}
	}
	return args;
}

 
export function reportPath( query: ReportQuery ): string {
	const args: Record< string, string | number > = {
		from: query.from,
		to: query.to,
		parts: query.parts.join( ',' ),
		limit: query.limit ?? 10,
	};
	if ( query.compare ) {
		args.compare = query.compare === 'year' ? 'year' : 1;
	}
	if ( query.counts ) {
		args.counts = 1;
	}
	return withQuery( '/blubiq/v1/stats/report', {
		...args,
		...rangeArgs( query ),
	} );
}
