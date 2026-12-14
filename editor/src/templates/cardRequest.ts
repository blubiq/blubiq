




 
export interface Request {
	id: number;
	activate: boolean;
	 
	fallback: string;
}

 
export function requestFrom( target: EventTarget | null ): Request | null {
	const button =
		target instanceof Element
			? target.closest< HTMLElement >( '[data-zz-tpl-conditions]' )
			: null;
	const id = Number( button?.dataset.id ?? 0 );
	if ( ! button || ! id ) {
		return null;
	}
	return {
		id,
		activate: button.dataset.zzTplConditions === 'activate',
		fallback: button.getAttribute( 'href' ) ?? '',
	};
}
