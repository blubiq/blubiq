







import { __, _n, sprintf, _x } from '../../i18n';
import '../../ui/loader.css';

type Part = 'fields' | 'settings' | 'redirects';

 
export interface ImportTotal {
	imported: number;
	posts: number;
	terms: number;
	settings: string[];
	found: number;
	redirects: number;
	unmapped: string[];
	warnings: string[];
}

export interface ImportNotice {
	tone: 'success' | 'info' | 'warning' | 'error';
	lines: string[];
}

interface ImportResponse {
	fields: { imported: number; total: number; terms: number };
	settings: { changed: string[] };
	redirects: { found: number; imported: number };
	unmapped: string[];
	warnings: string[];
	next: number | null;
	message?: string;
}

declare global {
	interface Window {
		blubiqSeoImport?: {
			url: string;
			nonce: string;
			names: Record< string, string >;
		};
	}
}

export const emptyTotal = (): ImportTotal => ( {
	imported: 0,
	posts: 0,
	terms: 0,
	settings: [],
	found: 0,
	redirects: 0,
	unmapped: [],
	warnings: [],
} );







export function addBatch(
	total: ImportTotal,
	data: Pick<
		ImportResponse,
		'fields' | 'settings' | 'redirects' | 'unmapped' | 'warnings'
	>
): ImportTotal {
	return {
		imported: total.imported + data.fields.imported,
		posts: data.fields.total,
		terms: total.terms + data.fields.terms,
		settings: data.settings.changed.length
			? data.settings.changed
			: total.settings,
		found: total.found + data.redirects.found,
		redirects: total.redirects + data.redirects.imported,
		unmapped: Array.from(
			new Set( [ ...total.unmapped, ...data.unmapped ] )
		),
		warnings: [ ...total.warnings, ...data.warnings ],
	};
}







export function settingLabel( key: string ): string {
	const labels: Record< string, string > = {
		separator: __( 'title separator', 'blubiq' ),
		home: __( 'homepage', 'blubiq' ),
		postTypes: __( 'content type templates', 'blubiq' ),
		taxonomies: __( 'category and tag templates', 'blubiq' ),
		archives: __( 'archives', 'blubiq' ),
		entity: __( 'organization', 'blubiq' ),
		social: __( 'social', 'blubiq' ),
		verification: __( 'verification codes', 'blubiq' ),
		sitemap: __( 'sitemap', 'blubiq' ),
		attachments: __( 'attachment pages', 'blubiq' ),
	};
	return labels[ key ] ?? key;
}









export function importNotices(
	total: ImportTotal,
	parts: Part[],
	dry: boolean,
	name: string
): ImportNotice[] {
	const lines: string[] = [];
	if ( parts.includes( 'fields' ) && total.imported ) {
		lines.push(
			sprintf(
				/* translators: 1: Content, 2: Site content with SEO data. */
				_n(
					'%1$d item of %2$d.',
					'%1$d items of %2$d.',
					total.imported,
					'blubiq'
				),
				total.imported,
				total.posts
			)
		);
	}
	if ( parts.includes( 'fields' ) && total.terms ) {
		lines.push(
			sprintf(
				/* translators: %d: Categories and tags. */
				_n(
					'%d category or tag.',
					'%d categories and tags.',
					total.terms,
					'blubiq'
				),
				total.terms
			)
		);
	}
	if ( parts.includes( 'settings' ) && total.settings.length ) {
		lines.push(
			sprintf(
				/* translators: %s: Settings, e.g. title separator, organization. */
				__( 'Settings: %s.', 'blubiq' ),
				total.settings.map( settingLabel ).join( ', ' )
			)
		);
	}
	if ( parts.includes( 'redirects' ) && total.redirects ) {
		lines.push(
			sprintf(
				/* translators: 1: Imported redirects, 2: Found. */
				__( 'Redirects: %1$d of %2$d.', 'blubiq' ),
				total.redirects,
				total.found
			)
		);
	}
	const out: ImportNotice[] = [];
	if ( lines.length ) {
		out.push( {
			tone: 'success',
			lines: [
				dry
					? sprintf(
							/* translators: %s: Plugin name. */
							__(
								'Test successful: this is what would be imported from %s. Nothing was changed.',
								'blubiq'
							),
							name
						)
					: sprintf(
							/* translators: %s: Plugin name. */
							__(
								'Import from %s completed. You can now deactivate the old plugin: from the next load, blubiq handles SEO.',
								'blubiq'
							),
							name
						),
				...lines,
			],
		} );
	} else {
		out.push( {
			tone: 'info',
			lines: [
				sprintf(
					/* translators: %s: Plugin name. */
					__(
						'There is nothing to import from %s with the choices made: no fields, settings or redirects found.',
						'blubiq'
					),
					name
				),
			],
		} );
	}
	const problems = [ ...total.warnings ];
	if ( total.unmapped.length ) {
		problems.unshift(
			sprintf(
				/* translators: %s: Variables. */
				__(
					'Variables with no match in blubiq, left as written: %s.',
					'blubiq'
				),
				total.unmapped.join( ', ' )
			)
		);
	}
	if ( problems.length ) {
		out.push( {
			tone: 'warning',
			lines: [
				__( 'Found, but it can’t be imported:', 'blubiq' ),
				...problems.slice( 0, 20 ),
			],
		} );
	}
	return out;
}






function noticeElement( notice: ImportNotice ): HTMLElement {
	const box = document.createElement( 'div' );
	box.className = `notice notice-${ notice.tone } inline zz-seo-import__notice`;
	const [ first, ...rest ] = notice.lines;
	const head = document.createElement( 'p' );
	const strong = document.createElement( 'strong' );
	strong.textContent = first;
	head.append( strong );
	box.append( head );
	if ( rest.length ) {
		const list = document.createElement( 'ul' );
		rest.forEach( ( line ) => {
			const item = document.createElement( 'li' );
			item.textContent = line;
			list.append( item );
		} );
		box.append( list );
	}
	return box;
}






export function initSeoImport( root: HTMLElement ): void {
	const form = root.querySelector< HTMLFormElement >( '#zz-seo-import' );
	const dialog = document.getElementById(
		'zz-seo-import-dialog'
	) as HTMLDialogElement | null;
	const out = document.getElementById( 'zz-seo-import-report' );
	const title = document.getElementById( 'zz-seo-import-title' );
	const config = window.blubiqSeoImport;
	if ( ! form || ! dialog || ! out || ! title || ! config ) {
		return;
	}
	form.querySelectorAll< HTMLButtonElement >( 'button[data-dry]' ).forEach(
		( button ) =>
			button.addEventListener( 'click', async () => {
				const dry = button.dataset.dry === '1';
				const from =
					form.querySelector< HTMLSelectElement >(
						'select[name="from"]'
					)?.value ?? '';
				const name = config.names[ from ] ?? from;
				const parts = Array.from(
					form.querySelectorAll< HTMLInputElement >(
						'input[name="parts"]:checked'
					)
				).map( ( input ) => input.value as Part );
				const overwrite = !! form.querySelector< HTMLInputElement >(
					'input[name="overwrite"]'
				)?.checked;
				title.textContent = dry
					? sprintf(
							/* translators: %s: Plugin name. */
							__( 'Import test from %s', 'blubiq' ),
							name
						)
					: sprintf(
							/* translators: %s: Plugin name. */
							_x(
								'Import from %s',
								'import progress, noun form',
								'blubiq'
							),
							name
						);
				out.replaceChildren();
				const loading = document.createElement( 'p' );
				loading.className = 'zz-seo-import__loading';
				loading.innerHTML = '<span class="zz-loader__spin"></span>';
				loading.append(
					dry
						? __( 'Checking what can be imported…', 'blubiq' )
						: __( 'Importing…', 'blubiq' )
				);
				out.append( loading );
				dialog.showModal();
				form.querySelectorAll< HTMLButtonElement >(
					'button[data-dry]'
				).forEach( ( item ) => ( item.disabled = true ) );
				let total = emptyTotal();
				let offset: number | null = 0;
				try {
					do {
						const response = await fetch( config.url, {
							method: 'POST',
							credentials: 'same-origin',
							headers: {
								'Content-Type': 'application/json',
								'X-WP-Nonce': config.nonce,
							},
							body: JSON.stringify( {
								from,
								parts,
								dryRun: dry,
								overwrite,
								offset,
							} ),
						} );
						const data =
							( await response.json() ) as ImportResponse;
						if ( ! response.ok ) {
							throw new Error(
								data.message || String( response.status )
							);
						}
						total = addBatch( total, data );
						offset = data.next ?? null;
					} while ( offset !== null );
					out.replaceChildren(
						...importNotices( total, parts, dry, name ).map(
							noticeElement
						)
					);
				} catch ( failure ) {
					out.replaceChildren(
						noticeElement( {
							tone: 'error',
							lines: [
								dry
									? __( 'The test failed.', 'blubiq' )
									: __( 'The import failed.', 'blubiq' ),
								failure instanceof Error
									? failure.message
									: String( failure ),
							],
						} )
					);
				} finally {
					form.querySelectorAll< HTMLButtonElement >(
						'button[data-dry]'
					).forEach( ( item ) => ( item.disabled = false ) );
				}
			} )
	);
}
