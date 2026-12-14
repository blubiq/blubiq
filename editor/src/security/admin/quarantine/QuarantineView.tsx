






import { useCallback, useEffect, useState } from 'react';
import { __, sprintf, _x } from '../../../i18n';
import { Icon } from '../../../ui/Icon';
import { Skeleton } from '../../../ui/Loader';
import { DataTable } from '../../../ui/DataTable';
import { bytes } from '../../../cache/admin/common';
import { Card, Pill } from '../../../pixels/admin/ui';
import { ApiError } from '../../../api/types';
import { errorText } from '../api';
import { dateTime } from '../format';
import { ActionButton } from '../parts';
import type { Notify, SecurityAdminConfig } from '../types';
import {
	quarantineApi,
	reasonLabel,
	sourceLabel,
	type QuarantineItem,
} from './api';
import { confirmDelete, confirmOverwrite, confirmRestore } from './confirm';
import './quarantine.css';
import { ProSlot } from '../../../proSlots';
import { SecurityLock } from '../SecurityLock';

 
const FAILED = (): string => __( 'It wasn’t possible.', 'blubiq' );

export function QuarantineView( {
	config,
	notify,
}: {
	config: SecurityAdminConfig;
	notify: Notify;
} ) {
	const [ items, setItems ] = useState< QuarantineItem[] | null >( null );
	const [ error, setError ] = useState( '' );

	const load = useCallback( async () => {
		setError( '' );
		try {
			setItems( ( await quarantineApi.list() ).items );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'I can’t read the quarantine.', 'blubiq' )
				)
			);
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load ] );

	const restore = async ( item: QuarantineItem ) => {
		if ( ! ( await confirmRestore( item.path ) ) ) {
			return;
		}
		const run = async ( overwrite: boolean ) => {
			setItems(
				( await quarantineApi.restore( item.id, overwrite ) ).items
			);
			notify( __( 'File put back.', 'blubiq' ) );
		};
		try {
			await run( false );
		} catch ( failure ) {
			
			if (
				failure instanceof ApiError &&
				failure.data?.exists === true
			) {
				if ( ! ( await confirmOverwrite( item.path ) ) ) {
					return;
				}
				try {
					await run( true );
				} catch ( second ) {
					notify( errorText( second, FAILED() ), 'error' );
				}
				return;
			}
			notify( errorText( failure, FAILED() ), 'error' );
		}
	};

	const remove = async ( item: QuarantineItem ) => {
		if ( ! ( await confirmDelete( item.path ) ) ) {
			return;
		}
		try {
			setItems( ( await quarantineApi.remove( item.id ) ).items );
			notify( __( 'File deleted forever.', 'blubiq' ) );
		} catch ( failure ) {
			notify( errorText( failure, FAILED() ), 'error' );
		}
	};

	return (
		<div className="zz-px-view zz-sec-quarantine">
			{   }
			<ProSlot
				name="security.quarantineAdd"
				onItems={ setItems }
				notify={ notify }
				fallback={
					<Card title={ __( 'Quarantine a file', 'blubiq' ) }>
						<SecurityLock
							title={ _x(
								'Quarantine',
								'noun, security view title',
								'blubiq'
							) }
							text={ __(
								'The file isn’t deleted: it goes to a folder closed to the web, where the server doesn’t run it. You can always put files already in quarantine below back in place or delete them.',
								'blubiq'
							) }
						/>
					</Card>
				}
			/>

			<Card
				title={ __( 'Quarantined files', 'blubiq' ) }
				status={ items?.length ? 'error' : 'ok' }
			>
				{ error && (
					<div className="zz-sec-empty" role="alert">
						<Icon name="triangle-alert" size={ 20 } />
						<p>{ error }</p>
						<ActionButton onClick={ load }>
							{ __( 'Try again', 'blubiq' ) }
						</ActionButton>
					</div>
				) }
				{ ! error && ! items && (
					<Skeleton
						shape="panel"
						count={ 3 }
						label={ __( 'Loading the quarantine…', 'blubiq' ) }
					/>
				) }
				{ ! error && items && ! items.length && (
					<div className="zz-sec-empty zz-sec-quarantine__empty">
						<Icon name="lock" size={ 20 } />
						<p>
							{ __(
								'No files in quarantine. It is used to set aside a suspicious file without deleting it: it is moved to a folder closed to the web and you can put it back at any time. When the Scan finds suspicious files, next to each one there is “Quarantine”.',
								'blubiq'
							) }
						</p>
					</div>
				) }
				{ ! error && items && items.length > 0 && (
					<DataTable
						label={ __( 'Quarantined files', 'blubiq' ) }
						id="security-quarantine"
						className="zz-sec-table"
						rows={ items }
						rowKey={ ( item ) => item.id }
						sortBy="time"
						sortDesc
						rowLabel={ ( item ) => item.path }
						actions={ ( chosen, selection ) => [
							{
								key: 'restore',
								label: __( 'Reset', 'blubiq' ),
								icon: 'undo',
								onClick: () =>
									void ( async () => {
										for ( const item of chosen ) {
											if ( ! item.missing ) {
												await restore( item );
											}
										}
										selection.clear();
									} )(),
							},
							{
								key: 'remove',
								label: __( 'Delete forever', 'blubiq' ),
								icon: 'trash',
								danger: true,
								onClick: () =>
									void ( async () => {
										for ( const item of chosen ) {
											await remove( item );
										}
										selection.clear();
									} )(),
							},
						] }
						columns={ [
							{
								key: 'path',
								label: __( 'Files', 'blubiq' ),
								value: ( item ) => item.path,
								render: ( item ) => (
									<>
										<code className="zz-sec-quarantine__path">
											{ item.path }
										</code>
										{ item.missing && (
											<>
												{ ' ' }
												<Pill tone="warn">
													{ __(
														'Missing file',
														'blubiq'
													) }
												</Pill>
											</>
										) }
									</>
								),
							},
							{
								key: 'reason',
								label: __( 'Reason', 'blubiq' ),
								value: ( item ) =>
									`${ reasonLabel( item.reason ) } · ${ sourceLabel(
										item.source
									) }`,
								render: ( item ) => (
									<>
										{ reasonLabel( item.reason ) }
										<span className="zz-px-muted">
											{ ' · ' }
											{ sourceLabel( item.source ) }
										</span>
									</>
								),
							},
							{
								key: 'time',
								label: __( 'Set aside', 'blubiq' ),
								value: ( item ) => item.time,
								format: ( value ) =>
									dateTime( value, config.timezone ),
								render: ( item ) => (
									<>
										{ dateTime(
											item.time,
											config.timezone
										) }
										{ item.user && (
											<span className="zz-px-muted">
												{ ' · ' }
												{ sprintf(
													/* translators: %s: User name. */
													__( 'from %s', 'blubiq' ),
													item.user
												) }
											</span>
										) }
									</>
								),
							},
							{
								key: 'size',
								label: _x(
									'Size',
									'typography, font size',
									'blubiq'
								),
								className: 'zz-sec-nowrap',
								value: ( item ) => item.size,
								format: ( value ) => bytes( value ),
								render: ( item ) => bytes( item.size ),
							},
							{
								key: 'actions',
								label: __( 'Actions', 'blubiq' ),
								hideLabel: true,
								actions: true,
								render: ( item ) => (
									<>
										<ActionButton
											icon="undo"
											disabled={ item.missing }
											onClick={ () => restore( item ) }
										>
											{ __( 'Reset', 'blubiq' ) }
										</ActionButton>
										<ActionButton
											icon="trash"
											danger
											variant="tertiary"
											onClick={ () => remove( item ) }
										>
											{ __( 'Delete forever', 'blubiq' ) }
										</ActionButton>
									</>
								),
							},
						] }
					/>
				) }
			</Card>
		</div>
	);
}
