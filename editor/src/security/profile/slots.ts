






import type { ReactNode } from 'react';
import type { MethodResponse, TwoFactorStatus } from './api';

 
export type Panel =
	| 'none'
	| 'setup'
	| 'recovery'
	| 'disable'
	| 'remove-totp'
	| 'remove-email'
	| 'email-setup'
	| 'passkey-add'
	| 'passkey-delete';

export interface TwoFactorSlotProps {
	 
	part: 'button' | 'panel' | 'send';
	status: TwoFactorStatus;
	 
	self: boolean;
	busy: boolean;
	panel: Panel;
	 
	open: ( next: Panel ) => void;
	 
	setPanel: ( next: Panel ) => void;
	 
	run: ( action: () => Promise< void > ) => Promise< void >;
	 
	added: ( response: MethodResponse, text: string ) => void;
	setMessage: ( text: string ) => void;
	setCodes: ( codes: string[] | null ) => void;
	code: string;
	setCode: ( code: string ) => void;
	 
	passkeyName: string;
	setPasskeyName: ( name: string ) => void;
	wait: number;
	setWait: ( seconds: number ) => void;
	 
	codeField: ( id: string, help: string ) => ReactNode;
}
