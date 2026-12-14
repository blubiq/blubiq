




import { __, sprintf } from '../../i18n';
import { formatBytes } from '../../admin/overview';
import type { FontLimits, UploadError } from './api';

 
export const FILES_PER_REQUEST = 20;





export const BUDGET_SHARE = 0.9;






export function extensionOf( name: string ): string {
	const dot = name.lastIndexOf( '.' );
	return dot > 0 ? name.slice( dot + 1 ).toLowerCase() : '';
}






export const acceptedExtensions = ( limits: FontLimits ): string[] => [
	...limits.formats,
	...( limits.zip ? [ 'zip' ] : [] ),
];






export const acceptAttribute = ( limits: FontLimits ): string =>
	acceptedExtensions( limits )
		.map( ( extension ) => `.${ extension }` )
		.join( ',' );








export function checkFiles(
	files: File[],
	limits: FontLimits
): { accepted: File[]; rejected: UploadError[] } {
	const allowed = acceptedExtensions( limits );
	const accepted: File[] = [];
	const rejected: UploadError[] = [];
	for ( const file of files ) {
		const extension = extensionOf( file.name );
		const reject = ( message: string ) =>
			rejected.push( { name: file.name, message } );
		if ( extension === 'zip' && ! limits.zip ) {
			reject(
				__(
					'The server can’t open zip files (PHP’s ZipArchive is missing): upload the font files.',
					'blubiq'
				)
			);
		} else if ( ! allowed.includes( extension ) ) {
			reject(
				__(
					'Unsupported format: upload WOFF2, WOFF, TTF, OTF, EOT files or a zip.',
					'blubiq'
				)
			);
		} else if ( file.size === 0 ) {
			reject( __( 'The file is empty.', 'blubiq' ) );
		} else if ( limits.upload > 0 && file.size > limits.upload ) {
			reject(
				sprintf(
					/* translators: %s: Maximum size (e.g. 200 MB). */
					__(
						'The file is too large: at most %s per upload.',
						'blubiq'
					),
					formatBytes( limits.upload )
				)
			);
		} else if (
			extension !== 'zip' &&
			limits.file > 0 &&
			file.size > limits.file
		) {
			reject(
				sprintf(
					/* translators: %s: Maximum size (e.g. 15 MB). */
					__( 'The file is too large: at most %s.', 'blubiq' ),
					formatBytes( limits.file )
				)
			);
		} else {
			accepted.push( file );
		}
	}
	return { accepted, rejected };
}









export function batches< T extends { size: number } >(
	files: T[],
	budget: number,
	max = FILES_PER_REQUEST
): T[][] {
	const out: T[][] = [];
	let current: T[] = [];
	let size = 0;
	for ( const file of files ) {
		if (
			current.length &&
			( current.length >= max ||
				( budget > 0 && size + file.size > budget ) )
		) {
			out.push( current );
			current = [];
			size = 0;
		}
		current.push( file );
		size += file.size;
	}
	if ( current.length ) {
		out.push( current );
	}
	return out;
}
