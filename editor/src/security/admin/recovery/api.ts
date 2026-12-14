




import { request } from '../../../api/client';

export type RecoveryAction = 'set' | 'change' | 'remove';

export interface RecoveryStatus {
	set: boolean;
	 
	since: number;
	 
	broken: boolean;
}

export const recoveryApi = {
	status: () => request< RecoveryStatus >( '/security/recovery-email' ),
	 
	code: ( action: RecoveryAction, email = '' ) =>
		request< {
			step: 'old' | 'new';
			expires: number;
			status: RecoveryStatus;
		} >( '/security/recovery-email/code', {
			method: 'POST',
			data: email ? { action, email } : { action },
		} ),
	 
	confirm: ( action: RecoveryAction, code: string, email = '' ) =>
		request< {
			done: boolean;
			step: 'done' | 'verified';
			status: RecoveryStatus;
		} >( '/security/recovery-email/confirm', {
			method: 'POST',
			data: email ? { action, code, email } : { action, code },
		} ),
};
