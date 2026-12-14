











export function matchesLanguage(
	language: { name: string; code: string },
	query: string
): boolean {
	const plain = ( text: string ) =>
		text
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' )
			.toLowerCase();
	const wanted = plain( query.trim() );
	return (
		! wanted ||
		plain( language.name ).includes( wanted ) ||
		language.code.toLowerCase().startsWith( wanted )
	);
}
