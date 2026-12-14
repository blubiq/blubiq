






import { __ } from '../i18n';
import { ApiError, type Api } from './types';

let current: Api | undefined;






export function setApi( api: Api | undefined ): void {
	current = api;
}

 
export function currentApiOrNone(): Api | undefined {
	return current;
}

 
export function currentApi(): Api {
	if ( ! current ) {
		throw new ApiError(
			'blubiq_no_api',
			__( 'The editor isn’t ready: reload the page.', 'blubiq' ),
			0
		);
	}
	return current;
}

 
export type ApiArea = {
	[ K in keyof Api ]-?: NonNullable< Api[ K ] > extends (
		...args: never[]
	) => unknown
		? never
		: K;
}[ keyof Api ];






export function offers( key: ApiArea ): boolean {
	return !! current?.[ key ];
}









export function area< K extends ApiArea >( key: K ): NonNullable< Api[ K ] > {
	return new Proxy( {} as NonNullable< Api[ K ] >, {
		get( _target, prop ) {
			const impl = currentApi()[ key ] as
				Record< PropertyKey, unknown > | undefined;
			if ( ! impl ) {
				throw new ApiError(
					'blubiq_not_offered',
					__( 'This feature isn’t available here.', 'blubiq' ),
					0
				);
			}
			const value = impl[ prop ];
			return typeof value === 'function' ? value.bind( impl ) : value;
		},
	} );
}

 
const notOffered = () =>
	Promise.reject(
		new ApiError(
			'blubiq_not_offered',
			__( 'This feature isn’t available here.', 'blubiq' ),
			0
		)
	);









export function areaMethod<
	K extends ApiArea,
	M extends keyof NonNullable< Api[ K ] >,
>( key: K, name: M ): NonNullable< NonNullable< Api[ K ] >[ M ] > {
	const impl = current?.[ key ] as Record< PropertyKey, unknown > | undefined;
	const fn = impl?.[ name as PropertyKey ];
	return (
		typeof fn === 'function' ? fn.bind( impl ) : notOffered
	) as NonNullable< NonNullable< Api[ K ] >[ M ] >;
}








export function offersMethod<
	K extends ApiArea,
	M extends keyof NonNullable< Api[ K ] >,
>( key: K, name: M ): boolean {
	const impl = current?.[ key ] as Record< PropertyKey, unknown > | undefined;
	return typeof impl?.[ name as PropertyKey ] === 'function';
}

 
export type ApiMethod = Exclude< keyof Api, ApiArea >;








export function hasMethod( api: Api | undefined, key: ApiMethod ): boolean {
	return typeof api?.[ key ] === 'function';
}









export function method< K extends ApiMethod >(
	api: Api,
	key: K
): NonNullable< Api[ K ] > {
	const fn = api[ key ] as unknown;
	if ( typeof fn === 'function' ) {
		return fn.bind( api ) as NonNullable< Api[ K ] >;
	}
	return notOffered as unknown as NonNullable< Api[ K ] >;
}
