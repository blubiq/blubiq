



import { __, _x } from '../i18n';
import { editorConfig } from '../config';

export interface NodeInfo {
	id: string;
	type: string;
	label: string;
}

const NODE_SELECTOR = '[data-zz-id]';







const FOREIGN = '[data-zz-template]:not([data-zz-editing]), [data-zz-context]';






export function isForeign( el: Element ): boolean {
	return !! el.closest( FOREIGN );
}

 
const NATIVE_CONTROLS =
	'summary, [popovertarget], input, label, select, textarea, [data-zz-lightbox-item]';









export function keepsNativeClick( target: EventTarget | null ): boolean {
	const el = target as Element | null;
	return (
		!! el &&
		typeof el.closest === 'function' &&
		!! el.closest( NATIVE_CONTROLS )
	);
}

 
export function findNodeElement(
	target: EventTarget | null
): HTMLElement | null {
	
	
	const el = target as Element | null;
	if ( ! el || typeof el.closest !== 'function' ) {
		return null;
	}
	
	if ( el.closest( 'dialog[data-zz-popup]' ) || isForeign( el ) ) {
		return null;
	}
	return el.closest< HTMLElement >( NODE_SELECTOR );
}

const SAFE_ID = /^[A-Za-z0-9_-]+$/;

export function findNodeById( doc: Document, id: string ): HTMLElement | null {
	
	if ( ! SAFE_ID.test( id ) ) {
		return null;
	}
	
	for ( const el of doc.querySelectorAll< HTMLElement >(
		`[data-zz-id="${ id }"]`
	) ) {
		if ( ! isForeign( el ) ) {
			return el;
		}
	}
	return null;
}

export function typeLabel( type: string ): string {
	const labels: Record< string, string > = {
		
		page: editorConfig()?.email
			? _x( 'Email body', 'editor node name, short', 'blubiq' )
			: __( 'Page', 'blubiq' ),
		section: __( 'Section', 'blubiq' ),
		container: __( 'Container', 'blubiq' ),
		heading: __( 'Title', 'blubiq' ),
		text: __( 'Text', 'blubiq' ),
		image: __( 'Image', 'blubiq' ),
		button: __( 'Button', 'blubiq' ),
		icon: __( 'Icon', 'blubiq' ),
		video: __( 'Video', 'blubiq' ),
		spacer: __( 'Spacer', 'blubiq' ),
		divider: __( 'Divider', 'blubiq' ),
		html: __( 'HTML', 'blubiq' ),
		form: __( 'Form', 'blubiq' ),
		global: __( 'Global block', 'blubiq' ),
		component: __( 'Component', 'blubiq' ),
	};
	return labels[ type ] ?? type;
}

 
let componentTitles = new Map< string, string >();







export function setComponentTitles(
	components: { name: string; version: number; title?: string }[]
): void {
	componentTitles = new Map(
		components
			.filter( ( c ) => !! c.title )
			.map( ( c ) => [ `${ c.name }@${ c.version }`, c.title as string ] )
	);
}






export function componentTitle( key: string | undefined ): string | null {
	return key ? ( componentTitles.get( key ) ?? null ) : null;
}

export function nodeInfo( el: HTMLElement ): NodeInfo {
	const type = el.dataset.zzType ?? '';
	
	const component =
		type === 'component' ? componentTitle( el.dataset.zzComponent ) : null;
	return {
		id: el.dataset.zzId ?? '',
		type,
		label: el.dataset.zzLabel || component || typeLabel( type ),
	};
}
