




import type { ImageRef, SeoEntity } from '../seo/types';

export type EntityType = 'Organization' | 'LocalBusiness' | 'Person';

export interface EntityForm {
	type: EntityType;
	name: string;
	 
	description: string;
	 
	businessType: string;
	street: string;
	postalCode: string;
	city: string;
	region: string;
	country: string;
	telephone: string;
	email: string;
	 
	vatId: string;
	 
	sameAs: string;
	logo: ImageRef | null;
}

export type EntityError =
	'businessType' | 'country' | 'email' | 'sameAs' | 'name';

const TYPES: EntityType[] = [ 'Organization', 'LocalBusiness', 'Person' ];

export function formFromEntity(
	entity: SeoEntity | null | undefined,
	defaults: { name?: string } = {}
): EntityForm {
	const address = entity?.address ?? {};
	return {
		type: TYPES.includes( entity?.type as EntityType )
			? ( entity!.type as EntityType )
			: 'Organization',
		name: entity?.name ?? defaults.name ?? '',
		description: entity?.description ?? '',
		businessType: entity?.businessType ?? '',
		street: address.street ?? '',
		postalCode: address.postalCode ?? '',
		city: address.city ?? '',
		region: address.region ?? '',
		country: address.country || 'IT',
		telephone: entity?.telephone ?? '',
		email: entity?.email ?? '',
		vatId: entity?.vatId ?? '',
		sameAs: ( entity?.sameAs ?? [] ).join( '\n' ),
		logo: entity?.logo ?? null,
	};
}

const isUrl = ( value: string ) => /^https?:\/\/\S+\.\S+$/.test( value );

 
export function parseProfiles( text: string ): string[] {
	const seen = new Set< string >();
	return text
		.split( /\s*\n\s*/ )
		.map( ( line ) => line.trim() )
		.filter( Boolean )
		.map( ( line ) =>
			/^www\./i.test( line ) ? `https://${ line }` : line
		)
		.filter( ( line ) => {
			if ( seen.has( line ) ) {
				return false;
			}
			seen.add( line );
			return true;
		} );
}

 
export function entityErrors( form: EntityForm ): EntityError[] {
	const errors: EntityError[] = [];
	if ( ! form.name.trim() ) {
		errors.push( 'name' );
	}
	if (
		form.type === 'LocalBusiness' &&
		form.businessType.trim() &&
		! /^[A-Z][A-Za-z]{2,40}$/.test( form.businessType.trim() )
	) {
		errors.push( 'businessType' );
	}
	if (
		form.country.trim() &&
		! /^[A-Za-z]{2}$/.test( form.country.trim() )
	) {
		errors.push( 'country' );
	}
	if (
		form.email.trim() &&
		! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( form.email.trim() )
	) {
		errors.push( 'email' );
	}
	const profiles = parseProfiles( form.sameAs );
	if ( profiles.length > 20 || profiles.some( ( url ) => ! isUrl( url ) ) ) {
		errors.push( 'sameAs' );
	}
	return errors;
}

 
function compact< T extends Record< string, unknown > >(
	value: T
): Partial< T > {
	return Object.fromEntries(
		Object.entries( value ).filter(
			( [ , v ] ) =>
				v !== '' &&
				v !== undefined &&
				v !== null &&
				! ( Array.isArray( v ) && ! v.length ) &&
				! (
					typeof v === 'object' &&
					! Array.isArray( v ) &&
					! Object.keys( v as object ).length
				)
		)
	) as Partial< T >;
}





export function entityFromForm( form: EntityForm ): SeoEntity {
	const local = form.type === 'LocalBusiness';
	const person = form.type === 'Person';
	const address = compact( {
		street: form.street.trim(),
		postalCode: form.postalCode.trim(),
		city: form.city.trim(),
		region: form.region.trim(),
		country: form.country.trim().toUpperCase(),
	} );
	
	const hasAddress = !! (
		address.street ||
		address.city ||
		address.postalCode
	);
	return compact( {
		type: form.type,
		name: form.name.trim(),
		description: form.description.trim().slice( 0, 600 ),
		businessType: local ? form.businessType.trim() : '',
		telephone: form.telephone.trim(),
		email: form.email.trim(),
		vatId: person ? '' : form.vatId.trim().slice( 0, 40 ),
		sameAs: parseProfiles( form.sameAs ),
		logo:
			! person && ( form.logo?.id || form.logo?.url )
				? form.logo
				: undefined,
		address: ! person && hasAddress ? address : undefined,
	} ) as SeoEntity;
}






export function mergeEntity(
	saved: SeoEntity | null | undefined,
	form: EntityForm
): SeoEntity {
	const kept: SeoEntity = {};
	if ( form.type !== 'Person' ) {
		for ( const key of [ 'priceRange', 'geo', 'openingHours' ] as const ) {
			if ( saved?.[ key ] !== undefined ) {
				( kept as Record< string, unknown > )[ key ] = saved[ key ];
			}
		}
	}
	return { ...kept, ...entityFromForm( form ) };
}
