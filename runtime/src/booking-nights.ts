




import { fromIso } from './dates';

export interface Night {
	date: string;
	free: number[];
	arrive: boolean;
}

export interface StayRange {
	checkIn: string;
	checkOut: string;
	nights: number;
}

 
export const fillOne = ( template: string, value: string ): string =>
	template.replace( /%(?:1\$)?[sd]/g, value );

 
export function nightsBetween( from: string, to: string ): number {
	return Math.round(
		( fromIso( to ).getTime() - fromIso( from ).getTime() ) / 86400000
	);
}

 
export const nightsLabel = (
	count: number,
	text: Record< string, string >
): string =>
	fillOne( count === 1 ? text.nightsOne : text.nightsMany, String( count ) );

 
export function formatRange(
	from: string,
	to: string,
	locale: string
): string {
	const format = new Intl.DateTimeFormat( locale, {
		day: 'numeric',
		month: 'long',
	} );
	try {
		return format.formatRange( fromIso( from ), fromIso( to ) );
	} catch {
		return `${ format.format( fromIso( from ) ) } – ${ format.format(
			fromIso( to )
		) }`;
	}
}
