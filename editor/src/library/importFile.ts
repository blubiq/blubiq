








import { __ } from '../i18n';
import { area } from '../api/current';
import { ApiError } from '../api/types';
import { proText } from '../config';
import { applyProFilter } from '../proSlots';

 
export const MAX_IMPORT_BYTES = 32 * 1024 * 1024;

export interface ImportedItem {
	title: string;
	status: string;
	editUrl?: string;
	message?: string;
}

export interface ImportResult {
	items: ImportedItem[];
	warnings: string[];
}

interface RawItem {
	title?: string;
	status?: string;
	editUrl?: string;
	message?: string;
}

export interface RawReport {
	items?: RawItem[];
	warnings?: string[];
}

 
export type ElementorImporter = ( file: File ) => Promise< RawReport >;

export const isBlubiqExport = ( value: unknown ): boolean =>
	typeof value === 'object' &&
	value !== null &&
	( value as { format?: unknown } ).format === 'blubiq-export';








export function withoutExtension( error: unknown, text: string ): unknown {
	if ( error instanceof ApiError && error.code === 'rest_no_route' ) {
		return new ApiError(
			'blubiq_forbidden',
			text ||
				__(
					'Migration from Elementor is available from bqPro up, with the blubiq Pro extension.',
					'blubiq'
				),
			403,
			{ reason: 'plan_feature', feature: 'builder_migration' }
		);
	}
	return error;
}

const normalize = ( report: RawReport ): ImportResult => ( {
	items: ( report.items ?? [] ).map( ( item ) => ( {
		title: item.title ?? '',
		status: item.status ?? '',
		editUrl: item.editUrl || undefined,
		message: item.message || undefined,
	} ) ),
	warnings: report.warnings ?? [],
} );

 
export async function importTemplateFile(
	file: File
): Promise< ImportResult > {
	const name = file.name.toLowerCase();
	if ( ! name.endsWith( '.json' ) && ! name.endsWith( '.zip' ) ) {
		throw new ApiError(
			'blubiq_file_type',
			__( 'Choose a .json or .zip file.', 'blubiq' ),
			0
		);
	}
	if ( file.size > MAX_IMPORT_BYTES ) {
		throw new ApiError(
			'blubiq_file_size',
			__(
				'The file is too large for this window: use blubiq › Migration.',
				'blubiq'
			),
			0
		);
	}

	if ( name.endsWith( '.json' ) ) {
		let parsed: unknown = null;
		try {
			parsed = JSON.parse( await file.text() );
		} catch {
			throw new ApiError(
				'blubiq_file_json',
				__( 'The file isn’t valid JSON.', 'blubiq' ),
				0
			);
		}
		if ( isBlubiqExport( parsed ) ) {
			return normalize( await area( 'imports' ).importPackage( parsed ) );
		}
	}

	
	const importer = applyProFilter< ElementorImporter | null >(
		'import.file',
		null
	);
	try {
		if ( ! importer ) {
			throw new ApiError( 'rest_no_route', '', 404 );
		}
		return normalize( await importer( file ) );
	} catch ( error ) {
		throw withoutExtension( error, proText( 'builder_migration' ) );
	}
}
