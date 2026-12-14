







import { useLayoutEffect, useRef, useState, useId } from 'react';
import { __, sprintf } from '../i18n';
import { PIcon } from './icons';
import { DataTable } from '../ui/DataTable';
import {
	columnPath,
	columnWidth,
	labelEvery,
	nearestIndex,
	niceScale,
	rateScale,
	useColumns,
} from './chart';

export interface TrendPoint {
	key: string;
	value: number;
}

const HEIGHT = 260;
const MARGIN = { top: 16, right: 16, bottom: 30, left: 56 };

export function TrendChart( {
	points,
	title,
	pointLabel,
	format,
	formatTick,
	rate = false,
}: {
	points: TrendPoint[];
	title: string;
	 
	pointLabel: ( key: string, long?: boolean ) => string;
	format: ( value: number ) => string;
	formatTick: ( value: number ) => string;
	 
	rate?: boolean;
} ) {
	const box = useRef< HTMLDivElement >( null );
	const [ width, setWidth ] = useState( 720 );
	const [ active, setActive ] = useState< number | null >( null );
	const [ table, setTable ] = useState( false );
	const titleId = useId();

	useLayoutEffect( () => {
		const el = box.current;
		if ( ! el ) {
			return;
		}
		const measure = () => setWidth( Math.max( 280, el.clientWidth ) );
		measure();
		const observer = new ResizeObserver( measure );
		observer.observe( el );
		return () => observer.disconnect();
	}, [ table ] );

	const count = points.length;
	const plotW = width - MARGIN.left - MARGIN.right;
	const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
	const { max, ticks } = rate
		? rateScale()
		: niceScale( Math.max( 0, ...points.map( ( p ) => p.value ) ) );
	const band = count ? plotW / count : plotW;
	const y = ( value: number ) => MARGIN.top + plotH - ( value / max ) * plotH;
	const cx = ( i: number ) => MARGIN.left + band * ( i + 0.5 );
	const bottom = MARGIN.top + plotH;
	const columns = useColumns( count );
	const every = labelEvery( count, Math.floor( plotW / 72 ) );
	const current = active !== null ? points[ active ] : null;
	
	const dataKey = `${ title }|${ points.map( ( p ) => p.value ).join( ',' ) }`;

	const line = points
		.map( ( p, i ) => `${ i ? 'L' : 'M' }${ cx( i ) },${ y( p.value ) }` )
		.join( '' );
	const area = count
		? `${ line }L${ cx( count - 1 ) },${ bottom }L${ cx( 0 ) },${ bottom }Z`
		: '';

	const move = ( event: React.PointerEvent< SVGRectElement > ) => {
		const rect = event.currentTarget.getBoundingClientRect();
		setActive(
			nearestIndex(
				( ( event.clientX - rect.left ) / rect.width ) * plotW,
				band,
				count
			)
		);
	};

	const keyDown = ( event: React.KeyboardEvent ) => {
		if ( ! count ) {
			return;
		}
		const now = active ?? count - 1;
		const next = {
			ArrowLeft: Math.max( 0, now - 1 ),
			ArrowRight: Math.min( count - 1, now + 1 ),
			Home: 0,
			End: count - 1,
		}[ event.key ];
		if ( next !== undefined ) {
			event.preventDefault();
			setActive( next );
		}
	};

	return (
		<figure className="zz-stats-chart" aria-labelledby={ titleId }>
			<figcaption className="zz-stats-chart__head">
				<span id={ titleId } className="zz-stats-chart__title">
					{ title }
				</span>
				<button
					type="button"
					className="zz-stats-chart__toggle"
					aria-pressed={ table }
					onClick={ () => setTable( ! table ) }
				>
					<PIcon name={ table ? 'chart' : 'table' } size={ 16 } />
					{ table
						? __( 'Chart', 'blubiq' )
						: __( 'Table', 'blubiq' ) }
				</button>
			</figcaption>
			{ table ? (
				<DataTable
					compact
					perPage={ false }
					label={ title }
					wrapClass="zz-stats-chart__table zz-view-in"
					rows={ points }
					rowKey={ ( p ) => p.key }
					sortBy="period"
					columns={ [
						{
							key: 'period',
							label: __( 'Period', 'blubiq' ),
							
							value: ( p ) => points.indexOf( p ),
							format: ( value ) =>
								pointLabel( points[ value ].key, true ),
							render: ( p ) => pointLabel( p.key, true ),
						},
						{
							key: 'value',
							label: title,
							numeric: true,
							value: ( p ) => p.value,
							format: ( value ) => format( value ),
							render: ( p ) => format( p.value ),
						},
					] }
				/>
			) : (
				
				
				// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
				<div
					ref={ box }
					className="zz-stats-chart__plot"
					tabIndex={ 0 }
					role="group"
					aria-label={ sprintf(
						/* translators: %s: Chart metric. */
						__(
							'%s: use the arrow keys to read the values, or open the table.',
							'blubiq'
						),
						title
					) }
					onKeyDown={ keyDown }
					onFocus={ () => setActive( active ?? count - 1 ) }
					onBlur={ () => setActive( null ) }
				>
					<svg
						width={ width }
						height={ HEIGHT }
						viewBox={ `0 0 ${ width } ${ HEIGHT }` }
						aria-hidden="true"
						focusable="false"
					>
						{ ticks.map( ( tick ) => (
							<g key={ tick }>
								<line
									className="zz-stats-chart__grid"
									x1={ MARGIN.left }
									x2={ width - MARGIN.right }
									y1={ y( tick ) }
									y2={ y( tick ) }
								/>
								<text
									className="zz-stats-chart__tick"
									x={ MARGIN.left - 8 }
									y={ y( tick ) }
									dy="0.32em"
									textAnchor="end"
								>
									{ formatTick( tick ) }
								</text>
							</g>
						) ) }
						{ points.map( ( p, i ) =>
							i % every === 0 ? (
								<text
									key={ p.key }
									className="zz-stats-chart__tick"
									x={ cx( i ) }
									y={ HEIGHT - 8 }
									textAnchor="middle"
								>
									{ pointLabel( p.key ) }
								</text>
							) : null
						) }
						{ current && (
							<line
								className="zz-stats-chart__cross"
								x1={ cx( active! ) }
								x2={ cx( active! ) }
								y1={ MARGIN.top }
								y2={ bottom }
							/>
						) }
						<g key={ dataKey } className="zz-pv-chart__series">
							{ columns ? (
								points.map( ( p, i ) => {
									const w = columnWidth( band );
									return (
										<path
											key={ p.key }
											className={ `zz-stats-chart__column${
												i === active ? ' is-active' : ''
											}` }
											style={
												{
													'--zz-pv-i': Math.min(
														i,
														30
													),
												} as React.CSSProperties
											}
											d={ columnPath(
												cx( i ) - w / 2,
												y( p.value ),
												w,
												bottom
											) }
										/>
									);
								} )
							) : (
								<>
									<path
										className="zz-stats-chart__area"
										d={ area }
									/>
									<path
										className="zz-stats-chart__line"
										d={ line }
										pathLength={ 1 }
									/>
								</>
							) }
						</g>
						{ ! columns && current && (
							<circle
								className="zz-stats-chart__dot"
								cx={ cx( active! ) }
								cy={ y( current.value ) }
								r={ 4 }
							/>
						) }
						<rect
							className="zz-stats-chart__hit"
							x={ MARGIN.left }
							y={ MARGIN.top }
							width={ plotW }
							height={ plotH }
							onPointerMove={ move }
							onPointerLeave={ () => setActive( null ) }
						/>
					</svg>
					{ current && (
						<div
							className="zz-stats-chart__tooltip"
							style={ {
								left: Math.min(
									Math.max( cx( active! ), 80 ),
									width - 80
								),
								top: Math.max( y( current.value ) - 12, 0 ),
							} }
						>
							<strong>{ format( current.value ) }</strong>
							<span>{ pointLabel( current.key, true ) }</span>
						</div>
					) }
					<span className="screen-reader-text" aria-live="polite">
						{ current
							? `${ pointLabel( current.key, true ) }: ${ format(
									current.value
								) }`
							: '' }
					</span>
				</div>
			) }
		</figure>
	);
}
