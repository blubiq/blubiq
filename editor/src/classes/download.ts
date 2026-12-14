










export function downloadJson( name: string, text: string ): void {
	const url = URL.createObjectURL(
		new Blob( [ text ], { type: 'application/json' } )
	);
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = name;
	document.body.append( link );
	link.click();
	link.remove();
	setTimeout( () => URL.revokeObjectURL( url ), 1000 );
}




export function pickJson(): Promise< string | null > {
	return new Promise( ( resolve ) => {
		const input = document.createElement( 'input' );
		input.type = 'file';
		input.accept = '.json,application/json';
		input.addEventListener( 'change', () => {
			const file = input.files?.[ 0 ];
			if ( ! file || file.size > 2 * 1024 * 1024 ) {
				resolve( null );
				return;
			}
			void file.text().then( resolve, () => resolve( null ) );
		} );
		input.addEventListener( 'cancel', () => resolve( null ) );
		input.click();
	} );
}
