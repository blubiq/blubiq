






import { TextControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Choice } from '../../ui/controls';
import { InfoToggle } from '../../ui/InfoTip';
import { TagField } from '../../ui/TagField';
import { Card } from '../../pixels/admin/ui';
import { errorText, securityApi } from './api';
import { planNeeded } from './format';
import { ActionButton } from './parts';
import { emailProblem, int, useSettingsDraft } from './useSettingsDraft';
import type { Notify, SecuritySettings, SettingsState } from './types';

export function ReportsView( {
	state,
	onState,
	onDirty,
	notify,
}: {
	state: SettingsState;
	onState: ( state: SettingsState ) => void;
	onDirty: ( dirty: boolean ) => void;
	notify: Notify;
} ) {
	const { draft, set, saveBar } = useSettingsDraft( {
		state,
		onState,
		onDirty,
		label: __( 'Save', 'blubiq' ),
		text: __( 'You changed reports and alerts.', 'blubiq' ),
	} );
	const { alerts, monitor, report } = draft;
	const ultra = 'ultra' === state.tier;
	
	const withBackup = state.reportParts?.includes( 'backup' ) ?? false;
	let reportSub = sprintf(
		/* translators: %s: Required level (SecurityULTRA). */
		__(
			'On the first of every month, an email for the client with the previous month. It is included in %s.',
			'blubiq'
		),
		planNeeded( 'ultra' )
	);
	if ( ultra && withBackup ) {
		reportSub = __(
			'On the first of every month, an email with the previous month: security (logins, blocks, firewall, updates, scans, how long the site was online, certificate) and bqBackup backups. Designed for the client: no links to the dashboard. The switch and addresses are the same as in bqBackup Settings.',
			'blubiq'
		);
	} else if ( ultra ) {
		reportSub = __(
			'On the first of every month, an email with the previous month: logins, blocks, firewall, updates, last scan, how long the site was online and the certificate. Designed for the client: no links to the dashboard.',
			'blubiq'
		);
	}

	const testEmail = async () => {
		try {
			const response = await securityApi.testEmail( alerts.to );
			notify( response.message, response.ok ? 'success' : 'error' );
		} catch ( error ) {
			notify(
				errorText( error, __( 'The email was not sent.', 'blubiq' ) ),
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
		<div className="zz-px-view zz-sec-reports">
			<Card
				id="zz-sec-alerts"
				title={ __( 'Email alerts', 'blubiq' ) }
				status={ alerts.enabled ? 'ok' : 'off' }
				sub={ __(
					'They go out with the service chosen in SMTP email.',
					'blubiq'
				) }
				actions={
					<ActionButton
						icon="send"
						disabled={ ! alerts.enabled }
						onClick={ testEmail }
					>
						{ __( 'Send a test email', 'blubiq' ) }
					</ActionButton>
				}
			>
				<InfoToggle
					label={ __( 'Send the alerts', 'blubiq' ) }
					checked={ alerts.enabled }
					onChange={ ( enabled ) => set( 'alerts', { enabled } ) }
				/>
				<TagField
					label={ __( 'To whom', 'blubiq' ) }
					help={
						alerts.to.length
							? undefined
							: sprintf(
									/* translators: %s: Default address. */
									__(
										'Empty: to the address for emails to the administrator (%s).',
										'blubiq'
									),
									state.adminTo.join( ', ' ) ||
										state.siteEmail ||
										'—'
								)
					}
					values={ alerts.to }
					validate={ emailProblem }
					normalize={ ( value ) => value.trim() }
					max={ 10 }
					disabled={ ! alerts.enabled }
					placeholder="sicurezza@esempio.it"
					onChange={ ( to ) => set( 'alerts', { to } ) }
				/>
				<InfoToggle
					label={ __( 'Login from a new device', 'blubiq' ) }
					info={ __(
						'When an administrator logs in from a browser or network they haven’t used in a while. The first login after activation doesn’t count: it is used to learn the devices.',
						'blubiq'
					) }
					checked={ alerts.newDevice }
					disabled={ ! alerts.enabled }
					onChange={ ( newDevice ) => set( 'alerts', { newDevice } ) }
				/>
				{ alerts.newDevice && (
					<div className="zz-sec-indent">
						<Choice
							label={ __( 'For whom', 'blubiq' ) }
							variant="segmented"
							allowUnset={ false }
							value={ alerts.newDeviceWho }
							options={ [
								{
									value: 'admins',
									label: __( 'Administrators', 'blubiq' ),
								},
								{
									value: 'editors',
									label: __( 'Editors too', 'blubiq' ),
								},
							] }
							onChange={ ( value ) =>
								set( 'alerts', {
									newDeviceWho:
										value as SecuritySettings[ 'alerts' ][ 'newDeviceWho' ],
								} )
							}
						/>
						<div className="zz-px-fields zz-sec-fields">
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								type="number"
								min={ 1 }
								max={ 365 }
								label={ __(
									'New if not used for (days)',
									'blubiq'
								) }
								value={ String( alerts.newDeviceDays ) }
								onChange={ ( value ) =>
									set( 'alerts', {
										newDeviceDays: int( value, 365 ),
									} )
								}
							/>
						</div>
						<InfoToggle
							label={ __(
								'Also alert the person who logged in',
								'blubiq'
							) }
							info={ __(
								'A copy of the email goes to the user’s address, so they can quickly notice a login that isn’t theirs.',
								'blubiq'
							) }
							checked={ alerts.notifyUser }
							onChange={ ( notifyUser ) =>
								set( 'alerts', { notifyUser } )
							}
						/>
					</div>
				) }
				<InfoToggle
					label={ __( 'Block of an IP or account', 'blubiq' ) }
					info={ __(
						'At most one email per hour for the same IP or account.',
						'blubiq'
					) }
					checked={ alerts.lockout }
					disabled={ ! alerts.enabled }
					onChange={ ( lockout ) => set( 'alerts', { lockout } ) }
				/>
				<InfoToggle
					label={ __(
						'Many failed attempts in a short time',
						'blubiq'
					) }
					info={ __(
						'Across the whole site, even from different IPs: it may be an attack from many connections. At most one email per hour.',
						'blubiq'
					) }
					checked={ alerts.bruteForce }
					disabled={ ! alerts.enabled }
					onChange={ ( bruteForce ) =>
						set( 'alerts', { bruteForce } )
					}
				/>
				{ alerts.bruteForce && (
					<div className="zz-px-fields zz-sec-fields zz-sec-indent">
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							min={ 5 }
							max={ 10000 }
							label={ __( 'Attempts', 'blubiq' ) }
							value={ String( alerts.bruteThreshold ) }
							onChange={ ( value ) =>
								set( 'alerts', {
									bruteThreshold: int( value, 10000 ),
								} )
							}
						/>
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							type="number"
							min={ 1 }
							max={ 1440 }
							label={ __( 'In how many minutes', 'blubiq' ) }
							value={ String( alerts.bruteMinutes ) }
							onChange={ ( value ) =>
								set( 'alerts', {
									bruteMinutes: int( value, 1440 ),
								} )
							}
						/>
					</div>
				) }
				<InfoToggle
					label={ __( 'New issues affecting the site', 'blubiq' ) }
					info={ __(
						'To all administrators and the addresses above, once for each new issue found by Issue updates, with what to do to fix it.',
						'blubiq'
					) }
					checked={ alerts.advisories }
					disabled={ ! alerts.enabled }
					onChange={ ( advisories ) =>
						set( 'alerts', { advisories } )
					}
				/>
				<div className="zz-px-fields zz-sec-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 1 }
						max={ 200 }
						label={ __( 'Alerts per day, at most', 'blubiq' ) }
						help={ __(
							'For blocks and attempts; logins from new devices always arrive.',
							'blubiq'
						) }
						value={ String( alerts.maxPerDay ) }
						disabled={ ! alerts.enabled }
						onChange={ ( value ) =>
							set( 'alerts', { maxPerDay: int( value, 200 ) } )
						}
					/>
				</div>
			</Card>

			<Card
				id="zz-sec-report"
				title={ __( 'Monthly report', 'blubiq' ) }
				status={ report.enabled ? 'ok' : 'off' }
				sub={ reportSub }
				actions={
					<ActionButton
						icon="send"
						disabled={ ! report.enabled }
						onClick={ preview }
					>
						{ __( 'Send me a preview', 'blubiq' ) }
					</ActionButton>
				}
			>
				<InfoToggle
					label={ __( 'Send the monthly report', 'blubiq' ) }
					checked={ report.enabled }
					onChange={ ( enabled ) => set( 'report', { enabled } ) }
				/>
				<TagField
					label={ __( 'Report to', 'blubiq' ) }
					help={
						report.to.length
							? undefined
							: __(
									'Empty: to the same addresses as the email alerts.',
									'blubiq'
								)
					}
					values={ report.to }
					validate={ emailProblem }
					normalize={ ( value ) => value.trim() }
					max={ 10 }
					disabled={ ! report.enabled }
					placeholder="cliente@esempio.it"
					onChange={ ( to ) => set( 'report', { to } ) }
				/>
			</Card>

			{   }
			<Card
				id="zz-sec-monitor"
				title={ __( 'Alerts if the site doesn’t respond', 'blubiq' ) }
				status={ monitor.enabled && ultra ? 'ok' : 'off' }
				sub={
					ultra
						? undefined
						: sprintf(
								/* translators: %s: Required level (SecurityULTRA). */
								__(
									'The outside check is included with %s.',
									'blubiq'
								),
								planNeeded( 'ultra' )
							)
				}
			>
				<InfoToggle
					label={ __(
						'Check from outside that the site is online',
						'blubiq'
					) }
					info={ __(
						'Every 5 minutes the blubiq server opens the site’s home page and checks the HTTPS certificate. If the site doesn’t respond for 10 minutes, when it comes back and when the certificate is about to expire, an email goes to the blubiq account and the addresses below.',
						'blubiq'
					) }
					checked={ monitor.enabled }
					disabled={ ! ultra }
					onChange={ ( enabled ) => set( 'monitor', { enabled } ) }
				/>
				<TagField
					label={ __( 'Also alert', 'blubiq' ) }
					help={ __(
						'Alerts always go to the blubiq account email: add here anyone else who should receive them.',
						'blubiq'
					) }
					values={ monitor.to }
					validate={ emailProblem }
					normalize={ ( value ) => value.trim() }
					max={ 10 }
					disabled={ ! ultra || ! monitor.enabled }
					placeholder="tecnico@esempio.it"
					onChange={ ( to ) => set( 'monitor', { to } ) }
				/>
			</Card>

			{ saveBar }
		</div>
	);
}
