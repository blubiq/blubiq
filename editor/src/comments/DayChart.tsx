









import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { Icon } from '../ui/Icon';
import { SliderMark, useSlider } from '../ui/motion';
import { DataTable, type DataColumn } from '../ui/DataTable';
import {
	columns,
	countScale,
	dayTotal,
	SERIES,
	topRounded,
	values,
	type Series,
} from './chart';
import type { Day } from './types';

const HEIGHT = 260;
const MARGIN = { top: 14, right: 8, bottom: 30, left: 44 };

export function seriesLabel( series: Series ): string {
	return {
		ham: __( 'Passed', 'blubiq' ),
		hold: __( 'In moderation', 'blubiq' ),
		blocked: __( 'Spam stopped', 'blubiq' ),
	}[ series ];
}

 
const ORDER: Series[] = [ ...SERIES ].reverse();

export function DayChart( { days, locale }: { days: Day[]; locale: string } ) {
	const [ mode, setMode ] = useState< 'chart' | 'table' >( 'chart' );
	const [ active, setActive ] = useState< number | null >( null );
	const [ width, setWidth ] = useState( 720 );
	const box = useRef< HTMLDivElement >( null );
	const titleId = useId();
	const [ switchRef, switchBox ] = useSlider< HTMLDivElement >( [ mode ] );

	useLayoutEffect( () => {
		const el = box.current;
		if ( ! el ) {
			return;
		}
		const measure = () => setWidth( Math.max( 280, el.clientWidth ) );
		measure();
		if ( typeof ResizeObserver === 'undefined' ) {
			return;
		}
		const observer = new ResizeObserver( measure );
		observer.observe( el );
		return () => observer.disconnect();
	}, [] );

	const number = ( value: number ) =>
		new Intl.NumberFormat( locale ).format( value );
	
	const date = ( iso: string, long = false ) => {
		const text = new Intl.DateTimeFormat(
			locale,
			long
				? { weekday: 'long', day: 'numeric', month: 'long' }
				: { day: 'numeric', month: 'short' }
		).format( new Date( `${ iso }T12:00:00` ) );
		return long ? text.charAt( 0 ).toUpperCase() + text.slice( 1 ) : text;
	};

	const plotW = width - MARGIN.left - MARGIN.right;
	const plotH = HEIGHT - MARGIN.top - MARGIN.bottom;
	const scale = useMemo(
		() => countScale( Math.max( 0, ...days.map( dayTotal ) ) ),
		[ days ]
	);
	const bars = useMemo(
		() => columns( days, plotW, plotH, 2, scale.max ).columns,
		[ days, plotW, plotH, scale.max ]
	);
	const totals = useMemo( () => {
		const sum: Record< Series, number > = { ham: 0, hold: 0, blocked: 0 };
		days.forEach( ( day ) => {
			const v = values( day );
			SERIES.forEach( ( series ) => ( sum[ series ] += v[ series ] ) );
		} );
		return sum;
	}, [ days ] );
	const count = days.length;
	const band = count ? plotW / count : plotW;
	const y = ( value: number ) =>
		MARGIN.top + plotH - ( value / scale.max ) * plotH;
	const every = Math.max(
		1,
		Math.ceil( count / Math.max( 1, Math.floor( plotW / 72 ) ) )
	);
	
	const tableColumns: DataColumn< Day >[] = [
		{
			key: 'day',
			label: __( 'Day', 'blubiq' ),
			value: ( day ) => day.date,
			render: ( day ) => date( day.date, true ),
		},
		...ORDER.map( ( series ) => ( {
			key: series,
			label: seriesLabel( series ),
			numeric: true,
			className: `zz-cm-col is-${ series }`,
			value: ( day: Day ) => values( day )[ series ],
			format: ( value: number ) => number( value ),
			render: ( day: Day ) => number( values( day )[ series ] ),
		} ) ),
		{
			key: 'total',
			label: __( 'Total', 'blubiq' ),
			numeric: true,
			value: ( day ) => dayTotal( day ),
			format: ( value ) => number( value ),
			render: ( day ) => <strong>{ number( dayTotal( day ) ) }</strong>,
		},
	];
	const current = active !== null ? bars[ active ] : null;
	const currentDay = active !== null ? days[ active ] : null;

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

	const move = ( event: React.PointerEvent< SVGRectElement > ) => {
		const rect = event.currentTarget.getBoundingClientRect();
		const x = ( ( event.clientX - rect.left ) / rect.width ) * plotW;
		setActive(
			Math.max( 0, Math.min( count - 1, Math.floor( x / band ) ) )
		);
	};

	const modes: [ 'chart' | 'table', string, string ][] = [
		[ 'chart', __( 'Chart', 'blubiq' ), 'chart' ],
		[ 'table', __( 'Table', 'blubiq' ), 'table' ],
	];

	return (
		<figure className="zz-cm-chart" aria-labelledby={ titleId }>
			<figcaption className="zz-cm-chart__head">
				<div className="zz-cm-chart__title">
					<h2 id={ titleId }>{ __( 'Last 30 days', 'blubiq' ) }</h2>
					<ul className="zz-cm-legend">
						{ ORDER.map( ( series ) => (
							<li key={ series }>
								<span
									className={ `zz-cm-legend__swatch is-${ series }` }
									aria-hidden="true"
								/>
								{ seriesLabel( series ) }
								<strong>{ number( totals[ series ] ) }</strong>
							</li>
						) ) }
					</ul>
				</div>
				<div
					ref={ switchRef }
					className="zz-cm-chart__switch"
					role="group"
					aria-label={ __( 'Show as', 'blubiq' ) }
				>
					<SliderMark box={ switchBox } />
					{ modes.map( ( [ key, label, icon ] ) => (
						<button
							key={ key }
							type="button"
							aria-pressed={ mode === key }
							data-active={ mode === key ? 'true' : undefined }
							onClick={ () => {
								setActive( null );
								setMode( key );
							} }
						>
							<Icon name={ icon } size={ 15 } />
							{ label }
						</button>
					) ) }
				</div>
			</figcaption>
			<div
				ref={ box }
				className="zz-cm-chart__body"
				style={ { minHeight: HEIGHT } }
			>
				{ mode === 'table' ? (
					<div
						className="zz-cm-chart__table zz-view-in"
						style={ { maxHeight: HEIGHT } }
					>
						<DataTable
							compact
							perPage={ false }
							label={ __( 'Comments per day', 'blubiq' ) }
							columns={ tableColumns }
							rows={ days }
							rowKey={ ( day ) => day.date }
							sortBy="day"
							sortDesc
							rowClass={ ( day ) =>
								dayTotal( day ) ? '' : 'is-empty'
							}
							footer={
								<tr>
									<td className="is-check" />
									<th scope="row">
										{ __( '30 days', 'blubiq' ) }
									</th>
									{ ORDER.map( ( series ) => (
										<td
											key={ series }
											className="is-number"
										>
											{ number( totals[ series ] ) }
										</td>
									) ) }
									<td className="is-number">
										{ number(
											totals.ham +
												totals.hold +
												totals.blocked
										) }
									</td>
								</tr>
							}
						/>
					</div>
				) : (
					
					
					// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
					<div
						className={ `zz-cm-chart__plot zz-view-in${
							active !== null ? ' has-active' : ''
						}` }
						tabIndex={ 0 }
						role="group"
						aria-label={ __(
							'Comments per day: use the arrows to read the numbers, or open the table.',
							'blubiq'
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
							{ scale.ticks.map( ( tick ) => (
								<g key={ tick }>
									<line
										className="zz-cm-chart__grid"
										x1={ MARGIN.left }
										x2={ width - MARGIN.right }
										y1={ y( tick ) }
										y2={ y( tick ) }
									/>
									<text
										className="zz-cm-chart__tick"
										x={ MARGIN.left - 8 }
										y={ y( tick ) }
										dy="0.32em"
										textAnchor="end"
									>
										{ number( tick ) }
									</text>
								</g>
							) ) }
							{ current && (
								<rect
									className="zz-cm-chart__band"
									x={ MARGIN.left + band * ( active ?? 0 ) }
									y={ MARGIN.top }
									width={ band }
									height={ plotH }
									rx={ 6 }
								/>
							) }
							<g
								transform={ `translate(${ MARGIN.left } ${ MARGIN.top })` }
							>
								{ bars.map( ( bar, index ) => (
									<g
										key={ bar.date }
										className={ `zz-cm-chart__col${
											active === index ? ' is-active' : ''
										}` }
										style={ {
											animationDelay: `${ index * 14 }ms`,
										} }
									>
										{ bar.segments.map( ( segment ) =>
											segment.top ? (
												<path
													key={ segment.series }
													className={ `zz-cm-chart__bar is-${ segment.series }` }
													d={ topRounded(
														bar.x,
														segment.y,
														bar.width,
														segment.height
													) }
												/>
											) : (
												<rect
													key={ segment.series }
													className={ `zz-cm-chart__bar is-${ segment.series }` }
													x={ bar.x }
													y={ segment.y }
													width={ bar.width }
													height={ segment.height }
												/>
											)
										) }
									</g>
								) ) }
							</g>
							{ bars.map( ( bar, index ) =>
								index % every === 0 ||
								
								( index === count - 1 &&
									( count - 1 ) % every > every / 2 ) ? (
									<text
										key={ bar.date }
										className="zz-cm-chart__tick"
										x={
											MARGIN.left + bar.x + bar.width / 2
										}
										y={ HEIGHT - 8 }
										textAnchor="middle"
									>
										{ date( bar.date ) }
									</text>
								) : null
							) }
							<rect
								className="zz-cm-chart__hit"
								x={ MARGIN.left }
								y={ MARGIN.top }
								width={ plotW }
								height={ plotH }
								onPointerMove={ move }
								onPointerLeave={ () => setActive( null ) }
							/>
						</svg>
						{ current && currentDay && (
							<div
								className="zz-cm-chart__tooltip"
								style={ {
									left: Math.min(
										Math.max(
											MARGIN.left +
												current.x +
												current.width / 2,
											110
										),
										width - 110
									),
									top: Math.max(
										y( current.total ) - 10,
										10
									),
								} }
							>
								<strong>
									{ date( currentDay.date, true ) }
								</strong>
								{ ORDER.map( ( series ) => (
									<span key={ series }>
										<i
											className={ `zz-cm-legend__swatch is-${ series }` }
											aria-hidden="true"
										/>
										{ seriesLabel( series ) }
										<b>
											{ number(
												values( currentDay )[ series ]
											) }
										</b>
									</span>
								) ) }
								<span className="zz-cm-chart__tooltip-total">
									{ __( 'Total', 'blubiq' ) }
									<b>{ number( current.total ) }</b>
								</span>
							</div>
						) }
						<span className="screen-reader-text" aria-live="polite">
							{ current && currentDay
								? sprintf(
										/* translators: 1: Day, 2: Spam stopped, 3: In moderation, 4: Passed. */
										__(
											'%1$s: %2$s spam blocked, %3$s in moderation, %4$s let through.',
											'blubiq'
										),
										date( currentDay.date, true ),
										number( values( currentDay ).blocked ),
										number( values( currentDay ).hold ),
										number( values( currentDay ).ham )
									)
								: '' }
						</span>
					</div>
				) }
			</div>
		</figure>
	);
}
