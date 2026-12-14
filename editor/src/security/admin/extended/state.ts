



import { __ } from '../../../i18n';

 
export type ExtendedState = 'off' | 'activating' | 'active' | 'error';

 
export type ExtendedMethod = '' | 'user_ini' | 'htaccess';

export interface ExtendedStatus {
	enabled: boolean;
	state: ExtendedState;
	 
	message: string;
	 
	error: string;
	 
	paused: boolean;
	 
	manual: boolean;
	supported: boolean;
	 
	unsupported: string;
	 
	conflict: string;
	method: ExtendedMethod;
	methodLabel: string;
	 
	serverFile: string;
	serverPath: string;
	writable: boolean;
	 
	directive: string;
	 
	leftover: boolean;
	 
	ttl: number;
	since: number;
	checked: number;
	lastHit: number;
	 
	cleanupAt: number;
	paths: {
		waf: string;
		dir: string;
		config: string;
		disable: string;
		userIni: string;
		htaccess: string;
	};
	blocks: { userIni: string; htaccess: string };
}






export function stateLabel( state: ExtendedState ): string {
	return {
		off: __( 'Off', 'blubiq' ),
		activating: __( 'Activating', 'blubiq' ),
		active: __( 'On', 'blubiq' ),
		error: __( 'Error', 'blubiq' ),
	}[ state ];
}






export function stateTone(
	state: ExtendedState
): 'ok' | 'warn' | 'error' | 'off' {
	return {
		off: 'off',
		activating: 'warn',
		active: 'ok',
		error: 'error',
	}[ state ] as 'ok' | 'warn' | 'error' | 'off';
}







export const dotTone = ( state: ExtendedState ): 'ok' | 'error' | 'off' => {
	if ( state === 'active' ) {
		return 'ok';
	}
	return state === 'error' ? 'error' : 'off';
};

 
export interface RemovalFile {
	id: 'user_ini' | 'htaccess';
	path: string;
	block: string;
}







export function removalFiles( status: ExtendedStatus ): RemovalFile[] {
	const files: RemovalFile[] = [
		{
			id: 'user_ini',
			path: status.paths.userIni,
			block: status.blocks.userIni,
		},
		{
			id: 'htaccess',
			path: status.paths.htaccess,
			block: status.blocks.htaccess,
		},
	];
	return files.sort(
		( a, b ) =>
			Number( b.id === status.method ) - Number( a.id === status.method )
	);
}






export function waitMinutes( ttl: number ): number {
	return Math.max( 1, Math.ceil( ( ttl > 0 ? ttl : 300 ) / 60 ) );
}






export const shouldPoll = ( status: ExtendedStatus | null ): boolean =>
	status !== null && status.enabled && status.state === 'activating';
