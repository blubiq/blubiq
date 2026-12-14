










import { fitRow, type Row } from '../inspector/rowWidths';
import { parseNumber } from '../inspector/units';
import { isEmailMode } from '../email/mode';

export type ResizeEdge = 'left' | 'right' | 'bottom';

export interface ResizeStart {
	 
	type: string;
	edge: ResizeEdge;
	 
	width: number;
	height: number;
	 
	available: number;
	 
	current?: unknown;
	 
	unitPx?: Partial< Record< 'em' | 'rem' | 'vw', number > >;
	 
	row?: Row;
	




	paper?: number;
}

export interface ResizeResult {
	 
	key: 'width' | 'contentWidth' | 'maxWidth' | 'minHeight' | 'height';
	value: string;
	 
	css: 'width' | 'max-width' | 'min-height' | '--zz-image-height';
	inner: boolean;
	 
	siblings?: Array< { id: string; value: string } >;
}

const round = ( value: number, step: number ) =>
	Math.round( value / step ) * step;

 
const format = ( value: number, digits = 1 ) =>
	String( Number( value.toFixed( digits ) ) );







export const heightKey = ( type: string ): 'height' | 'minHeight' =>
	type === 'image' ? 'height' : 'minHeight';






export const widthKey = (
	type: string
): 'contentWidth' | 'maxWidth' | 'width' => {
	if ( type !== 'section' ) {
		return 'width';
	}
	
	return isEmailMode() ? 'maxWidth' : 'contentWidth';
};

 
export const EMAIL_MAX_WIDTH = 1000;







export const emailBox = ( el: HTMLElement ): HTMLElement =>
	el.matches( '[data-zz-box]' )
		? el
		: ( el.querySelector< HTMLElement >( '[data-zz-box]' ) ?? el );







export const emailPaper = ( el: HTMLElement ): HTMLElement | null => {
	const table = el.parentElement?.closest( 'table' );
	return table?.hasAttribute( 'data-zz-paper' ) ? table : null;
};

 
const KEPT = [ '%', 'px', 'vw', 'em', 'rem' ] as const;




export function resizeValue(
	start: ResizeStart,
	dx: number,
	dy: number
): ResizeResult {
	if ( start.edge === 'bottom' ) {
		const height = Math.max( 0, round( start.height + dy, 1 ) );
		if ( start.type === 'image' ) {
			
			return {
				key: 'height',
				value: `${ Math.max( 1, height ) }px`,
				css: '--zz-image-height',
				inner: false,
			};
		}
		return {
			key: 'minHeight',
			value: `${ height }px`,
			css: 'min-height',
			inner: false,
		};
	}
	const sign = start.edge === 'right' ? 1 : -1;
	if ( start.type === 'section' && isEmailMode() ) {
		
		const width = Math.min(
			start.available,
			Math.max( 280, round( start.width + 2 * sign * dx, 10 ) )
		);
		return {
			key: 'maxWidth',
			value: `${ width }px`,
			css: 'max-width',
			inner: false,
		};
	}
	if ( start.type === 'section' ) {
		
		const width = Math.min(
			start.available,
			Math.max( 160, round( start.width + 2 * sign * dx, 10 ) )
		);
		return {
			key: 'contentWidth',
			value: `${ width }px`,
			css: 'max-width',
			inner: true,
		};
	}
	const current = parseNumber( start.current );
	const unit = KEPT.find( ( each ) => each === current?.unit ) ?? '%';
	
	let per: number | undefined;
	if ( unit === 'px' ) {
		per = 1;
	} else if ( unit !== '%' ) {
		per = start.unitPx?.[ unit ];
	}
	if ( current && per ) {
		
		
		const amount = Math.min(
			start.available / per,
			Math.max( 24 / per, current.amount + ( sign * dx ) / per )
		);
		return {
			key: 'width',
			value: `${ unit === 'px' ? round( amount, 1 ) : format( amount, 2 ) }${ unit }`,
			css: 'width',
			inner: false,
		};
	}
	const available = Math.max( 1, start.available );
	const base =
		current?.unit === '%'
			? current.amount
			: ( start.width / available ) * 100;
	let percent = Number(
		Math.min(
			100,
			Math.max( 5, base + ( ( sign * dx ) / available ) * 100 )
		).toFixed( 1 )
	);
	let siblings: ResizeResult[ 'siblings' ];
	if ( start.row ) {
		
		const fitted = fitRow( percent, start.row, start.edge );
		percent = fitted.value;
		siblings = start.row.ids
			.map( ( id, i ) => ( { id, i } ) )
			.filter(
				( { i } ) => fitted.widths[ i ] !== start.row!.widths[ i ]
			)
			.map( ( { id, i } ) => ( {
				id,
				value: `${ fitted.widths[ i ] }%`,
			} ) );
	}
	return {
		key: 'width',
		value: `${ format( percent ) }%`,
		css: 'width',
		inner: false,
		...( siblings?.length ? { siblings } : {} ),
	};
}








export function measure(
	el: HTMLElement,
	type: string,
	edge: ResizeEdge
): Omit< ResizeStart, 'current' > {
	const view = el.ownerDocument.defaultView;
	const box = el.getBoundingClientRect();
	const content = ( target: HTMLElement | null ) => {
		if ( ! target || ! view ) {
			return box.width;
		}
		const css = view.getComputedStyle( target );
		return (
			target.clientWidth -
			parseFloat( css.paddingLeft ) -
			parseFloat( css.paddingRight )
		);
	};
	if ( type === 'section' && isEmailMode() ) {
		const shape = emailBox( el );
		return {
			type,
			edge,
			width: shape.getBoundingClientRect().width,
			height: el.getBoundingClientRect().height,
			
			available: emailPaper( el )
				? EMAIL_MAX_WIDTH
				: content( el.parentElement ),
		};
	}
	if ( type === 'section' ) {
		const inner = el.querySelector< HTMLElement >(
			':scope > .zz-section__inner'
		);
		return {
			type,
			edge,
			width: inner?.getBoundingClientRect().width ?? box.width,
			height: box.height,
			available: content( el ),
		};
	}
	const px = ( target: Element ) =>
		parseFloat( view?.getComputedStyle( target ).fontSize ?? '' ) ||
		undefined;
	
	const photo =
		type === 'image' ? el.querySelector< HTMLElement >( 'img' ) : null;
	return {
		type,
		edge,
		width: box.width,
		height: photo?.getBoundingClientRect().height ?? box.height,
		available: content( el.parentElement ),
		unitPx: {
			em: px( el ),
			rem: px( el.ownerDocument.documentElement ),
			vw: view ? view.innerWidth / 100 : undefined,
		},
	};
}






export const HANDLE_MIN = 40;








export const fittingEdges = (
	edges: ResizeEdge[],
	width: number,
	height: number
): ResizeEdge[] =>
	edges.filter( ( edge ) =>
		edge === 'bottom' ? height >= HANDLE_MIN : width >= HANDLE_MIN
	);

 
export const canResizeWidth = ( el: HTMLElement ): boolean =>
	! el.parentElement?.classList.contains( 'zz-container--grid' ) &&
	! el.parentElement?.parentElement?.classList.contains( 'zz-section--grid' );

export interface ResizeSession {
	 
	value: string;
	edge: ResizeEdge;
}













export function dragResize(
	event: PointerEvent,
	el: HTMLElement,
	start: ResizeStart,
	scale: number,
	onChange: ( session: ResizeSession | null ) => void,
	onCommit: ( result: ResizeResult ) => Promise< unknown > | void
): void {
	
	
	
	const handle = event.target as HTMLElement;
	const email = start.type === 'section' && isEmailMode();
	const target = ( result: ResizeResult ) => {
		if ( email ) {
			return emailBox( el );
		}
		return result.inner
			? el.querySelector< HTMLElement >( ':scope > .zz-section__inner' )
			: el;
	};
	
	const paper = email && start.paper !== undefined ? emailPaper( el ) : null;
	const widen = ( result: ResizeResult | null ) => {
		if ( ! paper ) {
			return;
		}
		if ( ! result ) {
			paper.style.removeProperty( 'max-width' );
			return;
		}
		paper.style.setProperty(
			'max-width',
			`${ Math.max( start.paper ?? 0, parseFloat( result.value ) ) }px`
		);
	};
	let last: ResizeResult | null = null;
	const nodeEl = ( id: string ) =>
		el.ownerDocument.querySelector< HTMLElement >(
			`[data-zz-id="${ CSS.escape( id ) }"]`
		);
	
	const others = ( result: ResizeResult | null ) => {
		start.row?.ids.forEach( ( id, i ) => {
			if ( i !== start.row!.index ) {
				nodeEl( id )?.style.removeProperty( 'width' );
			}
		} );
		for ( const sibling of result?.siblings ?? [] ) {
			nodeEl( sibling.id )?.style.setProperty( 'width', sibling.value );
		}
	};
	const move = ( e: PointerEvent ) => {
		const result = resizeValue(
			start,
			( e.clientX - event.clientX ) / scale,
			( e.clientY - event.clientY ) / scale
		);
		target( result )?.style.setProperty( result.css, result.value );
		others( result );
		widen( result );
		last = result;
		onChange( { value: result.value, edge: start.edge } );
	};
	const finish = ( save: boolean ) => {
		handle.removeEventListener( 'pointermove', move );
		handle.removeEventListener( 'pointerup', up );
		handle.removeEventListener( 'pointercancel', cancel );
		if ( handle.hasPointerCapture?.( event.pointerId ) ) {
			handle.releasePointerCapture( event.pointerId );
		}
		onChange( null );
		const result = last;
		if ( ! result ) {
			return;
		}
		
		const clear = () => {
			target( result )?.style.removeProperty( result.css );
			others( null );
			widen( null );
		};
		if ( save ) {
			void Promise.resolve( onCommit( result ) ).finally( () =>
				setTimeout( clear, 400 )
			);
		} else {
			clear();
		}
	};
	const up = () => finish( true );
	const cancel = () => finish( false );
	try {
		handle.setPointerCapture( event.pointerId );
	} catch {
		
	}
	handle.addEventListener( 'pointermove', move );
	handle.addEventListener( 'pointerup', up );
	handle.addEventListener( 'pointercancel', cancel );
}
