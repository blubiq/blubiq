



import { __ } from '../../../i18n';
import { request } from '../../../api/client';

 
export type QuarantineSource = 'manual' | 'scan' | 'cleanup';

 
export interface QuarantineItem {
	id: string;
	 
	path: string;
	 
	size: number;
	sha256: string;
	 
	time: number;
	 
	reason: string;
	source: QuarantineSource;
	 
	user: string;
	 
	missing: boolean;
}

export interface QuarantineList {
	items: QuarantineItem[];
}

export const quarantineApi = {
	list: () => request< QuarantineList >( '/security/quarantine' ),
	
	restore: ( id: string, overwrite = false ) =>
		request< QuarantineList & { item: QuarantineItem } >(
			`/security/quarantine/${ id }/restore`,
			{ method: 'POST', data: { overwrite } }
		),
	remove: ( id: string ) =>
		request< QuarantineList >( `/security/quarantine/${ id }`, {
			method: 'DELETE',
		} ),
};






export const reasonLabel = ( reason: string ): string => {
	const known: Record< string, string > = {
		manual: __( 'Chosen by hand', 'blubiq' ),
		'files-malware': __( 'Probable malicious code', 'blubiq' ),
		'files-suspicious': __( 'Code to check', 'blubiq' ),
		'files-uploads-php': __( 'PHP in uploads', 'blubiq' ),
		'files-uploads-htaccess': __( '.htaccess in uploads', 'blubiq' ),
		'files-ico-php': __( 'PHP hidden in an icon', 'blubiq' ),
		'files-content-php': __( 'Unknown PHP in wp-content', 'blubiq' ),
		'files-hidden-php': __( 'Hidden PHP file', 'blubiq' ),
		'files-double-extension': __( 'Double extension', 'blubiq' ),
		'core-unknown': __( 'Foreign PHP in WordPress files', 'blubiq' ),
		'core-hosting-page': __( 'Hosting placeholder page', 'blubiq' ),
		'core-unknown-malware': __(
			'Foreign PHP with malicious code',
			'blubiq'
		),
		'plugins-modified': __( 'Modified plugin PHP file', 'blubiq' ),
		'plugins-modified-other': __( 'Modified plugin file', 'blubiq' ),
		'plugins-extra': __( 'Extra PHP in a plugin', 'blubiq' ),
	};
	return known[ reason ] ?? __( 'Scan result', 'blubiq' );
};






export const sourceLabel = ( source: QuarantineSource ): string =>
	( {
		manual: __( 'Manual', 'blubiq' ),
		scan: __( 'From the scan', 'blubiq' ),
		cleanup: __( 'From the guided cleanup', 'blubiq' ),
	} )[ source ] ?? source;
