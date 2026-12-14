








import { useCallback, useEffect, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { zzConfirm } from '../../ui/confirm';
import { Card, Pill } from '../../pixels/admin/ui';
import { errorText, videoApi } from './api';
import { ExportCard } from './ExportCard';
import { Notice } from './Notice';
import type { ServiceState } from './types';
import { uiLocale } from '../../ui/locale';

const number = new Intl.NumberFormat( uiLocale(), {
	maximumFractionDigits: 1,
} );
const day = new Intl.DateTimeFormat( uiLocale(), { dateStyle: 'long' } );






const gb = ( bytes: number ): string =>
	sprintf(
		/* translators: %s: Gigabytes. */
		__( '%s GB', 'blubiq' ),
		number.format( bytes / 1e9 )
	);






const date = ( iso: string ): string => {
	const parsed = iso ? new Date( iso ) : null;
	return parsed && ! Number.isNaN( parsed.getTime() )
		? day.format( parsed )
		: '';
};

 
const STATES: Record< string, [ string, 'ok' | 'warn' | 'error' | 'off' ] > = {
	active: [ __( 'On', 'blubiq' ), 'ok' ],
	past_due: [ __( 'Payment to fix', 'blubiq' ), 'warn' ],
	grace: [ __( 'Expired', 'blubiq' ), 'warn' ],
	suspended: [ __( 'Suspended', 'blubiq' ), 'error' ],
	ended: [ __( 'Ended', 'blubiq' ), 'error' ],
	invalid: [ __( 'Invalid key', 'blubiq' ), 'error' ],
	plan_required: [ __( 'Plan without the service', 'blubiq' ), 'error' ],
	inactive: [ __( 'Service not active yet', 'blubiq' ), 'off' ],
	outdated: [ __( 'bqVideo needs updating', 'blubiq' ), 'error' ],
};







function stateNotice( state: string, until: string ): string | null {
	switch ( state ) {
		case 'past_due':
			return __(
				'A payment failed and Stripe is retrying: for now everything works. Check the card in your account.',
				'blubiq'
			);
		case 'grace': {
			const end = date( until );
			return end
				? sprintf(
						/* translators: %s: End date. */
						__(
							'The plan ended on %s: videos can still be watched, but you cannot upload, transcode or stream live. After 30 days videos can no longer be watched; renew to continue.',
							'blubiq'
						),
						end
					)
				: __(
						'The plan has ended: videos can still be watched, but you cannot upload, transcode or stream live. After 30 days videos can no longer be watched; renew to continue.',
						'blubiq'
					);
		}
		case 'suspended':
			return __(
				'The plan ended more than 30 days ago: videos can no longer be watched, but the files are still there and can be exported. On day 60 they are deleted: renew before then to get everything back.',
				'blubiq'
			);
		case 'ended':
			return __(
				'The plan has ended and the service’s files have been deleted.',
				'blubiq'
			);
		default:
			return null;
	}
}









function Meter( {
	label,
	value,
	share,
}: {
	label: string;
	value: string;
	share: number;
} ) {
	const clamped = Math.max( 0, Math.min( 1, share ) );
	return (
		<div className="bqvideo-usage__meter">
			<div className="bqvideo-usage__row">
				<span>{ label }</span>
				<span className="bqvideo-transcode__percent">{ value }</span>
			</div>
			<div
				className={ `bqvideo-transcode__bar${
					clamped >= 0.9 ? ' is-full' : ''
				}` }
				role="progressbar"
				aria-label={ label }
				aria-valuemin={ 0 }
				aria-valuemax={ 100 }
				aria-valuenow={ Math.round( clamped * 100 ) }
			>
				<span
					className="bqvideo-transcode__fill"
					style={ { transform: `scaleX(${ clamped })` } }
				/>
			</div>
		</div>
	);
}

export function UsageView() {
	const [ data, setData ] = useState< ServiceState | null >( null );
	const [ error, setError ] = useState( '' );
	const [ busy, setBusy ] = useState( false );

	const load = useCallback( async () => {
		try {
			setData( await videoApi.service() );
			setError( '' );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'I can’t read the usage: try again.', 'blubiq' )
				)
			);
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load ] );

	const choose = async ( choice: 'same' | 'copy' ) => {
		const yes = await zzConfirm(
			'same' === choice
				? {
						title: __( 'Is it the same site?', 'blubiq' ),
						text: __(
							'The service moves the site to the new domain, with all its videos. The previous domain no longer uses them.',
							'blubiq'
						),
						confirmLabel: __( 'Yes, same site', 'blubiq' ),
						tone: 'info',
					}
				: {
						title: __( 'Is it a copy of the site?', 'blubiq' ),
						text: __(
							'This copy starts over with a new, empty folder on the service: the real site’s videos stay where they are and are not visible here. Deleting a video from here does not touch those of the real site.',
							'blubiq'
						),
						confirmLabel: __( 'Yes, it is a copy', 'blubiq' ),
						tone: 'warning',
					}
		);
		if ( ! yes ) {
			return;
		}
		setBusy( true );
		try {
			setData( await videoApi.serviceSite( choice ) );
			setError( '' );
		} catch ( failure ) {
			setError(
				errorText(
					failure,
					__( 'It didn’t work: try again.', 'blubiq' )
				)
			);
		} finally {
			setBusy( false );
		}
	};

	const [ stateLabel, stateTone ] = STATES[ data?.state ?? '' ] ?? [
		__( 'To test', 'blubiq' ),
		'off' as const,
	];
	const notice = data ? stateNotice( data.state, data.until ) : null;
	const usage = data?.usage ?? null;

	return (
		<div className="zz-px-view bqvideo-usage">
			<Collapse open={ !! error }>
				<Notice tone="error">{ error }</Notice>
			</Collapse>
			<Collapse open={ !! data?.moved }>
				<Notice
					action={
						<span className="bqvideo-usage__choice">
							<Button
								variant="primary"
								isBusy={ busy }
								disabled={ busy }
								onClick={ () => void choose( 'same' ) }
							>
								{ __( 'Same site', 'blubiq' ) }
							</Button>
							<Button
								variant="secondary"
								disabled={ busy }
								onClick={ () => void choose( 'copy' ) }
							>
								{ __( 'It is a copy', 'blubiq' ) }
							</Button>
						</span>
					}
				>
					{ data?.moved && 'unknown' !== data.moved
						? sprintf(
								/* translators: %s: The previous domain. */
								__(
									'The bqVideo service knows this site with another domain (%s). Is it the same site with a new domain, or a copy (test, staging)? Until you choose, nothing is uploaded or transcoded.',
									'blubiq'
								),
								data.moved
							)
						: __(
								'The bqVideo service knows this site with another domain. Is it the same site with a new domain, or a copy (test, staging)? Until you choose, nothing is uploaded or transcoded.',
								'blubiq'
							) }
				</Notice>
			</Collapse>
			<Collapse open={ !! data && ! data.sameHost }>
				<Notice>
					{ __(
						'WordPress is on a different domain from the site: the bqVideo service only accepts addresses on the site’s domain and would reject transcoding. Put WordPress on the same domain in Settings › General.',
						'blubiq'
					) }
				</Notice>
			</Collapse>
			<Collapse open={ !! notice }>
				<Notice
					tone={
						'past_due' === data?.state || 'grace' === data?.state
							? 'warning'
							: 'error'
					}
				>
					{ notice }
				</Notice>
			</Collapse>

			<Card
				title={ data?.plan || __( 'bqVideo service', 'blubiq' ) }
				sub={
					data && date( data.until )
						? sprintf(
								/* translators: %s: Renewal or end date. */
								__( 'Paid until %s', 'blubiq' ),
								date( data.until )
							)
						: undefined
				}
				actions={ <Pill tone={ stateTone }>{ stateLabel }</Pill> }
			>
				{ usage ? (
					<div className="bqvideo-usage__meters">
						<Meter
							label={ __( 'Space', 'blubiq' ) }
							value={ sprintf(
								/* translators: 1: Used, 2: Total. */
								__( '%1$s of %2$s', 'blubiq' ),
								gb( usage.storage.used ),
								gb( usage.storage.limit )
							) }
							share={
								usage.storage.limit > 0
									? usage.storage.used / usage.storage.limit
									: 0
							}
						/>
						<Meter
							label={ __( 'HD hours this month', 'blubiq' ) }
							value={ sprintf(
								/* translators: 1: Hours used, 2: Hours included. */
								__( '%1$s of %2$s', 'blubiq' ),
								number.format(
									usage.hours.used + usage.hours.running
								),
								number.format( usage.hours.limit )
							) }
							share={
								usage.hours.limit > 0
									? ( usage.hours.used +
											usage.hours.running ) /
										usage.hours.limit
									: 0
							}
						/>
						{ data?.live && (
							<Meter
								label={ __( 'Live hours', 'blubiq' ) }
								value={ sprintf(
									/* translators: 1: Hours used, 2: Hours included. */
									__( '%1$s of %2$s', 'blubiq' ),
									number.format( usage.live.used ),
									number.format( usage.live.included )
								) }
								share={
									usage.live.included > 0
										? usage.live.used / usage.live.included
										: 0
								}
							/>
						) }
						<p className="bqvideo-usage__note">
							{ [
								usage.hours.running > 0 &&
									sprintf(
										/* translators: %s: Hours of jobs in progress. */
										__(
											'The hours include %s hours of jobs in progress.',
											'blubiq'
										),
										number.format( usage.hours.running )
									),
								usage.live.extra > 0 &&
									sprintf(
										/* translators: %s: Live hours beyond those included. */
										__(
											'%s live hours beyond those included, on the invoice.',
											'blubiq'
										),
										number.format( usage.live.extra )
									),
								date( usage.storage.counted ) &&
									sprintf(
										/* translators: %s: Date of the count. */
										__(
											'Storage recounted on %s.',
											'blubiq'
										),
										date( usage.storage.counted )
									),
							]
								.filter( Boolean )
								.join( ' ' ) }
						</p>
					</div>
				) : (
					<p className="bqvideo-usage__note">
						{ data?.usageError ||
							( data
								? __(
										'Usage shows up when the bqVideo service is connected and responding.',
										'blubiq'
									)
								: __( 'Reading the usage…', 'blubiq' ) ) }
					</p>
				) }
			</Card>

			{ data?.canExport && (
				<ExportCard suspended={ 'suspended' === data.state } />
			) }
		</div>
	);
}
