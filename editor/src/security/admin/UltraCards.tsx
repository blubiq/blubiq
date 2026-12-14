




import { Button } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Card, Pill, type DotTone } from '../../pixels/admin/ui';
import { errorText, securityApi } from './api';
import { dateTime, number, planNeeded } from './format';
import { ActionButton } from './parts';
import type { MonitorSummary, Notify, SecurityState, View } from './types';






const seconds = ( iso: string ): number =>
	iso ? Math.floor( new Date( iso ).getTime() / 1000 ) : 0;






const percent = ( value: number | null ): string =>
	null === value
		? '—'
		: `${ new Intl.NumberFormat( undefined, {
				maximumFractionDigits: 2,
			} ).format( value ) }%`;






const lasted = ( total: number ): string => {
	const minutes = Math.max( 1, Math.round( total / 60 ) );
	if ( minutes < 60 ) {
		return sprintf(
			/* translators: %d: Minutes. */
			_n( '%d minute', '%d minutes', minutes, 'blubiq' ),
			minutes
		);
	}
	const hours = Math.round( minutes / 6 ) / 10;
	/* translators: %s: Hours. */
	return sprintf( __( '%s hours', 'blubiq' ), number( hours ) );
};







const day = ( iso: string, timezone: string ): string => {
	const options: Intl.DateTimeFormatOptions = {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	};
	try {
		return new Intl.DateTimeFormat( undefined, {
			...options,
			timeZone: timezone || undefined,
		} ).format( new Date( iso ) );
	} catch {
		return new Intl.DateTimeFormat( undefined, options ).format(
			new Date( iso )
		);
	}
};






const monthLabel = ( month: string ): string =>
	new Intl.DateTimeFormat( undefined, {
		month: 'long',
		year: 'numeric',
		timeZone: 'UTC',
	} ).format( new Date( `${ month }-01T12:00:00Z` ) );






function monitorTone( monitor: MonitorSummary ): DotTone {
	
	if (
		! monitor.available ||
		! monitor.enabled ||
		null === monitor.online ||
		monitor.maintenance
	) {
		return 'off';
	}
	const cert = monitor.certificate;
	return monitor.online && ( ! cert || ( cert.valid && cert.days >= 14 ) )
		? 'ok'
		: 'error';
}

export function UltraCards( {
	state,
	timezone,
	onState,
	go,
	notify,
}: {
	state: SecurityState;
	timezone: string;
	onState: ( state: SecurityState ) => void;
	go: ( view: View, anchor?: string ) => void;
	notify: Notify;
} ) {
	const { monitor, report } = state;
	const cert = monitor.certificate;
	const last = monitor.incidents[ 0 ];

	const refresh = async () => {
		try {
			onState( { ...state, monitor: await securityApi.monitor() } );
		} catch ( error ) {
			notify(
				errorText(
					error,
					__( 'The blubiq service is not responding.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const preview = async () => {
		try {
			const response = await securityApi.reportPreview();
			notify( response.message, response.ok ? 'success' : 'error' );
		} catch ( error ) {
			notify(
				errorText( error, __( 'The preview didn’t start.', 'blubiq' ) ),
				'error'
			);
		}
	};

	return (
		<div className="zz-px-grid zz-sec-grid zz-sec-grid--2">
			<Card
				title={ __( 'Online and certificate', 'blubiq' ) }
				status={ monitorTone( monitor ) }
				actions={
					monitor.available ? (
						<ActionButton
							icon="refresh"
							disabled={ ! monitor.enabled }
							onClick={ refresh }
						>
							{ __( 'Refresh', 'blubiq' ) }
						</ActionButton>
					) : (
						<Pill tone="off">{ planNeeded( 'ultra' ) }</Pill>
					)
				}
			>
				{ ! monitor.available && (
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: %s: Required level (SecurityULTRA). */
							__(
								'With %s blubiq checks from outside, every 5 minutes, that the site responds and that the HTTPS certificate is valid, and emails you as soon as something is wrong.',
								'blubiq'
							),
							planNeeded( 'ultra' )
						) }
					</p>
				) }
				{ monitor.available && ! monitor.enabled && (
					<p className="zz-px-muted">
						{ __( 'The outside check is off.', 'blubiq' ) }
					</p>
				) }
				{ monitor.available && monitor.enabled && ! monitor.checked && (
					<p className="zz-px-muted">
						{ __(
							'The first check arrives within an hour.',
							'blubiq'
						) }
					</p>
				) }
				{ monitor.available && monitor.checked && (
					<div className="zz-sec-facts">
						<span>
							<span className="zz-px-muted">
								{ __( 'Now', 'blubiq' ) }
							</span>
							{ monitor.maintenance ? (
								<>
									<Pill tone="warn">
										{ __( 'Under maintenance', 'blubiq' ) }
									</Pill>
									{ monitor.maintenance.since && (
										<span className="zz-px-muted">
											{ sprintf(
												/* translators: %s: Date and time. */
												_x(
													'from %s',
													'since date, masculine',
													'blubiq'
												),
												dateTime(
													seconds(
														monitor.maintenance
															.since
													),
													timezone
												)
											) }
										</span>
									) }
								</>
							) : (
								<Pill tone={ monitor.online ? 'ok' : 'error' }>
									{ monitor.online
										? __( 'Online', 'blubiq' )
										: __( 'Not responding', 'blubiq' ) }
								</Pill>
							) }
							{ ! monitor.maintenance &&
								monitor.online &&
								monitor.ms > 0 && (
									<span className="zz-px-muted">
										{ sprintf(
											/* translators: %s: Milliseconds. */
											__( 'responds in %s ms', 'blubiq' ),
											number( monitor.ms )
										) }
									</span>
								) }
						</span>
						<span>
							<span className="zz-px-muted">
								{ __( 'Online in 30 days', 'blubiq' ) }
							</span>
							{ percent( monitor.uptime30 ) }
							<span className="zz-px-muted">
								{ sprintf(
									/* translators: %s: Percentage in 7 days. */
									__( '%s in 7 days', 'blubiq' ),
									percent( monitor.uptime7 )
								) }
							</span>
						</span>
						{ cert && (
							<span>
								<span className="zz-px-muted">
									{ __( 'Certificate', 'blubiq' ) }
								</span>
								{ cert.valid ? (
									<>
										{ sprintf(
											/* translators: 1: Expiry date, 2: Days. */
											_n(
												'valid until %1$s, in %2$d day',
												'valid until %1$s, in %2$d days',
												cert.days,
												'blubiq'
											),
											day( cert.expires, timezone ),
											cert.days
										) }
										{ cert.days < 14 && (
											<Pill tone="error">
												{ __( 'To renew', 'blubiq' ) }
											</Pill>
										) }
									</>
								) : (
									<Pill tone="error">
										{ cert.error ||
											__( 'Not valid', 'blubiq' ) }
									</Pill>
								) }
							</span>
						) }
						<span>
							<span className="zz-px-muted">
								{ __( 'Last outage', 'blubiq' ) }
							</span>
							{ last
								? sprintf(
										/* translators: 1: Date, 2: Duration. */
										__( '%1$s, %2$s', 'blubiq' ),
										dateTime(
											seconds( last.start ),
											timezone
										),
										last.end
											? lasted( last.seconds )
											: __( 'ongoing', 'blubiq' )
									)
								: __( 'none in the last 30 days', 'blubiq' ) }
						</span>
					</div>
				) }
				{ monitor.available && '' !== monitor.error && (
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: %s: Error from the management system. */
							__( 'Last update failed: %s', 'blubiq' ),
							monitor.error
						) }
					</p>
				) }
			</Card>

			<Card
				title={ __( 'Monthly report', 'blubiq' ) }
				status={ report.enabled ? 'ok' : 'off' }
				actions={
					<Button
						variant="secondary"
						onClick={ () => go( 'reports', 'report' ) }
					>
						{ __( 'Change', 'blubiq' ) }
					</Button>
				}
			>
				<p className="zz-px-muted">
					{ report.enabled
						? sprintf(
								/* translators: %s: Addresses. */
								__(
									'On the first of every month the previous month’s report goes to %s: logins, blocks, firewall, updates, scans and how long the site was online.',
									'blubiq'
								),
								report.to.join( ', ' ) || '—'
							)
						: __(
								'One email a month for the client, with what security did for their site. Turn it on in Reports and alerts.',
								'blubiq'
							) }
				</p>
				{ report.last && (
					<p className="zz-px-muted">
						{ sprintf(
							/* translators: 1: Month, 2: Send date. */
							__( 'Last report: %1$s, sent on %2$s.', 'blubiq' ),
							monthLabel( report.last.month ),
							dateTime( report.last.sent, timezone )
						) }
					</p>
				) }
				<div className="zz-px-actions">
					<ActionButton icon="send" onClick={ preview }>
						{ __( 'Send me a preview', 'blubiq' ) }
					</ActionButton>
				</div>
			</Card>
		</div>
	);
}
