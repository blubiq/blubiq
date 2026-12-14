









import { useLayoutEffect, useRef, useState, useId } from 'react';
import { __, sprintf } from '../i18n';
import { Icon } from '../ui/Icon';
import { useTween } from '../ui/motion';
import {
	columnPath,
	columnWidth,
	labelEvery,
	nearestIndex,
	niceScale,
	useColumns,
} from './chart';
import { DataTable } from '../ui/DataTable';

export interface TrendPoint {
	key: string;
	value: number;
	 
	previous?: number;
	 
	previousKey?: string;
}

const MARGIN = { top: 16, right: 16, bottom: 30, left: 56 };

export function TrendChart( {
	points,
	title,
	pointLabel,
	format,
	formatTick,
	compareLabel,
	height = 260,
}: {
	points: TrendPoint[];
	title: string;
	 
	pointLabel: ( key: string, long?: boolean ) => string;
	format: ( value: number ) => string;
	formatTick: ( value: number ) => string;
	 
	compareLabel?: string;
	height?: number;
} ) {
	const count = points.length;
	const columns = useColumns( count );
	
	return (
		<Chart
			key={ `${ count }-${ columns }` }
			points={ points }
			title={ title }
			pointLabel={ pointLabel }
			format={ format }
			formatTick={ formatTick }
			compareLabel={ compareLabel }
			height={ height }
			columns={ columns }
		/>
	);
}

function Chart( {
	points,
	title,
	pointLabel,
	format,
	formatTick,
	compareLabel,
	height,
	columns,
}: {
	points: TrendPoint[];
	title: string;
	pointLabel: ( key: string, long?: boolean ) => string;
	format: ( value: number ) => string;
	formatTick: ( value: number ) => string;
	compareLabel?: string;
	height: number;
	columns: boolean;
} ) {
	const box = useRef< HTMLDivElement >( null );
	const [ width, setWidth ] = useState( 720 );
	const [ active, setActive ] = useState< number | null >( null );
	const [ table, setTable ] = useState( false );
	const titleId = useId();
	const compare =
		!! compareLabel && points.some( ( p ) => p.previous !== undefined );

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

	const values = useTween(
		points.map( ( p ) => p.value ),
		700,
		columns
	);
	const previous = useTween(
		points.map( ( p ) => p.previous ?? 0 ),
		700,
		false
	);

	const count = points.length;
	const plotW = width - MARGIN.left - MARGIN.right;
	const plotH = height - MARGIN.top - MARGIN.bottom;
	const { max, ticks } = niceScale(
		Math.max(
			0,
			...points.map( ( p ) =>
				Math.max( p.value, compare ? ( p.previous ?? 0 ) : 0 )
			)
		)
	);
	const band = count ? plotW / count : plotW;
	const y = ( value: number ) => MARGIN.top + plotH - ( value / max ) * plotH;
	const cx = ( i: number ) => MARGIN.left + band * ( i + 0.5 );
	const bottom = MARGIN.top + plotH;
	const every = labelEvery( count, Math.floor( plotW / 72 ) );
	const current = active !== null ? points[ active ] : null;

	const lineOf = ( list: number[] ) =>
		list
			.map( ( v, i ) => `${ i ? 'L' : 'M' }${ cx( i ) },${ y( v ) }` )
			.join( '' );
	const line = lineOf( values );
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
				{ compare && (
					<span className="zz-stats-chart__legend">
						<span>
							<i className="is-current" aria-hidden="true" />
							{ __( 'This period', 'blubiq' ) }
						</span>
						<span>
							<i className="is-previous" aria-hidden="true" />
							{ compareLabel }
						</span>
					</span>
				) }
				<button
					type="button"
					className="zz-stats-chart__toggle"
					aria-pressed={ table }
					onClick={ () => setTable( ! table ) }
				>
					<Icon name={ table ? 'chart' : 'table' } size={ 16 } />
					{ table
						? __( 'Chart', 'blubiq' )
						: __( 'Table', 'blubiq' ) }
				</button>
			</figcaption>
			{ table ? (
				<DataTable< ( typeof points )[ number ] >
					label={ title }
					wrapClass="zz-stats-chart__table zz-view-in"
					rows={ points }
					rowKey={ ( p ) => p.key }
					perPage={ false }
					compact
					sortBy="period"
					sortDesc={ false }
					columns={ [
						{
							key: 'period',
							label: __( 'Period', 'blubiq' ),
							value: ( p ) => p.key,
							render: ( p ) => pointLabel( p.key, true ),
						},
						{
							key: 'value',
							label: title,
							numeric: true,
							value: ( p ) => p.value,
							format: ( value ) => format( value ),
						},
						...( compare
							? [
									{
										key: 'previous',
										label: compareLabel,
										numeric: true,
										value: (
											p: ( typeof points )[ number ]
										) => p.previous ?? 0,
										format: ( value: number ) =>
											format( value ),
									},
								]
							: [] ),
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
						height={ height }
						viewBox={ `0 0 ${ width } ${ height }` }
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
									y={ height - 8 }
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
						{ columns ? (
							points.map( ( p, i ) => {
								const w = columnWidth( band );
								return (
									<path
										key={ p.key }
										className={ `zz-stats-chart__column${
											i === active ? ' is-active' : ''
										}` }
										d={ columnPath(
											cx( i ) - w / 2,
											y( values[ i ] ?? 0 ),
											w,
											bottom
										) }
									/>
								);
							} )
						) : (
							<>
								<path
									className="zz-stats-chart__area zz-reveal-x"
									d={ area }
								/>
								<path
									className="zz-stats-chart__line zz-draw"
									d={ line }
									pathLength={ 1 }
								/>
							</>
						) }
						{ compare && (
							<path
								className="zz-stats-chart__previous zz-fade"
								d={ lineOf( previous ) }
							/>
						) }
						{ current && ! columns && (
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
									Math.max( cx( active! ), 90 ),
									width - 90
								),
								top: Math.max( y( current.value ) - 12, 0 ),
							} }
						>
							<strong>{ format( current.value ) }</strong>
							<span>{ pointLabel( current.key, true ) }</span>
							{ compare && (
								<span className="zz-stats-chart__tooltip-prev">
									{ format( current.previous ?? 0 ) }
									{ current.previousKey
										? ` · ${ pointLabel(
												current.previousKey,
												true
											) }`
										: '' }
								</span>
							) }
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
