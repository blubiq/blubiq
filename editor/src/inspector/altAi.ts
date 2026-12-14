





export type ImageValue = {
	id?: number;
	url?: string;
	alt?: string;
};

 
export function withAlt( image: ImageValue, alt: string ): ImageValue {
	const next = { ...image };
	const clean = alt.trim();
	if ( clean ) {
		next.alt = alt;
	} else {
		delete next.alt;
	}
	return next;
}

 
export function canSuggestAlt(
	image: ImageValue | null,
	decorative: boolean,
	ai: boolean
): image is ImageValue & { id: number } {
	return ai && ! decorative && !! image?.id && image.id > 0;
}
