



import { area } from '../api/current';
import type { StatsApi } from '../api/wordpress/stats';
import type { Report } from './types';
import { reportPath, type ReportQuery } from './query';

export {
	rangeArgs,
	reportPath,
	withQuery,
	type RangeQuery,
	type ReportQuery,
} from './query';
export type { StatsApi };

 
const reports = new Map< string, { time: number; data: Promise< Report > } >();

 
export function forgetReports(): void {
	reports.clear();
}

const remote = area( 'stats' );






function cachedReport( query: ReportQuery ): Promise< Report > {
	const key = reportPath( query );
	const hit = reports.get( key );
	if ( hit && Date.now() - hit.time < 30_000 ) {
		return hit.data;
	}
	const data = remote.report( query );
	reports.set( key, { time: Date.now(), data } );
	data.catch( () => reports.delete( key ) );
	return data;
}

 
export const statsApi: StatsApi = new Proxy( remote, {
	get: ( target, prop ) =>
		prop === 'report' ? cachedReport : Reflect.get( target, prop ),
} );







export async function checkFastEndpoint( url: string ): Promise< boolean > {
	try {
		const response = await window.fetch( url, {
			method: 'POST',
			body: '{"check":1}',
			credentials: 'omit',
			cache: 'no-store',
		} );
		return (
			response.status === 204 &&
			response.headers.get( 'X-Blubiq-Stats' ) === 'ok'
		);
	} catch {
		return false;
	}
}
