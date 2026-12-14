



import { __ } from '../../i18n';
import { request } from '../../api/client';
import type { FontCategory } from '../../design/fonts';
import type { FontStyle } from './weights';

 
export type Detected = 'file' | 'name' | 'none' | 'manual';

 
export interface CustomFontFile {
	id: number;
	url: string;
	name: string;
	 
	path: string;
	format: string;
	weight: number;
	 
	weightMax: number | null;
	style: FontStyle;
	detected: Detected;
}

export interface CustomFamily {
	id: string;
	 
	family: string;
	



	css: string;
	category: FontCategory;
	created: number;
	files: CustomFontFile[];
}

 
export interface KitFamily {
	name: string;
	 
	css: string;
	category: FontCategory;
	weights: number[];
	italic: boolean;
}

export interface AdobeKit {
	id: string;
	name: string;
	updated: number;
	 
	url: string;
	families: KitFamily[];
}

export interface FontLimits {
	 
	file: number;
	 
	upload: number;
	 
	files: number;
	 
	zip: boolean;
	formats: string[];
	 
	brotli: boolean;
}

 
export interface AssetsHost {
	 
	external: boolean;
	host: string;
	 
	provider: string;
}

export interface FontsState {
	families: CustomFamily[];
	kits: AdobeKit[];
	 
	css: string;
	limits: FontLimits;
	assets: AssetsHost;
}

export interface UploadError {
	name: string;
	message: string;
}

export interface UploadResult extends FontsState {
	 
	added: string[];
	errors: UploadError[];
}

 
export interface FileChange {
	id: number;
	weight: number;
	weightMax: number | null;
	style: FontStyle;
}

 
export interface DetectedFile {
	id: number;
	family: string;
	weight: number | null;
	weightMax: number | null;
	style: FontStyle | null;
}

export interface FamilyChanges {
	family?: string;
	category?: FontCategory;
	files?: FileChange[];
}

 
export interface FontsAdminConfig {
	restRoot: string;
	nonce: string;
	canUpload: boolean;
	mediaUrl: string;
}

export const fontsApi = {
	get: () => request< FontsState >( '/fonts/custom' ),
	 
	upload: ( files: File[] ) => {
		const body = new FormData();
		files.forEach( ( file ) => body.append( 'files[]', file, file.name ) );
		return request< UploadResult >( '/fonts/custom', {
			method: 'POST',
			body,
		} );
	},
	update: ( id: string, changes: FamilyChanges ) =>
		request< FontsState >( `/fonts/custom/${ encodeURIComponent( id ) }`, {
			method: 'POST',
			data: changes,
		} ),
	 
	detected: ( files: DetectedFile[] ) =>
		request< FontsState >( '/fonts/custom/detected', {
			method: 'POST',
			data: { files },
		} ),
	remove: ( id: string ) =>
		request< FontsState >( `/fonts/custom/${ encodeURIComponent( id ) }`, {
			method: 'DELETE',
		} ),
	 
	removeFile: ( id: string, file: number ) =>
		request< FontsState & { kept: boolean } >(
			`/fonts/custom/${ encodeURIComponent( id ) }/files/${ file }`,
			{ method: 'DELETE' }
		),
	 
	addKit: ( code: string ) =>
		request< FontsState & { kit: string } >( '/fonts/adobe', {
			method: 'POST',
			data: { code },
		} ),
	refreshKit: ( id: string ) =>
		request< FontsState >( `/fonts/adobe/${ encodeURIComponent( id ) }`, {
			method: 'POST',
		} ),
	removeKit: ( id: string ) =>
		request< FontsState >( `/fonts/adobe/${ encodeURIComponent( id ) }`, {
			method: 'DELETE',
		} ),
};









export function errorText( error: unknown, fallback?: string ): string {
	const { code, message } = ( error ?? {} ) as {
		code?: string;
		message?: string;
	};
	if ( code === 'invalid_json' || ! message ) {
		return (
			fallback ??
			__( 'The server didn’t respond as expected: try again.', 'blubiq' )
		);
	}
	return message;
}
