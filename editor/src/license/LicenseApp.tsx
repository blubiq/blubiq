








import { oldName } from '../legacy';
import { useEffect, useId, useRef, useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import { ApiError } from '../api/types';
import { Details } from '../ui/Collapse';
import { CopyTip, useCopied } from '../ui/CopyButton';
import { zzConfirm } from '../ui/confirm';
import {
	activateLicense,
	checkAccount,
	checkLicense,
	loadLicense,
	removeAccount,
	removeLicense,
	revealKey,
	type LicenseState,
} from './api';
import { LicenseIcon, type LicenseIconName } from './icons';
import { MoreLicenses } from './MoreLicenses';
import { PartnerCard } from './PartnerCard';
import { ExternalButton, Fact } from './parts';
import {
	accountBadge,
	accountResult,
	activationsText,
	badge,
	expiryText,
	isActive,
	notices,
	planName,
	serviceName,
} from './view';

type Busy = '' | 'activate' | 'check' | 'remove' | 'reveal';

interface Outcome {
	text: string;
	tone: 'ok' | 'warning' | 'error';
}

export function LicenseApp( { initial }: { initial: LicenseState } ) {
	const [ state, setState ] = useState< LicenseState >( initial );
	const [ busy, setBusy ] = useState< Busy >( '' );
	const [ outcome, setOutcome ] = useState< Outcome | null >( null );
	const [ typed, setTyped ] = useState( '' );
	const [ fullKey, setFullKey ] = useState( '' );
	const [ showKey, setShowKey ] = useState( false );
	const { copied, failed, copy } = useCopied();
	const root = useRef< HTMLDivElement >( null );
	const fieldId = useId();

	
	useEffect( () => {
		const element = root.current;
		if ( ! element ) {
			return;
		}
		let done = false;
		const refresh = () => {
			if ( done ) {
				return;
			}
			done = true;
			loadLicense( true )
				.then( setState )
				.catch( () => undefined );
		};
		if ( typeof window.IntersectionObserver === 'undefined' ) {
			refresh();
			return;
		}
		const observer = new window.IntersectionObserver( ( entries ) => {
			if ( entries.some( ( entry ) => entry.isIntersecting ) ) {
				observer.disconnect();
				refresh();
			}
		} );
		observer.observe( element );
		return () => observer.disconnect();
	}, [] );

	





	const run = async (
		name: Busy,
		action: () => Promise< LicenseState >
	): Promise< boolean > => {
		setBusy( name );
		setOutcome( null );
		try {
			const next = await action();
			setState( next );
			setFullKey( '' );
			setShowKey( false );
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

	const activate = async ( key: string ) => {
		if ( await run( 'activate', () => activateLicense( key ) ) ) {
			setTyped( '' );
		}
	};

	const remove = async () => {
		const active = isActive( state );
		let text: string = __(
			'blubiq forgets the key and stays on the free version.',
			'blubiq'
		);
		if ( active ) {
			text = state.key.constant
				? __(
						'The site goes back to the free version and the activation is freed for another site. The key stays in wp-config.php: to reactivate it here, one click is enough.',
						'blubiq'
					)
				: __(
						'The site goes back to the free version and the activation is freed: you can use the license on another site. To reactivate it here you will need the key again.',
						'blubiq'
					);
		}
		const ok = await zzConfirm( {
			title: active
				? __( 'Deactivate the license on this site?', 'blubiq' )
				: __( 'Remove the license from this site?', 'blubiq' ),
			text,
			confirmLabel: active
				? __( 'Deactivate', 'blubiq' )
				: __( 'Remove', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ok ) {
			await run( 'remove', removeLicense );
		}
	};

	 
	const loadKey = async (): Promise< string > => {
		if ( fullKey ) {
			return fullKey;
		}
		setBusy( 'reveal' );
		try {
			const { key } = await revealKey();
			setFullKey( key );
			return key;
		} catch ( error ) {
			setOutcome( {
				text:
					error instanceof ApiError
						? error.message
						: __( 'Something went wrong: try again.', 'blubiq' ),
				tone: 'error',
			} );
			return '';
		} finally {
			setBusy( '' );
		}
	};

	const toggleKey = async () => {
		if ( showKey ) {
			setShowKey( false );
		} else if ( await loadKey() ) {
			setShowKey( true );
		}
	};

	const copyKey = async () => {
		await copy( loadKey );
	};

	const active = isActive( state );
	const status = badge( state );
	const live = state.service.live;
	const shown =
		state.key.set && state.licensed !== 'free'
			? state.licensed
			: state.plan;
	const paid = shown !== 'free';
	const busyClass = ( name: Busy ) =>
		busy === name ? ' zz-is-loading' : '';
	const showDates =
		state.key.set &&
		( active || state.status === 'expired' ) &&
		state.expiresText !== '';

	return (
		<div className="zz-license" ref={ root }>
			<section
				className="zz-license-card"
				aria-labelledby={ `${ fieldId }-plan` }
			>
				<header className="zz-license-card__head">
					<span
						className={ `zz-license-card__icon${
							paid ? ' is-paid' : ''
						}` }
					>
						<LicenseIcon
							name={ paid ? 'crown' : 'key' }
							size={ 22 }
						/>
					</span>
					<div className="zz-license-card__title">
						<span className="zz-license-card__eyebrow">
							{ __( 'Version', 'blubiq' ) }
						</span>
						<h3 id={ `${ fieldId }-plan` }>
							{ planName( shown ) }
						</h3>
					</div>
					<span className={ `zz-admin-badge is-${ status.tone }` }>
						{ status.label }
					</span>
				</header>

				{ ! state.key.set && (
					<p className="zz-license-card__lead">
						{ __(
							'You are using the free version of blubiq: everything you see works, with no time limit.',
							'blubiq'
						) }
					</p>
				) }
				{ state.key.set && shown !== state.plan && (
					<p className="zz-license-card__lead">
						{ sprintf(
							/* translators: %s: Plan name. */
							__(
								'blubiq is now running the %s version.',
								'blubiq'
							),
							planName( state.plan )
						) }
					</p>
				) }

				{ notices( state ).map( ( notice, index ) => (
					<div
						key={ index }
						className={ `zz-license-notice is-${ notice.tone }` }
					>
						<LicenseIcon
							name={ notice.tone === 'info' ? 'info' : 'alert' }
							size={ 16 }
						/>
						<p>{ notice.text }</p>
					</div>
				) ) }

				{ state.key.set && (
					<dl className="zz-license-facts">
						<Fact icon="key" label={ __( 'Key', 'blubiq' ) }>
							<span className="zz-license-key">
								<code>
									{ showKey && fullKey
										? fullKey
										: state.key.masked }
								</code>
								{ state.key.constant ? (
									<span className="zz-license-muted">
										{ __( 'in wp-config.php', 'blubiq' ) }
									</span>
								) : (
									<>
										<button
											type="button"
											className="button button-small"
											disabled={ busy !== '' }
											aria-pressed={ showKey }
											onClick={ toggleKey }
										>
											<LicenseIcon
												name={
													showKey ? 'eye-off' : 'eye'
												}
												size={ 14 }
											/>
											{ showKey
												? __( 'Hide', 'blubiq' )
												: __( 'Show', 'blubiq' ) }
										</button>
										<CopyTip
											label={ __(
												'Copy the key',
												'blubiq'
											) }
											copied={ copied }
											failed={ failed }
										>
											<button
												type="button"
												className={ `button button-small${
													copied ? ' zz-copied' : ''
												}` }
												disabled={ busy !== '' }
												onClick={ copyKey }
											>
												<LicenseIcon
													name={
														copied
															? 'check'
															: 'copy'
													}
													size={ 14 }
												/>
												{ __( 'Copy', 'blubiq' ) }
											</button>
										</CopyTip>
									</>
								) }
							</span>
						</Fact>
						{ showDates && (
							<Fact
								icon="calendar"
								label={
									state.status === 'trial'
										? __( 'Trial end', 'blubiq' )
										: __( 'Expiration', 'blubiq' )
								}
							>
								{ expiryText( state ) }
							</Fact>
						) }
						{ showDates && state.status !== 'trial' && (
							<Fact
								icon="repeat"
								label={ __( 'Auto-renewal', 'blubiq' ) }
							>
								{ state.autoRenew
									? __( 'Yes', 'blubiq' )
									: __( 'No', 'blubiq' ) }
							</Fact>
						) }
						{ active && (
							<Fact
								icon="devices"
								label={ __( 'Activated sites', 'blubiq' ) }
							>
								{ activationsText( state.activations ) }
							</Fact>
						) }
						{ state.customer && (
							<Fact
								icon="user"
								label={ __( 'Issued to', 'blubiq' ) }
							>
								{ state.customer }
							</Fact>
						) }
						{ state.checkedText && (
							<Fact
								icon="refresh"
								label={ __( 'Last check', 'blubiq' ) }
							>
								{ state.checkedText }
							</Fact>
						) }
					</dl>
				) }

				{ ! state.key.set && (
					<div className="zz-license-form">
						<label htmlFor={ fieldId }>
							{ __( 'License key', 'blubiq' ) }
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
									'Paste the key you received by email',
									'blubiq'
								) }
								onChange={ ( event ) =>
									setTyped( event.target.value )
								}
								onKeyDown={ ( event ) => {
									
									if ( event.key === 'Enter' ) {
										event.preventDefault();
										if ( live && typed.trim() && ! busy ) {
											activate( typed );
										}
									}
								} }
							/>
							<button
								type="button"
								className={ `button button-primary${ busyClass(
									'activate'
								) }` }
								aria-busy={ busy === 'activate' || undefined }
								disabled={
									! live ||
									! typed.trim() ||
									( busy !== '' && busy !== 'activate' )
								}
								onClick={ () => activate( typed ) }
							>
								{ __( 'Activate the license', 'blubiq' ) }
							</button>
						</div>
						{ state.service.buyUrl && (
							<p className="zz-license-form__buy">
								{ __( 'Don’t have a license yet?', 'blubiq' ) }{ ' ' }
								<a
									href={ state.service.buyUrl }
									target="_blank"
									rel="noopener noreferrer"
								>
									{ __( 'Buy a license', 'blubiq' ) }
								</a>
							</p>
						) }
					</div>
				) }

				{ state.key.set && (
					<div className="zz-license-actions">
						{ state.status === 'inactive' && (
							<button
								type="button"
								className={ `button button-primary${ busyClass(
									'activate'
								) }` }
								aria-busy={ busy === 'activate' || undefined }
								disabled={
									! live ||
									( busy !== '' && busy !== 'activate' )
								}
								onClick={ () => activate( '' ) }
							>
								<LicenseIcon name="key" size={ 16 } />
								{ __( 'Activate on this site', 'blubiq' ) }
							</button>
						) }
						{ state.renewUrl &&
							( active || state.status === 'expired' ) && (
								<ExternalButton
									href={ state.renewUrl }
									icon="sparkles"
									primary={ state.status === 'expired' }
								>
									{ __( 'Renew', 'blubiq' ) }
								</ExternalButton>
							) }
						{ state.accountUrl && (
							<ExternalButton
								href={ state.accountUrl }
								icon="external"
							>
								{ __( 'Manage subscription', 'blubiq' ) }
							</ExternalButton>
						) }
						{ state.status !== 'inactive' && (
							<button
								type="button"
								className={ `button${ busyClass( 'check' ) }` }
								aria-busy={ busy === 'check' || undefined }
								disabled={ busy !== '' && busy !== 'check' }
								onClick={ () => run( 'check', checkLicense ) }
							>
								<LicenseIcon name="refresh" size={ 16 } />
								{ __( 'Check now', 'blubiq' ) }
							</button>
						) }
						<button
							type="button"
							className={ `button button-link-delete zz-license-actions__remove${ busyClass(
								'remove'
							) }` }
							aria-busy={ busy === 'remove' || undefined }
							disabled={ busy !== '' && busy !== 'remove' }
							onClick={ remove }
						>
							<LicenseIcon name="unplug" size={ 16 } />
							{ active
								? __( 'Deactivate on this site', 'blubiq' )
								: __( 'Remove the license', 'blubiq' ) }
						</button>
					</div>
				) }

				<p
					className={ `zz-license-outcome${
						outcome ? ` is-${ outcome.tone }` : ''
					}` }
					role={ outcome?.tone === 'error' ? 'alert' : 'status' }
				>
					{ outcome && (
						<>
							<LicenseIcon
								name={
									outcome.tone === 'ok' ? 'check' : 'alert'
								}
								size={ 16 }
							/>
							{ outcome.text }
						</>
					) }
				</p>
			</section>

			{ state.key.set && (
				<MoreLicenses state={ state } onState={ setState } />
			) }

			<AccountCard state={ state } onState={ setState } />

			<PartnerCard state={ state } onState={ setState } />

			{ ! active && <PaidPlans buyUrl={ state.service.buyUrl } /> }

			<Privacy state={ state } />
		</div>
	);
}










function AccountCard( {
	state,
	onState,
}: {
	state: LicenseState;
	onState: ( next: LicenseState ) => void;
} ) {
	const account = state.account;
	const [ busy, setBusy ] = useState< '' | 'check' | 'remove' >( '' );
	const [ outcome, setOutcome ] = useState< Outcome | null >( null );
	const titleId = useId();

	
	useEffect( () => {
		const url = new URL( window.location.href );
		const param = [ 'blubiq-account', oldName( 'blubiq-account' ) ].find(
			( name ) => url.searchParams.has( name )
		);
		if ( ! param ) {
			return;
		}
		const result = accountResult( url.searchParams.get( param ) ?? '' );
		url.searchParams.delete( 'blubiq-account' );
		url.searchParams.delete( oldName( 'blubiq-account' ) );
		window.history.replaceState( null, '', url.toString() );
		if ( result ) {
			setOutcome( result );
		}
	}, [] );

	const run = async (
		name: 'check' | 'remove',
		action: () => Promise< LicenseState >
	) => {
		setBusy( name );
		setOutcome( null );
		try {
			const next = await action();
			onState( next );
			if ( next.message ) {
				setOutcome( { text: next.message, tone: next.tone } );
			}
		} catch ( error ) {
			setOutcome( {
				text:
					error instanceof ApiError
						? error.message
						: __( 'Something went wrong: try again.', 'blubiq' ),
				tone: 'error',
			} );
		} finally {
			setBusy( '' );
		}
	};

	const remove = async () => {
		const ok = await zzConfirm( {
			title: __(
				'Disconnect the site from the blubiq account?',
				'blubiq'
			),
			text: account.agency
				? __(
						'The site no longer uses your account’s services. The agency that manages it stays connected.',
						'blubiq'
					)
				: __(
						'The site no longer uses your account’s services, such as the email sending server. You can connect it again whenever you want.',
						'blubiq'
					),
			confirmLabel: __( 'Disconnect', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ok ) {
			await run( 'remove', removeAccount );
		}
	};

	const status = accountBadge( account );
	const person = account.connected ? account.account : null;
	const busyClass = ( name: 'check' | 'remove' ) =>
		busy === name ? ' zz-is-loading' : '';

	return (
		<section
			className="zz-license-card zz-license-account"
			aria-labelledby={ titleId }
		>
			<header className="zz-license-card__head">
				<span className="zz-license-card__icon">
					<LicenseIcon name="user" size={ 22 } />
				</span>
				<div className="zz-license-card__title">
					<span className="zz-license-card__eyebrow">
						{ __( 'blubiq account', 'blubiq' ) }
					</span>
					<h3 id={ titleId }>
						{ person
							? person.name || person.email
							: __( 'Connect to blubiq', 'blubiq' ) }
					</h3>
				</div>
				<span className={ `zz-admin-badge is-${ status.tone }` }>
					{ status.label }
				</span>
			</header>

			{ ! person && (
				<p className="zz-license-card__lead">
					{ account.available
						? __(
								'Connect the site to your blubiq account to use the services that run on zen0lab servers, such as the email sending server. If you don’t have an account, you create one during the connection.',
								'blubiq'
							)
						: __(
								'The connection with the blubiq account is coming: for now the site works without it.',
								'blubiq'
							) }
				</p>
			) }

			{ person && (
				<dl className="zz-license-facts">
					<Fact icon="user" label={ __( 'Account', 'blubiq' ) }>
						{ person.email }
					</Fact>
					{ account.agency && (
						<Fact icon="shield" label={ __( 'Agency', 'blubiq' ) }>
							{ account.agency.name }
						</Fact>
					) }
					<Fact icon="sparkles" label={ __( 'Services', 'blubiq' ) }>
						{ account.services.length
							? account.services.map( serviceName ).join( ', ' )
							: __( 'None for now', 'blubiq' ) }
					</Fact>
					{ ! account.verified && (
						<Fact icon="shield" label={ __( 'Domain', 'blubiq' ) }>
							{ __(
								'Staging site: sender, quotas and domain reputation stay off.',
								'blubiq'
							) }
						</Fact>
					) }
					{ account.checkedText && (
						<Fact
							icon="refresh"
							label={ __( 'Checked', 'blubiq' ) }
						>
							{ account.checkedText }
						</Fact>
					) }
				</dl>
			) }

			{ ( person || account.available ) && (
				<div className="zz-license-actions">
					{ ! person && (
						<a
							className="button button-primary"
							href={ account.connectUrl }
						>
							<LicenseIcon name="user" size={ 16 } />
							{ __( 'Connect to blubiq', 'blubiq' ) }
						</a>
					) }
					{ person && (
						<button
							type="button"
							className={ `button${ busyClass( 'check' ) }` }
							aria-busy={ busy === 'check' || undefined }
							disabled={ busy !== '' && busy !== 'check' }
							onClick={ () => run( 'check', checkAccount ) }
						>
							<LicenseIcon name="refresh" size={ 16 } />
							{ __( 'Check now', 'blubiq' ) }
						</button>
					) }
					{ person && (
						<button
							type="button"
							className={ `button button-link-delete zz-license-actions__remove${ busyClass(
								'remove'
							) }` }
							aria-busy={ busy === 'remove' || undefined }
							disabled={ busy !== '' && busy !== 'remove' }
							onClick={ remove }
						>
							<LicenseIcon name="unplug" size={ 16 } />
							{ __( 'Disconnect', 'blubiq' ) }
						</button>
					) }
				</div>
			) }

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








function PaidPlans( { buyUrl }: { buyUrl: string } ) {
	const plans: {
		key: string;
		icon: LicenseIconName;
		name: string;
		items: string[];
	}[] = [
		{
			key: 'free',
			icon: 'key',
			name: _x( 'Free', 'feminine, license', 'blubiq' ),
			items: [
				__( 'Full editor with the design system', 'blubiq' ),
				__( 'Basic widgets and sections', 'blubiq' ),
				__(
					'Switching from Elementor, Divi, Bricks and Breakdance',
					'blubiq'
				),
			],
		},
		{
			key: 'pro',
			icon: 'crown',
			name: 'bqPro',
			items: [
				__( 'The whole library, kits and templates', 'blubiq' ),
				__( 'Header, footer, popups and dynamic content', 'blubiq' ),
				__( 'Forms with integrations', 'blubiq' ),
				__( 'One site', 'blubiq' ),
			],
		},
		{
			key: 'plus',
			icon: 'crown',
			name: 'bqPlus',
			items: [
				__( 'Shop with WooCommerce', 'blubiq' ),
				__( 'Unlimited bookings and languages', 'blubiq' ),
				__( 'Ready-made full sites', 'blubiq' ),
				__( 'Five sites', 'blubiq' ),
			],
		},
		{
			key: 'suite',
			icon: 'sparkles',
			name: 'bqSuite',
			items: [
				__( 'Fast builder: from PDF or Figma to site', 'blubiq' ),
				__( 'Twenty sites', 'blubiq' ),
			],
		},
		{
			key: 'agency',
			icon: 'sparkles',
			name: 'bqAgency',
			items: [
				__( 'blubiq service for clients’ sites', 'blubiq' ),
				__( 'Client mode with permissions', 'blubiq' ),
				__( 'Unlimited sites', 'blubiq' ),
			],
		},
		{
			key: 'enterprise',
			icon: 'sparkles',
			name: 'bqEnterprise',
			items: [
				__( 'Everything in bqAgency ULTRA', 'blubiq' ),
				__(
					'bqSend, bqSecurity, bqBackup and bqVideo at the ULTRA level',
					'blubiq'
				),
				__( 'Courses on five sites', 'blubiq' ),
			],
		},
	];
	return (
		<section className="zz-license-plans">
			<h3>{ __( 'What the paid version will have', 'blubiq' ) }</h3>
			<p className="zz-license-muted">
				{ __(
					'Today nothing is locked and the split between plans may still change. bqSend, bqSecurity, bqBackup and bqVideo are bought separately; bqEnterprise includes them all at the ULTRA level.',
					'blubiq'
				) }
			</p>
			<div className="zz-license-plans__grid">
				{ plans.map( ( plan ) => (
					<div key={ plan.key } className="zz-license-plan">
						<h4>
							<LicenseIcon name={ plan.icon } size={ 16 } />
							{ plan.name }
						</h4>
						<ul>
							{ plan.items.map( ( item ) => (
								<li key={ item }>
									<LicenseIcon name="check" size={ 14 } />
									{ item }
								</li>
							) ) }
						</ul>
					</div>
				) ) }
			</div>
			{ buyUrl && (
				<p>
					<ExternalButton href={ buyUrl } icon="crown" primary>
						{ __( 'Buy a license', 'blubiq' ) }
					</ExternalButton>
				</p>
			) }
		</section>
	);
}







function Privacy( { state }: { state: LicenseState } ) {
	return (
		<Details
			defaultOpen={ false }
			className="zz-license-privacy"
			summary={
				<>
					<LicenseIcon name="shield" size={ 16 } />
					<span className="zz-license-privacy__label">
						{ __( 'What we send to zen0lab', 'blubiq' ) }
					</span>
					<span className="zz-chevron zz-license-privacy__chevron">
						<LicenseIcon name="chevron" size={ 16 } />
					</span>
				</>
			}
		>
			<p>
				{ __(
					'When you activate the license, and then once a day to check it, blubiq sends zen0lab’s license service only this data:',
					'blubiq'
				) }
			</p>
			<ul>
				<li>
					{ __( 'the site address:', 'blubiq' ) }{ ' ' }
					<code>{ state.site.domain }</code>
				</li>
				<li>{ __( 'the license key;', 'blubiq' ) }</li>
				<li>
					{ __( 'the blubiq version:', 'blubiq' ) }{ ' ' }
					<code>{ state.site.version }</code>
				</li>
				<li>
					{ __(
						'a random code for this installation, which tells the site apart among activations:',
						'blubiq'
					) }{ ' ' }
					<code>{ state.site.install }</code>
				</li>
				<li>
					{ state.site.local
						? __(
								'that it is a staging site (yes): local and staging sites may not count among activations.',
								'blubiq'
							)
						: __(
								'whether it is a staging site (no): local and staging sites may not count among activations.',
								'blubiq'
							) }
				</li>
			</ul>
			<p>
				{ __(
					'No content, users, visitors or statistics. The service’s responses are signed and blubiq checks the signature: nobody can pose as zen0lab to change your license. Without a key, blubiq only asks whether the service is there, with no site data.',
					'blubiq'
				) }
			</p>
		</Details>
	);
}
