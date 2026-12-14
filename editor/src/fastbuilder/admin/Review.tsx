








import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, RangeControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { FilterBar } from '../../ui/FilterBar';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { Card, Pill } from '../../pixels/admin/ui';
import {
	pairSections,
	pdfAt,
	scoreLevel,
	type Pair,
	type Part,
} from '../review/bands';
import { pdfUrl } from './api';
import type {
	FastBuilderConfig,
	Job,
	ResultPage,
	ReviewEngine,
	ReviewPdf,
} from './types';

 
const SAMPLE = 160;

 
const GAP = 12;





const STILL = `*,*::before,*::after{animation:none!important;transition:none!important}
#wpadminbar{display:none!important}
html{margin-top:0!important}`;

type Mode = 'side' | 'overlay';

interface Score {
	value: number | null;
	error?: boolean;
}

let loading: Promise< ReviewEngine > | null = null;






function loadEngine( src: string ): Promise< ReviewEngine > {
	if ( window.blubiqFastBuilderReview ) {
		return Promise.resolve( window.blubiqFastBuilderReview );
	}
	loading ??= new Promise< ReviewEngine >( ( resolve, reject ) => {
		const script = document.createElement( 'script' );
		script.src = src;
		script.async = true;
		script.onload = () =>
			window.blubiqFastBuilderReview
				? resolve( window.blubiqFastBuilderReview )
				: reject( new Error( 'review' ) );
		script.onerror = () => {
			loading = null;
			reject( new Error( 'review' ) );
		};
		document.head.appendChild( script );
	} );
	return loading;
}






async function still( doc: Document ): Promise< void > {
	doc.documentElement.classList.remove( 'zz-motion' );
	if ( ! doc.getElementById( 'zz-fb-review-still' ) ) {
		const style = doc.createElement( 'style' );
		style.id = 'zz-fb-review-still';
		style.textContent = STILL;
		doc.head.appendChild( style );
	}
	const images = Array.from( doc.images );
	images.forEach( ( img ) => {
		img.loading = 'eager';
	} );
	const wait = new Promise( ( resolve ) => setTimeout( resolve, 8000 ) );
	await Promise.race( [
		Promise.all(
			images.map( ( img ) => img.decode().catch( () => undefined ) )
		),
		wait,
	] );
	await doc.fonts?.ready.catch( () => undefined );
}









function collectParts(
	doc: Document,
	page: ResultPage,
	ids: string[]
): { parts: Part[]; elements: Map< string, HTMLElement > } {
	const win = doc.defaultView as Window;
	const labels = new Map(
		( page.library ?? [] ).map( ( s ) => [ s.current, s.label ] )
	);
	const elements = new Map< string, HTMLElement >();
	const header = doc.querySelector< HTMLElement >(
		'[data-zz-template="header"]'
	);
	const footer = doc.querySelector< HTMLElement >(
		'[data-zz-template="footer"]'
	);
	if ( header ) {
		elements.set( 'header', header );
	}
	const sections = ids.length
		? ids
				.map( ( id ) =>
					doc.querySelector< HTMLElement >(
						`[data-zz-id="${ CSS.escape( id ) }"]`
					)
				)
				.filter( ( el ): el is HTMLElement => !! el )
		: Array.from(
				doc.querySelectorAll< HTMLElement >( '.zz-section[data-zz-id]' )
			).filter(
				( el ) =>
					! el.parentElement?.closest(
						'.zz-section, [data-zz-template]'
					)
			);
	sections.forEach( ( el ) => elements.set( el.dataset.zzId as string, el ) );
	if ( footer ) {
		elements.set( 'footer', footer );
	}
	let n = 0;
	const parts: Part[] = [];
	elements.forEach( ( el, id ) => {
		const box = el.getBoundingClientRect();
		let label = labels.get( id ) ?? '';
		if ( id === 'header' ) {
			label = __( 'Header', 'blubiq' );
		} else if ( id === 'footer' ) {
			label = __( 'Footer', 'blubiq' );
		} else {
			n++;
			label ||= sprintf(
				/* translators: %d: Section position in the page. */
				__( 'Section %d', 'blubiq' ),
				n
			);
		}
		parts.push( {
			id,
			label,
			top: box.top + win.scrollY,
			height: box.height,
		} );
	} );
	return { parts, elements };
}

export function Review( {
	job,
	config,
}: {
	job: Job;
	config: FastBuilderConfig;
} ) {
	const [ index, setIndex ] = useState( 0 );
	const [ mode, setMode ] = useState< Mode >( 'overlay' );
	const [ opacity, setOpacity ] = useState( 50 );
	const [ engine, setEngine ] = useState< ReviewEngine | null >( null );
	const [ pdf, setPdf ] = useState< ReviewPdf | null >( null );
	const [ failed, setFailed ] = useState( false );
	const [ tav, setTav ] = useState< { w: number; h: number } | null >( null );
	const [ stageW, setStageW ] = useState( 0 );
	const [ ready, setReady ] = useState( false );
	const [ scrollY, setScrollY ] = useState( 0 );
	const [ pairs, setPairs ] = useState< Pair[] >( [] );
	const [ scores, setScores ] = useState< Record< string, Score > >( {} );
	const [ measuring, setMeasuring ] = useState( false );
	const [ selected, setSelected ] = useState( '' );
	const stage = useRef< HTMLDivElement >( null );
	const frame = useRef< HTMLIFrameElement >( null );
	const canvas = useRef< HTMLCanvasElement >( null );
	const run = useRef( 0 );
	 
	const measured = useRef( '' );

	const page = job.results.pages[ index ];
	
	const tavola = page && Number.isFinite( page.i ) ? page.i + 1 : index + 1;
	const bands = useMemo( () => page?.bands ?? [], [ page ] );

	
	useEffect( () => {
		let alive = true;
		let opened: ReviewPdf | null = null;
		loadEngine( config.review.script )
			.then( async ( loaded ) => {
				const url = pdfUrl(
					config.restRoot,
					config.nonce,
					job.id,
					1
				).split( '#' )[ 0 ];
				opened = await loaded.open( url, config.review.worker );
				if ( ! alive ) {
					opened.destroy();
					return;
				}
				setEngine( loaded );
				setPdf( opened );
			} )
			.catch( () => alive && setFailed( true ) );
		return () => {
			alive = false;
			opened?.destroy();
		};
	}, [ config, job.id ] );

	
	useEffect( () => {
		const node = stage.current;
		if ( ! node ) {
			return;
		}
		const update = () => setStageW( node.clientWidth );
		update();
		const observer = new window.ResizeObserver( update );
		observer.observe( node );
		return () => observer.disconnect();
	}, [] );

	
	const pageId = page?.id ?? 0;
	useEffect( () => {
		setReady( false );
		setPairs( [] );
		setScores( {} );
		setSelected( '' );
		setScrollY( 0 );
		measured.current = '';
	}, [ pageId ] );

	
	useEffect( () => {
		setTav( null );
		pdf?.size( tavola )
			.then( setTav )
			.catch( () => setFailed( true ) );
	}, [ pdf, tavola ] );

	const colW = Math.max( 0, mode === 'side' ? ( stageW - GAP ) / 2 : stageW );
	const frameW = tav
		? Math.round( Math.min( 2560, Math.max( 320, tav.w ) ) )
		: 1440;
	const k = tav ? frameW / tav.w : 1;
	const s = colW / frameW;
	const pdfCss = tav ? colW / tav.w : 0;
	const maxView = Math.round( window.innerHeight * 0.72 );
	const screenH = frameW >= 768 ? ( frameW * 9 ) / 16 : frameW * 2;
	const viewH = Math.max(
		240,
		Math.min( maxView, Math.round( screenH * s ) )
	);
	const frameH = s > 0 ? Math.round( viewH / s ) : screenH;

	
	useEffect( () => {
		if ( ! pdf || ! tav || ! canvas.current || colW < 40 ) {
			return;
		}
		pdf.draw( tavola, canvas.current, colW ).catch( () => undefined );
	}, [ pdf, tav, tavola, colW ] );

	const onLoad = useCallback( () => {
		const win = frame.current?.contentWindow;
		if ( ! win ) {
			return;
		}
		win.addEventListener( 'scroll', () => setScrollY( win.scrollY ), {
			passive: true,
		} );
		setReady( true );
	}, [] );

	
	const measure = useCallback( async () => {
		const doc = frame.current?.contentDocument;
		if ( ! engine || ! pdf || ! tav || ! doc || ! page ) {
			return;
		}
		const token = ++run.current;
		setMeasuring( true );
		setScores( {} );
		try {
			await still( doc );
			const swaps: Record< string, string > = {};
			( page.library ?? [] ).forEach( ( suggestion ) => {
				swaps[ suggestion.section ] = suggestion.current;
			} );
			const ids = bands
				.map( ( b ) => swaps[ b.id ] ?? b.id )
				.filter( ( id ) => id !== 'header' && id !== 'footer' );
			const found = collectParts( doc, page, ids );
			const list = pairSections( found.parts, bands, swaps, k, tav.h );
			if ( token !== run.current ) {
				return;
			}
			setPairs( list );
			const background =
				doc.defaultView?.getComputedStyle( doc.body ).backgroundColor ||
				'#fff';
			for ( const pair of list ) {
				const el = found.elements.get( pair.id );
				let score: Score = { value: null, error: true };
				if ( el ) {
					try {
						const a = await pdf.crop(
							tavola,
							pair.pdf.y,
							pair.pdf.h,
							SAMPLE
						);
						const b = await engine.shoot( el, SAMPLE, background );
						score = {
							value: engine.compare( a, b, {
								a: pair.pdf.h * k,
								b: pair.page.height,
							} ),
						};
					} catch {
						score = { value: null, error: true };
					}
				}
				if ( token !== run.current ) {
					return;
				}
				setScores( ( current ) => ( {
					...current,
					[ pair.id ]: score,
				} ) );
			}
		} finally {
			if ( token === run.current ) {
				setMeasuring( false );
			}
		}
	}, [ engine, pdf, tav, page, bands, k, tavola ] );

	useEffect( () => {
		if (
			ready &&
			engine &&
			pdf &&
			tav &&
			measured.current !== String( pageId )
		) {
			measured.current = String( pageId );
			measure();
		}
	}, [ ready, engine, pdf, tav, measure, pageId ] );

	if ( ! page ) {
		return null;
	}

	const overall = engine
		? engine.weighted(
				pairs
					.filter(
						( p ) => typeof scores[ p.id ]?.value === 'number'
					)
					.map( ( p ) => ( {
						score: scores[ p.id ].value as number,
						weight: p.page.height,
					} ) )
			)
		: null;
	const guessed = pairs.some( ( p ) => p.guessed );
	const pdfTop = pdfAt( scrollY, pairs, k ) * pdfCss;
	const mark = pairs.find( ( p ) => p.id === selected );

	const go = ( pair: Pair ) => {
		setSelected( pair.id );
		frame.current?.contentWindow?.scrollTo( {
			top: Math.max( 0, pair.page.top - 24 ),
			behavior: 'smooth',
		} );
	};

	const pdfPane = (
		<div
			className="zz-fb-review__pane zz-fb-review__pdf"
			style={ {
				height: viewH,
				opacity: mode === 'overlay' ? opacity / 100 : 1,
			} }
			onWheel={ ( event ) =>
				frame.current?.contentWindow?.scrollBy(
					0,
					event.deltaY / ( s || 1 )
				)
			}
		>
			<canvas
				ref={ canvas }
				aria-label={ __( 'PDF artboard', 'blubiq' ) }
				style={ { transform: `translateY(${ -pdfTop }px)` } }
			/>
			{ mark && (
				<span
					className="zz-fb-review__mark"
					style={ {
						top: mark.pdf.y * pdfCss - pdfTop,
						height: mark.pdf.h * pdfCss,
					} }
				/>
			) }
		</div>
	);

	const pagePane = (
		<div
			className="zz-fb-review__pane zz-fb-review__page"
			style={ { height: viewH } }
		>
			<iframe
				key={ `page-${ page.id }` }
				ref={ frame }
				title={ __( 'Built page', 'blubiq' ) }
				src={ page.view }
				onLoad={ onLoad }
				style={ {
					width: frameW,
					height: frameH,
					transform: `scale(${ s })`,
				} }
			/>
			{ mark && (
				<span
					className="zz-fb-review__mark"
					style={ {
						top: ( mark.page.top - scrollY ) * s,
						height: mark.page.height * s,
					} }
				/>
			) }
		</div>
	);

	return (
		<Card
			className="zz-fb-review"
			title={ __( 'Comparison with the design', 'blubiq' ) }
			info={ __(
				'The PDF artboard and the built page at the artboard’s width. Each section’s score (0 to 100) combines layout, colors and height, like the Elementor comparison: above 85 the section is faithful, below 70 it’s worth checking.',
				'blubiq'
			) }
			actions={
				<Select
					hideLabelFromVision
					label={ __( 'Page', 'blubiq' ) }
					value={ String( index ) }
					onChange={ ( value ) => setIndex( Number( value ) ) }
					options={ job.results.pages.map( ( p, n ) => ( {
						value: String( n ),
						label: p.title,
					} ) ) }
				/>
			}
		>
			<div className="zz-fb-review__tools">
				<FilterBar
					label={ _x( 'View', 'noun, display mode', 'blubiq' ) }
					items={ [
						{
							key: 'overlay',
							label: __( 'Overlaid', 'blubiq' ),
						},
						{ key: 'side', label: __( 'Side by side', 'blubiq' ) },
					] }
					value={ mode }
					onChange={ ( key ) => setMode( key as Mode ) }
				/>
				{ mode === 'overlay' && (
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						className="zz-fb-review__opacity"
						label={ __( 'PDF opacity', 'blubiq' ) }
						value={ opacity }
						onChange={ ( value ) => setOpacity( value ?? 50 ) }
						min={ 0 }
						max={ 100 }
						step={ 5 }
					/>
				) }
			</div>
			{ failed && (
				<p className="zz-fb-review__error">
					<Icon name="triangle-alert" size={ 14 } />
					{ __(
						'Couldn’t open the PDF in the page: reload the page and try again.',
						'blubiq'
					) }
				</p>
			) }
			<div
				ref={ stage }
				className={ `zz-fb-review__stage is-${ mode }` }
				style={ { height: viewH } }
			>
				{   }
				{ pdfPane }
				{ pagePane }
			</div>
			<div className="zz-fb-review__scores">
				<div className="zz-fb-review__scores-head">
					<strong>{ __( 'Similarity by section', 'blubiq' ) }</strong>
					{ overall !== null && ! measuring && (
						<Pill tone={ tone( overall ) }>
							{ sprintf(
								/* translators: %d: Page score, from 0 to 100. */
								__( 'Page %d', 'blubiq' ),
								overall
							) }
						</Pill>
					) }
					<Button
						variant="tertiary"
						size="compact"
						icon={ <Icon name="refresh" size={ 14 } /> }
						disabled={ measuring || ! ready || ! engine }
						onClick={ measure }
					>
						{ measuring
							? __( 'Measuring…', 'blubiq' )
							: __( 'Measure again', 'blubiq' ) }
					</Button>
				</div>
				{ guessed && (
					<p className="zz-fb-review__note">
						{ __(
							'This job doesn’t have the section positions in the PDF: each section is compared with the part of the artboard at the same height, so the score is only a guide.',
							'blubiq'
						) }
					</p>
				) }
				<ul>
					{ pairs.map( ( pair ) => {
						const score = scores[ pair.id ];
						return (
							<li key={ pair.id }>
								<button
									type="button"
									className="zz-fb-review__section"
									aria-current={ selected === pair.id }
									onClick={ () => go( pair ) }
								>
									<span className="zz-fb-review__label">
										{ pair.label }
									</span>
									{ ! score && (
										<span className="zz-fb-review__wait">
											{ __( 'Pending', 'blubiq' ) }
										</span>
									) }
									{ score?.value !== null && score && (
										<Pill
											tone={ tone(
												score.value as number
											) }
										>
											{ String( score.value ) }
										</Pill>
									) }
									{ score?.error && (
										<Pill tone="off">
											{ __( 'Not measured', 'blubiq' ) }
										</Pill>
									) }
								</button>
							</li>
						);
					} ) }
				</ul>
			</div>
		</Card>
	);
}






function tone( score: number ): 'ok' | 'warn' | 'error' {
	const level = scoreLevel( score );
	if ( level === 'good' ) {
		return 'ok';
	}
	return level === 'fair' ? 'warn' : 'error';
}
