



import { useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { DataTable, type DataColumn } from '../../ui/DataTable';
import { Pill } from '../../pixels/admin/ui';
import { CountUp } from '../../ui/motion';
import { Tooltip } from '../../ui/Tooltip';
import {
	dateTime,
	dayLabel,
	describe,
	eventInfo,
	number,
	viaLabel,
} from './format';
import type { LogRow } from './types';













export function ActionButton( {
	onClick,
	variant = 'secondary',
	icon,
	disabled = false,
	danger = false,
	label,
	children,
}: {
	onClick: () => Promise< unknown > | void;
	variant?: 'primary' | 'secondary' | 'tertiary' | 'link';
	icon?: string;
	disabled?: boolean;
	danger?: boolean;
	label?: string;
	children: React.ReactNode;
} ) {
	const [ busy, setBusy ] = useState( false );
	const run = async () => {
		if ( busy ) {
			return;
		}
		setBusy( true );
		try {
			await onClick();
		} finally {
			setBusy( false );
		}
	};
	return (
		<Button
			variant={ variant }
			isBusy={ busy }
			isDestructive={ danger }
			disabled={ disabled || busy }
			aria-busy={ busy || undefined }
			aria-label={ label }
			className="zz-sec-btn"
			onClick={ () => void run() }
		>
			{ ! busy && icon && <Icon name={ icon } size={ 16 } /> }
			{ children }
		</Button>
	);
}











export function Kpi( {
	label,
	value,
	note,
	tone = 'off',
	icon,
}: {
	label: string;
	value: number;
	note?: string;
	tone?: 'ok' | 'warn' | 'error' | 'off';
	icon: string;
} ) {
	return (
		<div className={ `zz-sec-kpi${ value > 0 ? ` is-${ tone }` : '' }` }>
			<span className="zz-sec-kpi__label">
				<Icon name={ icon } size={ 16 } />
				{ label }
			</span>
			<strong className="zz-sec-kpi__value">
				<CountUp
					value={ value }
					format={ ( shown ) => number( Math.round( shown ) ) }
				/>
			</strong>
			{ note && <span className="zz-sec-kpi__note">{ note }</span> }
		</div>
	);
}









export function DaysChart( {
	points,
	unit,
}: {
	points: { day: string; value: number }[];
	unit: ( value: number ) => string;
} ) {
	const [ table, setTable ] = useState( false );
	const max = Math.max( 1, ...points.map( ( point ) => point.value ) );
	const every = Math.ceil( points.length / 6 );
	return (
		<div className="zz-sec-chart-wrap">
			<div className="zz-sec-chart__tools">
				<Button
					variant="tertiary"
					size="small"
					aria-pressed={ table }
					onClick={ () => setTable( ! table ) }
				>
					<Icon name={ table ? 'chart' : 'table' } size={ 14 } />
					{ table
						? __( 'Chart', 'blubiq' )
						: __( 'Table', 'blubiq' ) }
				</Button>
			</div>
			{ table ? (
				<DataTable
					compact
					perPage={ false }
					label={ __( 'Total per day', 'blubiq' ) }
					wrapClass="zz-sec-chart__table"
					rows={ points }
					rowKey={ ( point ) => point.day }
					sortBy="day"
					sortDesc
					columns={ [
						{
							key: 'day',
							label: __( 'Day', 'blubiq' ),
							value: ( point ) => point.day,
							render: ( point ) => dayLabel( point.day, true ),
						},
						{
							key: 'total',
							label: __( 'Total', 'blubiq' ),
							numeric: true,
							value: ( point ) => point.value,
							format: ( value ) => number( value ),
							render: ( point ) => number( point.value ),
						},
					] }
				/>
			) : (
				<div
					className="zz-sec-chart"
					role="list"
					style={
						{
							'--zz-sec-cols': points.length,
						} as React.CSSProperties
					}
				>
					{ points.map( ( point, index ) => {
						const text = sprintf(
							/* translators: 1: Day, 2: How many (e.g. "3 attempts"). */
							__( '%1$s: %2$s', 'blubiq' ),
							dayLabel( point.day, true ),
							unit( point.value )
						);
						return (
							<div
								key={ point.day }
								className="zz-sec-chart__col"
								role="listitem"
							>
								<Tooltip text={ text } contents>
									<span
										className="zz-sec-chart__hit"
										tabIndex={ 0 }
										aria-label={ text }
									>
										<span
											className="zz-sec-chart__bar"
											style={ {
												height: point.value
													? `${ Math.max(
															3,
															( point.value /
																max ) *
																100
														) }%`
													: '0',
											} }
										/>
									</span>
								</Tooltip>
								<small aria-hidden="true">
									{ index % every === 0 ||
									index === points.length - 1
										? dayLabel( point.day )
										: '' }
								</small>
							</div>
						);
					} ) }
				</div>
			) }
		</div>
	);
}







export function Country( { code }: { code: string } ) {
	if ( ! /^[A-Z]{2}$/.test( code ) ) {
		return null;
	}
	const flag = String.fromCodePoint(
		...[ ...code ].map( ( c ) => 0x1f1e6 + c.charCodeAt( 0 ) - 65 )
	);
	return (
		<span className="zz-sec-country" title={ code }>
			<span aria-hidden="true">{ flag }</span> { code }
		</span>
	);
}







export const logColumns = ( timezone: string ): DataColumn< LogRow >[] => [
	{
		key: 'time',
		label: __( 'When', 'blubiq' ),
		className: 'zz-sec-nowrap',
		sortable: false,
		value: ( row ) => dateTime( row.time, timezone ),
	},
	{
		key: 'event',
		label: __( 'Event', 'blubiq' ),
		sortable: false,
		value: ( row ) => eventInfo( row.event ).label,
		render: ( row ) => {
			const info = eventInfo( row.event );
			return <Pill tone={ info.tone }>{ info.label }</Pill>;
		},
	},
	{
		key: 'user',
		label: __( 'User', 'blubiq' ),
		sortable: false,
		value: ( row ) => row.username || '—',
	},
	{
		key: 'ip',
		label: __( 'IP', 'blubiq' ),
		className: 'zz-sec-nowrap',
		sortable: false,
		value: ( row ) => row.ip || '—',
		render: ( row ) => (
			<>
				{ row.ip ? <code>{ row.ip }</code> : '—' }{ ' ' }
				<Country code={ row.country } />
			</>
		),
	},
	{
		key: 'agent',
		label: __( 'Device', 'blubiq' ),
		sortable: false,
		value: ( row ) => row.agent || '—',
	},
	{
		key: 'via',
		label: __( 'From where', 'blubiq' ),
		sortable: false,
		value: ( row ) => ( row.via ? viaLabel( row.via ) : '—' ),
	},
	{
		key: 'details',
		label: __( 'Details', 'blubiq' ),
		sortable: false,
		value: ( row ) => describe( row ),
	},
];
