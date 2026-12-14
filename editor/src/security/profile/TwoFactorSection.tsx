






















import { useEffect, useState } from 'react';
import { __, sprintf, _x } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { CopyTip, useCopied } from '../../ui/CopyButton';
import { zzConfirm } from '../../ui/confirm';
import {
	twoFactorApi,
	type MethodResponse,
	type Passkey,
	type ProfileConfig,
	type SetupData,
	type TwoFactorStatus,
} from './api';
import { appCode, looksLikeCode, recoveryText } from './format';
import './profile.css';
import { ProSlot } from '../../proSlots';
import { ProCrown } from './ProCrown';
import type { Panel, TwoFactorSlotProps } from './slots';
import { uiLocale } from '../../ui/locale';

 
const errorText = ( error: unknown ): string =>
	( error as { message?: string } )?.message ||
	__( 'The operation could not be completed: try again.', 'blubiq' );

 
function download( filename: string, text: string ): void {
	const blob = new Blob( [ text ], { type: 'text/plain;charset=utf-8' } );
	const link = document.createElement( 'a' );
	link.href = URL.createObjectURL( blob );
	link.download = filename;
	document.body.appendChild( link );
	link.click();
	link.remove();
	window.setTimeout( () => URL.revokeObjectURL( link.href ), 1000 );
}

 
const day = ( time: number ): string =>
	new Intl.DateTimeFormat( uiLocale(), {
		dateStyle: 'long',
	} ).format( new Date( time * 1000 ) );

 
const methodNames = ( status: TwoFactorStatus ): string =>
	status.methods
		.map(
			( method ) =>
				( {
					passkey: __( 'passkey', 'blubiq' ),
					totp: __( 'authenticator app', 'blubiq' ),
					email: __( 'email code', 'blubiq' ),
				} )[ method ]
		)
		.join( ', ' );

export function TwoFactorSection( { config }: { config: ProfileConfig } ) {
	const [ status, setStatus ] = useState< TwoFactorStatus >( config.status );
	const [ panel, setPanel ] = useState< Panel >( 'none' );
	const [ setup, setSetup ] = useState< SetupData | null >( null );
	const [ codes, setCodes ] = useState< string[] | null >( null );
	const [ code, setCode ] = useState( '' );
	const [ name, setName ] = useState( '' );
	const [ removing, setRemoving ] = useState< Passkey | null >( null );
	const [ wait, setWait ] = useState( 0 );
	const [ busy, setBusy ] = useState( false );
	const [ message, setMessage ] = useState( '' );
	const [ error, setError ] = useState( '' );
	const { copied, failed, copy: copyCodes } = useCopied();
	const self = config.self;

	const site =
		document.title.split( '‹' ).pop()?.split( '—' )[ 0 ]?.trim() ?? '';

	
	useEffect( () => {
		if ( wait <= 0 ) {
			return;
		}
		const timer = window.setTimeout( () => setWait( wait - 1 ), 1000 );
		return () => window.clearTimeout( timer );
	}, [ wait ] );

	const open = ( next: Panel ) => {
		setError( '' );
		setMessage( '' );
		setCode( '' );
		setPanel( panel === next ? 'none' : next );
	};

	const close = ( text: string ) => {
		setCode( '' );
		setName( '' );
		setPanel( 'none' );
		setMessage( text );
	};

	 
	const run = async ( action: () => Promise< void > ) => {
		setBusy( true );
		setError( '' );
		try {
			await action();
		} catch ( failure ) {
			setError( errorText( failure ) );
			const retry = ( failure as { data?: { wait?: number } } )?.data
				?.wait;
			if ( retry ) {
				setWait( retry );
			}
		} finally {
			setBusy( false );
		}
	};

	 
	const added = ( response: MethodResponse, text: string ) => {
		setStatus( response.status );
		if ( response.recoveryCodes.length ) {
			setCodes( response.recoveryCodes );
		}
		close( text );
	};

	const start = () =>
		run( async () => {
			setCodes( null );
			setSetup( await twoFactorApi.setup() );
			setCode( '' );
			setPanel( 'setup' );
		} );

	const confirmSetup = () =>
		run( async () => {
			added(
				await twoFactorApi.enable( appCode( code ) ),
				__( 'Authenticator app turned on.', 'blubiq' )
			);
			setSetup( null );
		} );

	const removeMethod = ( method: 'totp' | 'email' ) =>
		run( async () => {
			const response = await twoFactorApi.remove( method, code.trim() );
			setStatus( response.status );
			close(
				'totp' === method
					? __( 'Authenticator app removed.', 'blubiq' )
					: __( 'Email code turned off.', 'blubiq' )
			);
		} );

	 
	const deletePasskey = async ( passkey: Passkey, withCode = false ) => {
		const last =
			status.methods.length === 1 && status.passkeys.length === 1;
		if ( last && ! withCode ) {
			setRemoving( passkey );
			open( 'passkey-delete' );
			return;
		}
		if ( ! withCode ) {
			const ok = await zzConfirm( {
				title: __( 'Delete the passkey?', 'blubiq' ),
				text: sprintf(
					/* translators: %s: Passkey name. */
					__(
						'“%s” will no longer be used to log in. Also remove it from the device or password manager.',
						'blubiq'
					),
					passkey.name
				),
				confirmLabel: __( 'Delete', 'blubiq' ),
				tone: 'danger',
			} );
			if ( ! ok ) {
				return;
			}
		}
		await run( async () => {
			const response = await twoFactorApi.passkeyDelete(
				passkey.id,
				code.trim()
			);
			setStatus( response.status );
			setRemoving( null );
			close( __( 'Passkey deleted.', 'blubiq' ) );
		} );
	};

	const regenerate = () =>
		run( async () => {
			const response = await twoFactorApi.recovery( code.trim() );
			setStatus( response.status );
			setCodes( response.recoveryCodes );
			close(
				__( 'New codes: the previous ones no longer work.', 'blubiq' )
			);
		} );

	const disable = () =>
		run( async () => {
			if ( ! self ) {
				const ok = await zzConfirm( {
					title: __( 'Turn off verification?', 'blubiq' ),
					text: sprintf(
						/* translators: %s: User name. */
						__(
							'%s will be able to log in again with the password only, until they turn it back on. Apps, email code and passkeys are removed.',
							'blubiq'
						),
						config.name
					),
					confirmLabel: __( 'Deactivate', 'blubiq' ),
					tone: 'warning',
				} );
				if ( ! ok ) {
					return;
				}
			}
			const response = await twoFactorApi.disable(
				config.userId,
				code.trim()
			);
			setStatus( response.status );
			setCodes( null );
			close( __( 'Two-step verification turned off.', 'blubiq' ) );
		} );

	const copy = async () => {
		if (
			! ( await copyCodes(
				recoveryText( codes ?? [], site, config.name )
			) )
		) {
			setError(
				__( 'I can’t copy: select the codes by hand.', 'blubiq' )
			);
		}
	};

	const codeField = ( id: string, help: string ) => (
		<p>
			<label htmlFor={ id }>{ help }</label>
			<br />
			<input
				id={ id }
				type="text"
				className="regular-text zz-2fa__code"
				inputMode="text"
				autoComplete="one-time-code"
				autoCapitalize="off"
				spellCheck={ false }
				maxLength={ 32 }
				value={ code }
				onChange={ ( event ) => setCode( event.target.value ) }
			/>
		</p>
	);

	 
	const slot = (
		part: TwoFactorSlotProps[ 'part' ]
	): TwoFactorSlotProps => ( {
		part,
		status,
		self,
		busy,
		panel,
		open,
		setPanel,
		run,
		added,
		setMessage,
		setCodes,
		code,
		setCode,
		passkeyName: name,
		setPasskeyName: setName,
		wait,
		setWait,
		codeField,
	} );

	 
	const emailButton = () => (
		<ProSlot< TwoFactorSlotProps >
			name="twoFactor.email"
			{ ...slot( 'send' ) }
			fallback={ null }
		/>
	);

	 
	const crown = (
		<ProCrown level={ status.proLevel } text={ status.proLock } />
	);

	 
	const confirmPanel = (
		id: string,
		text: string,
		label: string,
		action: () => void,
		destructive = false
	) => (
		<div className="zz-2fa__panel">
			<p>{ text }</p>
			{ codeField( `${ id }-code`, __( 'Code', 'blubiq' ) ) }
			<p className="zz-2fa__actions">
				<button
					type="button"
					className={ `button ${
						destructive ? 'button-link-delete' : 'button-primary'
					}` }
					disabled={ busy || ! looksLikeCode( code ) }
					onClick={ action }
				>
					{ label }
				</button>
				{ status.pro && status.email && emailButton() }
			</p>
		</div>
	);

	const codeHelp = status.email
		? __(
				'To confirm, enter a code from the app, one sent by email or a recovery code.',
				'blubiq'
			)
		: __(
				'To confirm, enter a code from the app or a recovery code.',
				'blubiq'
			);

	let stateText: string = __( 'Not active.', 'blubiq' );
	if ( status.broken && ! status.enabled ) {
		stateText = __(
			'It was active but the secret can no longer be read (the WordPress salts have changed): turn it off and set it up again.',
			'blubiq'
		);
	} else if ( status.enabled ) {
		stateText = sprintf(
			/* translators: 1: Date, 2: Active methods, 3: Recovery codes left. */
			__(
				'Active since %1$s with: %2$s. Recovery codes left: %3$d.',
				'blubiq'
			),
			status.since ? day( status.since ) : '—',
			methodNames( status ),
			status.recoveryLeft
		);
	}

	const methodRow = (
		title: string,
		text: string,
		on: boolean,
		actions: React.ReactNode
	) => (
		<div className="zz-2fa__method">
			<div className="zz-2fa__method-text">
				<strong>{ title }</strong>{ ' ' }
				<span className={ `zz-2fa__badge${ on ? ' is-on' : '' }` }>
					{ on
						? __( 'Active', 'blubiq' )
						: _x( 'Off', 'status, masculine', 'blubiq' ) }
				</span>
				<span className="description">{ text }</span>
			</div>
			{ actions && <div className="zz-2fa__actions">{ actions }</div> }
		</div>
	);

	return (
		<div className="zz-2fa__body">
			<p className="zz-2fa__state" aria-live="polite">
				{ stateText }
			</p>
			{ status.required && ! status.enabled && (
				<p className="zz-2fa__note">
					{ status.graceEnds && status.graceEnds * 1000 > Date.now()
						? sprintf(
								/* translators: %s: Date. */
								__(
									'Your role requires two-step verification: turn it on by %s.',
									'blubiq'
								),
								day( status.graceEnds )
							)
						: __(
								'Your role requires two-step verification: turn it on to keep using the dashboard.',
								'blubiq'
							) }
				</p>
			) }
			{ message && (
				<p className="zz-2fa__ok" role="status">
					{ message }
				</p>
			) }
			{ error && (
				<p className="zz-2fa__error" role="alert">
					{ error }
				</p>
			) }

			<div className="zz-2fa__methods">
				{   }
				{ methodRow(
					__( 'Passkey', 'blubiq' ),
					__(
						'You log in with a fingerprint, face, device PIN or security key. It is the safest method: there is no code to steal.',
						'blubiq'
					),
					status.methods.includes( 'passkey' ),
					<ProSlot< TwoFactorSlotProps >
						name="twoFactor.passkeys"
						{ ...slot( 'button' ) }
						fallback={ crown }
					/>
				) }
				{ status.passkeys.length > 0 && (
					<ul className="zz-2fa__passkeys">
						{ status.passkeys.map( ( passkey ) => (
							<li key={ passkey.id }>
								<span>
									<strong>{ passkey.name }</strong>
									<span className="description">
										{ [
											sprintf(
												/* translators: %s: Date. */
												__( 'Added on %s', 'blubiq' ),
												day( passkey.created )
											),
											passkey.used
												? sprintf(
														/* translators: %s: Date. */
														__(
															'last used on %s',
															'blubiq'
														),
														day( passkey.used )
													)
												: __( 'never used', 'blubiq' ),
										].join( ' · ' ) }
									</span>
								</span>
								{ self && (
									<button
										type="button"
										className="button button-link-delete"
										disabled={ busy }
										onClick={ () =>
											void deletePasskey( passkey )
										}
									>
										{ __( 'Delete', 'blubiq' ) }
									</button>
								) }
							</li>
						) ) }
					</ul>
				) }
				<ProSlot< TwoFactorSlotProps >
					name="twoFactor.passkeys"
					{ ...slot( 'panel' ) }
					fallback={ null }
				/>
				<Collapse
					open={ panel === 'passkey-delete' && removing !== null }
					id="zz-2fa-passkey-delete"
				>
					{ removing &&
						confirmPanel(
							'zz-2fa-passkey-delete',
							__(
								'It is your last method: deleting it turns verification off. To confirm, enter a recovery code.',
								'blubiq'
							),
							__( 'Delete the passkey', 'blubiq' ),
							() => void deletePasskey( removing, true ),
							true
						) }
				</Collapse>

				{ methodRow(
					__( 'Authenticator app', 'blubiq' ),
					__(
						'A six-digit code that changes every 30 seconds, from Google Authenticator, Authy, 1Password, Aegis…',
						'blubiq'
					),
					status.totp,
					self && ! status.broken ? (
						<button
							type="button"
							className={
								status.totp ? 'button' : 'button button-primary'
							}
							disabled={ busy }
							aria-expanded={
								panel ===
								( status.totp ? 'remove-totp' : 'setup' )
							}
							aria-controls={
								status.totp
									? 'zz-2fa-remove-totp'
									: 'zz-2fa-setup'
							}
							onClick={ () => {
								if ( status.totp ) {
									open( 'remove-totp' );
								} else if ( panel === 'setup' ) {
									open( 'setup' );
								} else {
									void start();
								}
							} }
						>
							{ status.totp
								? _x(
										'Remove',
										'verb, imperative formal',
										'blubiq'
									)
								: __( 'On', 'blubiq' ) }
						</button>
					) : null
				) }
				<Collapse
					open={ panel === 'setup' && setup !== null }
					id="zz-2fa-setup"
				>
					{ setup && (
						<div className="zz-2fa__panel">
							<ol className="zz-2fa__steps">
								<li>
									{ __(
										'Open the authenticator app on your phone (Google Authenticator, Authy, 1Password, Aegis…) and add an account.',
										'blubiq'
									) }
								</li>
								<li>
									{ setup.qr
										? __(
												'Scan the QR code, or type the secret below by hand.',
												'blubiq'
											)
										: __(
												'Type the secret below by hand (the QR code is not available).',
												'blubiq'
											) }
								</li>
								<li>
									{ __(
										'Enter here the six-digit code the app shows.',
										'blubiq'
									) }
								</li>
							</ol>
							<div className="zz-2fa__setup">
								{ setup.qr && (
									<img
										className="zz-2fa__qr"
										src={ setup.qr }
										width={ 192 }
										height={ 192 }
										alt={ __(
											'QR code to scan with the verification app',
											'blubiq'
										) }
									/>
								) }
								<div>
									<p className="description">
										{ __( 'Secret', 'blubiq' ) }
									</p>
									<code className="zz-2fa__secret">
										{ setup.secret }
									</code>
								</div>
							</div>
							{ codeField(
								'zz-2fa-confirm',
								__( 'App code', 'blubiq' )
							) }
							<p>
								<button
									type="button"
									className="button button-primary"
									disabled={ busy || appCode( code ) === '' }
									onClick={ () => void confirmSetup() }
								>
									{ __( 'Confirm and turn on', 'blubiq' ) }
								</button>
							</p>
						</div>
					) }
				</Collapse>
				<Collapse
					open={ panel === 'remove-totp' }
					id="zz-2fa-remove-totp"
				>
					{ confirmPanel(
						'zz-2fa-remove-totp',
						codeHelp,
						__( 'Remove the app', 'blubiq' ),
						() => void removeMethod( 'totp' ),
						true
					) }
				</Collapse>

				{   }
				{ methodRow(
					__( 'Email code', 'blubiq' ),
					sprintf(
						/* translators: %s: Email address with almost everything hidden. */
						__(
							'At every login a six-digit code to %s, valid for 10 minutes. Convenient, but only as secure as the email inbox.',
							'blubiq'
						),
						status.emailAddress
					),
					status.methods.includes( 'email' ),
					<>
						{ status.email && self && (
							<button
								type="button"
								className="button"
								disabled={ busy }
								aria-expanded={ panel === 'remove-email' }
								aria-controls="zz-2fa-remove-email"
								onClick={ () => open( 'remove-email' ) }
							>
								{ __( 'Deactivate', 'blubiq' ) }
							</button>
						) }
						{ ( ! status.email || ! status.pro ) && (
							<ProSlot< TwoFactorSlotProps >
								name="twoFactor.email"
								{ ...slot( 'button' ) }
								fallback={ crown }
							/>
						) }
					</>
				) }
				<ProSlot< TwoFactorSlotProps >
					name="twoFactor.email"
					{ ...slot( 'panel' ) }
					fallback={ null }
				/>
				<Collapse
					open={ panel === 'remove-email' }
					id="zz-2fa-remove-email"
				>
					{ confirmPanel(
						'zz-2fa-remove-email',
						codeHelp,
						__( 'Turn off the email code', 'blubiq' ),
						() => void removeMethod( 'email' ),
						true
					) }
				</Collapse>
			</div>

			{ ( status.enabled || status.broken ) && (
				<div className="zz-2fa__actions">
					{ status.enabled && self && (
						<button
							type="button"
							className="button"
							aria-expanded={ panel === 'recovery' }
							aria-controls="zz-2fa-recovery"
							onClick={ () => open( 'recovery' ) }
						>
							{ __( 'Regenerate the codes', 'blubiq' ) }
						</button>
					) }
					{ ( status.canDisable || ( self && status.broken ) ) && (
						<button
							type="button"
							className="button"
							disabled={ busy }
							aria-expanded={
								self ? panel === 'disable' : undefined
							}
							aria-controls={
								self ? 'zz-2fa-disable' : undefined
							}
							onClick={ () =>
								self ? open( 'disable' ) : void disable()
							}
						>
							{ self
								? __( 'Turn everything off', 'blubiq' )
								: __( 'Turn off for this user', 'blubiq' ) }
						</button>
					) }
				</div>
			) }

			<Collapse open={ panel === 'recovery' } id="zz-2fa-recovery">
				{ confirmPanel(
					'zz-2fa-recovery',
					sprintf(
						/* translators: %s: How to confirm. */
						__(
							'Generates 10 new codes: the previous ones stop working. %s',
							'blubiq'
						),
						codeHelp
					),
					__( 'Regenerate the codes', 'blubiq' ),
					() => void regenerate()
				) }
			</Collapse>

			<Collapse open={ panel === 'disable' } id="zz-2fa-disable">
				{ status.broken && ! status.enabled ? (
					<div className="zz-2fa__panel">
						<p>
							{ __(
								'The secret can no longer be read: you can turn it off without a code.',
								'blubiq'
							) }
						</p>
						<p>
							<button
								type="button"
								className="button button-link-delete"
								disabled={ busy }
								onClick={ () => void disable() }
							>
								{ __( 'Turn off verification', 'blubiq' ) }
							</button>
						</p>
					</div>
				) : (
					confirmPanel(
						'zz-2fa-disable',
						sprintf(
							/* translators: %s: How to confirm. */
							__(
								'All methods and recovery codes are removed. %s',
								'blubiq'
							),
							codeHelp
						),
						__( 'Turn off verification', 'blubiq' ),
						() => void disable(),
						true
					)
				) }
			</Collapse>

			<Collapse open={ codes !== null } id="zz-2fa-codes">
				{ codes && (
					<div className="zz-2fa__panel zz-2fa__codes">
						<p>
							<strong>
								{ __( 'Save these recovery codes.', 'blubiq' ) }
							</strong>{ ' ' }
							{ __(
								'If you don’t have your phone, passkey or email, each one lets you in once. You won’t see them again: if you lose them, you generate new ones.',
								'blubiq'
							) }
						</p>
						<ul className="zz-2fa__list">
							{ codes.map( ( item ) => (
								<li key={ item }>
									<code>{ item }</code>
								</li>
							) ) }
						</ul>
						<p className="zz-2fa__actions">
							<CopyTip
								label={ __( 'Copy the codes', 'blubiq' ) }
								copied={ copied }
								failed={ failed }
							>
								<button
									type="button"
									className={ `button${
										copied ? ' zz-copied' : ''
									}` }
									onClick={ () => void copy() }
								>
									{ __( 'Copy', 'blubiq' ) }
								</button>
							</CopyTip>
							<button
								type="button"
								className="button"
								onClick={ () =>
									download(
										'codici-di-recupero.txt',
										recoveryText( codes, site, config.name )
									)
								}
							>
								{ __( 'Download', 'blubiq' ) }
							</button>
							<button
								type="button"
								className="button button-primary"
								onClick={ () => setCodes( null ) }
							>
								{ __( 'I’ve saved them', 'blubiq' ) }
							</button>
						</p>
					</div>
				) }
			</Collapse>
		</div>
	);
}
