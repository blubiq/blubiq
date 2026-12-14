



import { __ } from '../i18n';

 
export function sameSet( a: string[], b: string[] ): boolean {
	return a.length === b.length && a.every( ( item ) => b.includes( item ) );
}









export function toggleAbility(
	list: string[],
	key: string,
	on: boolean
): string[] {
	let next = on
		? [ ...list.filter( ( item ) => item !== key ), key ]
		: list.filter( ( item ) => item !== key );
	if ( on && key === 'free_values' && ! next.includes( 'tokens' ) ) {
		next = [ ...next, 'tokens' ];
	}
	if ( ! on && key === 'tokens' ) {
		next = next.filter( ( item ) => item !== 'free_values' );
	}
	return next;
}







export function capChanges(
	saved: string[],
	draft: string[]
): Record< string, boolean > {
	const changes: Record< string, boolean > = {};
	draft
		.filter( ( cap ) => ! saved.includes( cap ) )
		.forEach( ( cap ) => ( changes[ cap ] = true ) );
	saved
		.filter( ( cap ) => ! draft.includes( cap ) )
		.forEach( ( cap ) => ( changes[ cap ] = false ) );
	return changes;
}

 
export function errorText( error: unknown ): string {
	return error instanceof Error && error.message
		? error.message
		: __( 'I couldn’t save. Try again.', 'blubiq' );
}
