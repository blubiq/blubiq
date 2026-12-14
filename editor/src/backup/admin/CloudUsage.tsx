




import { Button, Notice } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Card, type DotTone } from '../../pixels/admin/ui';
import { useBackup } from './context';
import { cloudNotice, usagePercent, usageTone } from './cloudUsageCalc';
import { bytes, dateTime } from './format';

 
export function CloudNotice() {
	const { cloud, config, go } = useBackup();
	const notice = cloudNotice( cloud, config.timezone );
	if ( ! cloud || ! notice ) {
		return null;
	}
	let action = (
		<Button variant="secondary" href={ cloud.licenseUrl }>
			{ __( 'Open License', 'blubiq' ) }
		</Button>
	);
	if ( notice.action === 'upgrade' ) {
		action = (
			<Button
				variant="primary"
				href={ cloud.upgradeUrl }
				target="_blank"
				rel="noopener noreferrer"
			>
				{ __( 'Add space', 'blubiq' ) }
			</Button>
		);
	}
	return (
		<Notice
			status={ notice.tone }
			isDismissible={ false }
			className="zz-bk-cloud-notice"
		>
			<p>{ notice.text }</p>
			<span className="zz-bk-cloud-notice__actions">
				{ notice.state === 'sola_lettura' && (
					<Button variant="secondary" onClick={ () => go( 'sets' ) }>
						{ __( 'View backups', 'blubiq' ) }
					</Button>
				) }
				{ action }
			</span>
		</Notice>
	);
}

 
export function CloudUsageCard() {
	const { cloud, config, go } = useBackup();
	if ( ! cloud || ! cloud.connected || ! cloud.on ) {
		return null;
	}
	const percent = usagePercent( cloud );
	const tone = usageTone( percent );
	const counted = cloud.countedAt ? Date.parse( cloud.countedAt ) : NaN;
	
	const dot: DotTone =
		tone === 'error' ||
		cloud.state === 'grace' ||
		cloud.state === 'sola_lettura'
			? 'error'
			: 'ok';
	return (
		<Card
			title={ __( 'bqBackup Cloud usage', 'blubiq' ) }
			status={ dot }
			className="zz-bk-usage"
			actions={
				cloud.upgradeUrl ? (
					<Button
						variant="secondary"
						href={ cloud.upgradeUrl }
						target="_blank"
						rel="noopener noreferrer"
					>
						{ __( 'More space', 'blubiq' ) }
					</Button>
				) : (
					<Button
						variant="secondary"
						onClick={ () => go( 'destinations' ) }
					>
						{ __( 'Destinations', 'blubiq' ) }
					</Button>
				)
			}
		>
			<div className="zz-bk-cloud__usage">
				<div
					className={ `zz-bk-cloud__bar is-${ tone }` }
					role="progressbar"
					aria-valuemin={ 0 }
					aria-valuemax={ 100 }
					aria-valuenow={ Math.round( percent ) }
					aria-label={ __( 'Space used', 'blubiq' ) }
				>
					<span style={ { width: `${ percent }%` } } />
				</div>
				<p className="zz-bk-cloud__numbers">
					{ cloud.limitBytes > 0
						? sprintf(
								/* translators: 1: Used by this site, 2: Used in total, 3: Space. */
								__(
									'%1$s from this site, %2$s in total out of %3$s',
									'blubiq'
								),
								bytes( cloud.siteBytes ),
								bytes( cloud.usedBytes ),
								bytes( cloud.limitBytes )
							)
						: __(
								'The space couldn’t be read: try again shortly.',
								'blubiq'
							) }
				</p>
			</div>
			<dl className="zz-bk-facts">
				<div>
					<dt>{ __( 'Plan', 'blubiq' ) }</dt>
					<dd>
						{ cloud.plan ||
							( cloud.reserve === 'free'
								? _x( 'Free', 'masculine, plan', 'blubiq' )
								: '—' ) }
					</dd>
				</div>
				{ cloud.sites > 0 && (
					<div>
						<dt>{ __( 'Sites using it', 'blubiq' ) }</dt>
						<dd>{ cloud.sites }</dd>
					</div>
				) }
				{ cloud.addonsGb > 0 && (
					<div>
						<dt>{ __( 'Space added', 'blubiq' ) }</dt>
						<dd>
							{ sprintf(
								/* translators: %d: Gigabytes. */
								__( '%d GB', 'blubiq' ),
								cloud.addonsGb
							) }
						</dd>
					</div>
				) }
				{ ! Number.isNaN( counted ) && (
					<div>
						<dt>{ __( 'Counted on', 'blubiq' ) }</dt>
						<dd>
							{ dateTime(
								Math.floor( counted / 1000 ),
								config.timezone
							) }
						</dd>
					</div>
				) }
			</dl>
		</Card>
	);
}
