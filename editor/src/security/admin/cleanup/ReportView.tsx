





import { Button } from '@wordpress/components';
import { __, _n, sprintf } from '../../../i18n';
import { Details } from '../../../ui/Collapse';
import { Icon } from '../../../ui/Icon';
import { dateTime } from '../../../cache/admin/common';
import { Pill } from '../../../pixels/admin/ui';
import type {
	ActionResult,
	ActionType,
	CleanupReport,
	CleanupState,
} from './api';
import { ModalShell } from './ModalShell';
import { reportCounts } from './state';

 
const doneLabel = ( type: ActionType ): string =>
	( {
		replace: __( 'Original restored', 'blubiq' ),
		restore: __( 'Original downloaded', 'blubiq' ),
		quarantine: __( 'Quarantined', 'blubiq' ),
	} )[ type ];

 
export const BACKUP_WARNING = (): string =>
	__(
		'Restoring this backup brings the site back as it is now, which is probably infected. To undo a single file, use quarantine.',
		'blubiq'
	);









export function ReportDialog( {
	report,
	state,
	onClose,
}: {
	report: CleanupReport | null;
	state: CleanupState | null;
	onClose: () => void;
} ) {
	return (
		<ModalShell
			title={ __( 'Cleanup report', 'blubiq' ) }
			icon="wand"
			onClose={ onClose }
			footer={ ( close ) => (
				<>
					{ state && (
						<a
							className="components-button is-secondary zz-sec-btn"
							href={ state.urls.quarantine }
							onClick={ close }
						>
							<Icon name="lock" size={ 16 } />
							{ __( 'Open quarantine', 'blubiq' ) }
						</a>
					) }
					<Button variant="primary" onClick={ close }>
						{ __( 'Close', 'blubiq' ) }
					</Button>
				</>
			) }
		>
			<ReportView report={ report } state={ state } ended={ false } />
		</ModalShell>
	);
}









export function ReportView( {
	report,
	state,
	ended,
}: {
	report: CleanupReport | null;
	state: CleanupState | null;
	ended: boolean;
} ) {
	if ( ! report ) {
		return (
			<div className="zz-sec-clean__finished">
				{ ended ? (
					<p className="zz-sec-clean__note">
						<Icon name="lock" size={ 16 } />{ ' ' }
						{ __(
							'Sessions were closed (new secret keys or passwords): log in again to see the report here. It is also in the recovery email.',
							'blubiq'
						) }
					</p>
				) : (
					<p className="zz-sec-clean__note">
						{ __( 'There is no cleanup yet.', 'blubiq' ) }
					</p>
				) }
			</div>
		);
	}
	const counts = reportCounts( report );
	const problems = report.actions.filter(
		( item ) => 'failed' === item.status || 'review' === item.status
	);
	const done = report.actions.filter( ( item ) => 'done' === item.status );
	const sessions =
		( report.salts?.ok ?? false ) || ( report.passwords?.users ?? 0 ) > 0;
	return (
		<>
			{ 'failed' === report.status ? (
				<p className="zz-sec-info__warning" role="alert">
					<Icon name="triangle-alert" size={ 16 } />
					<span>
						{ report.error ||
							__( 'The cleanup did not start.', 'blubiq' ) }
					</span>
				</p>
			) : (
				<p>
					{ 'cancelled' === report.status
						? __(
								'The cleanup was stopped before the end.',
								'blubiq'
							)
						: __( 'The cleanup is finished.', 'blubiq' ) }{ ' ' }
					{ dateTime( report.finished ) }
					{ 'auto' === report.trigger &&
						' · ' + __( 'automatic', 'blubiq' ) }
				</p>
			) }
			<div className="zz-sec-scan-counts">
				<Pill tone="ok">
					{ sprintf(
						/* translators: %d: Number of files. */
						_n(
							'%d file fixed',
							'%d files fixed',
							counts.done,
							'blubiq'
						),
						counts.done
					) }
				</Pill>
				{ counts.review + counts.failed > 0 && (
					<Pill tone="warn">
						{ sprintf(
							/* translators: %d: Number of files. */
							_n(
								'%d to check by hand',
								'%d to check by hand',
								counts.review + counts.failed,
								'blubiq'
							),
							counts.review + counts.failed
						) }
					</Pill>
				) }
				{ counts.skipped > 0 && (
					<Pill tone="off">
						{ sprintf(
							/* translators: %d: Number of files. */
							__( '%d already fine', 'blubiq' ),
							counts.skipped
						) }
					</Pill>
				) }
			</div>
			{ report.after && (
				<p>
					{ sprintf(
						/* translators: 1: Score before, 2: After, 3: Serious issues before, 4: Serious issues after. */
						__(
							'Security score: from %1$d to %2$d out of 100. Serious problems: from %3$d to %4$d.',
							'blubiq'
						),
						report.before.score,
						report.after.score,
						report.before.critical,
						report.after.critical
					) }
				</p>
			) }

			{ report.backup.requested && (
				<section className="zz-sec-clean__section">
					<h3>{ __( 'Full backup', 'blubiq' ) }</h3>
					{ report.backup.ok ? (
						<>
							<p>
								{ __(
									'The backup was made before touching any file.',
									'blubiq'
								) }{ ' ' }
								{ state && (
									<a href={ state.backup.url }>
										{ __(
											'Open bqBackup to restore it',
											'blubiq'
										) }
									</a>
								) }
							</p>
							<p className="zz-sec-info__warning" role="note">
								<Icon name="triangle-alert" size={ 16 } />
								<span>{ BACKUP_WARNING() }</span>
							</p>
						</>
					) : (
						<p className="zz-sec-clean__error" role="alert">
							{ report.backup.error ||
								__( 'The backup was not made.', 'blubiq' ) }
						</p>
					) }
				</section>
			) }

			{ problems.length > 0 && (
				<Details
					defaultOpen
					className="zz-sec-clean__group"
					summaryClassName="zz-sec-clean__summary"
					summary={
						<>
							<span>{ __( 'To check by hand', 'blubiq' ) }</span>
							<Pill tone="warn">
								{ String( problems.length ) }
							</Pill>
						</>
					}
				>
					<ul className="zz-sec-clean__list is-result">
						{ problems.map( ( item ) => (
							<ResultRow
								key={ item.id + item.path }
								item={ item }
							/>
						) ) }
					</ul>
				</Details>
			) }
			{ done.length > 0 && (
				<Details
					defaultOpen={ false }
					className="zz-sec-clean__group"
					summaryClassName="zz-sec-clean__summary"
					summary={
						<>
							<span>{ __( 'Files fixed', 'blubiq' ) }</span>
							<Pill tone="ok">{ String( done.length ) }</Pill>
						</>
					}
				>
					<ul className="zz-sec-clean__list is-result">
						{ done.map( ( item ) => (
							<ResultRow
								key={ item.id + item.path }
								item={ item }
							/>
						) ) }
					</ul>
				</Details>
			) }

			{ report.updates.length > 0 && (
				<section className="zz-sec-clean__section">
					<h3>{ __( 'Plugins, themes and WordPress', 'blubiq' ) }</h3>
					<ul className="zz-sec-clean__list is-result">
						{ report.updates.map( ( update ) => (
							<li key={ update.type + update.name }>
								<code>{ update.name }</code>
								<small>
									{ update.ok
										? `${ update.from } → ${ update.to }`
										: update.message ||
											__( 'Not updated.', 'blubiq' ) }
								</small>
							</li>
						) ) }
					</ul>
				</section>
			) }
			{ report.salts && (
				<p className="zz-sec-clean__note">
					<Icon
						name={ report.salts.ok ? 'check' : 'triangle-alert' }
						size={ 14 }
					/>{ ' ' }
					{ report.salts.ok
						? __(
								'wp-config.php secret keys regenerated.',
								'blubiq'
							) +
							( report.salts.blubiqKey
								? ' ' +
									__(
										'I added BLUBIQ_KEY to wp-config.php: blubiq’s encrypted data stays readable.',
										'blubiq'
									)
								: '' )
						: report.salts.message }
				</p>
			) }
			{ report.passwords && (
				<p className="zz-sec-clean__note">
					<Icon
						name={
							report.passwords.users > 0
								? 'check'
								: 'triangle-alert'
						}
						size={ 14 }
					/>{ ' ' }
					{ report.passwords.users > 0
						? sprintf(
								/* translators: %d: Number of administrators. */
								_n(
									'New password for %d administrator: the link to reset it was sent to the recovery email.',
									'New passwords for %d administrators: the links to reset them were sent to the recovery email.',
									report.passwords.users,
									'blubiq'
								),
								report.passwords.users
							)
						: report.passwords.message ||
							__( 'The passwords were not changed.', 'blubiq' ) }
				</p>
			) }
			{ sessions && (
				<p className="zz-sec-clean__note">
					<Icon name="lock" size={ 14 } />{ ' ' }
					{ __(
						'All sessions are closed: at your next click you will be asked to log in again.',
						'blubiq'
					) }
				</p>
			) }
			<p className="zz-sec-clean__note">
				<Icon name="mail" size={ 14 } />{ ' ' }
				{ report.mail.recovery
					? __(
							'The full report was sent to the recovery email; the alert addresses received a short message, without links.',
							'blubiq'
						)
					: __(
							'There is no recovery email (or sending failed): the report, without links, went to the alert addresses. Set it in Settings to receive it somewhere safe.',
							'blubiq'
						) }
			</p>
			<p className="zz-sec-clean__note">
				{ __(
					'To undo a single file, open quarantine: every replaced or removed file is there.',
					'blubiq'
				) }
			</p>
		</>
	);
}







function ResultRow( { item }: { item: ActionResult } ) {
	return (
		<li>
			<code>{ item.path }</code>
			<small>
				{ 'done' === item.status
					? doneLabel( item.type )
					: item.message || __( 'Failed.', 'blubiq' ) }
			</small>
		</li>
	);
}
