







import { TextControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { InfoToggle } from '../../ui/InfoTip';
import { Select } from '../../ui/Select';
import { Card } from '../../pixels/admin/ui';
import { TwoFactorSection } from '../profile/TwoFactorSection';
import { number } from './format';
import { int, useSettingsDraft } from './useSettingsDraft';
import type {
	SecurityAdminConfig,
	SecurityState,
	SettingsState,
} from './types';

export function TwoFactorView( {
	config,
	overview,
	state,
	onState,
	onDirty,
}: {
	config: SecurityAdminConfig;
	 
	overview: SecurityState;
	state: SettingsState;
	onState: ( state: SettingsState ) => void;
	onDirty: ( dirty: boolean ) => void;
} ) {
	const { draft, set, saveBar } = useSettingsDraft( {
		state,
		onState,
		onDirty,
		label: __( 'Save', 'blubiq' ),
		text: __( 'You changed two-step verification.', 'blubiq' ),
	} );
	const { twoFactor } = draft;
	
	const live = state.settings.twoFactor.enabled;
	const admins = overview.twoFactor;

	return (
		<div className="zz-px-view zz-sec-2fa-view">
			<Card
				id="zz-sec-mine"
				title={ __( 'Your two-step verification', 'blubiq' ) }
				sub={ __(
					'On top of the password, a second step at every login. There are three ways and you can use more than one: a passkey (fingerprint, face or device PIN), an authenticator app on your phone or a code by email.',
					'blubiq'
				) }
			>
				{ live && config.twoFactor ? (
					<div className="zz-2fa zz-sec-2fa">
						<TwoFactorSection config={ config.twoFactor } />
					</div>
				) : (
					<p className="zz-px-muted">
						{ __(
							'Two-step verification is off for the whole site: turn it on below and save.',
							'blubiq'
						) }
					</p>
				) }
			</Card>

			<Card
				id="zz-sec-rules"
				title={ __( 'Site rules', 'blubiq' ) }
				status={ twoFactor.enabled ? 'ok' : 'off' }
				sub={
					live
						? sprintf(
								/* translators: 1: Administrators with verification, 2: Administrators. */
								__(
									'Administrators with verification on: %1$s of %2$s. Other users turn it on from their profile, in Users › Profile.',
									'blubiq'
								),
								number( admins.protected ),
								number( admins.admins )
							)
						: __(
								'Other users turn it on from their profile, in Users › Profile.',
								'blubiq'
							)
				}
			>
				<InfoToggle
					label={ __( 'Allow two-step verification', 'blubiq' ) }
					info={ __(
						'When off, the section disappears from the profile and login goes back to how it was, even for people who had turned it on (the codes stay saved). The application password, for XML-RPC and REST, remains a separate credential and always applies.',
						'blubiq'
					) }
					checked={ twoFactor.enabled }
					onChange={ ( enabled ) => set( 'twoFactor', { enabled } ) }
				/>
				<Select
					label={ __( 'Required for roles', 'blubiq' ) }
					help={ __(
						'Anyone with one of these roles who hasn’t turned it on, after the grace period, is taken to the setup on every dashboard page until they turn it on. Leave empty to make it optional for everyone.',
						'blubiq'
					) }
					multiple
					value={ twoFactor.requiredRoles }
					options={ state.roles ?? [] }
					disabled={ ! twoFactor.enabled }
					onChangeValues={ ( requiredRoles ) =>
						set( 'twoFactor', { requiredRoles } )
					}
				/>
				<div className="zz-px-fields zz-sec-fields">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 0 }
						max={ 90 }
						label={ __( 'Grace days', 'blubiq' ) }
						help={ __(
							'From when the role requires it. 0 to require it immediately.',
							'blubiq'
						) }
						value={ String( twoFactor.graceDays ) }
						disabled={ ! twoFactor.enabled }
						onChange={ ( value ) =>
							set( 'twoFactor', { graceDays: int( value, 90 ) } )
						}
					/>
				</div>
			</Card>

			{ saveBar }
		</div>
	);
}
