







export interface ExportSection {
	key: string;
	label: string;
	rows: [ string, string ][];
}

export interface ExportData {
	title: string;
	dateLabel: string;
	date: string;
	file: string;
	sections: ExportSection[];
}







export function exportText( data: ExportData, chosen: string[] ): string {
	const lines = [ data.title, `${ data.dateLabel }: ${ data.date }` ];
	for ( const section of data.sections ) {
		if ( ! chosen.includes( section.key ) ) {
			continue;
		}
		lines.push( '', `== ${ section.label } ==` );
		for ( const [ label, value ] of section.rows ) {
			lines.push( `${ label }: ${ value }` );
		}
	}
	return lines.join( '\n' ) + '\n';
}






export function readExportData( text: string ): ExportData | null {
	try {
		const data = JSON.parse( text ) as ExportData;
		return data && Array.isArray( data.sections ) ? data : null;
	} catch {
		return null;
	}
}







export function initStatusExport( wrap: HTMLElement ): void {
	const dialog = wrap.querySelector< HTMLDialogElement >(
		'dialog[data-zz-status-export]'
	);
	const source = document.getElementById( 'zz-status-export-data' );
	const data = source ? readExportData( source.textContent ?? '' ) : null;
	if ( ! dialog || ! data ) {
		return;
	}
	const boxes = Array.from(
		dialog.querySelectorAll< HTMLInputElement >(
			'input[type="checkbox"][value]'
		)
	);
	const preview = dialog.querySelector< HTMLElement >(
		'[data-zz-export-preview]'
	);
	const none = dialog.querySelector< HTMLElement >( '[data-zz-export-none]' );
	const download = dialog.querySelector< HTMLButtonElement >(
		'[data-zz-export-download]'
	);
	const chosen = () =>
		boxes.filter( ( box ) => box.checked ).map( ( box ) => box.value );
	const update = () => {
		const keys = chosen();
		if ( preview ) {
			preview.textContent = exportText( data, keys );
		}
		if ( none ) {
			none.hidden = keys.length > 0;
		}
		if ( download ) {
			download.disabled = keys.length === 0;
		}
	};
	boxes.forEach( ( box ) => box.addEventListener( 'change', update ) );
	update();
	download?.addEventListener( 'click', () => {
		const keys = chosen();
		if ( ! keys.length ) {
			return;
		}
		const url = URL.createObjectURL(
			new Blob( [ exportText( data, keys ) ], {
				type: 'text/plain;charset=utf-8',
			} )
		);
		const link = document.createElement( 'a' );
		link.href = url;
		link.download = data.file;
		document.body.append( link );
		link.click();
		link.remove();
		window.setTimeout( () => URL.revokeObjectURL( url ), 1000 );
		dialog.close();
	} );
}
