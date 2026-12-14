



import { request } from '../../../api/client';
import type { ExtendedStatus } from './state';

export type ExtendedAction = 'enable' | 'disable' | 'retry';

export const extendedApi = {
	 
	status: () => request< ExtendedStatus >( '/security/firewall/extended' ),
	change: ( action: ExtendedAction ) =>
		request< ExtendedStatus >( '/security/firewall/extended', {
			method: 'POST',
			data: { action },
		} ),
};
