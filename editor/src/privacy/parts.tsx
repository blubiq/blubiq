




import { useId, useState } from 'react';
import { __ } from '../i18n';
import { InfoToggle } from '../ui/InfoTip';
import { donutArcs } from './chart';
import { statusLabel, type Delta } from './format';
import { PIcon } from './icons';
import type { Status } from './types';
















export function ToggleControl( {
	label,
	help,
	checked,
	onChange,
	disabled = false,
	extra,
}: {
	label: string;
	help?: string;
	checked: boolean;
	onChange: ( checked: boolean ) => void;
	disabled?: boolean;
	__nextHasNoMarginBottom?: boolean;
	 
	extra?: React.ReactNode;
} ) {
	return (
		<InfoToggle
			label={ label }
			info={ help }
			checked={ checked }
			onChange={ onChange }
			disabled={ disabled }
			extra={ extra }
		/>
	);
}

export interface ShareRow {
	key: string;
	label: string;
	sub?: string;
	value: number;
	 
	text: string;
}

 
export function ShareList( {
	rows,
	max,
	empty,
}: {
	rows: ShareRow[];
	 
	max?: number;
	empty?: string;
} ) {
	const top = max ?? Math.max( 1, ...rows.map( ( row ) => row.value ) );
	if ( ! rows.length ) {
		return (
			<p className="zz-stats-list__empty">
				{ empty ?? __( 'No data in the period.', 'blubiq' ) }
			</p>
		);
	}
	return (
		<ul className="zz-stats-list">
			{ rows.map( ( row, index ) => (
				<li key={ row.key }>
					<div className="zz-stats-list__row">
						<span
							className="zz-stats-list__bar"
							style={
								{
									width: `${ Math.min(
										100,
										( row.value / ( top || 1 ) ) * 100
									) }%`,
									'--zz-pv-i': index,
								} as React.CSSProperties
							}
							aria-hidden="true"
						/>
						<span className="zz-stats-list__label">
							<span className="zz-stats-list__name">
								{ row.label }
							</span>
							{ row.sub && (
								<span className="zz-stats-list__sub">
									{ row.sub }
								</span>
							) }
						</span>
						<span className="zz-stats-list__value">
							{ row.text }
						</span>
					</div>
				</li>
			) ) }
		</ul>
	);
}

export interface Slice {
	key: string;
	label: string;
	value: number;
	text: string;
	 
	tone: string;
}

 
export function Donut( {
	slices,
	title,
	center,
}: {
	slices: Slice[];
	title: string;
	center: string;
} ) {
	const id = useId();
	const arcs = donutArcs(
		slices.map( ( slice ) => slice.value ),
		80,
		54
	);
	const [ active, setActive ] = useState< string | null >( null );
	return (
		<figure className="zz-pv-donut" aria-labelledby={ id }>
			<figcaption id={ id } className="zz-stats-chart__title">
				{ title }
			</figcaption>
			<div className="zz-pv-donut__body">
				<svg
					viewBox="-90 -90 180 180"
					className="zz-pv-donut__svg"
					aria-hidden="true"
					focusable="false"
				>
					<circle className="zz-pv-donut__track" r={ 67 } />
					<g
						key={ slices.map( ( s ) => s.value ).join( ',' ) }
						className="zz-pv-donut__slices"
					>
						{ arcs.map( ( d, index ) =>
							d ? (
								<path
									key={ slices[ index ].key }
									d={ d }
									className={ `zz-pv-slice ${ slices[ index ].tone }${
										active === slices[ index ].key
											? ' is-active'
											: ''
									}` }
								/>
							) : null
						) }
					</g>
					<text
						className="zz-pv-donut__value"
						y="4"
						textAnchor="middle"
					>
						{ center }
					</text>
				</svg>
				<ul className="zz-pv-donut__legend">
					{ slices.map( ( slice ) => (
						<li
							key={ slice.key }
							onPointerEnter={ () => setActive( slice.key ) }
							onPointerLeave={ () => setActive( null ) }
						>
							<span
								className={ `zz-pv-donut__dot ${ slice.tone }` }
								aria-hidden="true"
							/>
							<span className="zz-pv-donut__label">
								{ slice.label }
							</span>
							<strong>{ slice.text }</strong>
						</li>
					) ) }
				</ul>
			</div>
		</figure>
	);
}

 
export function StatusBadge( { status }: { status: Status } ) {
	const icon = {
		error: 'alert',
		warning: 'alert',
		info: 'info',
		ok: 'circle-check',
	}[ status ];
	return (
		<span className={ `zz-pv-badge is-${ status }` }>
			<PIcon name={ icon } size={ 14 } />
			{ statusLabel( status ) }
		</span>
	);
}

 
export function Tile( {
	label,
	value,
	change,
	good,
	active,
	onClick,
	index,
}: {
	label: string;
	 
	value: React.ReactNode;
	change: Delta | null;
	 
	good: boolean | null;
	active: boolean;
	onClick: () => void;
	 
	index?: number;
} ) {
	let tone = '';
	if ( good !== null ) {
		tone = good ? ' is-good' : ' is-bad';
	}
	return (
		<button
			type="button"
			className={ `zz-stats-tile${
				index === undefined ? '' : ' zz-rise'
			}${ active ? ' is-active' : '' }` }
			style={
				index === undefined
					? undefined
					: ( { '--zz-i': index } as React.CSSProperties )
			}
			aria-pressed={ active }
			onClick={ onClick }
		>
			<span className="zz-stats-tile__label">{ label }</span>
			<span className="zz-stats-tile__value">{ value }</span>
			{ change && (
				<span className={ `zz-stats-tile__delta${ tone }` }>
					{ change.direction !== 'flat' && (
						<PIcon
							name={
								change.direction === 'up'
									? 'arrow-up'
									: 'arrow-down'
							}
							size={ 14 }
						/>
					) }
					{ change.text }
					<span className="screen-reader-text">
						{ __( 'compared to the previous period', 'blubiq' ) }
					</span>
				</span>
			) }
		</button>
	);
}

 
export function LegalHtml( { html }: { html: string } ) {
	return (
		<div
			className="zz-pv-legal"
			
			dangerouslySetInnerHTML={ { __html: html } }
		/>
	);
}
