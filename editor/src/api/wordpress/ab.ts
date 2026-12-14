


import apiFetch from '@wordpress/api-fetch';
import type { DeviceGroup, HeatmapData } from '../../stats/types';
import type { AbStatus, AbTest, AbVersion } from '../../ab/types';
import type { AbCompare, AbSettings } from '../../ab/api';
import type { DocumentId } from '../types';

const BASE = '/blubiq/v1/experiments';

export const wpAbApi = {
	list: ( args: { status?: AbStatus; postId?: number } = {} ) => {
		const query = new URLSearchParams();
		for ( const [ key, value ] of Object.entries( args ) ) {
			if ( value ) {
				query.append( key, String( value ) );
			}
		}
		const qs = query.toString();
		return apiFetch< { tests: AbTest[] } >( {
			path: qs ? `${ BASE }?${ qs }` : BASE,
		} );
	},
	get: ( id: number ) => apiFetch< AbTest >( { path: `${ BASE }/${ id }` } ),
	compare: ( id: number ) =>
		apiFetch< AbCompare >( { path: `${ BASE }/${ id }/compare` } ),
	 
	heat: ( id: number, version: AbVersion, device: DeviceGroup | '' = '' ) =>
		apiFetch< HeatmapData >( {
			path: `${ BASE }/${ id }/heat?version=${ version }${
				device ? `&device=${ device }` : ''
			}`,
		} ),
	create: ( postId: DocumentId, settings: AbSettings = {} ) =>
		apiFetch< AbTest >( {
			path: BASE,
			method: 'POST',
			data: { postId, ...settings },
		} ),
	update: ( id: number, settings: AbSettings ) =>
		apiFetch< AbTest >( {
			path: `${ BASE }/${ id }`,
			method: 'PATCH',
			data: settings,
		} ),
	start: ( id: number ) =>
		apiFetch< AbTest >( {
			path: `${ BASE }/${ id }/start`,
			method: 'POST',
		} ),
	stop: ( id: number ) =>
		apiFetch< AbTest >( {
			path: `${ BASE }/${ id }/stop`,
			method: 'POST',
		} ),
	 
	remove: ( id: number ) =>
		apiFetch< { deleted: boolean } >( {
			path: `${ BASE }/${ id }`,
			method: 'DELETE',
		} ),
	apply: ( id: number, version: '' | AbVersion = '' ) =>
		apiFetch< AbTest >( {
			path: `${ BASE }/${ id }/apply`,
			method: 'POST',
			data: { version },
		} ),
};

 
export type AbApi = typeof wpAbApi;
