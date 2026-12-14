









import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { RangeControl } from './RangeControl';
import { __, _x } from '../i18n';
import { Icon } from './Icon';
import { InfoTextControl } from './InfoTextControl';
import { ToggleControl } from './Switch';
import { Tooltip } from './Tooltip';
import { ColorDots, ColorFree } from './ColorPickerParts';
import type { RichTextColor } from './TextColorMenu';
import { pickImage } from './pickImage';
import {
	GAPS,
	WRAPS,
	imageColumn,
	readImage,
	widthPercent,
	writeImage,
	type ImageWrap,
	type TextImageSettings,
} from './textImage';
import './text-image-tools.css';

interface Box {
	left: number;
	top: number;
	width: number;
	height: number;
	scale: number;
}







function screenBox( img: Element, frame?: HTMLIFrameElement | null ): Box {
	const r = img.getBoundingClientRect();
	if ( ! frame ) {
		return {
			left: r.left,
			top: r.top,
			width: r.width,
			height: r.height,
			scale: 1,
		};
	}
	const f = frame.getBoundingClientRect();
	const scale = frame.clientWidth ? f.width / frame.clientWidth : 1;
	return {
		left: f.left + frame.clientLeft * scale + r.left * scale,
		top: f.top + frame.clientTop * scale + r.top * scale,
		width: r.width * scale,
		height: r.height * scale,
		scale,
	};
}








export function WrapIcon( { wrap }: { wrap: ImageWrap } ) {
	const line = ( y: number, x1 = 2, x2 = 30 ) => (
		<line key={ `${ y }-${ x1 }` } x1={ x1 } x2={ x2 } y1={ y } y2={ y } />
	);
	const box = ( x: number, y: number, w: number, h: number ) => (
		<rect
			className="zz-wrapicon__img"
			x={ x }
			y={ y }
			width={ w }
			height={ h }
			rx="1.5"
		/>
	);
	let parts: React.ReactElement[] = [];
	switch ( wrap ) {
		case 'inline':
			parts = [
				line( 4 ),
				line( 12, 2, 10 ),
				box( 11, 8, 8, 8 ),
				line( 12, 20, 30 ),
				line( 20 ),
			];
			break;
		case 'left':
			parts = [ line( 3 ), box( 2, 7, 12, 10 ), line( 21 ) ];
			break;
		case 'center':
			parts = [ line( 3 ), box( 10, 7, 12, 10 ), line( 21 ) ];
			break;
		case 'right':
			parts = [ line( 3 ), box( 18, 7, 12, 10 ), line( 21 ) ];
			break;
		case 'wrap-left':
			parts = [
				box( 2, 3, 11, 12 ),
				line( 4, 16 ),
				line( 9, 16 ),
				line( 14, 16 ),
				line( 20 ),
			];
			break;
		case 'wrap-right':
			parts = [
				box( 19, 3, 11, 12 ),
				line( 4, 2, 16 ),
				line( 9, 2, 16 ),
				line( 14, 2, 16 ),
				line( 20 ),
			];
			break;
		case 'behind':
			parts = [
				<rect
					key="b"
					className="zz-wrapicon__img is-soft"
					x="8"
					y="4"
					width="16"
					height="16"
					rx="1.5"
				/>,
				line( 6 ),
				line( 12 ),
				line( 18 ),
			];
			break;
		case 'front':
			parts = [ line( 6 ), line( 12 ), line( 18 ), box( 8, 4, 16, 16 ) ];
			break;
	}
	return (
		<svg
			className="zz-wrapicon"
			viewBox="0 0 32 24"
			width="32"
			height="24"
			aria-hidden="true"
		>
			{ parts }
		</svg>
	);
}

 
const OURS = '.zz-timg, .zz-timg-menu, .zz-timg-modal';

 
function imageLink( img: HTMLElement, root: HTMLElement ) {
	const a = img.parentElement?.closest( 'a' );
	return a && root.contains( a ) ? ( a as HTMLAnchorElement ) : null;
}

interface ToolsProps {
	 
	root: HTMLElement | null;
	 
	frame?: HTMLIFrameElement | null;
	 
	onChange: () => void;
	 
	colors?: RichTextColor[];
	 
	email?: boolean;
	 
	onPicked?: ( img: HTMLImageElement | null ) => void;
	 
	initial?: {
		img: HTMLImageElement;
		menu?: { x: number; y: number };
	} | null;
}

 
export function TextImageTools( {
	root,
	frame,
	onChange,
	colors = [],
	email = false,
	onPicked,
	initial,
}: ToolsProps ) {
	const [ img, setImg ] = useState< HTMLImageElement | null >( null );
	const [ menu, setMenu ] = useState< { x: number; y: number } | null >(
		null
	);
	const [ settings, setSettings ] = useState( false );
	const [ size, setSize ] = useState< number | null >( null );
	const boxRef = useRef< HTMLDivElement >( null );
	const changeRef = useRef( onChange );
	changeRef.current = onChange;
	const pickedRef = useRef( onPicked );
	pickedRef.current = onPicked;
	
	const settingsRef = useRef( false );
	settingsRef.current = settings;

	const pick = useCallback( ( next: HTMLImageElement | null ) => {
		setImg( next );
		pickedRef.current?.( next );
		if ( ! next ) {
			setMenu( null );
		}
	}, [] );

	
	useEffect( () => {
		if ( initial && root?.contains( initial.img ) ) {
			pick( initial.img );
			setMenu( initial.menu ?? null );
		}
	}, [ initial, root, pick ] );

	
	useEffect( () => {
		setImg( ( current ) =>
			current && root?.contains( current ) ? current : null
		);
	}, [ root ] );

	
	useEffect( () => {
		if ( ! root ) {
			return;
		}
		const doc = root.ownerDocument;
		const imageOf = ( event: Event ) => {
			const target = event.target as Element | null;
			return target?.tagName === 'IMG' && root.contains( target )
				? ( target as HTMLImageElement )
				: null;
		};
		const onDown = ( event: MouseEvent ) => {
			if ( settingsRef.current ) {
				return;
			}
			const found = imageOf( event );
			if ( found ) {
				pick( found );
			} else if (
				! ( event.target as Element | null )?.closest?.( OURS )
			) {
				pick( null );
			}
		};
		const onDouble = ( event: MouseEvent ) => {
			const found = imageOf( event );
			if ( found ) {
				event.preventDefault();
				event.stopPropagation();
				pick( found );
				setSettings( true );
			}
		};
		const onMenu = ( event: MouseEvent ) => {
			const found = imageOf( event );
			if ( ! found ) {
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			pick( found );
			const f = frame?.getBoundingClientRect();
			const scale =
				frame && frame.clientWidth
					? ( f?.width ?? 0 ) / frame.clientWidth
					: 1;
			setMenu( {
				x: ( f?.left ?? 0 ) + event.clientX * scale,
				y: ( f?.top ?? 0 ) + event.clientY * scale,
			} );
		};
		const onKey = ( event: KeyboardEvent ) => {
			const current = boxRef.current?.dataset.on === '1';
			if ( ! current ) {
				return;
			}
			if ( event.key === 'Escape' ) {
				pick( null );
			}
		};
		doc.addEventListener( 'mousedown', onDown, true );
		root.addEventListener( 'dblclick', onDouble, true );
		root.addEventListener( 'contextmenu', onMenu, true );
		doc.addEventListener( 'keydown', onKey, true );
		return () => {
			doc.removeEventListener( 'mousedown', onDown, true );
			root.removeEventListener( 'dblclick', onDouble, true );
			root.removeEventListener( 'contextmenu', onMenu, true );
			doc.removeEventListener( 'keydown', onKey, true );
		};
	}, [ root, frame, pick ] );

	
	useEffect( () => {
		if ( ! img || ! frame ) {
			return;
		}
		const onDown = ( event: MouseEvent ) => {
			const target = event.target as Element | null;
			if ( ! settingsRef.current && ! target?.closest?.( OURS ) ) {
				pick( null );
			}
		};
		document.addEventListener( 'mousedown', onDown, true );
		return () => document.removeEventListener( 'mousedown', onDown, true );
	}, [ img, frame, pick ] );

	
	useEffect( () => {
		if ( ! img || ! root ) {
			return;
		}
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key !== 'Delete' && event.key !== 'Backspace' ) {
				return;
			}
			const selection = root.ownerDocument.getSelection();
			
			if ( selection && ! selection.isCollapsed ) {
				return;
			}
			event.preventDefault();
			remove();
		};
		root.ownerDocument.addEventListener( 'keydown', onKey, true );
		return () =>
			root.ownerDocument.removeEventListener( 'keydown', onKey, true );
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ img, root ] );

	
	useEffect( () => {
		if ( ! img ) {
			return;
		}
		let frameId = 0;
		const place = () => {
			const el = boxRef.current;
			if ( ! img.isConnected ) {
				pick( null );
				return;
			}
			if ( el ) {
				const box = screenBox( img, frame );
				el.style.left = `${ box.left }px`;
				el.style.top = `${ box.top }px`;
				el.style.width = `${ box.width }px`;
				el.style.height = `${ box.height }px`;
			}
			frameId = window.requestAnimationFrame( place );
		};
		place();
		return () => window.cancelAnimationFrame( frameId );
	}, [ img, frame, pick ] );

	const change = ( next: Partial< TextImageSettings > ) => {
		if ( ! img ) {
			return;
		}
		writeImage( img, { ...readImage( img ), ...next } );
		changeRef.current();
	};

	const remove = () => {
		if ( ! img || ! root ) {
			return;
		}
		const link = imageLink( img, root );
		if (
			link &&
			link.textContent?.trim() === '' &&
			link.querySelectorAll( 'img' ).length === 1
		) {
			link.remove();
		} else {
			img.remove();
		}
		pick( null );
		changeRef.current();
	};

	const replace = async () => {
		const target = img;
		const chosen = await pickImage( __( 'Replace the image', 'blubiq' ) );
		if ( ! chosen || ! target ) {
			return;
		}
		target.src = chosen.url;
		target.removeAttribute( 'srcset' );
		target.removeAttribute( 'sizes' );
		if ( chosen.width && chosen.height ) {
			target.width = chosen.width;
			target.height = chosen.height;
		}
		if ( ! target.alt && chosen.alt ) {
			target.alt = chosen.alt;
		}
		if ( readImage( target ).width !== null ) {
			target.removeAttribute( 'height' );
		}
		changeRef.current();
	};

	
	const startResize = (
		event: React.PointerEvent< HTMLSpanElement >,
		dir: 1 | -1
	) => {
		if ( ! img || ! root ) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		const handle = event.currentTarget;
		handle.setPointerCapture( event.pointerId );
		const box = screenBox( img, frame );
		const startX = event.clientX;
		const startWidth = img.getBoundingClientRect().width;
		const column = imageColumn( img, root ).clientWidth;
		const centered = readImage( img ).wrap === 'center';
		const move = ( e: PointerEvent ) => {
			let dx = ( ( e.clientX - startX ) / box.scale ) * dir;
			if ( centered ) {
				dx *= 2;
			}
			const pct = widthPercent( startWidth + dx, column );
			writeImage( img, { ...readImage( img ), width: pct } );
			setSize( pct );
		};
		const up = () => {
			handle.removeEventListener( 'pointermove', move );
			handle.removeEventListener( 'pointerup', up );
			handle.removeEventListener( 'pointercancel', up );
			setSize( null );
			changeRef.current();
		};
		handle.addEventListener( 'pointermove', move );
		handle.addEventListener( 'pointerup', up );
		handle.addEventListener( 'pointercancel', up );
	};

	const current = img ? readImage( img ) : null;
	const handle = ( corner: string, dir: 1 | -1 ) => (
		<span
			className={ `zz-timg__handle is-${ corner }` }
			onPointerDown={ ( event ) => startResize( event, dir ) }
		/>
	);
	const tool = (
		icon: string,
		label: string,
		onClick: ( event: React.MouseEvent< HTMLButtonElement > ) => void,
		tone = ''
	) => (
		<Tooltip text={ label } side="top">
			<button
				type="button"
				className={ `zz-timg__tool${ tone ? ` is-${ tone }` : '' }` }
				aria-label={ label }
				onMouseDown={ ( event ) => event.preventDefault() }
				onClick={ onClick }
			>
				<Icon name={ icon } size={ 15 } />
			</button>
		</Tooltip>
	);

	return (
		<>
			{ img &&
				createPortal(
					<div
						ref={ boxRef }
						className="zz-timg"
						data-on="1"
						role="group"
						aria-label={ __( 'Image in the text', 'blubiq' ) }
					>
						{ handle( 'nw', -1 ) }
						{ handle( 'ne', 1 ) }
						{ handle( 'sw', -1 ) }
						{ handle( 'se', 1 ) }
						{ size !== null && (
							<span className="zz-timg__size">{ `${ size }%` }</span>
						) }
						<div className="zz-timg__bar">
							{ tool(
								'image',
								__( 'Position relative to the text', 'blubiq' ),
								( event ) => {
									const r =
										event.currentTarget.getBoundingClientRect();
									setMenu( { x: r.left, y: r.bottom + 6 } );
								}
							) }
							{ tool(
								'settings-2',
								__( 'Image settings', 'blubiq' ),
								() => setSettings( true )
							) }
							{ tool(
								'replace',
								__( 'Replace the image', 'blubiq' ),
								() => void replace()
							) }
							{ tool(
								'trash',
								__( 'Remove the image', 'blubiq' ),
								remove,
								'danger'
							) }
						</div>
					</div>,
					document.body
				) }
			{ img &&
				menu &&
				current &&
				createPortal(
					<WrapMenu
						at={ menu }
						wrap={ current.wrap }
						email={ email }
						onClose={ () => setMenu( null ) }
						onWrap={ ( wrap ) => {
							setMenu( null );
							change( { wrap } );
						} }
						onOriginal={ () => {
							setMenu( null );
							change( { width: null } );
						} }
						onSettings={ () => {
							setMenu( null );
							setSettings( true );
						} }
						onReplace={ () => {
							setMenu( null );
							void replace();
						} }
						onRemove={ () => {
							setMenu( null );
							remove();
						} }
					/>,
					document.body
				) }
			{ img && settings && root && (
				<ImageSettingsModal
					img={ img }
					root={ root }
					colors={ colors }
					email={ email }
					onReplace={ () => void replace() }
					onRemove={ () => {
						setSettings( false );
						remove();
					} }
					onClose={ ( changed ) => {
						setSettings( false );
						if ( changed ) {
							changeRef.current();
						}
					} }
				/>
			) }
		</>
	);
}

 
function WrapMenu( {
	at,
	wrap,
	email,
	onClose,
	onWrap,
	onOriginal,
	onSettings,
	onReplace,
	onRemove,
}: {
	at: { x: number; y: number };
	wrap: ImageWrap;
	email: boolean;
	onClose: () => void;
	onWrap: ( wrap: ImageWrap ) => void;
	onOriginal: () => void;
	onSettings: () => void;
	onReplace: () => void;
	onRemove: () => void;
} ) {
	const ref = useRef< HTMLDivElement >( null );
	const [ pos, setPos ] = useState( at );
	useEffect( () => {
		const el = ref.current;
		if ( el ) {
			
			const r = el.getBoundingClientRect();
			setPos( {
				x: Math.max(
					8,
					Math.min( at.x, window.innerWidth - r.width - 8 )
				),
				y: Math.max(
					8,
					Math.min( at.y, window.innerHeight - r.height - 8 )
				),
			} );
			el.querySelector< HTMLButtonElement >( 'button' )?.focus();
		}
		const close = ( event: Event ) => {
			if ( ! ref.current?.contains( event.target as Node ) ) {
				onClose();
			}
		};
		const key = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				onClose();
			}
		};
		document.addEventListener( 'mousedown', close, true );
		document.addEventListener( 'keydown', key, true );
		window.addEventListener( 'resize', onClose );
		return () => {
			document.removeEventListener( 'mousedown', close, true );
			document.removeEventListener( 'keydown', key, true );
			window.removeEventListener( 'resize', onClose );
		};
	}, [ at, onClose ] );
	const item = (
		key: string,
		content: React.ReactNode,
		onClick: () => void,
		extra = ''
	) => (
		<button
			key={ key }
			type="button"
			role="menuitem"
			className={ `zz-timg-menu__item${ extra }` }
			onMouseDown={ ( event ) => event.preventDefault() }
			onClick={ onClick }
		>
			{ content }
		</button>
	);
	return (
		<div
			ref={ ref }
			className="zz-timg-menu zz-view-in"
			role="menu"
			aria-label={ __( 'Image in the text', 'blubiq' ) }
			style={ { left: pos.x, top: pos.y } }
		>
			<p className="zz-timg-menu__head">
				{ __( 'Position relative to the text', 'blubiq' ) }
			</p>
			{ WRAPS.map( ( option ) =>
				item(
					option.value,
					<>
						<WrapIcon wrap={ option.value } />
						<span className="zz-timg-menu__label">
							{ option.label }
						</span>
						{ option.value === wrap && (
							<Icon name="check" size={ 14 } />
						) }
					</>,
					() => onWrap( option.value ),
					option.value === wrap ? ' is-on' : ''
				)
			) }
			{ email && ( wrap === 'behind' || wrap === 'front' ) && (
				<p className="zz-timg-menu__note">
					{ __(
						'In emails it goes in the center: mail programs do not put images behind or in front of text.',
						'blubiq'
					) }
				</p>
			) }
			<span className="zz-timg-menu__sep" aria-hidden="true" />
			{ item(
				'original',
				<>
					<Icon name="maximize" size={ 15 } />
					<span className="zz-timg-menu__label">
						{ __( 'Original size', 'blubiq' ) }
					</span>
				</>,
				onOriginal
			) }
			{ item(
				'settings',
				<>
					<Icon name="settings-2" size={ 15 } />
					<span className="zz-timg-menu__label">
						{ __( 'Image settings…', 'blubiq' ) }
					</span>
				</>,
				onSettings
			) }
			{ item(
				'replace',
				<>
					<Icon name="replace" size={ 15 } />
					<span className="zz-timg-menu__label">
						{ __( 'Replace the image…', 'blubiq' ) }
					</span>
				</>,
				onReplace
			) }
			{ item(
				'remove',
				<>
					<Icon name="trash" size={ 15 } />
					<span className="zz-timg-menu__label">
						{ __( 'Remove the image', 'blubiq' ) }
					</span>
				</>,
				onRemove,
				' is-danger'
			) }
		</div>
	);
}





function ImageSettingsModal( {
	img,
	root,
	colors,
	email,
	onReplace,
	onRemove,
	onClose,
}: {
	img: HTMLImageElement;
	root: HTMLElement;
	colors: RichTextColor[];
	email: boolean;
	onReplace: () => void;
	onRemove: () => void;
	onClose: ( changed: boolean ) => void;
} ) {
	const [ values, setValues ] = useState< TextImageSettings >( () =>
		readImage( img )
	);
	const original = useRef( {
		class: img.getAttribute( 'class' ),
		style: img.getAttribute( 'style' ),
		alt: img.getAttribute( 'alt' ),
		height: img.getAttribute( 'height' ),
	} );
	const link = imageLink( img, root );
	const [ href, setHref ] = useState( link?.getAttribute( 'href' ) ?? '' );
	const [ newTab, setNewTab ] = useState(
		link?.getAttribute( 'target' ) === '_blank'
	);
	const [ free, setFree ] = useState(
		values.borderColor.startsWith( '#' ) ? values.borderColor : '#31264b'
	);

	const set = ( next: Partial< TextImageSettings > ) => {
		const merged = { ...values, ...next };
		setValues( merged );
		writeImage( img, merged );
	};

	const cancel = () => {
		for ( const [ name, value ] of Object.entries( original.current ) ) {
			if ( value === null ) {
				img.removeAttribute( name );
			} else {
				img.setAttribute( name, value );
			}
		}
		onClose( false );
	};

	const save = () => {
		writeImage( img, values );
		const url = href.trim();
		const current = imageLink( img, root );
		if ( url ) {
			const a = current ?? img.ownerDocument.createElement( 'a' );
			a.setAttribute( 'href', url );
			if ( newTab ) {
				a.setAttribute( 'target', '_blank' );
				a.setAttribute( 'rel', 'noopener' );
			} else {
				a.removeAttribute( 'target' );
				a.removeAttribute( 'rel' );
			}
			if ( ! current ) {
				img.replaceWith( a );
				a.append( img );
			}
		} else if ( current && current.textContent?.trim() === '' ) {
			current.replaceWith( ...Array.from( current.childNodes ) );
		}
		onClose( true );
	};

	const chip = (
		key: string,
		label: string,
		on: boolean,
		onClick: () => void
	) => (
		<button
			key={ key }
			type="button"
			className={ `zz-timg-modal__chip${ on ? ' is-on' : '' }` }
			aria-pressed={ on }
			onClick={ onClick }
		>
			{ label }
		</button>
	);

	return (
		<Modal
			title={ __( 'Image in the text', 'blubiq' ) }
			onRequestClose={ cancel }
			className="zz-timg-modal"
			size="large"
		>
			<div className="zz-timg-modal__body">
				<section className="zz-timg-modal__group">
					<h3>{ __( 'Position relative to the text', 'blubiq' ) }</h3>
					<div className="zz-timg-modal__wraps" role="radiogroup">
						{ WRAPS.map( ( option ) => (
							<Tooltip
								key={ option.value }
								text={ option.help }
								wrap
								contents
							>
								<button
									type="button"
									role="radio"
									aria-checked={
										values.wrap === option.value
									}
									className={ `zz-timg-modal__wrap${
										values.wrap === option.value
											? ' is-on'
											: ''
									}` }
									onClick={ () =>
										set( { wrap: option.value } )
									}
								>
									<WrapIcon wrap={ option.value } />
									<span>{ option.label }</span>
								</button>
							</Tooltip>
						) ) }
					</div>
					{ email &&
						( values.wrap === 'behind' ||
							values.wrap === 'front' ) && (
							<p className="zz-timg-modal__note">
								{ __(
									'In emails the image goes in the center: mail programs cannot put it behind or in front of text.',
									'blubiq'
								) }
							</p>
						) }
				</section>
				<div className="zz-timg-modal__cols">
					<section className="zz-timg-modal__group">
						<h3>
							{ _x( 'Size', 'typography, font size', 'blubiq' ) }
						</h3>
						<RangeControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __(
								'Width (as a percentage of the text column)',
								'blubiq'
							) }
							min={ 5 }
							max={ 100 }
							value={ values.width ?? 100 }
							onChange={ ( width ) =>
								set( { width: width ?? null } )
							}
						/>
						<div className="zz-timg-modal__chips">
							{ [ 25, 33, 50, 75, 100 ].map( ( pct ) =>
								chip(
									String( pct ),
									`${ pct }%`,
									values.width === pct,
									() => set( { width: pct } )
								)
							) }
							{ chip(
								'original',
								__( 'Original', 'blubiq' ),
								values.width === null,
								() => set( { width: null } )
							) }
						</div>
						<h3>{ __( 'Rounded corners', 'blubiq' ) }</h3>
						<RangeControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Radius (px)', 'blubiq' ) }
							min={ 0 }
							max={ 100 }
							disabled={ values.radius === 'full' }
							value={
								values.radius === 'full' ? 100 : values.radius
							}
							onChange={ ( radius ) =>
								set( { radius: radius ?? 0 } )
							}
						/>
						<ToggleControl
							label={ __( 'Round (circle)', 'blubiq' ) }
							checked={ values.radius === 'full' }
							onChange={ ( on ) =>
								set( { radius: on ? 'full' : 0 } )
							}
						/>
						<h3>{ __( 'Distance from the text', 'blubiq' ) }</h3>
						<div className="zz-timg-modal__chips">
							{ chip(
								'auto',
								_x( 'Automatic', 'feminine', 'blubiq' ),
								values.gap === null,
								() => set( { gap: null } )
							) }
							{ GAPS.map( ( gap ) =>
								chip(
									String( gap ),
									`${ gap }px`,
									values.gap === gap,
									() => set( { gap } )
								)
							) }
						</div>
					</section>
					<section className="zz-timg-modal__group">
						<h3>{ __( 'Border and shadow', 'blubiq' ) }</h3>
						<RangeControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Border thickness (px)', 'blubiq' ) }
							min={ 0 }
							max={ 20 }
							value={ values.border }
							onChange={ ( border ) =>
								set( {
									border: border ?? 0,
									borderColor:
										values.borderColor ||
										( colors[ 0 ]
											? `var(--zz-color-${ colors[ 0 ].key })`
											: free ),
								} )
							}
						/>
						{ values.border > 0 && (
							<div className="zz-timg-modal__colors">
								{ colors.length > 0 && (
									<ColorDots
										colors={ colors }
										selected={ ( key ) =>
											values.borderColor ===
											`var(--zz-color-${ key })`
										}
										onPick={ ( key ) =>
											set( {
												borderColor: `var(--zz-color-${ key })`,
											} )
										}
									/>
								) }
								<ColorFree
									color={ free }
									label={ __( 'Custom color', 'blubiq' ) }
									onChange={ ( color ) => {
										setFree( color );
										set( { borderColor: color } );
									} }
								/>
							</div>
						) }
						<ToggleControl
							label={ __( 'Shadow', 'blubiq' ) }
							checked={ values.shadow }
							onChange={ ( shadow ) => set( { shadow } ) }
						/>
						<h3>{ __( 'Text and link', 'blubiq' ) }</h3>
						<InfoTextControl
							label={ __( 'Alternative text', 'blubiq' ) }
							info={ __(
								'Describes the image to those who cannot see it: screen readers, search engines and mail programs that block images.',
								'blubiq'
							) }
							value={ values.alt }
							onChange={ ( alt ) => set( { alt } ) }
						/>
						<InfoTextControl
							label={ __( 'Image link', 'blubiq' ) }
							info={ __(
								'Optional: where a click on the image goes.',
								'blubiq'
							) }
							placeholder="https://"
							value={ href }
							onChange={ setHref }
						/>
						{ href.trim() !== '' && (
							<ToggleControl
								label={ __( 'Open in a new tab', 'blubiq' ) }
								checked={ newTab }
								onChange={ setNewTab }
							/>
						) }
					</section>
				</div>
			</div>
			<div className="zz-timg-modal__foot">
				<Button variant="secondary" onClick={ onReplace }>
					<Icon name="replace" size={ 16 } />
					{ __( 'Replace', 'blubiq' ) }
				</Button>
				<Button variant="primary" isDestructive onClick={ onRemove }>
					{ __( 'Remove the image', 'blubiq' ) }
				</Button>
				<span className="zz-timg-modal__space" />
				<Button variant="tertiary" onClick={ cancel }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button variant="primary" onClick={ save }>
					{ __( 'Apply', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}
