





import apiFetch from '@wordpress/api-fetch';







export async function startPageCache(
	fetch: typeof apiFetch = apiFetch
): Promise< boolean > {
	const result = await fetch< { active?: boolean } >( {
		path: '/blubiq/v1/cache/start',
		method: 'POST',
	} );
	return !! result?.active;
}
