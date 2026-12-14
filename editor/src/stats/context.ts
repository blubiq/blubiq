


import { useEffect, useState } from 'react';
import { __ } from '../i18n';
import { applyProFilter } from '../proSlots';
import type { AddFilter } from './Panels';
import type { Filters, StatsAdminConfig } from './types';

 
export type View =
	| 'overview'
	| 'realtime'
	| 'pages'
	| 'sources'
	| 'campaigns'
	| 'devices'
	| 'places'
	| 'hours'
	| 'visits'
	| 'returning'
	| 'journeys'
	| 'sections'
	| 'events'
	| 'vitals'
	| 'goals'
	| 'funnels'
	| 'revenue'
	| 'attribution'
	| 'ab'
	| 'explore'
	| 'cleanup'
	| 'settings';

 
export type CompareMode = 'prev' | 'year' | 'off';

export interface StatsCtx {
	config: StatsAdminConfig & { privacyUrl: string };
	locale: string;
	today: string;
	from: string;
	to: string;
	filters: Filters;
	 
	labels: Record< string, string >;
	compare: CompareMode;
	currency: string;
	 
	pagePost: number;
	 
	tick: number;
	addFilter: AddFilter;
	go: ( view: View ) => void;
}










export const statsPro = (
	config: Pick< StatsAdminConfig, 'locks' > | undefined
): boolean =>
	applyProFilter< boolean >( 'stats.full', false, config?.locks ) === true;

 
export const dataKey = ( ctx: StatsCtx ): string =>
	JSON.stringify( [ ctx.from, ctx.to, ctx.filters, ctx.tick ] );

 
export const compareName = ( mode: CompareMode ): string | undefined => {
	if ( mode === 'year' ) {
		return __( 'A year earlier', 'blubiq' );
	}
	return mode === 'prev' ? __( 'Previous period', 'blubiq' ) : undefined;
};









export function useLoad< T >(
	load: () => Promise< T >,
	key: string
): {
	data: T | null;
	loading: boolean;
	error: string;
	 
	retry: () => void;
} {
	const [ data, setData ] = useState< T | null >( null );
	const [ attempt, setAttempt ] = useState( 0 );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	useEffect( () => {
		let stale = false;
		setLoading( true );
		setError( '' );
		load()
			.then( ( value ) => ! stale && setData( value ) )
			.catch(
				( e ) =>
					! stale &&
					setError(
						( e as { message?: string } )?.message ??
							__( 'The statistics could not be read.', 'blubiq' )
					)
			)
			.finally( () => ! stale && setLoading( false ) );
		return () => {
			stale = true;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ key, attempt ] );
	return {
		data,
		loading,
		error,
		retry: () => setAttempt( ( n ) => n + 1 ),
	};
}
