



import apiFetch from '@wordpress/api-fetch';
import type {
	Attribution,
	CleanAction,
	DeviceGroup,
	Explore,
	Funnel,
	Goal,
	GoalsReport,
	Heatmap,
	HeatmapData,
	Journeys,
	Realtime,
	Report,
	Returning,
	SectionStats,
	Step,
	StatsSettings,
	StatsState,
	Storage,
	VisitDetail,
	VisitDim,
	VisitList,
	VitalsReport,
} from '../../stats/types';
import type { DocumentId } from '../types';
import {
	rangeArgs,
	reportPath,
	withQuery,
	type RangeQuery,
	type ReportQuery,
} from '../../stats/query';

export const wpStatsApi = {
	report: ( query: ReportQuery ): Promise< Report > =>
		apiFetch< Report >( { path: reportPath( query ) } ),
	realtime: () =>
		apiFetch< Realtime >( { path: '/blubiq/v1/stats/realtime' } ),
	sections: ( postId: DocumentId, from?: string, to?: string ) =>
		apiFetch< SectionStats >( {
			path: withQuery( `/blubiq/v1/stats/sections/${ postId }`, {
				from,
				to,
			} ),
		} ),
	clicks: (
		postId: DocumentId,
		from?: string,
		to?: string,
		device?: DeviceGroup | ''
	) =>
		apiFetch< HeatmapData >( {
			path: withQuery( `/blubiq/v1/stats/clicks/${ postId }`, {
				from,
				to,
				device: device || undefined,
			} ),
		} ),
	vitals: ( from?: string, to?: string, page?: number ) =>
		apiFetch< VitalsReport >( {
			path: withQuery( '/blubiq/v1/stats/vitals', {
				from,
				to,
				page: page || undefined,
			} ),
		} ),
	returning: ( from?: string, to?: string ) =>
		apiFetch< Returning >( {
			path: withQuery( '/blubiq/v1/stats/returning', { from, to } ),
		} ),
	geo: ( action: 'download' | 'delete' ) =>
		apiFetch< StatsState >( {
			path: '/blubiq/v1/stats/geo',
			method: 'POST',
			data: { action },
		} ),
	storage: () => apiFetch< Storage >( { path: '/blubiq/v1/stats/storage' } ),
	clean: (
		action: CleanAction,
		args: {
			days?: number;
			from?: string;
			to?: string;
			postId?: number;
			confirm?: string;
		} = {}
	) =>
		apiFetch< Storage >( {
			path: '/blubiq/v1/stats/storage/clean',
			method: 'POST',
			data: { action, ...args },
		} ),
	settings: () =>
		apiFetch< StatsState >( { path: '/blubiq/v1/stats/settings' } ),
	saveSettings: ( changes: Partial< StatsSettings > ) =>
		apiFetch< StatsState >( {
			path: '/blubiq/v1/stats/settings',
			method: 'POST',
			data: changes,
		} ),
	visits: (
		query: RangeQuery & { page: number; perPage?: number; sort?: string }
	) =>
		apiFetch< VisitList >( {
			path: withQuery( '/blubiq/v1/stats/visits', {
				...rangeArgs( query ),
				page: query.page,
				perPage: query.perPage ?? 25,
				sort: query.sort,
			} ),
		} ),
	visit: ( id: number ) =>
		apiFetch< VisitDetail >( { path: `/blubiq/v1/stats/visits/${ id }` } ),
	journeys: (
		query: RangeQuery & { steps: number; start?: string; end?: string }
	) =>
		apiFetch< Journeys >( {
			path: withQuery( '/blubiq/v1/stats/journeys', {
				...rangeArgs( query ),
				steps: query.steps,
				start: query.start,
				end: query.end,
			} ),
		} ),
	funnel: (
		query: RangeQuery & { steps: Step[]; within: 'visit' | 'day' }
	) =>
		apiFetch< Funnel >( {
			path: '/blubiq/v1/stats/funnel',
			method: 'POST',
			data: {
				from: query.from,
				to: query.to,
				filter: query.filters,
				steps: query.steps,
				within: query.within,
			},
		} ),
	goals: ( query: RangeQuery ) =>
		apiFetch< GoalsReport >( {
			path: withQuery( '/blubiq/v1/stats/goals', rangeArgs( query ) ),
		} ),
	saveGoals: ( query: RangeQuery, goals: Goal[] ) =>
		apiFetch< GoalsReport >( {
			path: '/blubiq/v1/stats/goals',
			method: 'POST',
			data: {
				from: query.from,
				to: query.to,
				filter: query.filters,
				goals,
			},
		} ),
	heatmap: ( query: RangeQuery ) =>
		apiFetch< Heatmap >( {
			path: withQuery( '/blubiq/v1/stats/heatmap', rangeArgs( query ) ),
		} ),
	attribution: (
		query: RangeQuery & {
			model: 'first' | 'last';
			dim: VisitDim;
			goal?: Step | null;
		}
	) =>
		apiFetch< Attribution >( {
			path: withQuery( '/blubiq/v1/stats/attribution', {
				...rangeArgs( query ),
				model: query.model,
				dim: query.dim,
				'goal[type]': query.goal?.type,
				'goal[value]': query.goal?.value,
				'goal[meta]': query.goal?.meta,
			} ),
		} ),
	explore: ( query: RangeQuery & { rows: VisitDim; cols: VisitDim } ) =>
		apiFetch< Explore >( {
			path: withQuery( '/blubiq/v1/stats/explore', {
				...rangeArgs( query ),
				rows: query.rows,
				cols: query.cols,
			} ),
		} ),
	check: ( ok: boolean ) =>
		apiFetch< StatsState >( {
			path: '/blubiq/v1/stats/check',
			method: 'POST',
			data: { ok },
		} ),
};

 
export type StatsApi = typeof wpStatsApi;
