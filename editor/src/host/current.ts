





import { __ } from '../i18n';
import { ApiError } from '../api/types';
import type { EditorHost } from './types';

let current: EditorHost | undefined;






export function setHost( host: EditorHost | undefined ): void {
	current = host;
}

 
export function currentHostOrNone(): EditorHost | undefined {
	return current;
}

 
export function currentHost(): EditorHost {
	if ( ! current ) {
		throw new ApiError(
			'blubiq_no_host',
			__( 'The editor isn’t ready: reload the page.', 'blubiq' ),
			0
		);
	}
	return current;
}
