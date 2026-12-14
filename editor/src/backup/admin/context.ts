



import { createContext, useContext } from 'react';
import type {
	BackupAdminConfig,
	BackupSet,
	BackupSettings,
	BackupStatus,
	CloudState,
	View,
} from './types';

 
export type Notify = ( text: string, status?: 'success' | 'error' ) => void;

export interface BackupData {
	config: BackupAdminConfig;
	status: BackupStatus;
	settings: BackupSettings;
	 
	sets: BackupSet[] | null;
	 
	refresh: () => Promise< void >;
	 
	onSettings: ( settings: BackupSettings ) => void;
	 
	go: ( view: View, set?: string ) => void;
	notify: Notify;
	 
	cloud: CloudState | null;
}

export const BackupContext = createContext< BackupData | null >( null );

 
export function useBackup(): BackupData {
	const data = useContext( BackupContext );
	if ( ! data ) {
		throw new Error( 'useBackup fuori da BackupApp' );
	}
	return data;
}
