









import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
	type MutableRefObject,
	type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { __ } from '../i18n';
import { Button } from './Button';
import { focusOnMount as focusInside, keepTabInside } from './focus';
import { Icon } from './Icon';

type Closer = MutableRefObject< ( () => void ) | undefined >;

 
const Siblings = createContext< Set< Closer > >( new Set() );

 
const bodyClasses = new Map< string, number >();

 
const EXIT_ANIMATION = 'components-modal__disappear-animation';

export interface ModalProps {
	title?: ReactNode;
	onRequestClose: ( event?: React.SyntheticEvent ) => void;
	children?: ReactNode;
	className?: string;
	overlayClassName?: string;
	size?: 'small' | 'medium' | 'large' | 'fill';
	isFullScreen?: boolean;
	isDismissible?: boolean;
	shouldCloseOnEsc?: boolean;
	shouldCloseOnClickOutside?: boolean;
	focusOnMount?: boolean | 'firstElement' | 'firstContentElement';
	headerActions?: ReactNode;
	icon?: ReactNode;
	closeButtonLabel?: string;
	contentLabel?: string;
	role?: 'dialog' | 'alertdialog';
	bodyOpenClassName?: string;
	style?: React.CSSProperties;
	aria?: { labelledby?: string; describedby?: string };
	onKeyDown?: React.KeyboardEventHandler< HTMLDivElement >;
	__experimentalHideHeader?: boolean;
}

 
function hideSiblings( overlay: HTMLElement ): () => void {
	const hidden: HTMLElement[] = [];
	for ( const el of Array.from( overlay.ownerDocument.body.children ) ) {
		if (
			el === overlay ||
			! ( el instanceof HTMLElement ) ||
			el.contains( overlay ) ||
			el.getAttribute( 'aria-hidden' ) === 'true' ||
			/^(SCRIPT|STYLE|LINK)$/.test( el.tagName ) ||
			el.getAttribute( 'aria-live' ) ||
			el.getAttribute( 'role' ) === 'alert'
		) {
			continue;
		}
		el.setAttribute( 'aria-hidden', 'true' );
		hidden.push( el );
	}
	return () =>
		hidden.forEach( ( el ) => el.removeAttribute( 'aria-hidden' ) );
}

 
function reducedMotion(): boolean {
	return !! window.matchMedia?.( '(prefers-reduced-motion: reduce)' )
		?.matches;
}

export function Modal( {
	title,
	onRequestClose,
	children,
	className,
	overlayClassName,
	size,
	isFullScreen = false,
	isDismissible = true,
	shouldCloseOnEsc = true,
	shouldCloseOnClickOutside = true,
	focusOnMount = true,
	headerActions = null,
	icon,
	closeButtonLabel,
	contentLabel,
	role = 'dialog',
	bodyOpenClassName = 'modal-open',
	style,
	aria = {},
	onKeyDown,
	__experimentalHideHeader = false,
}: ModalProps ) {
	const overlay = useRef< HTMLDivElement >( null );
	const frame = useRef< HTMLDivElement >( null );
	const content = useRef< HTMLDivElement >( null );
	const childrenBox = useRef< HTMLDivElement >( null );
	const headingId = useId();
	const [ leaving, setLeaving ] = useState( false );
	const [ scrollable, setScrollable ] = useState( false );
	const [ scrolled, setScrolled ] = useState( false );

	
	const closer: Closer = useRef( undefined );
	useEffect( () => {
		closer.current = () => onRequestClose();
	}, [ onRequestClose ] );
	const siblings = useContext( Siblings );
	const [ nested ] = useState( () => new Set< Closer >() );
	useEffect( () => {
		siblings.add( closer );
		for ( const other of siblings ) {
			if ( other !== closer ) {
				other.current?.();
			}
		}
		return () => {
			for ( const inner of nested ) {
				inner.current?.();
			}
			siblings.delete( closer );
		};
	}, [ siblings, nested ] );

	useEffect( () => {
		const count = ( bodyClasses.get( bodyOpenClassName ) ?? 0 ) + 1;
		bodyClasses.set( bodyOpenClassName, count );
		document.body.classList.add( bodyOpenClassName );
		return () => {
			const left = ( bodyClasses.get( bodyOpenClassName ) ?? 1 ) - 1;
			if ( left <= 0 ) {
				document.body.classList.remove( bodyOpenClassName );
				bodyClasses.delete( bodyOpenClassName );
			} else {
				bodyClasses.set( bodyOpenClassName, left );
			}
		};
	}, [ bodyOpenClassName ] );

	
	useEffect( () => {
		const box = frame.current;
		const restore = overlay.current
			? hideSiblings( overlay.current )
			: () => {};
		const doc = box?.ownerDocument ?? document;
		const before = doc.activeElement as HTMLElement | null;
		if ( box && focusOnMount ) {
			if ( focusOnMount === 'firstContentElement' ) {
				focusInside( childrenBox.current ?? box, 'firstElement' );
			} else {
				focusInside( box, focusOnMount );
			}
		}
		return () => {
			restore();
			if (
				box?.contains( doc.activeElement ) ||
				! doc.activeElement ||
				doc.activeElement === document.body
			) {
				before?.focus?.( { preventScroll: true } );
			}
		};
		
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	const checkScrollable = useCallback( () => {
		const el = content.current;
		if ( el ) {
			setScrollable( el.scrollHeight > el.clientHeight );
		}
	}, [] );
	useLayoutEffect( () => {
		if ( ! window.ResizeObserver || ! childrenBox.current ) {
			return;
		}
		const observer = new ResizeObserver( checkScrollable );
		observer.observe( childrenBox.current );
		checkScrollable();
		return () => observer.disconnect();
	}, [ checkScrollable ] );

	
	const close = useCallback(
		( event?: React.SyntheticEvent ) => {
			const el = frame.current;
			if ( ! el || reducedMotion() ) {
				onRequestClose( event );
				return;
			}
			let done = false;
			const finish = () => {
				if ( done ) {
					return;
				}
				done = true;
				el.removeEventListener( 'animationend', onEnd );
				setLeaving( false );
				onRequestClose( event );
			};
			const onEnd = ( e: AnimationEvent ) => {
				if ( e.animationName === EXIT_ANIMATION ) {
					finish();
				}
			};
			el.addEventListener( 'animationend', onEnd );
			setLeaving( true );
			setTimeout( finish, 240 );
		},
		[ onRequestClose ]
	);

	let pressed: EventTarget | null = null;
	const outside = shouldCloseOnClickOutside
		? {
				onPointerDown: ( event: React.PointerEvent ) => {
					if ( event.target === event.currentTarget ) {
						pressed = event.target;
						event.preventDefault();
					}
				},
				onPointerUp: ( event: React.PointerEvent ) => {
					const same = event.target === pressed;
					pressed = null;
					if ( event.button === 0 && same ) {
						close();
					}
				},
			}
		: {};

	const sizeClass =
		isFullScreen || size === 'fill'
			? 'is-full-screen'
			: size && `has-size-${ size }`;
	const labelledBy = title ? headingId : aria.labelledby;

	const modal = (
		
		// eslint-disable-next-line jsx-a11y/no-static-element-interactions
		<div
			ref={ overlay }
			className={ [
				'components-modal__screen-overlay',
				leaving && 'is-animating-out',
				overlayClassName,
			]
				.filter( Boolean )
				.join( ' ' ) }
			onKeyDown={ ( event ) => {
				if (
					shouldCloseOnEsc &&
					event.key === 'Escape' &&
					! event.nativeEvent.isComposing &&
					! event.defaultPrevented
				) {
					event.preventDefault();
					event.stopPropagation();
					close( event );
				}
			} }
			{ ...outside }
		>
			<div
				ref={ frame }
				className={ [ 'components-modal__frame', sizeClass, className ]
					.filter( Boolean )
					.join( ' ' ) }
				style={ style }
				role={ role }
				aria-label={ contentLabel }
				aria-labelledby={ contentLabel ? undefined : labelledBy }
				aria-describedby={ aria.describedby }
				tabIndex={ -1 }
				onKeyDown={ ( event ) => {
					if ( frame.current ) {
						keepTabInside( event, frame.current );
					}
					onKeyDown?.( event );
				} }
			>
				<div
					ref={ content }
					className={ [
						'components-modal__content',
						__experimentalHideHeader && 'hide-header',
						scrollable && 'is-scrollable',
						scrolled && 'has-scrolled-content',
					]
						.filter( Boolean )
						.join( ' ' ) }
					role="document"
					onScroll={ ( event ) =>
						setScrolled( event.currentTarget.scrollTop > 0 )
					}
					aria-label={
						scrollable
							? __( 'Scrollable section', 'blubiq' )
							: undefined
					}
					tabIndex={ scrollable ? 0 : undefined }
				>
					{ ! __experimentalHideHeader && (
						<div className="components-modal__header">
							<div className="components-modal__header-heading-container">
								{ icon && (
									<span
										className="components-modal__icon-container"
										aria-hidden
									>
										{ icon }
									</span>
								) }
								{ title && (
									<h1
										id={ headingId }
										className="components-modal__header-heading"
									>
										{ title }
									</h1>
								) }
							</div>
							{ headerActions }
							{ isDismissible && (
								<>
									<div
										className="components-spacer"
										style={ {
											marginLeft: 8,
											marginBottom: 0,
										} }
									/>
									<Button
										size="compact"
										onClick={ ( event ) => close( event ) }
										icon={ <Icon name="x" /> }
										label={
											closeButtonLabel ||
											__( 'Close', 'blubiq' )
										}
									/>
								</>
							) }
						</div>
					) }
					<div
						ref={ childrenBox }
						className="components-modal__children-container"
					>
						{ children }
					</div>
				</div>
			</div>
		</div>
	);

	return createPortal(
		<Siblings.Provider value={ nested }>{ modal }</Siblings.Provider>,
		document.body
	);
}
