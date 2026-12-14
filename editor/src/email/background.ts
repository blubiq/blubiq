





import { getPath } from '../inspector/styleFields';

 
export interface ExtraUpdate {
	set?: Record< string, unknown >;
	unset?: string[];
}






export function firstStopColor( gradient: unknown ): string | undefined {
	const stops = ( gradient as { stops?: unknown } | null )?.stops;
	if ( ! Array.isArray( stops ) ) {
		return undefined;
	}
	for ( const stop of stops ) {
		const color = ( stop as { color?: unknown } | null )?.color;
		if ( typeof color === 'string' && color !== '' ) {
			return color;
		}
	}
	return undefined;
}








export function exclusiveBackground(
	style: unknown,
	key: string,
	next: unknown
): ExtraUpdate {
	if ( key === 'background.gradient' ) {
		const first = firstStopColor( next );
		return first ? { set: { 'style.background.color': first } } : {};
	}
	if (
		( key === 'background.color' || key === 'background.image' ) &&
		next !== undefined &&
		getPath( style, 'background.gradient' ) !== undefined
	) {
		return { unset: [ 'style.background.gradient' ] };
	}
	return {};
}
