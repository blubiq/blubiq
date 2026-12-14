





import apiFetch from '@wordpress/api-fetch';

 
export const REMOTE_CHECKS_ON = {
	vulnerabilities: { enabled: true },
	passwords: { breached: true },
	firewall: { shared: true },
};

 
export const SHARED_ANTISPAM_ON = { antispam: { shared: true } };





export async function enableRemoteChecks(
	fetch: typeof apiFetch = apiFetch
): Promise< void > {
	await fetch( {
		path: '/blubiq/v1/security/settings',
		method: 'POST',
		data: { changes: REMOTE_CHECKS_ON },
	} );
	await fetch( {
		path: '/blubiq/v1/comments/settings',
		method: 'POST',
		data: { settings: SHARED_ANTISPAM_ON },
	} );
}
