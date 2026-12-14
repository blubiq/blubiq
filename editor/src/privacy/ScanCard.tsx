






import { useEffect, useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { Button, Modal } from '@wordpress/components';
import { formatDateTime } from './format';
import { PIcon } from './icons';
import { scanShare, scanStatusText, type ScanProgress } from './useScan';

 
export const SCAN_CLOSE_SECONDS = 5;

 
function ScanSteps( { progress }: { progress: ScanProgress } ) {
	const steps: Array< [ string, boolean ] > = [
		[
			__( 'Pages read by the server', 'blubiq' ),
			[ 'browser', 'saving', 'done' ].includes( progress.phase ),
		],
		[
			__( 'Pages opened in the browser', 'blubiq' ),
			[ 'saving', 'done' ].includes( progress.phase ),
		],
		[
			__( 'Cookies and services recognized', 'blubiq' ),
			progress.phase === 'done',
		],
	];
	return (
		<>
			<div
				className="zz-pv-progress"
				role="progressbar"
				aria-valuemin={ 0 }
				aria-valuemax={ 100 }
				aria-valuenow={ Math.round( scanShare( progress ) * 100 ) }
				aria-label={ __( 'Analysis progress', 'blubiq' ) }
			>
				<span
					style={ { width: `${ scanShare( progress ) * 100 }%` } }
				/>
			</div>
			<ol className="zz-pv-scan__steps">
				{ steps.map( ( [ label, done ] ) => (
					<li key={ label } className={ done ? 'is-done' : '' }>
						<span aria-hidden="true">
							{ done ? <PIcon name="check" size={ 14 } /> : null }
						</span>
						{ label }
					</li>
				) ) }
			</ol>
			<p
				className={ `zz-pv-scan__status${
					progress.phase === 'error' ? ' is-error' : ''
				}` }
				role="status"
			>
				{ scanStatusText( progress ) }
			</p>
		</>
	);
}








export function ScanModal( {
	progress,
	onClose,
}: {
	progress: ScanProgress;
	onClose: () => void;
} ) {
	const done = progress.phase === 'done';
	const failed = progress.phase === 'error';
	const [ left, setLeft ] = useState( SCAN_CLOSE_SECONDS );

	
	useEffect( () => {
		if ( ! done ) {
			setLeft( SCAN_CLOSE_SECONDS );
			return undefined;
		}
		if ( left <= 0 ) {
			onClose();
			return undefined;
		}
		const timer = window.setTimeout( () => setLeft( left - 1 ), 1000 );
		return () => window.clearTimeout( timer );
	}, [ done, left, onClose ] );

	const result = progress.result;
	let title: string = __( 'Site analysis in progress', 'blubiq' );
	if ( done ) {
		title = __( 'Analysis completed', 'blubiq' );
	} else if ( failed ) {
		title = __( 'Analysis failed', 'blubiq' );
	}
	return (
		<Modal
			title={ title }
			onRequestClose={ onClose }
			className={ `zz-pv-modal zz-pv-scanmodal${
				done || failed ? '' : ' is-running'
			}` }
			size="medium"
			shouldCloseOnClickOutside={ done || failed }
		>
			<div className="zz-pv-scanmodal__body">
				{ done ? (
					<div className="zz-pv-scanmodal__done">
						<span
							className="zz-pv-scanmodal__check"
							aria-hidden="true"
						>
							<svg viewBox="0 0 52 52" focusable="false">
								<circle cx="26" cy="26" r="24" />
								<path d="M15 27l7 7 15-16" />
							</svg>
						</span>
						{ result && (
							<p className="zz-pv-scanmodal__summary">
								{ sprintf(
									/* translators: 1: Services found, 2: Cookies and keys. */
									__(
										'%1$d services and %2$d cookies or storage keys found.',
										'blubiq'
									),
									result.found.length,
									result.cookies.length
								) }
							</p>
						) }
					</div>
				) : (
					<div className="zz-pv-scanmodal__run">
						{ ! failed && (
							<span
								className="zz-pv-scanmodal__spinner"
								aria-hidden="true"
							>
								<PIcon name="radar" size={ 26 } />
							</span>
						) }
						<ScanSteps progress={ progress } />
					</div>
				) }
			</div>
			<footer className="zz-pv-form__actions">
				<Button
					variant={ done ? 'primary' : 'secondary' }
					onClick={ onClose }
				>
					{ done
						? sprintf(
								/* translators: %d: Seconds before closing. */
								__( 'Close (%d)', 'blubiq' ),
								left
							)
						: __( 'Close', 'blubiq' ) }
				</Button>
			</footer>
		</Modal>
	);
}

export function ScanCard( {
	progress,
	onStart,
	lastScan,
	locale,
}: {
	progress: ScanProgress;
	onStart: () => void;
	lastScan: string;
	locale: string;
} ) {
	const running = [ 'server', 'browser', 'saving' ].includes(
		progress.phase
	);
	const result = progress.result;
	
	const [ modal, setModal ] = useState( false );
	return (
		<section className="zz-stats-card zz-pv-scan">
			<div className="zz-pv-scan__intro">
				<span
					className={ `zz-pv-scan__icon${ running ? ' is-running' : '' }` }
					aria-hidden="true"
				>
					<PIcon name="radar" size={ 26 } />
				</span>
				<div>
					<h2>{ __( 'Site scan', 'blubiq' ) }</h2>
					<p>
						{ __(
							'It reads the main pages from the server and then opens them in your browser without blocks: it finds cookies, local storage and external services, even those loaded by Tag Manager. It recognizes over 2,000 cookies thanks to the Open Cookie Database.',
							'blubiq'
						) }
					</p>
					<p className="zz-pv-muted">
						{ lastScan
							? sprintf(
									/* translators: %s: Date and time. */
									__( 'Last analysis: %s.', 'blubiq' ),
									formatDateTime( lastScan, locale )
								)
							: __(
									'The site has never been analyzed.',
									'blubiq'
								) }
					</p>
				</div>
				<Button
					variant="primary"
					isBusy={ running }
					disabled={ running }
					onClick={ () => {
						setModal( true );
						onStart();
					} }
				>
					{ lastScan
						? __( 'Analyze again', 'blubiq' )
						: __( 'Analyze the site', 'blubiq' ) }
				</Button>
			</div>
			{ ( progress.phase === 'error' || ( ! modal && running ) ) && (
				<div className="zz-pv-scan__progress">
					<ScanSteps progress={ progress } />
				</div>
			) }
			{ progress.phase === 'done' && (
				<div className="zz-pv-scan__progress">
					{ result && (
						<ul className="zz-pv-scan__found zz-pv-stagger">
							<li>
								<strong>{ result.found.length }</strong>
								{ _n(
									'service found',
									'services found',
									result.found.length,
									'blubiq'
								) }
							</li>
							<li>
								<strong>{ result.cookies.length }</strong>
								{ _n(
									'cookie or storage key',
									'cookies and storage keys',
									result.cookies.length,
									'blubiq'
								) }
							</li>
							<li>
								<strong>
									{
										result.cookies.filter(
											( cookie ) => ! cookie.known
										).length
									}
								</strong>
								{ __( 'to describe', 'blubiq' ) }
							</li>
							<li>
								<strong>
									{ Object.keys( result.unknown ).length }
								</strong>
								{ __( 'unknown external domains', 'blubiq' ) }
							</li>
						</ul>
					) }
				</div>
			) }
			{ modal && (
				<ScanModal
					progress={ progress }
					onClose={ () => setModal( false ) }
				/>
			) }
		</section>
	);
}
