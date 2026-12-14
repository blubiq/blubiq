








import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { focusOnMount as focusInside } from './focus';

export type PopoverPlacement =
	| 'top'
	| 'top-start'
	| 'top-end'
	| 'bottom'
	| 'bottom-start'
	| 'bottom-end'
	| 'left'
	| 'left-start'
	| 'left-end'
	| 'right'
	| 'right-start'
	| 'right-end';

 
export type PopoverAnchor =
	| Element
	| {
			getBoundingClientRect: () => DOMRect;
			ownerDocument?: Document;
	  };

export interface PopoverProps {
	anchor?: PopoverAnchor | null;
	placement?: PopoverPlacement;
	offset?: number;
	flip?: boolean;
	resize?: boolean;
	 
	shift?: boolean;
	className?: string;
	children?: ReactNode;
	onClose?: () => void;
	 
	onFocusOutside?: ( event: FocusEvent ) => void;
	focusOnMount?: boolean | 'firstElement';
	noArrow?: boolean;
	style?: React.CSSProperties;
}

 
const EDGE = 8;

interface Box {
	top: number;
	left: number;
	maxHeight?: number;
}

const OPPOSITE: Record< string, string > = {
	top: 'bottom',
	bottom: 'top',
	left: 'right',
	right: 'left',
};



















export function placePopover(
	anchor: { top: number; left: number; width: number; height: number },
	size: { width: number; height: number },
	placement: PopoverPlacement,
	offset: number,
	flip: boolean,
	view: { width: number; height: number }
): Box & { side: string } {
	const [ main, align = 'center' ] = placement.split( '-' );
	const right = anchor.left + anchor.width;
	const bottom = anchor.top + anchor.height;
	const room: Record< string, number > = {
		top: anchor.top - offset - EDGE,
		bottom: view.height - bottom - offset - EDGE,
		left: anchor.left - offset - EDGE,
		right: view.width - right - offset - EDGE,
	};
	const vertical = main === 'top' || main === 'bottom';
	const need = vertical ? size.height : size.width;
	let side = main;
	if (
		flip &&
		room[ side ] < need &&
		room[ OPPOSITE[ side ] ] > room[ side ]
	) {
		side = OPPOSITE[ side ];
	}

	let top: number;
	let left: number;
	if ( vertical ) {
		top =
			side === 'bottom'
				? bottom + offset
				: anchor.top - offset - size.height;
		if ( align === 'start' ) {
			left = anchor.left;
		} else if ( align === 'end' ) {
			left = right - size.width;
		} else {
			left = anchor.left + ( anchor.width - size.width ) / 2;
		}
	} else {
		left =
			side === 'right'
				? right + offset
				: anchor.left - offset - size.width;
		if ( align === 'start' ) {
			top = anchor.top;
		} else if ( align === 'end' ) {
			top = bottom - size.height;
		} else {
			top = anchor.top + ( anchor.height - size.height ) / 2;
		}
	}

	
	left = Math.max( EDGE, Math.min( left, view.width - size.width - EDGE ) );
	let maxHeight: number | undefined;
	if ( vertical ) {
		maxHeight = Math.max( 0, room[ side ] );
		if ( side === 'top' && size.height > maxHeight ) {
			top = anchor.top - offset - maxHeight;
		}
	} else {
		maxHeight = view.height - 2 * EDGE;
		top = Math.max(
			EDGE,
			Math.min( top, view.height - size.height - EDGE )
		);
	}
	return { top, left, maxHeight, side };
}

 
function anchorRect( anchor: PopoverAnchor ): DOMRect {
	const rect = anchor.getBoundingClientRect();
	const doc = anchor.ownerDocument;
	const frame =
		doc && doc !== document ? doc.defaultView?.frameElement : null;
	if ( ! frame ) {
		return rect;
	}
	const outer = frame.getBoundingClientRect();
	return new DOMRect(
		rect.left + outer.left,
		rect.top + outer.top,
		rect.width,
		rect.height
	);
}

export function Popover( {
	anchor,
	placement = 'bottom',
	offset = 0,
	flip = true,
	resize = true,
	className,
	children,
	onClose,
	onFocusOutside,
	focusOnMount = 'firstElement',
	style,
}: PopoverProps ) {
	const root = useRef< HTMLDivElement >( null );
	const content = useRef< HTMLDivElement >( null );
	const [ box, setBox ] = useState< ( Box & { side: string } ) | null >(
		null
	);

	const update = useCallback( () => {
		const el = root.current;
		if ( ! el || ! anchor ) {
			return;
		}
		const inner = content.current;
		
		if ( inner && resize ) {
			inner.style.maxHeight = '';
		}
		const next = placePopover(
			anchorRect( anchor ),
			{ width: el.offsetWidth, height: el.offsetHeight },
			placement,
			offset,
			flip,
			{
				width: document.documentElement.clientWidth,
				height: window.innerHeight,
			}
		);
		if ( inner && resize && next.maxHeight !== undefined ) {
			inner.style.maxHeight = `${ next.maxHeight }px`;
		}
		setBox( ( prev ) =>
			prev &&
			prev.top === next.top &&
			prev.left === next.left &&
			prev.side === next.side
				? prev
				: next
		);
	}, [ anchor, placement, offset, flip, resize ] );

	useLayoutEffect( () => {
		update();
		const observer = window.ResizeObserver
			? new ResizeObserver( () => update() )
			: null;
		if ( root.current ) {
			observer?.observe( root.current );
		}
		if ( anchor instanceof Element ) {
			observer?.observe( anchor );
		}
		window.addEventListener( 'scroll', update, true );
		window.addEventListener( 'resize', update );
		return () => {
			observer?.disconnect();
			window.removeEventListener( 'scroll', update, true );
			window.removeEventListener( 'resize', update );
		};
	}, [ update, anchor ] );

	
	
	
	const positioned = box !== null;
	useEffect( () => {
		const el = root.current;
		if ( ! positioned || ! el ) {
			return undefined;
		}
		const doc = el.ownerDocument;
		const before = doc.activeElement as HTMLElement | null;
		focusInside( el, focusOnMount );
		return () => {
			if ( el.contains( doc.activeElement ) ) {
				before?.focus?.( { preventScroll: true } );
			}
		};
		
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ positioned ] );

	const handlers = useRef( { onClose, onFocusOutside } );
	handlers.current = { onClose, onFocusOutside };

	const onBlur = ( event: React.FocusEvent ) => {
		const native = event.nativeEvent;
		
		setTimeout( () => {
			const el = root.current;
			if ( ! el || ! document.hasFocus() ) {
				return;
			}
			if ( el.contains( el.ownerDocument.activeElement ) ) {
				return;
			}
			const { onFocusOutside: outside, onClose: close } =
				handlers.current;
			if ( outside ) {
				outside( native );
			} else {
				close?.();
			}
		} );
	};

	return createPortal(
		
		// eslint-disable-next-line jsx-a11y/no-static-element-interactions
		<div
			ref={ root }
			className={ [
				'components-popover',
				className,
				box && 'is-positioned',
			]
				.filter( Boolean )
				.join( ' ' ) }
			data-side={ box?.side }
			style={ {
				position: 'fixed',
				top: box?.top ?? 0,
				left: box?.left ?? 0,
				visibility: box ? undefined : 'hidden',
				...style,
			} }
			tabIndex={ -1 }
			onBlur={ onBlur }
			onKeyDown={ ( event ) => {
				if ( event.key === 'Escape' && ! event.defaultPrevented ) {
					event.preventDefault();
					handlers.current.onClose?.();
				}
			} }
		>
			<div ref={ content } className="components-popover__content">
				{ children }
			</div>
		</div>,
		document.body
	);
}

export interface DropdownRenderProps {
	isOpen: boolean;
	onToggle: () => void;
	onClose: () => void;
}

export interface DropdownProps {
	renderToggle: ( props: DropdownRenderProps ) => ReactNode;
	renderContent: ( props: DropdownRenderProps ) => ReactNode;
	className?: string;
	contentClassName?: string;
	popoverProps?: Omit< PopoverProps, 'children' | 'anchor' > & {
		anchor?: PopoverAnchor | null;
	};
	onToggle?: ( willOpen: boolean ) => void;
	onClose?: () => void;
	open?: boolean;
	defaultOpen?: boolean;
	focusOnMount?: boolean | 'firstElement';
	style?: React.CSSProperties;
}

export function Dropdown( {
	renderToggle,
	renderContent,
	className,
	contentClassName,
	popoverProps,
	onToggle,
	onClose: onCloseProp,
	open,
	defaultOpen = false,
	focusOnMount,
	style,
}: DropdownProps ) {
	const wrapper = useRef< HTMLDivElement >( null );
	const [ anchor, setAnchor ] = useState< HTMLDivElement | null >( null );
	const [ ownOpen, setOwnOpen ] = useState( defaultOpen );
	const isOpen = open ?? ownOpen;

	const setOpen = ( next: boolean ) => {
		onToggle?.( next );
		setOwnOpen( next );
	};
	const close = () => {
		onCloseProp?.();
		setOpen( false );
	};
	const toggle = () => setOpen( ! isOpen );

	
	const closeIfFocusOutside = () => {
		const box = wrapper.current;
		if ( ! box ) {
			return;
		}
		const active = box.ownerDocument.activeElement;
		const dialog = active?.closest( '[role="dialog"]' );
		if (
			! box.contains( active ) &&
			( ! dialog || dialog.contains( box ) )
		) {
			close();
		}
	};

	const args = { isOpen, onToggle: toggle, onClose: close };
	return (
		<div
			className={ [ 'components-dropdown', className ]
				.filter( Boolean )
				.join( ' ' ) }
			ref={ ( el ) => {
				wrapper.current = el;
				setAnchor( el );
			} }
			tabIndex={ -1 }
			style={ style }
		>
			{ renderToggle( args ) }
			{ isOpen && (
				<Popover
					focusOnMount={ focusOnMount }
					onClose={ close }
					onFocusOutside={ closeIfFocusOutside }
					{ ...popoverProps }
					anchor={ popoverProps?.anchor ?? anchor }
					className={ [
						'components-dropdown__content',
						popoverProps?.className,
						contentClassName,
					]
						.filter( Boolean )
						.join( ' ' ) }
				>
					{ renderContent( args ) }
				</Popover>
			) }
		</div>
	);
}
