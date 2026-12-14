










import { createPortal } from 'react-dom';

function Slot( {
	selector,
	children,
}: {
	selector: string;
	children: React.ReactNode;
} ) {
	const slot = document.querySelector< HTMLElement >(
		`#wpbody-content ${ selector }`
	);
	return slot ? createPortal( children, slot ) : null;
}

export function PageHeadTools( { children }: { children: React.ReactNode } ) {
	return <Slot selector="[data-zz-page-tools]">{ children }</Slot>;
}

 
export function PageHeadBadges( { children }: { children: React.ReactNode } ) {
	return <Slot selector="[data-zz-page-badges]">{ children }</Slot>;
}

export type PageHeadTone = 'ok' | 'warning' | 'error' | 'off' | 'info';











export function PageHeadBadge( {
	tone,
	tip,
	onClick,
	children,
}: {
	tone: PageHeadTone;
	tip?: string;
	onClick?: () => void;
	children: React.ReactNode;
} ) {
	const className = `zz-page-head__badge is-${ tone }`;
	const body = (
		<>
			<span className="zz-page-head__dot" aria-hidden="true" />
			{ children }
		</>
	);
	return onClick ? (
		<button
			type="button"
			className={ `${ className } is-button` }
			data-zz-tip={ tip }
			onClick={ onClick }
		>
			{ body }
		</button>
	) : (
		<span className={ className } data-zz-tip={ tip }>
			{ body }
		</span>
	);
}
