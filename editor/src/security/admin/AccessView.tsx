




import { useCallback, useEffect, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Choice, SearchField } from '../../ui/controls';
import { DateField } from '../../ui/DateTimeField';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { DataTable } from '../../ui/DataTable';
import { usePerPage, useSelection } from '../../ui/TableTools';
import { Card, Pill } from '../../pixels/admin/ui';
import { ask } from '../../cache/admin/common';
import { download, errorText, securityApi } from './api';
import { dateTime, eventFilters, eventInfo, number, timeLeft } from './format';
import { ActionButton, logColumns } from './parts';
import { ProSlot } from '../../proSlots';
import { SecurityLock } from './SecurityLock';
import type {
	ListItem,
	ListsState,
	LogFilters,
	LogRow,
	Notify,
	SecurityAdminConfig,
} from './types';
import { LoadingPill, Skeleton } from '../../ui/Loader';

 
const DURATIONS = (): { value: string; label: string }[] => [
	{ value: '1', label: __( '1 hour', 'blubiq' ) },
	{ value: '24', label: __( '24 hours', 'blubiq' ) },
	{ value: '168', label: __( '7 days', 'blubiq' ) },
	{ value: '720', label: __( '30 days', 'blubiq' ) },
	{ value: '0', label: __( 'Until I remove it', 'blubiq' ) },
];

export function AccessView( {
	lists,
	config,
	onLists,
	notify,
}: {
	lists: ListsState;
	config: SecurityAdminConfig;
	onLists: ( lists: ListsState ) => void;
	notify: Notify;
} ) {
	
	useEffect( () => {
		let live = true;
		securityApi
			.lists()
			.then( ( next ) => live && onLists( next ) )
			.catch( () => undefined );
		return () => {
			live = false;
		};
	}, [ onLists ] );

	





	const act = async (
		action: () => Promise< ListsState >,
		done: string
	): Promise< boolean > => {
		try {
			onLists( await action() );
			notify( done );
			return true;
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'That could not be done: try again.', 'blubiq' )
				),
				'error'
			);
			return false;
		}
	};

	return (
		<div className="zz-px-view zz-sec-access">
			<LockoutsCard lists={ lists } act={ act } />
			<div className="zz-px-grid zz-sec-grid">
				<AllowCard lists={ lists } config={ config } act={ act } />
				<BlockCard lists={ lists } act={ act } />
			</div>
			{   }
			<ProSlot
				name="security.sessions"
				config={ config }
				notify={ notify }
				fallback={
					<Card title={ __( 'Active sessions', 'blubiq' ) }>
						<SecurityLock
							title={ __( 'Active sessions', 'blubiq' ) }
							text={ __(
								'Who is logged in to the site right now, from which device and IP, and ending one session or all of them.',
								'blubiq'
							) }
						/>
					</Card>
				}
			/>
			<LogCard config={ config } notify={ notify } />
		</div>
	);
}

type Act = (
	action: () => Promise< ListsState >,
	done: string
) => Promise< boolean >;








function LockoutsCard( { lists, act }: { lists: ListsState; act: Act } ) {
	return (
		<Card
			title={ __( 'Active blocks', 'blubiq' ) }
			status={ lists.lockouts.length ? 'error' : 'ok' }
			sub={ __(
				'IPs and accounts stopped for failed attempts. Unblocking also resets the attempt count; “Always allow” adds the IP to those that are never blocked.',
				'blubiq'
			) }
		>
			{ lists.lockouts.length ? (
				<DataTable
					label={ __( 'Active blocks', 'blubiq' ) }
					id="security-lockouts"
					className="zz-sec-table"
					rows={ lists.lockouts }
					rowKey={ ( lock ) => lock.id }
					
					sortBy="order"
					actions={ ( chosen ) => [
						{
							key: 'unlock',
							label: __( 'Unlock', 'blubiq' ),
							icon: 'unlock',
							onClick: () =>
								void act(
									async () => {
										let next = lists;
										for ( const lock of chosen ) {
											next = await securityApi.unlock(
												lock.id
											);
										}
										return next;
									},
									__( 'Unblocked.', 'blubiq' )
								),
						},
					] }
					columns={ [
						{
							key: 'who',
							label: __( 'Who', 'blubiq' ),
							value: ( lock ) => lock.label,
							render: ( lock ) => (
								<>
									<Pill
										tone={
											lock.kind === 'user'
												? 'warn'
												: 'error'
										}
									>
										{ lock.kind === 'ip' &&
											__( 'IP', 'blubiq' ) }
										{ lock.kind === 'site' &&
											__( 'IP · site', 'blubiq' ) }
										{ lock.kind === 'user' &&
											__( 'Account', 'blubiq' ) }
									</Pill>{ ' ' }
									<code>{ lock.label }</code>
								</>
							),
						},
						{
							key: 'why',
							label: __( 'Why', 'blubiq' ),
							value: ( lock ) => lock.reason,
							render: ( lock ) => (
								<>
									{ lock.reason === 'unknown_user' &&
										__(
											'Username that doesn’t exist',
											'blubiq'
										) }
									{ lock.reason === 'firewall' &&
										__(
											'Requests blocked by the firewall',
											'blubiq'
										) }
									{ lock.reason === 'scanner' &&
										__(
											'Looks for pages that don’t exist (scanner)',
											'blubiq'
										) }
									{ ! [
										'unknown_user',
										'firewall',
										'scanner',
									].includes( lock.reason ) &&
										__( 'Too many attempts', 'blubiq' ) }
									{ lock.strikes > 1 && (
										<span className="zz-px-muted">
											{ ' · ' }
											{ sprintf(
												/* translators: %d: Blocks in the last 24 hours. */
												__(
													'Block no. %d in 24 hours',
													'blubiq'
												),
												lock.strikes
											) }
										</span>
									) }
								</>
							),
						},
						{
							key: 'until',
							label: __( 'Ends in', 'blubiq' ),
							value: ( lock ) => lock.until,
							format: ( value ) => timeLeft( value ),
							render: ( lock ) => timeLeft( lock.until ),
						},
						{
							key: 'hits',
							label: __( 'Attempts during the block', 'blubiq' ),
							numeric: true,
							value: ( lock ) => lock.hits,
							format: ( value ) => number( value ),
							render: ( lock ) => number( lock.hits ),
						},
						{
							key: 'actions',
							label: __( 'Actions', 'blubiq' ),
							hideLabel: true,
							actions: true,
							render: ( lock ) => (
								<>
									<ActionButton
										icon="unlock"
										onClick={ () =>
											act(
												() =>
													securityApi.unlock(
														lock.id
													),
												__( 'Unblocked.', 'blubiq' )
											)
										}
									>
										{ __( 'Unlock', 'blubiq' ) }
									</ActionButton>
									{ lock.kind !== 'user' && (
										<ActionButton
											variant="tertiary"
											onClick={ async () => {
												const ok = await act(
													() =>
														securityApi.allow(
															lock.label,
															__(
																'Unblocked from the Security page',
																'blubiq'
															)
														),
													__(
														'IP among the allowed ones.',
														'blubiq'
													)
												);
												if ( ok ) {
													await act(
														() =>
															securityApi.unlock(
																lock.id
															),
														__(
															'Unblocked and added to the allowed IPs.',
															'blubiq'
														)
													);
												}
											} }
										>
											{ __( 'Always allow', 'blubiq' ) }
										</ActionButton>
									) }
								</>
							),
						},
					] }
				/>
			) : (
				<p className="zz-px-muted">
					{ __( 'No active blocks.', 'blubiq' ) }
				</p>
			) }
		</Card>
	);
}









function ListRow( {
	item,
	mine,
	onRemove,
}: {
	item: ListItem;
	mine: string;
	onRemove: () => Promise< unknown >;
} ) {
	return (
		<li>
			<div>
				<code>{ item.value }</code>
				{ item.value === mine && (
					<Pill tone="ok">{ __( 'Your IP', 'blubiq' ) }</Pill>
				) }
				{ item.scope && (
					<Pill tone={ item.scope === 'site' ? 'error' : 'warn' }>
						{ item.scope === 'site'
							? __( 'Whole site', 'blubiq' )
							: __( 'Login only', 'blubiq' ) }
					</Pill>
				) }
				{ item.note && (
					<span className="zz-px-muted">{ item.note }</span>
				) }
			</div>
			<div className="zz-px-list__meta">
				{ item.until !== undefined && (
					<span className="zz-px-muted">
						{ item.until
							? sprintf(
									/* translators: %s: Time remaining. */
									__( 'Expires in %s', 'blubiq' ),
									timeLeft( item.until )
								)
							: __( 'No expiration', 'blubiq' ) }
					</span>
				) }
				<ActionButton
					variant="tertiary"
					danger
					icon="trash"
					label={ sprintf(
						/* translators: %s: IP or network. */
						__( 'Remove %s', 'blubiq' ),
						item.value
					) }
					onClick={ onRemove }
				>
					{ __( 'Remove', 'blubiq' ) }
				</ActionButton>
			</div>
		</li>
	);
}









function AllowCard( {
	lists,
	config,
	act,
}: {
	lists: ListsState;
	config: SecurityAdminConfig;
	act: Act;
} ) {
	const [ value, setValue ] = useState( '' );
	const [ note, setNote ] = useState( '' );
	const mine = lists.ip;
	const hasMine = lists.allow.some( ( item ) => item.value === mine );
	return (
		<Card
			title={ __( 'Allowed IPs', 'blubiq' ) }
			status={ lists.allow.length ? 'ok' : 'off' }
			sub={ __(
				'Never blocked, neither for failed attempts nor by the blocked list. Add your office’s fixed IPs or your own, so you don’t lock yourself out.',
				'blubiq'
			) }
		>
			<div className="zz-sec-add">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'IP or network (CIDR)', 'blubiq' ) }
					placeholder="203.0.113.7"
					value={ value }
					onChange={ setValue }
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Note', 'blubiq' ) }
					value={ note }
					onChange={ setNote }
				/>
				<div className="zz-px-actions">
					<ActionButton
						variant="primary"
						icon="plus"
						disabled={ ! value.trim() }
						onClick={ async () => {
							if (
								await act(
									() =>
										securityApi.allow( value.trim(), note ),
									__( 'IP allowed.', 'blubiq' )
								)
							) {
								setValue( '' );
								setNote( '' );
							}
						} }
					>
						{ __( 'Add', 'blubiq' ) }
					</ActionButton>
					{ mine && ! hasMine && (
						<ActionButton
							icon="map-pin"
							onClick={ () =>
								act(
									() =>
										securityApi.allow(
											mine,
											sprintf(
												/* translators: %s: User name. */
												__( 'IP of %s', 'blubiq' ),
												config.user.login
											)
										),
									__(
										'Your IP is among the allowed ones.',
										'blubiq'
									)
								)
							}
						>
							{ sprintf(
								/* translators: %s: Viewer's IP. */
								__( 'Add my IP (%s)', 'blubiq' ),
								mine
							) }
						</ActionButton>
					) }
				</div>
			</div>
			{ lists.allow.length ? (
				<ul className="zz-px-list zz-sec-list">
					{ lists.allow.map( ( item ) => (
						<ListRow
							key={ item.value }
							item={ item }
							mine={ mine }
							onRemove={ () =>
								act(
									() => securityApi.disallow( item.value ),
									__(
										'Removed from the allowed IPs.',
										'blubiq'
									)
								)
							}
						/>
					) ) }
				</ul>
			) : (
				<p className="zz-px-muted">
					{ __( 'No allowed IPs.', 'blubiq' ) }
				</p>
			) }
		</Card>
	);
}








function BlockCard( { lists, act }: { lists: ListsState; act: Act } ) {
	const [ value, setValue ] = useState( '' );
	const [ note, setNote ] = useState( '' );
	const [ hours, setHours ] = useState( '24' );
	const [ scope, setScope ] = useState( 'site' );
	return (
		<Card
			title={ __( 'Blocked IPs', 'blubiq' ) }
			status={ lists.block.length ? 'error' : 'off' }
			sub={ __(
				'An IP or network you want out: from the whole site (403 page) or only from login. Pages already in the cache may still get through: to stop them earlier you need a server rule (Protections tab).',
				'blubiq'
			) }
		>
			<div className="zz-sec-add">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'IP or network (CIDR)', 'blubiq' ) }
					placeholder="198.51.100.0/24"
					value={ value }
					onChange={ setValue }
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Note', 'blubiq' ) }
					value={ note }
					onChange={ setNote }
				/>
				<Select
					label={ __( 'For how long', 'blubiq' ) }
					value={ hours }
					options={ DURATIONS() }
					onChange={ setHours }
				/>
				<Choice
					label={ __( 'Where', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ scope }
					options={ [
						{
							value: 'site',
							label: __( 'Whole site', 'blubiq' ),
						},
						{
							value: 'login',
							label: __( 'Login only', 'blubiq' ),
						},
					] }
					onChange={ setScope }
				/>
				<div className="zz-px-actions">
					<ActionButton
						variant="primary"
						icon="lock"
						disabled={ ! value.trim() }
						onClick={ async () => {
							if (
								await act(
									() =>
										securityApi.block(
											value.trim(),
											note,
											Number( hours ),
											scope
										),
									__( 'IP blocked.', 'blubiq' )
								)
							) {
								setValue( '' );
								setNote( '' );
							}
						} }
					>
						{ __( 'Lock', 'blubiq' ) }
					</ActionButton>
				</div>
			</div>
			{ lists.block.length ? (
				<ul className="zz-px-list zz-sec-list">
					{ lists.block.map( ( item ) => (
						<ListRow
							key={ item.value }
							item={ item }
							mine={ lists.ip }
							onRemove={ () =>
								act(
									() => securityApi.unblock( item.value ),
									__(
										'Removed from the blocked IPs.',
										'blubiq'
									)
								)
							}
						/>
					) ) }
				</ul>
			) : (
				<p className="zz-px-muted">
					{ __( 'No IPs blocked by hand.', 'blubiq' ) }
				</p>
			) }
		</Card>
	);
}

const EMPTY_FILTERS: LogFilters = { event: '', q: '', from: '', to: '' };










function LogCard( {
	config,
	notify,
}: {
	config: SecurityAdminConfig;
	notify: Notify;
} ) {
	const [ filters, setFilters ] = useState< LogFilters >( EMPTY_FILTERS );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ rows, setRows ] = useState< LogRow[] >( [] );
	const [ total, setTotal ] = useState( 0 );
	const [ loading, setLoading ] = useState( true );
	const [ failed, setFailed ] = useState( '' );
	const [ perPage, setPerPage ] = usePerPage( 'security-log' );
	const selection = useSelection< string | number >( filters );

	const load = useCallback( async () => {
		setLoading( true );
		setFailed( '' );
		try {
			const result = await securityApi.log( filters, page, perPage );
			setRows( result.rows );
			setTotal( result.total );
		} catch ( error ) {
			setFailed(
				errorText( error, __( 'The log did not load.', 'blubiq' ) )
			);
		} finally {
			setLoading( false );
		}
	}, [ filters, page, perPage ] );

	useEffect( () => {
		void load();
	}, [ load ] );

	const chosen = () =>
		selection.all ? [] : ( selection.keys as number[] );

	const exportChosen = async () => {
		try {
			const file = await securityApi.csv( filters, chosen() );
			download( file.filename, file.csv );
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'The CSV could not be created.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const deleteChosen = async () => {
		const count = selection.all ? total : selection.keys.length;
		const ok = await ask(
			sprintf(
				/* translators: %d: Rows. */
				_n(
					'Delete %d row from the log?',
					'Delete %d rows from the log?',
					count,
					'blubiq'
				),
				count
			),
			{
				confirmLabel: _x( 'Delete', 'verb, erase data', 'blubiq' ),
				tone: 'danger',
			}
		);
		if ( ! ok ) {
			return;
		}
		try {
			const result = await securityApi.deleteLog(
				filters,
				chosen(),
				selection.all
			);
			selection.clear();
			notify(
				sprintf(
					/* translators: %d: Deleted rows. */
					_n(
						'%d row deleted.',
						'%d rows deleted.',
						result.deleted,
						'blubiq'
					),
					result.deleted
				)
			);
			void load();
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'The rows were not deleted.', 'blubiq' )
				),
				'error'
			);
		}
	};

	
	useEffect( () => {
		const timer = window.setTimeout( () => {
			if ( search !== filters.q ) {
				setPage( 1 );
				setFilters( { ...filters, q: search } );
			}
		}, 400 );
		return () => window.clearTimeout( timer );
	}, [ search, filters ] );

	const change = ( next: Partial< LogFilters > ) => {
		setPage( 1 );
		setFilters( { ...filters, ...next } );
	};

	const exportCsv = async () => {
		try {
			const file = await securityApi.csv( filters );
			download( file.filename, file.csv );
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'The CSV could not be created.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const filtered =
		filters.event !== '' ||
		filters.q !== '' ||
		filters.from !== '' ||
		filters.to !== '';

	return (
		<Card
			title={ __( 'Log', 'blubiq' ) }
			sub={ sprintf(
				/* translators: %s: Number of rows. */
				_n( '%s row', '%s rows', total, 'blubiq' ),
				number( total )
			) }
			actions={
				<>
					<ActionButton
						variant="tertiary"
						icon="refresh"
						onClick={ load }
					>
						{ __( 'Refresh', 'blubiq' ) }
					</ActionButton>
					<ActionButton
						icon="download"
						disabled={ ! total }
						onClick={ exportCsv }
					>
						{ __( 'Export to CSV', 'blubiq' ) }
					</ActionButton>
				</>
			}
		>
			<div className="zz-sec-filters">
				<Select
					label={ __( 'Event', 'blubiq' ) }
					value={ filters.event }
					options={ eventFilters() }
					onChange={ ( event ) => change( { event } ) }
				/>
				<SearchField
					className="zz-search--inline"
					label={ __( 'IP or username', 'blubiq' ) }
					placeholder={ __( 'IP or username…', 'blubiq' ) }
					value={ search }
					onChange={ setSearch }
				/>
				{   }
				<DateField
					label={ _x( 'From', 'date start, masculine', 'blubiq' ) }
					value={ filters.from }
					max={ filters.to || undefined }
					onChange={ ( from ) => change( { from: from ?? '' } ) }
				/>
				<DateField
					label={ __( 'To', 'blubiq' ) }
					value={ filters.to }
					min={ filters.from || undefined }
					onChange={ ( to ) => change( { to: to ?? '' } ) }
				/>
				{ filtered && (
					<Button
						variant="tertiary"
						onClick={ () => {
							setSearch( '' );
							setPage( 1 );
							setFilters( EMPTY_FILTERS );
						} }
					>
						{ __( 'Clear filters', 'blubiq' ) }
					</Button>
				) }
			</div>
			{ failed && <p className="zz-px-error">{ failed }</p> }
			<div className="zz-sec-log" aria-busy={ loading || undefined }>
				{ loading && rows.length > 0 && (
					<LoadingPill label={ __( 'Loading the log…', 'blubiq' ) } />
				) }
				{ loading && ! rows.length && (
					<Skeleton
						shape="table"
						count={ 6 }
						label={ __( 'Loading the log…', 'blubiq' ) }
					/>
				) }
				{ ! loading && ! rows.length && ! failed && (
					<p className="zz-px-muted zz-sec-empty">
						<Icon name="shield" size={ 18 } />
						{ filtered
							? __( 'No rows match these filters.', 'blubiq' )
							: __(
									'The log is empty: logins, failed attempts and blocks will show up here.',
									'blubiq'
								) }
					</p>
				) }
				{ rows.length > 0 && (
					<DataTable
						label={ __( 'Log', 'blubiq' ) }
						className="zz-sec-table"
						columns={ logColumns( config.timezone ) }
						rows={ rows }
						rowKey={ ( row ) => row.id }
						selection={ selection }
						loading={ loading }
						rowLabel={ ( row ) =>
							`${ eventInfo( row.event ).label } ${ dateTime(
								row.time,
								config.timezone
							) }`
						}
						
						server={ {
							page,
							total,
							perPage,
							onPage: setPage,
							onPerPage: ( next ) => {
								setPage( 1 );
								setPerPage( next );
							},
						} }
						actions={ () => [
							{
								key: 'csv',
								label: __( 'Export to CSV', 'blubiq' ),
								icon: 'download',
								onClick: () => void exportChosen(),
							},
							{
								key: 'delete',
								label: _x(
									'Delete',
									'verb, erase data',
									'blubiq'
								),
								icon: 'trash',
								danger: true,
								onClick: () => void deleteChosen(),
							},
						] }
					/>
				) }
			</div>
		</Card>
	);
}
