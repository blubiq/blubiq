






import { useCallback, useEffect, useState } from 'react';
import { __, _n, sprintf, _x } from '../../../i18n';
import { Details } from '../../../ui/Collapse';
import { ago, dateTime } from '../../../cache/admin/common';
import { Card, Pill } from '../../../pixels/admin/ui';
import { ActionButton } from '../parts';
import { ProSlot, proSlot, useProSlots } from '../../../proSlots';
import { SecurityLock } from '../SecurityLock';
import { cleanupApi, type CleanupReport, type CleanupState } from './api';
import { ReportDialog } from './ReportView';
import { reportCounts, showCleanButton } from './state';

 
export interface CleanupSlotProps {
	 
	critical: number;
	 
	running: boolean;
	 
	last: CleanupReport | null;
	 
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	 
	onFinished: ( report: CleanupReport | null ) => void;
	 
	onClosed: () => void;
}









export function CleanupCard( {
	critical,
	notify,
	onFinished,
}: {
	critical: number;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	onFinished: () => void;
} ) {
	const [ state, setState ] = useState< CleanupState | null >( null );
	const [ reportOpen, setReportOpen ] = useState( false );
	useProSlots();
	
	const extension = !! proSlot( 'security.cleanup' );

	const load = useCallback( async () => {
		try {
			setState( await cleanupApi.get() );
		} catch {
			
			setState( null );
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load, critical ] );

	const running = !! state?.progress.running;
	const last = state?.last ?? null;
	if ( ! showCleanButton( critical ) && ! last && ! running ) {
		return null;
	}

	const finished = ( report: CleanupReport | null ) => {
		void load();
		onFinished();
		if ( report ) {
			notify(
				'failed' === report.status
					? __( 'The cleanup did not start.', 'blubiq' )
					: __( 'Cleanup finished.', 'blubiq' ),
				'failed' === report.status ? 'error' : 'success'
			);
		}
	};

	return (
		<>
			<Card
				title={ __( 'Guided cleanup', 'blubiq' ) }
				status={ showCleanButton( critical ) ? 'error' : undefined }
				sub={ __(
					'Puts back the official originals of WordPress files and wordpress.org plugins, and quarantines files that should not be there. Every file goes through quarantine, so you can undo it one by one.',
					'blubiq'
				) }
				actions={
					<ProSlot< CleanupSlotProps >
						name="security.cleanup"
						critical={ critical }
						running={ running }
						last={ last }
						notify={ notify }
						onFinished={ finished }
						onClosed={ () => void load() }
						fallback={ null }
					/>
				}
			>
				{ ! extension && showCleanButton( critical ) && (
					<SecurityLock
						title={ __( 'Guided cleanup', 'blubiq' ) }
						text={ __(
							'Puts the official originals back and quarantines files that shouldn’t be there, with a plan you choose before touching anything.',
							'blubiq'
						) }
					/>
				) }
				{ extension && running && (
					<p className="zz-sec-clean__note">
						{ __(
							'A cleanup is in progress: resume it to see the progress.',
							'blubiq'
						) }
					</p>
				) }
				{ extension && ! running && showCleanButton( critical ) && (
					<p className="zz-sec-clean__note">
						{ sprintf(
							/* translators: %d: Number of serious issues. */
							_n(
								'The last scan found %d serious problem. Before changing anything, review the plan and choose the actions.',
								'The last scan found %d serious problems. Before changing anything, review the plan and choose the actions.',
								critical,
								'blubiq'
							),
							critical
						) }
					</p>
				) }
				{ last && (
					<LastReport
						report={ last }
						onOpen={ () => setReportOpen( true ) }
					/>
				) }
				{ state && state.history.length > 1 && (
					<Details
						defaultOpen={ false }
						className="zz-sec-clean__group"
						summaryClassName="zz-sec-clean__summary"
						summary={ __( 'Previous cleanups', 'blubiq' ) }
					>
						<ul className="zz-sec-clean__list is-result">
							{ state.history.slice( 1 ).map( ( item ) => (
								<li key={ item.id }>
									<code>{ dateTime( item.finished ) }</code>
									<small>
										{ sprintf(
											/* translators: 1: Files fixed, 2: To review. */
											__(
												'%1$d files fixed, %2$d to check',
												'blubiq'
											),
											item.done,
											item.failed
										) }
										{ 'auto' === item.trigger &&
											' · ' +
												__( 'automatic', 'blubiq' ) }
										{ 'failed' === item.status &&
											' · ' +
												__( 'not started', 'blubiq' ) }
									</small>
								</li>
							) ) }
						</ul>
					</Details>
				) }
			</Card>
			{ reportOpen && (
				<ReportDialog
					report={ last }
					state={ state }
					onClose={ () => setReportOpen( false ) }
				/>
			) }
		</>
	);
}








function LastReport( {
	report,
	onOpen,
}: {
	report: CleanupReport;
	onOpen: () => void;
} ) {
	const counts = reportCounts( report );
	return (
		<div className="zz-sec-clean__last">
			<div>
				<strong>
					{ sprintf(
						/* translators: %s: Elapsed time. */
						__( 'Last cleanup %s', 'blubiq' ),
						ago( report.finished )
					) }
				</strong>
				<small>
					{ 'failed' === report.status
						? __( 'It did not start: no files touched.', 'blubiq' )
						: sprintf(
								/* translators: 1: Files fixed, 2: To review manually. */
								__(
									'%1$d files fixed, %2$d to check by hand.',
									'blubiq'
								),
								counts.done,
								counts.review + counts.failed
							) }
					{ 'auto' === report.trigger &&
						' · ' + __( 'automatic', 'blubiq' ) }
				</small>
			</div>
			<div className="zz-sec-clean__last-side">
				<Pill tone={ 'failed' === report.status ? 'error' : 'ok' }>
					{ 'failed' === report.status
						? __( 'Not sent', 'blubiq' )
						: _x(
								'Done',
								'feminine, image or cleanup task',
								'blubiq'
							) }
				</Pill>
				<ActionButton
					variant="tertiary"
					icon="file-text"
					onClick={ onOpen }
				>
					{ __( 'See the report', 'blubiq' ) }
				</ActionButton>
			</div>
		</div>
	);
}
