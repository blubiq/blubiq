





 
export const errorMessage = ( error: unknown ): string =>
	error && typeof error === 'object' && 'message' in error
		? String( ( error as { message: unknown } ).message )
		: '';

export const query = ( params: Record< string, string | number > ): string => {
	const parts = Object.entries( params )
		
		.filter(
			( [ key, value ] ) =>
				value !== '' && ( value !== 0 || key === 'perPage' )
		)
		.map(
			( [ key, value ] ) =>
				`${ encodeURIComponent( key ) }=${ encodeURIComponent(
					String( value )
				) }`
		);
	return parts.length ? `?${ parts.join( '&' ) }` : '';
};
