












import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { Icon } from './Icon';
import { Table, type TableSort } from './Table';
import {
	BulkBar,
	pageCount,
	pageRows,
	Pager,
	RowBox,
	SelectAllBox,
	usePerPage,
	useSelection,
	type BulkAction,
	type Selection,
} from './TableTools';
import './motion.css';

 
export interface DataColumn< T > {
	key: string;
	 
	label: string;
	 
	hideLabel?: boolean;
	 
	header?: React.ReactNode;
	 
	block?: boolean;
	 
	value?: ( row: T ) => number | string;
	 
	render?: ( row: T ) => React.ReactNode;
	 
	format?: ( value: number, row: T ) => string;
	 
	numeric?: boolean;
	 
	sortable?: boolean;
	 
	bar?: boolean;
	 
	icon?: ( row: T ) => React.ReactNode;
	 
	actions?: boolean;
	 
	className?: string;
}

 
export type DataActions< T > = (
	chosen: T[],
	selection: Selection< string | number >
) => BulkAction[];

 
export interface ServerPaging {
	page: number;
	total: number;
	perPage: number;
	onPage: ( page: number ) => void;
	onPerPage: ( perPage: number ) => void;
	 
	sort?: TableSort;
	onSort?: ( sort: TableSort ) => void;
}

interface Props< T > {
	columns: DataColumn< T >[];
	rows: T[];
	rowKey: ( row: T ) => string | number;
	 
	label: string;
	 
	id?: string;
	 
	sortBy?: string;
	sortDesc?: boolean;
	 
	onRow?: ( row: T ) => void;
	rowLabel?: ( row: T ) => string;
	 
	perPage?: number | false;
	 
	select?: boolean;
	 
	selection?: Selection< string | number >;
	 
	actions?: DataActions< T >;
	 
	canSelect?: ( row: T ) => boolean;
	server?: ServerPaging;
	 
	loading?: boolean;
	compact?: boolean;
	className?: string;
	wrapClass?: string;
	rowClass?: ( row: T ) => string;
	 
	empty?: React.ReactNode;
	 
	footer?: React.ReactNode;
	 
	expanded?: ( row: T ) => React.ReactNode;
}







function csvValue< T >( column: DataColumn< T >, row: T ): string {
	const raw = column.value?.( row );
	if ( raw === undefined ) {
		return '';
	}
	return typeof raw === 'number' && column.format
		? column.format( raw, row )
		: String( raw );
}








export function downloadCsv< T >(
	name: string,
	columns: DataColumn< T >[],
	rows: T[]
): void {
	const usable = columns.filter( ( c ) => c.value );
	const cell = ( text: string ) =>
		/[";\n]/.test( text ) ? `"${ text.replace( /"/g, '""' ) }"` : text;
	const lines = [
		usable.map( ( c ) => cell( c.label ) ).join( ';' ),
		...rows.map( ( row ) =>
			usable.map( ( c ) => cell( csvValue( c, row ) ) ).join( ';' )
		),
	];
	const url = URL.createObjectURL(
		new Blob( [ '﻿', lines.join( '\n' ) ], {
			type: 'text/csv;charset=utf-8',
		} )
	);
	const link = document.createElement( 'a' );
	link.href = url;
	link.download = `${
		name
			.toLowerCase()
			.normalize( 'NFD' )
			.replace( /[̀-ͯ]/g, '' )
			.replace( /[^a-z0-9]+/g, '-' )
			.replace( /^-|-$/g, '' ) || 'tabella'
	}.csv`;
	document.body.append( link );
	link.click();
	link.remove();
	window.setTimeout( () => URL.revokeObjectURL( url ), 1000 );
}

export function DataTable< T >( {
	columns,
	rows,
	rowKey,
	label,
	id,
	sortBy,
	sortDesc,
	onRow,
	rowLabel,
	perPage: startPerPage = 25,
	select = true,
	selection: outerSelection,
	actions,
	canSelect,
	server,
	loading = false,
	compact,
	className,
	wrapClass,
	rowClass,
	empty,
	footer,
	expanded,
}: Props< T > ) {
	const first = columns.find( ( c ) => c.value && c.sortable !== false );
	
	const startColumn =
		sortBy === undefined
			? first
			: columns.find( ( c ) => c.key === sortBy );
	const [ ownSort, setOwnSort ] = useState< TableSort >( {
		column: sortBy ?? first?.key ?? '',
		desc: sortDesc ?? !! startColumn?.numeric,
	} );
	useEffect( () => {
		if ( sortBy ) {
			setOwnSort( {
				column: sortBy,
				desc:
					sortDesc ??
					!! columns.find( ( c ) => c.key === sortBy )?.numeric,
			} );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ sortBy, sortDesc ] );
	const sort = server?.sort ?? ownSort;
	const setSort = server?.onSort ?? setOwnSort;

	const [ storedPerPage, setStoredPerPage ] = usePerPage(
		id ?? `table:${ label }`
	);
	const [ ownPage, setOwnPage ] = useState( 1 );
	
	const box = useRef< HTMLDivElement >( null );
	const paged = startPerPage !== false;
	const perPage = server?.perPage ?? ( paged ? storedPerPage : 0 );

	const sorted = useMemo( () => {
		if ( server ) {
			return rows;
		}
		const column = columns.find( ( c ) => c.key === sort.column );
		if ( ! column?.value ) {
			return rows;
		}
		const valueOf = column.value;
		return [ ...rows ].sort( ( a, b ) => {
			const x = valueOf( a );
			const y = valueOf( b );
			const order =
				typeof x === 'number' && typeof y === 'number'
					? x - y
					: String( x ).localeCompare( String( y ), undefined, {
							numeric: true,
						} );
			return sort.desc ? -order : order;
		} );
	}, [ rows, columns, sort, server ] );

	const total = server?.total ?? sorted.length;
	const page =
		server?.page ?? Math.min( ownPage, pageCount( total, perPage ) );
	const shown = server ? sorted : pageRows( sorted, page, perPage );
	
	useEffect( () => setOwnPage( 1 ), [ rows.length ] );

	const innerSelection = useSelection< string | number >( [
		server ? '' : rows.length,
		label,
	] );
	const selection = outerSelection ?? innerSelection;
	const selectable = shown.filter(
		( row ) => ! canSelect || canSelect( row )
	);
	const pageKeys = selectable.map( rowKey );
	const chosen = sorted.filter(
		( row ) =>
			( ! canSelect || canSelect( row ) ) &&
			( selection.all || selection.has( rowKey( row ) ) )
	);
	const barActions: BulkAction[] = actions
		? actions( chosen, selection )
		: [
				{
					key: 'csv',
					label: __( 'Download CSV', 'blubiq' ),
					icon: 'download',
					onClick: () => downloadCsv( label, columns, chosen ),
				},
			];

	const maxOf = useMemo( () => {
		const out: Record< string, number > = {};
		for ( const c of columns ) {
			if ( c.bar && c.value ) {
				const valueOf = c.value;
				out[ c.key ] = Math.max(
					1,
					...rows.map( ( r ) => Number( valueOf( r ) ) || 0 )
				);
			}
		}
		return out;
	}, [ columns, rows ] );

	if ( ! rows.length && ! server?.total ) {
		return empty ? (
			<div className="zz-datatable__empty">{ empty }</div>
		) : null;
	}

	const cellText = ( c: DataColumn< T >, row: T ): React.ReactNode => {
		if ( c.render ) {
			return c.render( row );
		}
		return csvValue( c, row );
	};

	return (
		<div
			ref={ box }
			className={ `zz-datatable${ loading ? ' is-loading' : '' }${
				className ? ` ${ className }-wrap` : ''
			}` }
		>
			<Table
				label={ label }
				compact={ compact }
				className={ className }
				wrapClass={ wrapClass }
			>
				<thead>
					<tr>
						{ select && (
							<th className="is-check">
								<SelectAllBox
									keys={ pageKeys }
									selection={ selection }
								/>
							</th>
						) }
						{ columns.map( ( c ) => {
							const classes = [
								c.numeric ? 'is-number' : '',
								c.actions ? 'is-actions' : '',
								c.className ?? '',
							]
								.filter( Boolean )
								.join( ' ' );
							const sortable =
								c.sortable ?? ( !! c.value && ! c.actions );
							if ( ! sortable ) {
								return (
									<th
										key={ c.key }
										scope="col"
										className={ classes || undefined }
									>
										{ c.hideLabel && (
											<span className="screen-reader-text">
												{ c.label }
											</span>
										) }
										{ ! c.hideLabel &&
											( c.header ?? c.label ) }
									</th>
								);
							}
							const active = sort.column === c.key;
							let ariaSort: 'ascending' | 'descending' | 'none' =
								'none';
							if ( active ) {
								ariaSort = sort.desc
									? 'descending'
									: 'ascending';
							}
							return (
								<th
									key={ c.key }
									scope="col"
									aria-sort={ ariaSort }
									className={ classes || undefined }
								>
									<button
										type="button"
										className={ `zz-table__sort${
											active ? ' is-active' : ''
										}` }
										onClick={ () => {
											setSort( {
												column: c.key,
												desc: active
													? ! sort.desc
													: !! c.numeric,
											} );
											setOwnPage( 1 );
										} }
									>
										{ c.header ?? c.label }
										<Icon
											name={
												active && ! sort.desc
													? 'arrow-up'
													: 'arrow-down'
											}
											size={ 12 }
										/>
									</button>
								</th>
							);
						} ) }
					</tr>
				</thead>
				<tbody>
					{ shown.map( ( row, index ) => {
						const key = rowKey( row );
						const name = rowLabel
							? rowLabel( row )
							: csvValue( columns[ 0 ], row ) || String( key );
						const detail = expanded?.( row );
						return (
							<Fragment key={ key }>
								<tr
									className={ `zz-fade${
										rowClass ? ` ${ rowClass( row ) }` : ''
									}${
										select &&
										( selection.all ||
											selection.has( key ) )
											? ' is-selected'
											: ''
									}` }
									style={
										{
											'--zz-i': Math.min( index, 15 ),
										} as React.CSSProperties
									}
								>
									{ select && (
										<td className="is-check">
											{ ( ! canSelect ||
												canSelect( row ) ) && (
												<RowBox
													id={ key }
													label={ name }
													selection={ selection }
												/>
											) }
										</td>
									) }
									{ columns.map( ( c, i ) => {
										const classes = [
											c.numeric ? 'is-number' : '',
											c.actions ? 'is-actions' : '',
											c.className ?? '',
										]
											.filter( Boolean )
											.join( ' ' );
										const raw = c.value?.( row );
										const content = cellText( c, row );
										if ( ! i ) {
											return (
												<th
													key={ c.key }
													scope="row"
													className={
														classes || undefined
													}
												>
													{ onRow ? (
														<button
															type="button"
															className={ `zz-table__name${
																c.block
																	? ' is-block'
																	: ''
															}` }
															onClick={ () =>
																onRow( row )
															}
															aria-label={
																rowLabel
																	? rowLabel(
																			row
																		)
																	: undefined
															}
														>
															{ c.icon?.( row ) }
															{ content }
														</button>
													) : (
														<span
															className={ `zz-table__name${
																c.block
																	? ' is-block'
																	: ''
															}` }
														>
															{ c.icon?.( row ) }
															{ content }
														</span>
													) }
												</th>
											);
										}
										return (
											<td
												key={ c.key }
												className={
													classes || undefined
												}
												data-label={ c.label }
											>
												{ c.bar &&
													typeof raw === 'number' && (
														<span
															className="zz-table__bar zz-grow-x"
															style={ {
																width: `${
																	( raw /
																		( maxOf[
																			c
																				.key
																		] ??
																			1 ) ) *
																	100
																}%`,
															} }
															aria-hidden="true"
														/>
													) }
												{ c.bar ? (
													<span className="zz-table__value">
														{ content }
													</span>
												) : (
													content
												) }
											</td>
										);
									} ) }
								</tr>
								{ detail && (
									<tr className="zz-datatable__detail">
										<td
											colSpan={
												columns.length +
												( select ? 1 : 0 )
											}
										>
											{ detail }
										</td>
									</tr>
								) }
							</Fragment>
						);
					} ) }
				</tbody>
				{ footer && <tfoot>{ footer }</tfoot> }
			</Table>
			{ paged && total > Math.min( 25, perPage || 25 ) && (
				<Pager
					page={ page }
					total={ total }
					perPage={ perPage }
					disabled={ loading }
					onPage={ ( next ) =>
						server ? server.onPage( next ) : setOwnPage( next )
					}
					onPerPage={ ( next ) => {
						if ( server ) {
							server.onPerPage( next );
						} else {
							setStoredPerPage( next );
							setOwnPage( 1 );
						}
					} }
				/>
			) }
			{ select && (
				<BulkBar
					selection={ selection }
					onPage={ pageKeys.length }
					total={
						server
							? server.total
							: sorted.filter(
									( row ) => ! canSelect || canSelect( row )
								).length
					}
					actions={ barActions }
					anchor={ box }
				/>
			) }
		</div>
	);
}






export const chosenText = ( count: number ): string =>
	sprintf(
		/* translators: %d: Selected rows. */
		_n( '%d line', '%d lines', count, 'blubiq' ),
		count
	);
