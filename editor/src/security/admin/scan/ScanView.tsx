








import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf } from '../../../i18n';
import { Icon } from '../../../ui/Icon';
import { Details } from '../../../ui/Collapse';
import { Progress } from '../../../cache/admin/ui';
import { ago, dateTime } from '../../../cache/admin/common';
import { Card, Pill, errorText } from '../../../pixels/admin/ui';
import { ActionButton } from '../parts';
import { CleanupCard } from '../cleanup/CleanupCard';
import { hardeningApi, type ProtectionId } from '../hardening/api';
import { PROTECTIONS } from '../hardening/catalog';
import { CopyButton } from '../../../ui/CopyButton';
import {
	GROUPS,
	SEVERITIES,
	scanApi,
	scoreTone,
	type Finding,
	type GroupId,
	type ScanProgress,
	type ScanState,
	type Severity,
} from './api';
import './scan.css';
import { ProSlot } from '../../../proSlots';
import { SecurityLock } from '../SecurityLock';
import { Skeleton } from '../../../ui/Loader';

 
export interface ScanViewProps {
	 
	notify: ( text: string, status?: 'success' | 'error' ) => void;
}

 
const wait = ( ms: number ) =>
	new Promise< void >( ( resolve ) => window.setTimeout( resolve, ms ) );







export function ScanView( { notify }: ScanViewProps ) {
	const [ state, setState ] = useState< ScanState | null >( null );
	const [ error, setError ] = useState( '' );
	const [ progress, setProgress ] = useState< ScanProgress | null >( null );
	const [ stepError, setStepError ] = useState( '' );
	const [ severity, setSeverity ] = useState< Severity | 'all' >( 'all' );
	const [ group, setGroup ] = useState< GroupId | 'all' >( 'all' );
	const [ fixed, setFixed ] = useState< ProtectionId[] >( [] );
	const loop = useRef( 0 );

	const load = useCallback( async () => {
		setError( '' );
		try {
			const next = await scanApi.get();
			setState( next );
			if ( next.progress.running ) {
				setProgress( next.progress );
			}
		} catch ( failure ) {
			setError( errorText( failure ) );
		}
	}, [] );

	useEffect( () => {
		void load();
		const current = loop;
		return () => {
			
			current.current++;
		};
	}, [ load ] );

	




	const run = useCallback(
		async ( first: ScanProgress ) => {
			const id = ++loop.current;
			let current = first;
			let failures = 0;
			setStepError( '' );
			while ( current.running && id === loop.current ) {
				setProgress( current );
				try {
					const next = await scanApi.step();
					failures = 0;
					if ( next.busy ) {
						await wait( 2000 );
					}
					current = next;
				} catch ( failure ) {
					failures++;
					if ( failures >= 3 ) {
						setStepError( errorText( failure ) );
						return;
					}
					await wait( 3000 );
				}
			}
			if ( id !== loop.current ) {
				return;
			}
			setProgress( null );
			if ( current.result ) {
				const result = current.result;
				setState( ( previous ) =>
					previous
						? {
								...previous,
								last: result,
								progress: { running: false },
							}
						: previous
				);
				setFixed( [] );
				notify(
					result.counts.critical
						? sprintf(
								/* translators: %d: Number of serious issues. */
								_n(
									'Scan finished: %d serious problem.',
									'Scan finished: %d serious problems.',
									result.counts.critical,
									'blubiq'
								),
								result.counts.critical
							)
						: __( 'Scan finished.', 'blubiq' ),
					result.counts.critical ? 'error' : 'success'
				);
			} else {
				void load();
			}
		},
		[ load, notify ]
	);

	
	useEffect( () => {
		if ( progress?.running && loop.current === 0 ) {
			void run( progress );
		}
	}, [ progress, run ] );

	const start = async () => {
		try {
			
			void run( await scanApi.start() );
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		}
	};

	const stop = async () => {
		loop.current++;
		try {
			const next = await scanApi.cancel();
			setState( next );
			setProgress( null );
			notify( __( 'Scan stopped.', 'blubiq' ) );
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		}
	};

	const saveSettings = async (
		changes: Partial< ScanState[ 'settings' ] >
	) => {
		try {
			setState( await scanApi.settings( changes ) );
			notify( __( 'Settings saved.', 'blubiq' ) );
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		}
	};

	const fix = async ( id: ProtectionId ) => {
		try {
			const result = await hardeningApi.save( { [ id ]: true } );
			setFixed( ( list ) => [ ...list, id ] );
			notify(
				result.problems.length
					? result.problems[ 0 ]
					: sprintf(
							/* translators: %s: Protection name. */
							__(
								'“%s” turned on. Run the scan again to update the result.',
								'blubiq'
							),
							PROTECTIONS()[ id ].title
						),
				result.problems.length ? 'error' : 'success'
			);
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		}
	};

	const last = state?.last ?? null;
	const visible = useMemo(
		() =>
			( last?.findings ?? [] ).filter(
				( finding ) =>
					( 'all' === severity
						? 'ok' !== finding.severity
						: finding.severity === severity ) &&
					( 'all' === group || finding.group === group )
			),
		[ last, severity, group ]
	);

	if ( error ) {
		return (
			<Card title={ __( 'Security scan', 'blubiq' ) }>
				<div className="zz-sec-scan-empty" role="alert">
					<Icon name="triangle-alert" size={ 20 } />
					<p>{ error }</p>
					<Button variant="secondary" onClick={ () => void load() }>
						{ __( 'Try again', 'blubiq' ) }
					</Button>
				</div>
			</Card>
		);
	}
	if ( ! state ) {
		return (
			<Card title={ __( 'Security scan', 'blubiq' ) }>
				<Skeleton
					shape="panel"
					count={ 4 }
					label={ __( 'Loading the latest scan…', 'blubiq' ) }
				/>
			</Card>
		);
	}

	const running = !! progress?.running;
	const counts = last?.counts;

	return (
		<div className="zz-sec-scan">
			<Card
				title={ __( 'Security scan', 'blubiq' ) }
				sub={ __(
					'Compares WordPress and plugin files with the official ones, looks for suspicious code and PHP files where they shouldn’t be, the site configuration and scripts injected into content. It only reads: it changes and deletes nothing.',
					'blubiq'
				) }
				actions={
					running ? (
						<ActionButton icon="x" onClick={ stop }>
							{ __( 'Stop', 'blubiq' ) }
						</ActionButton>
					) : (
						<ActionButton
							variant="primary"
							icon="search"
							onClick={ start }
						>
							{ last
								? __( 'Analyze again', 'blubiq' )
								: __( 'Scan now', 'blubiq' ) }
						</ActionButton>
					)
				}
			>
				{ running && progress && (
					<RunProgress progress={ progress } error={ stepError } />
				) }
				{ ! running && stepError && (
					<p className="zz-sec-scan-error" role="alert">
						{ stepError }
					</p>
				) }
				{ ! running && ! last && (
					<div className="zz-sec-scan-first">
						<Icon name="shield" size={ 28 } />
						<div>
							<strong>
								{ __(
									'The site hasn’t been scanned yet.',
									'blubiq'
								) }
							</strong>
							<p>
								{ __(
									'It usually takes less than a minute; on sites with many files a few minutes. You can stay on this tab and watch the progress.',
									'blubiq'
								) }
							</p>
						</div>
					</div>
				) }
				{ ! running && last && counts && (
					<div className="zz-sec-scan-score">
						<div
							className={ `zz-sec-scan-ring is-${ scoreTone(
								last.score
							) }` }
							style={
								{
									'--zz-score': `${ last.score }%`,
								} as React.CSSProperties
							}
							role="img"
							aria-label={ sprintf(
								/* translators: %d: Score from 0 to 100. */
								__( 'Security score: %d out of 100', 'blubiq' ),
								last.score
							) }
						>
							<strong>{ last.score }</strong>
							<span>/100</span>
						</div>
						<div className="zz-sec-scan-score__text">
							<p>
								{ sprintf(
									/* translators: 1: Elapsed time, 2: Date and time. */
									__( 'Last scan %1$s (%2$s)', 'blubiq' ),
									ago( last.finished ),
									dateTime( last.finished )
								) }
								{ 'cron' === last.trigger &&
									' · ' + __( 'weekly', 'blubiq' ) }
							</p>
							<div className="zz-sec-scan-counts">
								{ SEVERITIES().map( ( level ) => (
									<Pill key={ level.id } tone={ level.tone }>
										{ `${ counts[ level.id ] ?? 0 } ${
											level.plural
										}` }
									</Pill>
								) ) }
							</div>
							<p className="zz-sec-scan-muted">
								{ __(
									'The score starts at 100 and drops for each problem: a lot for serious ones, less for those to check, a little for information. With a serious problem it stays below 50.',
									'blubiq'
								) }
							</p>
						</div>
					</div>
				) }
			</Card>

			{   }
			{ ! running && last && (
				<CleanupCard
					critical={ counts?.critical ?? 0 }
					notify={ notify }
					onFinished={ () => void load() }
				/>
			) }

			{ ! running && last && (
				<Card
					title={ __( 'Results', 'blubiq' ) }
					sub={ __(
						'Open a result to find out what it means, how to fix it and which files or content it concerns.',
						'blubiq'
					) }
				>
					<div
						className="zz-sec-scan-filters"
						role="group"
						aria-label={ __( 'Filter by level', 'blubiq' ) }
					>
						<FilterChip
							active={ 'all' === severity }
							onClick={ () => setSeverity( 'all' ) }
						>
							{ sprintf(
								/* translators: %d: Number of results. */
								__( 'To look at (%d)', 'blubiq' ),
								last.findings.filter(
									( finding ) => 'ok' !== finding.severity
								).length
							) }
						</FilterChip>
						{ SEVERITIES().map( ( level ) => (
							<FilterChip
								key={ level.id }
								active={ severity === level.id }
								tone={ level.tone }
								onClick={ () => setSeverity( level.id ) }
							>
								{ `${ level.plural } (${
									counts?.[ level.id ] ?? 0
								})` }
							</FilterChip>
						) ) }
					</div>
					<div
						className="zz-sec-scan-filters is-groups"
						role="group"
						aria-label={ __( 'Filter by group', 'blubiq' ) }
					>
						<FilterChip
							active={ 'all' === group }
							onClick={ () => setGroup( 'all' ) }
						>
							{ __( 'All groups', 'blubiq' ) }
						</FilterChip>
						{ ( Object.keys( GROUPS() ) as GroupId[] ).map(
							( id ) => (
								<FilterChip
									key={ id }
									active={ group === id }
									onClick={ () => setGroup( id ) }
								>
									{ GROUPS()[ id ] }
								</FilterChip>
							)
						) }
					</div>
					{ visible.length ? (
						<ul className="zz-sec-scan-list">
							{ visible.map( ( finding ) => (
								<FindingRow
									key={ finding.id }
									finding={ finding }
									fixed={
										!! finding.action &&
										fixed.includes( finding.action.id )
									}
									onFix={ fix }
									notify={ notify }
								/>
							) ) }
						</ul>
					) : (
						<div className="zz-sec-scan-none">
							<Icon name="check" size={ 18 } />
							<p>
								{ 'all' === severity && 'all' === group
									? __(
											'No problems found. See “All good” to check what was examined.',
											'blubiq'
										)
									: __(
											'No results with these filters.',
											'blubiq'
										) }
							</p>
						</div>
					) }
				</Card>
			) }

			{   }
			<ProSlot
				name="security.scanSchedule"
				state={ state }
				saveSettings={ saveSettings }
				fallback={
					<Card title={ __( 'Automatic scan', 'blubiq' ) }>
						<SecurityLock
							title={ __( 'Scheduled scans', 'blubiq' ) }
							text={ __(
								'At night, with WP-Cron, as often as you like, with an email if a serious problem appears. Without it, you run the scan by hand above.',
								'blubiq'
							) }
						/>
					</Card>
				}
			/>
		</div>
	);
}








function RunProgress( {
	progress,
	error,
}: {
	progress: ScanProgress;
	error: string;
} ) {
	return (
		<div className="zz-sec-scan-run" aria-live="polite">
			<Progress
				value={ progress.percent ?? 0 }
				total={ 100 }
				label={ sprintf(
					/* translators: %s: Group of checks in progress. */
					__( 'Checking: %s', 'blubiq' ),
					progress.label ?? ''
				) }
			/>
			<ol className="zz-sec-scan-steps">
				{ ( progress.groups ?? [] ).map( ( step ) => (
					<li key={ step.id } className={ `is-${ step.state }` }>
						{ 'done' === step.state && (
							<Icon name="check" size={ 14 } />
						) }
						{ 'running' === step.state && (
							<span
								className="zz-loader__spin"
								aria-hidden="true"
							/>
						) }
						{ 'waiting' === step.state && (
							<span className="zz-sec-scan-steps__dot" />
						) }
						{ step.label }
					</li>
				) ) }
			</ol>
			{ ( !! progress.critical || !! progress.warnings ) && (
				<p className="zz-sec-scan-muted">
					{ sprintf(
						/* translators: 1: Serious issues, 2: To review. */
						__( 'So far: %1$d serious, %2$d to check.', 'blubiq' ),
						progress.critical ?? 0,
						progress.warnings ?? 0
					) }
				</p>
			) }
			{ 'cron' === progress.trigger && (
				<p className="zz-sec-scan-muted">
					{ __(
						'It is the weekly scan: I’ll continue it from here.',
						'blubiq'
					) }
				</p>
			) }
			{ error && (
				<p className="zz-sec-scan-error" role="alert">
					{ error }
				</p>
			) }
		</div>
	);
}










function FilterChip( {
	active,
	tone,
	onClick,
	children,
}: {
	active: boolean;
	tone?: 'ok' | 'warn' | 'error' | 'off';
	onClick: () => void;
	children: React.ReactNode;
} ) {
	return (
		<button
			type="button"
			className={ `zz-sec-scan-chip${ active ? ' is-active' : '' }${
				tone ? ` has-tone is-${ tone }` : ''
			}` }
			aria-pressed={ active }
			onClick={ onClick }
		>
			{ children }
		</button>
	);
}










function FindingRow( {
	finding,
	fixed,
	onFix,
	notify,
}: {
	finding: Finding;
	fixed: boolean;
	onFix: ( id: ProtectionId ) => Promise< void >;
	notify: ScanViewProps[ 'notify' ];
} ) {
	const level =
		SEVERITIES().find( ( item ) => item.id === finding.severity ) ??
		SEVERITIES()[ 2 ];
	const total = finding.items.length + finding.more;
	const action = finding.action;
	return (
		<li className={ `zz-sec-scan-item is-${ finding.severity }` }>
			<Details
				defaultOpen={ false }
				className="zz-sec-scan-item__details"
				summaryClassName="zz-sec-scan-item__summary"
				summary={
					<>
						<Pill tone={ level.tone }>{ level.label }</Pill>
						<span className="zz-sec-scan-item__title">
							{ finding.title }
						</span>
						<span className="zz-sec-scan-item__meta">
							{ GROUPS()[ finding.group ] ?? finding.group }
							{ total > 0 &&
								' · ' +
									sprintf(
										/* translators: %d: Number of elements. */
										_n(
											'%d element',
											'%d elements',
											total,
											'blubiq'
										),
										total
									) }
						</span>
						<Icon
							name="chevron-down"
							size={ 16 }
							className="zz-sec-scan-item__chevron"
						/>
					</>
				}
			>
				<div className="zz-sec-scan-item__body">
					<p>{ finding.text }</p>
					{ finding.fix && (
						<div className="zz-sec-scan-fix">
							<strong>{ __( 'How to fix', 'blubiq' ) }</strong>
							<p>{ finding.fix }</p>
						</div>
					) }
					{ action && 'protection' === action.type && (
						<div className="zz-sec-scan-action">
							{ fixed ? (
								<Pill tone="ok">
									{ __(
										'Protection on: run the scan again',
										'blubiq'
									) }
								</Pill>
							) : (
								<ActionButton
									variant="primary"
									icon="shield"
									onClick={ () => onFix( action.id ) }
								>
									{ sprintf(
										/* translators: %s: Protection name. */
										__( 'Turn on “%s”', 'blubiq' ),
										PROTECTIONS()[ action.id ]?.title ??
											action.id
									) }
								</ActionButton>
							) }
						</div>
					) }
					{ finding.items.length > 0 && (
						<div className="zz-sec-scan-files">
							<div className="zz-sec-scan-files__head">
								<span>
									{ sprintf(
										/* translators: %d: Number of elements. */
										_n(
											'%d element',
											'%d elements',
											total,
											'blubiq'
										),
										total
									) }
								</span>
								<CopyButton
									label={ __( 'Copy the list', 'blubiq' ) }
									size={ 14 }
									value={ finding.items
										.map( ( item ) =>
											[ item.label, item.detail ]
												.filter( Boolean )
												.join( ' — ' )
										)
										.join( '\n' ) }
								>
									{ __( 'Copy the list', 'blubiq' ) }
								</CopyButton>
							</div>
							<ul>
								{ finding.items.map( ( item, index ) => (
									<li key={ `${ item.label }-${ index }` }>
										<code>{ item.label }</code>
										{ item.detail && (
											<span>{ item.detail }</span>
										) }
										{ item.url && (
											<a href={ item.url }>
												{ __( 'Open', 'blubiq' ) }
												<Icon
													name="arrow-up-right"
													size={ 12 }
												/>
											</a>
										) }
										{ item.path && (
											
											<ProSlot
												name="security.quarantineFinding"
												path={ item.path }
												finding={ finding.id }
												notify={ notify }
												fallback={ null }
											/>
										) }
									</li>
								) ) }
							</ul>
							{ finding.more > 0 && (
								<p className="zz-sec-scan-muted">
									{ sprintf(
										/* translators: %d: Items not listed. */
										__(
											'And %d more not listed.',
											'blubiq'
										),
										finding.more
									) }
								</p>
							) }
						</div>
					) }
				</div>
			</Details>
		</li>
	);
}
