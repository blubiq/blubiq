





import { useCallback, useEffect, useState } from 'react';
import { Button, Notice } from '@wordpress/components';
import { __ } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { DataTable } from '../../ui/DataTable';
import { Card, Pill } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import {
	dateTime,
	elapsed,
	jobStatusInfo,
	jobTypeLabel,
	logUrl,
	viaLabel,
} from './format';
import { Empty } from './parts';
import { useJob } from './useJob';
import type { BackupJob } from './types';
import { Skeleton } from '../../ui/Loader';






const jobEnd = ( job: BackupJob ): number =>
	job.finished ||
	( job.status === 'running'
		? Math.round( Date.now() / 1000 )
		: job.updated );







function LogLines( { job }: { job: BackupJob } ) {
	const { config } = useBackup();
	const [ lines, setLines ] = useState< string[] | null >( null );
	const [ error, setError ] = useState( '' );

	const load = useCallback( async () => {
		setError( '' );
		try {
			const response = await backupApi.log( job.id );
			setLines( response.lines );
		} catch ( failure ) {
			setLines( [] );
			setError(
				errorText( failure, __( 'The log can’t be read.', 'blubiq' ) )
			);
		}
	}, [ job.id ] );

	useEffect( () => {
		void load();
	}, [ load, job.updated ] );

	return (
		<div className="zz-bk-log">
			{ job.error && (
				<p className="zz-bk-job__error">
					<Icon name="triangle-alert" size={ 16 } />
					{ job.error }
				</p>
			) }
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ lines === null ? (
				<Skeleton
					shape="lines"
					count={ 8 }
					label={ __( 'Reading the log…', 'blubiq' ) }
				/>
			) : (
				<pre className="zz-bk-code zz-bk-log__lines" tabIndex={ 0 }>
					{ lines.length
						? lines.join( '\n' )
						: __( 'The log is empty.', 'blubiq' ) }
				</pre>
			) }
			<div className="zz-px-actions">
				<Button
					variant="secondary"
					className="zz-bk-btn"
					href={ logUrl( config.downloadUrl, job.id ) }
				>
					<Icon name="download" size={ 16 } />
					{ __( 'Download the log', 'blubiq' ) }
				</Button>
				<Button
					variant="tertiary"
					className="zz-bk-btn"
					onClick={ () => void load() }
				>
					<Icon name="refresh" size={ 15 } />
					{ __( 'Refresh', 'blubiq' ) }
				</Button>
			</div>
		</div>
	);
}

export function LogView( { set }: { set: string } ) {
	const { config, go } = useBackup();
	const control = useJob();
	const [ jobs, setJobs ] = useState< BackupJob[] | null >( null );
	const [ open, setOpen ] = useState( '' );
	const [ error, setError ] = useState( '' );

	const load = useCallback( async () => {
		setError( '' );
		try {
			const response = await backupApi.jobs();
			setJobs( response.jobs );
		} catch ( failure ) {
			setJobs( [] );
			setError(
				errorText(
					failure,
					__( 'The jobs couldn’t be read.', 'blubiq' )
				)
			);
		}
	}, [] );

	
	const current = control.job
		? `${ control.job.id }:${ control.job.status }`
		: '';
	useEffect( () => {
		void load();
	}, [ load, current ] );

	const shown = ( jobs ?? [] )
		.filter( ( job ) => ! set || job.set === set )
		.sort( ( a, b ) => b.started - a.started );

	return (
		<div className="zz-px-view zz-bk-logs">
			<Card
				title={ __( 'Job log', 'blubiq' ) }
				sub={ __(
					'Every backup, send and restore has its log: time, step, what happened. It contains no passwords or keys: you can send it to support.',
					'blubiq'
				) }
				actions={
					<Button variant="secondary" onClick={ () => void load() }>
						<Icon name="refresh" size={ 15 } />
						{ __( 'Refresh', 'blubiq' ) }
					</Button>
				}
			>
				{ set && (
					<p className="zz-bk-filter">
						<span>{ __( 'Only a backup’s jobs', 'blubiq' ) }</span>
						<Button variant="link" onClick={ () => go( 'log' ) }>
							{ __( 'Show all', 'blubiq' ) }
						</Button>
					</p>
				) }
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				{ jobs === null && (
					<Skeleton
						shape="table"
						count={ 4 }
						label={ __( 'Reading the jobs…', 'blubiq' ) }
					/>
				) }
				{ jobs && ! shown.length && ! error && (
					<Empty
						icon="file-text"
						title={ __( 'No jobs yet', 'blubiq' ) }
					>
						<p className="zz-px-muted">
							{ __(
								'Here you find every backup, send and restore, with its log.',
								'blubiq'
							) }
						</p>
					</Empty>
				) }
				{ !! shown.length && (
					<DataTable< BackupJob >
						id="backup-log"
						label={ __( 'Job log', 'blubiq' ) }
						className="zz-bk-table zz-bk-jobs"
						rows={ shown }
						rowKey={ ( job ) => job.id }
						rowLabel={ ( job ) => jobTypeLabel( job.type ) }
						sortBy="started"
						rowClass={ ( job ) =>
							open === job.id ? 'is-open' : ''
						}
						
						expanded={ ( job ) =>
							open === job.id ? (
								<div id={ `zz-bk-log-${ job.id }` }>
									<LogLines job={ job } />
								</div>
							) : null
						}
						columns={ [
							{
								key: 'type',
								label: __( 'Job', 'blubiq' ),
								value: ( job ) => jobTypeLabel( job.type ),
								render: ( job ) => {
									const isOpen = open === job.id;
									return (
										<button
											type="button"
											className="zz-bk-rowbtn"
											aria-expanded={ isOpen }
											aria-controls={ `zz-bk-log-${ job.id }` }
											onClick={ () =>
												setOpen( isOpen ? '' : job.id )
											}
										>
											<Icon
												name={
													isOpen
														? 'chevron-down'
														: 'chevron-right'
												}
												size={ 14 }
											/>
											<strong>
												{ jobTypeLabel( job.type ) }
											</strong>
										</button>
									);
								},
							},
							{
								key: 'started',
								label: __( 'Start', 'blubiq' ),
								numeric: true,
								value: ( job ) => job.started,
								render: ( job ) =>
									dateTime( job.started, config.timezone ),
							},
							{
								key: 'duration',
								label: __( 'Duration', 'blubiq' ),
								numeric: true,
								value: ( job ) => jobEnd( job ) - job.started,
								render: ( job ) =>
									elapsed( jobEnd( job ) - job.started ),
							},
							{
								key: 'status',
								label: __( 'Outcome', 'blubiq' ),
								value: ( job ) =>
									jobStatusInfo( job.status ).label,
								render: ( job ) => {
									const info = jobStatusInfo( job.status );
									return (
										<Pill tone={ info.tone }>
											{ info.label }
										</Pill>
									);
								},
							},
							{
								key: 'via',
								label: __( 'Started by', 'blubiq' ),
								value: ( job ) => viaLabel( job.via ),
							},
						] }
					/>
				) }
			</Card>
		</div>
	);
}
