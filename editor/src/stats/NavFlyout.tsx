







import { createPortal } from 'react-dom';
import {
	type KeyboardEvent,
	useCallback,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { Icon } from '../ui/Icon';

const CLOSE_DELAY = 150;




export const HOVER_CLICK_MS = 500;
const EXIT_MS = 160;
const GAP = 8;
const MARGIN = 8;







export function moved( button: HTMLElement | null, at: Place | null ): boolean {
	if ( ! button || ! at ) {
		return true;
	}
	const rect = button.getBoundingClientRect();
	return (
		Math.abs( rect.left - at.left ) >= 1 ||
		Math.abs( rect.top - at.top ) >= 1
	);
}

export interface FlyoutItem {
	key: string;
	label: string;
	icon: string;
}

interface Props {
	label: string;
	icon: string;
	 
	active: boolean;
	



	expanded?: boolean;
	items: FlyoutItem[];
	 
	current: string;
	onSelect: ( key: string ) => void;
}

interface Place {
	left: number;
	top: number;
}

export function NavFlyout( {
	label,
	icon,
	active,
	expanded = false,
	items,
	current,
	onSelect,
}: Props ) {
	const id = useId();
	const button = useRef< HTMLButtonElement >( null );
	const panel = useRef< HTMLDivElement >( null );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const [ mounted, setMounted ] = useState( false );
	const [ shown, setShown ] = useState( false );
	const [ place, setPlace ] = useState< Place | null >( null );
	const [ below, setBelow ] = useState( false );
	const placed = useRef( false );
	
	const anchor = useRef< Place | null >( null );
	placed.current = place !== null;

	const cancel = () => clearTimeout( timer.current );
	
	const hoverOpened = useRef( 0 );

	const open = useCallback( () => {
		cancel();
		setMounted( true );
		
		setShown( placed.current );
	}, [] );

	const close = useCallback( () => {
		cancel();
		setShown( false );
		timer.current = setTimeout( () => {
			setMounted( false );
			setPlace( null );
		}, EXIT_MS );
	}, [] );

	const closeSoon = () => {
		cancel();
		timer.current = setTimeout( () => close(), CLOSE_DELAY );
	};

	useEffect( () => cancel, [] );

	
	useLayoutEffect( () => {
		if ( ! mounted || ! button.current || ! panel.current ) {
			return;
		}
		const rect = button.current.getBoundingClientRect();
		anchor.current = { left: rect.left, top: rect.top };
		const box = panel.current.getBoundingClientRect();
		const vw = document.documentElement.clientWidth;
		const vh = window.innerHeight;
		const horizontal = ! window.matchMedia( '(min-width: 961px)' ).matches;
		const rtl = getComputedStyle( button.current ).direction === 'rtl';
		let left: number;
		let top: number;
		if ( horizontal ) {
			left = rtl ? rect.right - box.width : rect.left;
			top = rect.bottom + GAP;
		} else {
			left = rtl ? rect.left - GAP - box.width : rect.right + GAP;
			top = rect.top;
		}
		left = Math.max( MARGIN, Math.min( left, vw - box.width - MARGIN ) );
		top = Math.max( MARGIN, Math.min( top, vh - box.height - MARGIN ) );
		setBelow( horizontal );
		setPlace( { left, top } );
	}, [ mounted ] );

	useEffect( () => {
		if ( place ) {
			const frame = requestAnimationFrame( () => setShown( true ) );
			return () => cancelAnimationFrame( frame );
		}
	}, [ place ] );

	
	
	useEffect( () => {
		if ( ! mounted ) {
			return;
		}
		const hide = ( event: Event ) => {
			if (
				event.target instanceof Node &&
				panel.current?.contains( event.target )
			) {
				return;
			}
			if (
				event.type === 'scroll' &&
				! moved( button.current, anchor.current )
			) {
				return;
			}
			close();
		};
		const outside = ( event: MouseEvent ) => {
			const target = event.target as Node;
			if (
				! panel.current?.contains( target ) &&
				! button.current?.contains( target )
			) {
				close();
			}
		};
		window.addEventListener( 'scroll', hide, true );
		window.addEventListener( 'resize', hide );
		document.addEventListener( 'mousedown', outside );
		return () => {
			window.removeEventListener( 'scroll', hide, true );
			window.removeEventListener( 'resize', hide );
			document.removeEventListener( 'mousedown', outside );
		};
	}, [ mounted, close ] );

	const entries = () =>
		Array.from(
			panel.current?.querySelectorAll< HTMLButtonElement >(
				'[role="menuitem"]'
			) ?? []
		);

	const focusEntry = ( which: 'first' | 'last' ) => {
		
		requestAnimationFrame( () =>
			requestAnimationFrame( () => {
				const list = entries();
				( which === 'first'
					? list[ 0 ]
					: list[ list.length - 1 ]
				)?.focus();
			} )
		);
	};

	const onButtonKey = ( event: KeyboardEvent< HTMLButtonElement > ) => {
		switch ( event.key ) {
			case 'Enter':
			case ' ':
			case 'ArrowRight':
			case 'ArrowDown':
				event.preventDefault();
				open();
				focusEntry( 'first' );
				break;
			case 'ArrowUp':
				event.preventDefault();
				open();
				focusEntry( 'last' );
				break;
			case 'Escape':
				if ( mounted ) {
					event.preventDefault();
					close();
				}
				break;
		}
	};

	const onPanelKey = ( event: KeyboardEvent< HTMLDivElement > ) => {
		const list = entries();
		const at = list.indexOf(
			panel.current?.ownerDocument.activeElement as HTMLButtonElement
		);
		switch ( event.key ) {
			case 'ArrowDown':
				event.preventDefault();
				list[ ( at + 1 ) % list.length ]?.focus();
				break;
			case 'ArrowUp':
				event.preventDefault();
				list[ ( at - 1 + list.length ) % list.length ]?.focus();
				break;
			case 'Home':
				event.preventDefault();
				list[ 0 ]?.focus();
				break;
			case 'End':
				event.preventDefault();
				list[ list.length - 1 ]?.focus();
				break;
			case 'Escape':
			case 'ArrowLeft':
				event.preventDefault();
				close();
				button.current?.focus();
				break;
			case 'Tab':
				close();
				break;
		}
	};

	if ( expanded ) {
		return (
			<div
				className="zz-stats-nav__item zz-stats-nav__cat is-expanded"
				data-active={ active ? 'true' : undefined }
			>
				<Icon name={ icon } size={ 18 } />
				<span className="zz-navc__label">{ label }</span>
				<span
					className="zz-stats-nav__caret zz-navc__badge"
					aria-hidden="true"
				>
					<Icon name="chevron-right" size={ 14 } />
				</span>
			</div>
		);
	}

	return (
		<>
			<button
				ref={ button }
				type="button"
				className={ `zz-stats-nav__item zz-stats-nav__cat${
					mounted ? ' is-open' : ''
				}` }
				data-active={ active ? 'true' : undefined }
				aria-haspopup="menu"
				aria-expanded={ mounted }
				aria-controls={ mounted ? id : undefined }
				onMouseEnter={ () => {
					if ( ! mounted ) {
						hoverOpened.current = Date.now();
					}
					open();
				} }
				onMouseLeave={ closeSoon }
				onClick={ () => {
					const fromHover =
						Date.now() - hoverOpened.current < HOVER_CLICK_MS;
					hoverOpened.current = 0;
					if ( mounted && ! fromHover ) {
						close();
					} else {
						open();
					}
				} }
				onKeyDown={ onButtonKey }
			>
				<Icon name={ icon } size={ 18 } />
				<span className="zz-navc__label">{ label }</span>
				<span
					className="zz-stats-nav__caret zz-navc__badge"
					aria-hidden="true"
				>
					<Icon name="chevron-right" size={ 14 } />
				</span>
			</button>
			{ mounted &&
				createPortal(
					<div
						ref={ panel }
						id={ id }
						role="menu"
						tabIndex={ -1 }
						aria-label={ label }
						className={ `zz-stats-flyout${
							shown ? ' is-open' : ''
						}${ below ? ' is-below' : '' }` }
						style={ {
							left: place?.left ?? 0,
							top: place?.top ?? 0,
							visibility: place ? undefined : 'hidden',
						} }
						onMouseEnter={ cancel }
						onMouseLeave={ closeSoon }
						onKeyDown={ onPanelKey }
					>
						<span className="zz-stats-flyout__title">
							{ label }
						</span>
						{ items.map( ( item ) => (
							<button
								key={ item.key }
								type="button"
								role="menuitem"
								className="zz-stats-flyout__item"
								aria-current={
									current === item.key ? 'page' : undefined
								}
								onClick={ () => {
									close();
									onSelect( item.key );
								} }
							>
								<Icon name={ item.icon } size={ 18 } />
								<span className="zz-stats-flyout__label">
									{ item.label }
								</span>
							</button>
						) ) }
					</div>,
					document.body
				) }
		</>
	);
}
