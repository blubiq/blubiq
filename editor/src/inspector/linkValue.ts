




import type { LinkValues } from '../ui/LinkModal';

export interface LinkValue {
	url?: string;
	postId?: number;
	anchor?: string;
	newTab?: boolean;
	nofollow?: boolean;
	sponsored?: boolean;
	title?: string;
}

 
const ANCHOR = /^[A-Za-z][A-Za-z0-9_-]*$/;









export function linkTarget(
	href: string
): Pick< LinkValue, 'url' | 'anchor' > | null {
	const text = href.trim();
	if ( ! text ) {
		return null;
	}
	if ( text.startsWith( '#' ) && ANCHOR.test( text.slice( 1 ) ) ) {
		return { anchor: text.slice( 1 ) };
	}
	return { url: text };
}







export function linkHref( link: LinkValue ): string {
	if ( link.postId ) {
		return link.anchor ? `#${ link.anchor }` : '';
	}
	if ( link.url !== undefined ) {
		return link.anchor ? `${ link.url }#${ link.anchor }` : link.url;
	}
	return link.anchor ? `#${ link.anchor }` : '';
}







function extras( link: LinkValue ): LinkValue {
	const out: LinkValue = {};
	if ( link.newTab ) {
		out.newTab = true;
	}
	if ( link.nofollow ) {
		out.nofollow = true;
	}
	if ( link.sponsored ) {
		out.sponsored = true;
	}
	if ( link.title?.trim() ) {
		out.title = link.title.trim().slice( 0, 200 );
	}
	return out;
}








export function withHref(
	link: LinkValue,
	href: string
): LinkValue | undefined {
	const target = linkTarget( href );
	return target ? { ...target, ...extras( link ) } : undefined;
}






export function modalValues( link: LinkValue ): LinkValues {
	return {
		href: linkHref( link ),
		text: '',
		newTab: !! link.newTab,
		nofollow: !! link.nofollow,
		sponsored: !! link.sponsored,
		title: link.title ?? '',
		postId: link.postId,
	};
}







export function fromModal( values: LinkValues ): LinkValue | undefined {
	const options = extras( values );
	if ( values.postId ) {
		return { postId: values.postId, ...options };
	}
	const target = linkTarget( values.href );
	return target ? { ...target, ...options } : undefined;
}
