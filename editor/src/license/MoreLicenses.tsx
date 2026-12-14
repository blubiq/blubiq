









import { useId, useState } from 'react';
import { __, sprintf } from '../i18n';
import { ApiError } from '../api/types';
import { zzConfirm } from '../ui/confirm';
import {
	activateLicense,
	removeLicense,
	type LicenseState,
	type MoreLicense,
	type MoreSlot,
} from './api';
import { LicenseIcon } from './icons';
import { ExternalButton, Fact } from './parts';
import { activationsText, expiryText, moreBadge } from './view';

interface Outcome {
	text: string;
	tone: 'ok' | 'warning' | 'error';
}

 
type Busy = '' | 'add' | `activate-${ MoreSlot }` | `remove-${ MoreSlot }`;








export function MoreLicenses( {
	state,
	onState,
}: {
	state: LicenseState;
	onState: ( next: LicenseState ) => void;
} ) {
	const [ busy, setBusy ] = useState< Busy >( '' );
	const [ outcome, setOutcome ] = useState< Outcome | null >( null );
	const [ typed, setTyped ] = useState( '' );
	const titleId = useId();
	const fieldId = useId();
	const live = state.service.live;

	const run = async (
		name: Busy,
		action: () => Promise< LicenseState >
	): Promise< boolean > => {
		setBusy( name );
		setOutcome( null );
		try {
			const next = await action();
			onState( next );
			if ( next.message ) {
				setOutcome( { text: next.message, tone: next.tone } );
			}
			return true;
		} catch ( error ) {
			setOutcome( {
				text:
					error instanceof ApiError
						? error.message
						: __( 'Something went wrong: try again.', 'blubiq' ),
				tone: 'error',
			} );
			return false;
		} finally {
			setBusy( '' );
		}
	};

	const add = async () => {
		if ( await run( 'add', () => activateLicense( typed ) ) ) {
			setTyped( '' );
		}
	};

	const remove = async ( item: MoreLicense ) => {
		const ok = await zzConfirm( {
			title: sprintf(
				/* translators: %s: Plan (BackupPro, SendULTRA…). */
				__( 'Remove the %s license from this site?', 'blubiq' ),
				item.planName
			),
			text: __(
				'The plugin goes back to the free tier and the activation is freed: you can use the license on another site. To reactivate it here you will need the key again.',
				'blubiq'
			),
			confirmLabel: __( 'Remove', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ok ) {
			await run( `remove-${ item.slot }`, () =>
				removeLicense( item.slot )
			);
		}
	};

	const busyClass = ( name: Busy ) =>
		busy === name ? ' zz-is-loading' : '';

	return (
		<section
			className="zz-license-card zz-license-more"
			aria-labelledby={ titleId }
		>
			<header className="zz-license-card__head">
				<span className="zz-license-card__icon">
					<LicenseIcon name="sparkles" size={ 22 } />
				</span>
				<div className="zz-license-card__title">
					<span className="zz-license-card__eyebrow">
						{ __( 'Other licenses', 'blubiq' ) }
					</span>
					<h3 id={ titleId }>
						{ __(
							'bqSend, bqSecurity, bqBackup and bqVideo',
							'blubiq'
						) }
					</h3>
				</div>
			</header>

			{ state.more.length === 0 && (
				<p className="zz-license-card__lead">
					{ __(
						'These plugins are bought separately even with blubiq: if you have one, add its key here and its features are also available in the blubiq pages.',
						'blubiq'
					) }
				</p>
			) }

			{ state.more.map( ( item ) => {
				const status = moreBadge( item );
				const active =
					item.status === 'active' || item.status === 'trial';
				return (
					<div key={ item.slot } className="zz-license-more__item">
						<div className="zz-license-more__head">
							<h4>{ item.planName }</h4>
							<span
								className={ `zz-admin-badge is-${ status.tone }` }
							>
								{ status.label }
							</span>
						</div>
						<dl className="zz-license-facts">
							<Fact icon="key" label={ __( 'Key', 'blubiq' ) }>
								<span className="zz-license-key">
									<code>{ item.masked }</code>
								</span>
							</Fact>
							{ ( active || item.status === 'expired' ) &&
								item.expiresText !== '' && (
									<Fact
										icon="calendar"
										label={ __( 'Expiration', 'blubiq' ) }
									>
										{ expiryText( item ) }
									</Fact>
								) }
							{ active && (
								<Fact
									icon="devices"
									label={ __( 'Activated sites', 'blubiq' ) }
								>
									{ activationsText( item.activations ) }
								</Fact>
							) }
						</dl>
						<div className="zz-license-actions">
							{ item.status === 'inactive' && (
								<button
									type="button"
									className={ `button button-primary${ busyClass(
										`activate-${ item.slot }`
									) }` }
									aria-busy={
										busy === `activate-${ item.slot }` ||
										undefined
									}
									disabled={ ! live || busy !== '' }
									onClick={ () =>
										run( `activate-${ item.slot }`, () =>
											activateLicense( '', item.slot )
										)
									}
								>
									<LicenseIcon name="key" size={ 16 } />
									{ __( 'Activate on this site', 'blubiq' ) }
								</button>
							) }
							{ item.renewUrl &&
								( active || item.status === 'expired' ) && (
									<ExternalButton
										href={ item.renewUrl }
										icon="sparkles"
										primary={ item.status === 'expired' }
									>
										{ __( 'Renew', 'blubiq' ) }
									</ExternalButton>
								) }
							{ item.accountUrl && (
								<ExternalButton
									href={ item.accountUrl }
									icon="external"
								>
									{ __( 'Manage subscription', 'blubiq' ) }
								</ExternalButton>
							) }
							<button
								type="button"
								className={ `button button-link-delete zz-license-actions__remove${ busyClass(
									`remove-${ item.slot }`
								) }` }
								aria-busy={
									busy === `remove-${ item.slot }` ||
									undefined
								}
								disabled={ busy !== '' }
								onClick={ () => remove( item ) }
							>
								<LicenseIcon name="unplug" size={ 16 } />
								{ __( 'Remove', 'blubiq' ) }
							</button>
						</div>
					</div>
				);
			} ) }

			<div className="zz-license-form">
				<label htmlFor={ fieldId }>
					{ __( 'Add a plugin key', 'blubiq' ) }
				</label>
				<div className="zz-license-form__row">
					<input
						id={ fieldId }
						type="text"
						autoComplete="off"
						spellCheck={ false }
						value={ typed }
						disabled={ ! live || busy !== '' }
						placeholder={ __(
							'bqSend, bqSecurity, bqBackup or bqVideo key',
							'blubiq'
						) }
						onChange={ ( event ) => setTyped( event.target.value ) }
						onKeyDown={ ( event ) => {
							
							if ( event.key === 'Enter' ) {
								event.preventDefault();
								if ( live && typed.trim() && ! busy ) {
									add();
								}
							}
						} }
					/>
					<button
						type="button"
						className={ `button${ busyClass( 'add' ) }` }
						aria-busy={ busy === 'add' || undefined }
						disabled={
							! live ||
							! typed.trim() ||
							( busy !== '' && busy !== 'add' )
						}
						onClick={ add }
					>
						{ __( 'Add', 'blubiq' ) }
					</button>
				</div>
			</div>

			<p
				className={ `zz-license-outcome${
					outcome ? ` is-${ outcome.tone }` : ''
				}` }
				role={ outcome?.tone === 'error' ? 'alert' : 'status' }
			>
				{ outcome && (
					<>
						<LicenseIcon
							name={ outcome.tone === 'ok' ? 'check' : 'alert' }
							size={ 16 }
						/>
						{ outcome.text }
					</>
				) }
			</p>
		</section>
	);
}
