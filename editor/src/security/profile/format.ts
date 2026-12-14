




import { __, sprintf } from '../../i18n';







export function appCode( input: string ): string {
	const code = input.replace( /[\s-]+/g, '' );
	return /^\d{6}$/.test( code ) ? code : '';
}






export function isRecoveryCode( input: string ): boolean {
	return /^[a-z0-9]{10}$/i.test( input.replace( /[\s-]+/g, '' ) );
}






export const looksLikeCode = ( input: string ): boolean =>
	appCode( input ) !== '' || isRecoveryCode( input );








export function recoveryText(
	codes: string[],
	site: string,
	user: string
): string {
	return [
		sprintf(
			/* translators: 1: Site name, 2: User name. */
			__( '%1$s recovery codes for %2$s', 'blubiq' ),
			site,
			user
		),
		__(
			'Each code works only once. Keep them in a safe place, away from your phone.',
			'blubiq'
		),
		'',
		...codes,
		'',
	].join( '\n' );
}
