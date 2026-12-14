








import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { __ } from '../i18n';
import { LoadingPill, Skeleton } from '../ui/Loader';

 
export const LIVE_DELAY = 60;

 
const CACHE_SIZE = 40;








export function useLivePreview< S, D >(
	fetcher: ( settings: S ) => Promise< D >,
	settings: S
): { data: D | null; loading: boolean; failed: boolean } {
	const key = JSON.stringify( settings );
	const cache = useRef( new Map< string, D >() );
	const [ data, setData ] = useState< D | null >( null );
	const [ shown, setShown ] = useState( '' );
	const [ failed, setFailed ] = useState( false );

	useEffect( () => {
		const hit = cache.current.get( key );
		if ( hit ) {
			setData( hit );
			setShown( key );
			setFailed( false );
			return undefined;
		}
		let stale = false;
		const timer = window.setTimeout( () => {
			fetcher( settings )
				.then( ( result ) => {
					cache.current.set( key, result );
					if ( cache.current.size > CACHE_SIZE ) {
						const first = cache.current.keys().next().value;
						if ( first !== undefined ) {
							cache.current.delete( first );
						}
					}
					if ( ! stale ) {
						setData( result );
						setShown( key );
						setFailed( false );
					}
				} )
				.catch( () => {
					if ( ! stale ) {
						setFailed( true );
						setShown( key );
					}
				} );
		}, LIVE_DELAY );
		return () => {
			stale = true;
			window.clearTimeout( timer );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ key ] );

	return { data, loading: shown !== key, failed };
}








export function patchDocument( doc: Document, html: string ): void {
	const next = new DOMParser().parseFromString( html, 'text/html' );
	const links = ( from: Document ) =>
		Array.from( from.head.querySelectorAll( 'link' ) )
			.map( ( link ) => link.getAttribute( 'href' ) )
			.join( '|' );
	if ( links( doc ) !== links( next ) ) {
		doc.head.innerHTML = next.head.innerHTML;
	} else {
		const styles = ( from: Document ) =>
			Array.from( from.head.querySelectorAll( 'style' ) )
				.map( ( style ) => style.textContent )
				.join( '' );
		if ( styles( doc ) !== styles( next ) ) {
			doc.head
				.querySelectorAll( 'style' )
				.forEach( ( style ) => style.remove() );
			next.head.querySelectorAll( 'style' ).forEach( ( style ) => {
				doc.head.append( doc.importNode( style, true ) );
			} );
		}
	}
	if ( doc.body.innerHTML !== next.body.innerHTML ) {
		doc.body.innerHTML = next.body.innerHTML;
	}
}


















export function LiveFrame( {
	html,
	width,
	height,
	device,
	loading,
	failed,
	title,
	onFrame,
	patch,
	patchKey,
}: {
	html: string | null;
	width: number;
	height: number;
	device: 'desktop' | 'mobile';
	loading: boolean;
	failed: boolean;
	title: string;
	onFrame?: ( doc: Document ) => void;
	patch?: ( doc: Document ) => void;
	patchKey?: string;
} ) {
	const box = useRef< HTMLDivElement >( null );
	const frame = useRef< HTMLIFrameElement >( null );
	const [ scale, setScale ] = useState( 0.5 );
	
	const [ first, setFirst ] = useState< string | null >( null );
	const [ ready, setReady ] = useState( false );
	const onFrameRef = useRef( onFrame );
	onFrameRef.current = onFrame;
	const patchRef = useRef( patch );
	patchRef.current = patch;
	if ( html && first === null ) {
		setFirst( html );
	}

	useLayoutEffect( () => {
		const el = box.current;
		if ( ! el ) {
			return;
		}
		const measure = () => setScale( Math.min( 1, el.clientWidth / width ) );
		measure();
		const observer = new ResizeObserver( measure );
		observer.observe( el );
		return () => observer.disconnect();
	}, [ width ] );

	useEffect( () => {
		const doc = frame.current?.contentDocument;
		if ( ! ready || ! doc || ! html ) {
			return;
		}
		patchDocument( doc, html );
		onFrameRef.current?.( doc );
	}, [ html, ready ] );

	
	useEffect( () => {
		const doc = frame.current?.contentDocument;
		if ( ready && doc && loading ) {
			try {
				patchRef.current?.( doc );
			} catch {
				
			}
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ patchKey, ready ] );

	return (
		<div
			ref={ box }
			className={ `zz-pv-preview__stage is-${ device }${
				loading && first ? ' is-updating' : ''
			}${
				
				patch ? '' : ' is-unpatched'
			}` }
			style={ { height: height * scale } }
			aria-busy={ loading }
		>
			{ ! first && ! failed && (
				<>
					<Skeleton
						shape="block"
						height="100%"
						className="zz-pv-preview__skeleton"
						label={ __( 'Preparing the preview…', 'blubiq' ) }
					/>
					<div className="zz-pv-preview__loading">
						<LoadingPill
							inline
							label={ __( 'Preparing the preview…', 'blubiq' ) }
						/>
					</div>
				</>
			) }
			{ failed && (
				<p className="zz-pv-preview__error">
					{ __(
						'Preview not available: check the connection and try again.',
						'blubiq'
					) }
				</p>
			) }
			{ first && (
				<iframe
					ref={ frame }
					title={ title }
					sandbox="allow-same-origin"
					srcDoc={ first }
					tabIndex={ -1 }
					onLoad={ () => {
						setReady( true );
						const doc = frame.current?.contentDocument;
						if ( doc ) {
							onFrameRef.current?.( doc );
						}
					} }
					style={ {
						width,
						height,
						transform: `scale(${ scale })`,
					} }
				/>
			) }
			{ first && ( loading || ! ready ) && (
				<div className="zz-pv-preview__loading">
					<LoadingPill
						inline
						label={ __( 'Updating the preview…', 'blubiq' ) }
					/>
				</div>
			) }
		</div>
	);
}
