











import { useEffect, useRef, useState } from 'react';
import { Notice, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../../i18n';
import { Collapse } from '../../../ui/Collapse';
import { Icon } from '../../../ui/Icon';
import { zzConfirm } from '../../../ui/confirm';
import { dateTime } from '../../../cache/admin/common';
import { Card, Pill } from '../../../pixels/admin/ui';
import { ApiError } from '../../../api/types';
import { errorText } from '../api';
import { ActionButton } from '../parts';
import type { Notify } from '../types';
import { recoveryApi, type RecoveryAction, type RecoveryStatus } from './api';
import { RecoveryInfo } from './RecoveryInfo';
import './recovery.css';

 
interface Flow {
	action: RecoveryAction;
	 
	phase: 'email' | 'code';
	 
	step: 'old' | 'new';
}

 
const RESTART = [
	'blubiq_recovery_expired',
	'blubiq_recovery_no_code',
	'blubiq_rate_limited',
];

 
const FAILED = (): string => __( 'It wasn’t possible: try again.', 'blubiq' );

export function RecoveryEmailCard( { notify }: { notify: Notify } ) {
	const [ status, setStatus ] = useState< RecoveryStatus | null >( null );
	const [ loadError, setLoadError ] = useState( '' );
	const [ flow, setFlow ] = useState< Flow | null >( null );
	const [ email, setEmail ] = useState( '' );
	const [ code, setCode ] = useState( '' );
	const [ problem, setProblem ] = useState( '' );
	const [ info, setInfo ] = useState( false );
	
	const lastFlow = useRef< Flow | null >( null );
	if ( flow ) {
		lastFlow.current = flow;
	}
	const shown = flow ?? lastFlow.current;

	useEffect( () => {
		void recoveryApi
			.status()
			.then( setStatus )
			.catch( ( failure ) =>
				setLoadError(
					errorText(
						failure,
						__( 'I can’t read the status.', 'blubiq' )
					)
				)
			);
	}, [] );

	 
	const reset = () => {
		setFlow( null );
		setEmail( '' );
		setCode( '' );
		setProblem( '' );
	};

	





	const fail = ( failure: unknown ) => {
		const text = errorText( failure, FAILED() );
		if ( failure instanceof ApiError && RESTART.includes( failure.code ) ) {
			reset();
			notify( text, 'error' );
			return;
		}
		const left =
			failure instanceof ApiError ? failure.data?.attemptsLeft : null;
		if (
			failure instanceof ApiError &&
			'blubiq_recovery_invalid_code' === failure.code &&
			typeof left === 'number'
		) {
			setProblem(
				sprintf(
					/* translators: 1: Message, 2: Attempts left. */
					__( '%1$s Attempts left: %2$d.', 'blubiq' ),
					text,
					left
				)
			);
			return;
		}
		setProblem( text );
	};

	const startSet = () => {
		reset();
		setFlow( { action: 'set', phase: 'email', step: 'new' } );
	};

	const startChange = async () => {
		reset();
		try {
			await recoveryApi.code( 'change' );
			setFlow( { action: 'change', phase: 'code', step: 'old' } );
		} catch ( failure ) {
			notify( errorText( failure, FAILED() ), 'error' );
		}
	};

	const startRemove = async () => {
		const ok = await zzConfirm( {
			title: __( 'Remove the recovery email?', 'blubiq' ),
			text: __(
				'Without it, the guided cleanup can’t send you the links to reset passwords. We send a code to the current address to confirm.',
				'blubiq'
			),
			confirmLabel: __( 'Send me the code', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! ok ) {
			return;
		}
		reset();
		try {
			await recoveryApi.code( 'remove' );
			setFlow( { action: 'remove', phase: 'code', step: 'old' } );
		} catch ( failure ) {
			notify( errorText( failure, FAILED() ), 'error' );
		}
	};

	 
	const sendCode = async () => {
		if ( ! flow ) {
			return;
		}
		setProblem( '' );
		try {
			await recoveryApi.code( flow.action, email.trim() );
			setCode( '' );
			setFlow( { ...flow, phase: 'code', step: 'new' } );
		} catch ( failure ) {
			fail( failure );
		}
	};

	const submitCode = async () => {
		if ( ! flow ) {
			return;
		}
		setProblem( '' );
		try {
			const result = await recoveryApi.confirm(
				flow.action,
				code.trim(),
				'new' === flow.step ? email.trim() : ''
			);
			setStatus( result.status );
			if ( ! result.done ) {
				
				setCode( '' );
				setEmail( '' );
				setFlow( { action: 'change', phase: 'email', step: 'new' } );
				return;
			}
			const done = {
				set: __( 'Recovery email set.', 'blubiq' ),
				change: __(
					'Recovery email changed: a notice was sent to the previous address.',
					'blubiq'
				),
				remove: __( 'Recovery email removed.', 'blubiq' ),
			}[ flow.action ];
			reset();
			notify( done );
		} catch ( failure ) {
			fail( failure );
		}
	};

	const set = !! status?.set;
	const busyFlow = null !== flow;

	return (
		<Card
			className="zz-sec-recovery"
			title={ __( 'Recovery email', 'blubiq' ) }
			status={ set ? 'ok' : 'off' }
			sub={ __(
				'The original administrator’s address: it receives the cleanup reports and the links to reset passwords. It is never shown.',
				'blubiq'
			) }
			actions={
				<button
					type="button"
					className="zz-sec-info-button"
					aria-haspopup="dialog"
					aria-label={ __(
						'What the recovery email is for',
						'blubiq'
					) }
					title={ __( 'What the recovery email is for', 'blubiq' ) }
					onClick={ () => setInfo( true ) }
				>
					<Icon name="info" size={ 16 } />
				</button>
			}
		>
			{ info && <RecoveryInfo onClose={ () => setInfo( false ) } /> }
			<Notice
				className="zz-sec-recovery__notice"
				status="error"
				isDismissible={ false }
			>
				{ __(
					'If you forget it, it can’t be recovered from here: not even an administrator can see it again or have it sent. Anyone with database access can delete the “blubiq_recovery_email” option and set it again.',
					'blubiq'
				) }
			</Notice>
			{ loadError && (
				<p className="zz-sec-recovery__problem" role="alert">
					{ loadError }
				</p>
			) }
			{ status && (
				<div className="zz-sec-recovery__state">
					{ set ? (
						<Pill tone="ok">{ __( 'Set', 'blubiq' ) }</Pill>
					) : (
						<Pill tone="off">{ __( 'Not set', 'blubiq' ) }</Pill>
					) }
					<span className="zz-px-muted">
						{ set
							? sprintf(
									/* translators: %s: Date and time. */
									_x(
										'From %s',
										'start date, masculine',
										'blubiq'
									),
									dateTime( status.since )
								)
							: __(
									'Without it, the guided cleanup can’t send you the links to reset passwords.',
									'blubiq'
								) }
					</span>
				</div>
			) }
			{ status?.broken && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'The saved address can no longer be read (the WordPress salts have changed): I can’t send it codes. Define BLUBIQ_KEY in wp-config.php to avoid this; to reset it, someone with database access deletes the “blubiq_recovery_email” option.',
						'blubiq'
					) }
				</Notice>
			) }
			{ status && ! busyFlow && (
				<div className="zz-sec-recovery__actions">
					{ ! set && (
						<ActionButton
							variant="primary"
							icon="mail"
							onClick={ startSet }
						>
							{ __( 'Set the recovery email', 'blubiq' ) }
						</ActionButton>
					) }
					{ set && ! status.broken && (
						<>
							<ActionButton
								icon="refresh"
								onClick={ startChange }
							>
								{ __( 'Change', 'blubiq' ) }
							</ActionButton>
							<ActionButton
								variant="tertiary"
								danger
								icon="trash"
								onClick={ startRemove }
							>
								{ __( 'Remove', 'blubiq' ) }
							</ActionButton>
						</>
					) }
				</div>
			) }
			<Collapse open={ busyFlow }>
				{ shown && (
					<div className="zz-sec-recovery__flow">
						{ 'email' === shown.phase && (
							<>
								<p>
									{ 'set' === shown.action
										? __(
												'Enter the address of the site’s original administrator: we send a 6-digit code to confirm it is right.',
												'blubiq'
											)
										: __(
												'The current address is confirmed. Enter the new one: we send a second 6-digit code.',
												'blubiq'
											) }
								</p>
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									type="email"
									autoComplete="off"
									label={
										'set' === shown.action
											? __( 'Recovery email', 'blubiq' )
											: __( 'New address', 'blubiq' )
									}
									value={ email }
									onChange={ setEmail }
								/>
							</>
						) }
						{ 'code' === shown.phase && (
							<>
								<p>
									{ 'old' === shown.step
										? __(
												'We sent a 6-digit code to the recovery email already set. Enter it here to confirm it is you: it is valid for 15 minutes.',
												'blubiq'
											)
										: __(
												'We sent a 6-digit code to the new address. Enter it here to confirm it is right: it is valid for 15 minutes.',
												'blubiq'
											) }
								</p>
								<div className="zz-sec-recovery__code">
									<TextControl
										__next40pxDefaultSize
										__nextHasNoMarginBottom
										inputMode="numeric"
										autoComplete="one-time-code"
										maxLength={ 6 }
										label={ __( 'Code', 'blubiq' ) }
										value={ code }
										onChange={ ( value ) =>
											setCode(
												value
													.replace( /\D/g, '' )
													.slice( 0, 6 )
											)
										}
									/>
								</div>
							</>
						) }
						{ problem && (
							<p
								className="zz-sec-recovery__problem"
								role="alert"
							>
								{ problem }
							</p>
						) }
						<div className="zz-sec-recovery__actions">
							{ 'email' === shown.phase ? (
								<ActionButton
									variant="primary"
									icon="send"
									disabled={ ! email.trim() }
									onClick={ sendCode }
								>
									{ __( 'Send me the code', 'blubiq' ) }
								</ActionButton>
							) : (
								<ActionButton
									variant="primary"
									icon="check"
									disabled={ 6 !== code.length }
									onClick={ submitCode }
								>
									{ __( 'Confirm', 'blubiq' ) }
								</ActionButton>
							) }
							<ActionButton variant="tertiary" onClick={ reset }>
								{ __( 'Cancel', 'blubiq' ) }
							</ActionButton>
						</div>
					</div>
				) }
			</Collapse>
		</Card>
	);
}
