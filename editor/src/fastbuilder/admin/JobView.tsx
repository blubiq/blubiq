





import { useEffect, useMemo, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { openAskAi } from '../../ui/AskAi';
import { CopyBlock } from '../../ui/CopyBlock';
import { Icon } from '../../ui/Icon';
import { Card, Pill } from '../../pixels/admin/ui';
import { duration, pace, speed } from './pace';
import { CheckView } from './CheckView';
import { ExtraView } from './ExtraView';
import { LinksView } from './LinksView';
import { ProposalView } from './ProposalView';
import { Review } from './Review';
import type { FastBuilderConfig, Job, JobStep, ProposalChanges } from './types';

const STEPS: { key: JobStep; label: string }[] = [
	{ key: 'read', label: __( 'Reading the PDF', 'blubiq' ) },
	{ key: 'propose', label: __( 'Design system', 'blubiq' ) },
	{ key: 'images', label: __( 'Images', 'blubiq' ) },
];

 
const ORDER: Record< JobStep, number > = {
	read: 0,
	propose: 1,
	tokens: 1,
	build: 2,
	media: 2,
	pages: 2,
	images: 2,
	extra: 2,
	done: 3,
};







export function JobStatusPill( { job }: { job: Job } ) {
	switch ( job.status ) {
		case 'done':
			return <Pill tone="ok">{ __( 'Done', 'blubiq' ) }</Pill>;
		case 'error':
			return <Pill tone="error">{ __( 'Error', 'blubiq' ) }</Pill>;
		case 'cancelled':
			return <Pill tone="off">{ __( 'Cancelled', 'blubiq' ) }</Pill>;
		case 'proposal':
			return <Pill tone="warn">{ __( 'To confirm', 'blubiq' ) }</Pill>;
		case 'paused':
			return <Pill tone="off">{ __( 'Paused', 'blubiq' ) }</Pill>;
		case 'review':
			return <Pill tone="warn">{ __( 'To confirm', 'blubiq' ) }</Pill>;
		default:
			return (
				<Pill tone="warn">
					{ sprintf(
						/* translators: %d: Percentage. */
						__( 'In progress · %d%%', 'blubiq' ),
						job.progress
					) }
				</Pill>
			);
	}
}








function PaceLine( { job }: { job: Job } ) {
	const offset = useMemo(
		() => ( job.now ? job.now - Date.now() / 1000 : 0 ),
		[ job.now ]
	);
	const [ , setTick ] = useState( 0 );
	const live = [
		'queued',
		'running',
		'proposal',
		'paused',
		'review',
	].includes( job.status );
	useEffect( () => {
		if ( ! live ) {
			return;
		}
		const timer = setInterval( () => setTick( ( n ) => n + 1 ), 1000 );
		return () => clearInterval( timer );
	}, [ live ] );
	const p = pace( job, Date.now() / 1000 + offset );
	const parts: string[] = [];
	if ( p.paused ) {
		parts.push(
			job.status === 'paused'
				? __(
						'Paused: resume whenever you like (this time doesn’t count)',
						'blubiq'
					)
				: __(
						'Paused: waiting for your confirmation (this time doesn’t count)',
						'blubiq'
					)
		);
	} else if ( p.running ) {
		if ( p.elapsed > 0 ) {
			parts.push(
				sprintf(
					/* translators: %s: Duration, for example "1 min 20 s". */
					__( 'running for %s', 'blubiq' ),
					duration( p.elapsed )
				)
			);
		}
		if ( null !== p.perSecond && null !== p.remaining ) {
			parts.push( speed( p.perSecond ) );
			parts.push(
				sprintf(
					/* translators: %s: Duration, for example "2 min 45 s". */
					__( 'about %s left', 'blubiq' ),
					duration( p.remaining )
				)
			);
		} else {
			parts.push( __( 'calculating the time left…', 'blubiq' ) );
		}
	} else if ( p.elapsed > 0 ) {
		parts.push(
			job.status === 'done'
				? sprintf(
						/* translators: %s: Duration. */
						__( 'done in %s', 'blubiq' ),
						duration( p.elapsed )
					)
				: sprintf(
						/* translators: %s: Duration. */
						__( 'stopped after %s', 'blubiq' ),
						duration( p.elapsed )
					)
		);
	}
	return (
		<p className="zz-fb-pace" aria-live="polite">
			<strong>
				{ sprintf(
					/* translators: %d: Percentage. */
					__( '%d%%', 'blubiq' ),
					job.progress
				) }
			</strong>
			{ parts.length > 0 && <span>{ parts.join( ' · ' ) }</span> }
		</p>
	);
}

function Steps( { job }: { job: Job } ) {
	const current = ORDER[ job.step ] ?? 0;
	const stopped = job.status === 'error' || job.status === 'cancelled';
	return (
		<ol className="zz-fb-steps">
			{ STEPS.map( ( step, index ) => {
				const done = current > index || job.status === 'done';
				const active = ! done && current === index && ! stopped;
				return (
					<li
						key={ step.key }
						className={ `zz-fb-step${ done ? ' is-done' : '' }${
							active ? ' is-active' : ''
						}${ stopped && current === index ? ' is-stopped' : '' }` }
					>
						<span className="zz-fb-step__mark">
							{ done && <Icon name="check" size={ 14 } /> }
							{ stopped && current === index && (
								<Icon name="x" size={ 14 } />
							) }
						</span>
						<span className="zz-fb-step__label">
							{ step.label }
						</span>
						{ active && (
							<span className="zz-fb-step__now">
								{ ( job.status === 'proposal' ||
									job.status === 'review' ) &&
									__( 'Waiting for confirmation', 'blubiq' ) }
								{ job.status === 'paused' &&
									__( 'Paused', 'blubiq' ) }
								{ job.status !== 'proposal' &&
									job.status !== 'review' &&
									job.status !== 'paused' &&
									job.message }
							</span>
						) }
					</li>
				);
			} ) }
		</ol>
	);
}








function NextStep( { job }: { job: Job } ) {
	return (
		<Card
			title={ __( 'Now your AI builds the pages', 'blubiq' ) }
			sub={ __(
				'The design system and the images are ready. The pages, the header, the footer and the menu are built by the AI connected to blubiq (Claude, ChatGPT, Codex…), starting from the library sections: copy the text below into its chat, or open it with “Build with AI”. Before starting it will ask you for the design PDFs.',
				'blubiq'
			) }
			actions={
				<Button
					variant="primary"
					onClick={ () =>
						openAskAi( {
							name: 'refine-fast-builder',
							args: { job: job.id },
						} )
					}
				>
					<Icon name="sparkles" size={ 14 } />
					{ __( 'Build with AI', 'blubiq' ) }
				</Button>
			}
		>
			{ job.prompt && (
				<CopyBlock
					label={ __( 'Text for your AI', 'blubiq' ) }
					text={ job.prompt }
				/>
			) }
		</Card>
	);
}







function Results( { job }: { job: Job } ) {
	const { results } = job;
	return (
		<Card
			title={ __( 'Draft pages', 'blubiq' ) }
			sub={ __(
				'Built by an older job: review them in the editor and publish them when they are ready.',
				'blubiq'
			) }
		>
			<ul className="zz-fb-results">
				{ results.pages.map( ( page ) => (
					<li key={ page.id } className="zz-fb-results__page">
						<Icon name="file-text" size={ 16 } />
						<span className="zz-fb-results__title">
							{ page.title }
						</span>
						<a
							className="components-button is-secondary"
							href={ page.view }
							target="_blank"
							rel="noreferrer"
						>
							<Icon name="eye" size={ 14 } />
							{ __( 'Preview', 'blubiq' ) }
						</a>
						<a
							className="components-button is-primary"
							href={ page.edit }
						>
							<Icon name="pencil" size={ 14 } />
							{ __( 'Edit', 'blubiq' ) }
						</a>
					</li>
				) ) }
				{ results.headerEdit && (
					<li>
						<Icon name="layout-template" size={ 16 } />
						<span className="zz-fb-results__title">
							{ __( 'Header', 'blubiq' ) }
						</span>
						<a
							className="components-button is-primary"
							href={ results.headerEdit }
						>
							<Icon name="pencil" size={ 14 } />
							{ __( 'Edit', 'blubiq' ) }
						</a>
					</li>
				) }
				{ results.footerEdit && (
					<li>
						<Icon name="layout-template" size={ 16 } />
						<span className="zz-fb-results__title">
							{ __( 'Footer', 'blubiq' ) }
						</span>
						<a
							className="components-button is-primary"
							href={ results.footerEdit }
						>
							<Icon name="pencil" size={ 14 } />
							{ __( 'Edit', 'blubiq' ) }
						</a>
					</li>
				) }
			</ul>
		</Card>
	);
}

function Notes( { notes }: { notes: string[] } ) {
	if ( ! notes.length ) {
		return null;
	}
	return (
		<Card
			title={ __( 'To check', 'blubiq' ) }
			sub={ sprintf(
				/* translators: %d: Number of notes. */
				_n( '%d point', '%d points', notes.length, 'blubiq' ),
				notes.length
			) }
		>
			<ul className="zz-fb-notes">
				{ notes.map( ( note ) => (
					<li key={ note }>
						<Icon name="triangle-alert" size={ 14 } />
						<span>{ note }</span>
					</li>
				) ) }
			</ul>
		</Card>
	);
}

export function JobView( {
	job,
	config,
	busy,
	onAnswer,
	onCancel,
	onPause,
	onResume,
	onExtra,
	onReview,
	onLink,
	onBack,
}: {
	job: Job;
	config: FastBuilderConfig;
	busy: boolean;
	onAnswer: ( choice: 'apply' | 'skip', changes?: ProposalChanges ) => void;
	onCancel: () => void;
	 
	onPause: () => void;
	onResume: () => void;
	 
	onExtra: (
		mode: 'upload' | 'skip',
		names: Record< number, string >
	) => void;
	 
	onReview: ( n: number, upload: number ) => void;
	 
	onLink: ( tavola: number, post: number ) => void;
	onBack: () => void;
} ) {
	
	const built = job.built ?? job.results.pages.length > 0;
	const running = [ 'queued', 'running' ].includes( job.status );
	const title = job.title || job.doc.title || __( 'Site from PDF', 'blubiq' );
	return (
		<div className="zz-fb-job">
			<Card
				title={ title }
				sub={ [
					job.doc.app ? job.doc.app.toUpperCase() : '',
					sprintf(
						/* translators: %d: Number of artboards. */
						_n(
							'%d artboard',
							'%d artboards',
							job.pages.length,
							'blubiq'
						),
						job.pages.length
					),
					job.mobile
						? sprintf(
								/* translators: %d: Mobile artboards. */
								_n(
									'%d mobile',
									'%d mobile',
									job.mobile,
									'blubiq'
								),
								job.mobile
							)
						: '',
				]
					.filter( Boolean )
					.join( ' · ' ) }
				actions={
					<>
						<JobStatusPill job={ job } />
						<Button variant="tertiary" onClick={ onBack }>
							<Icon name="arrow-left" size={ 14 } />
							{ __( 'All jobs', 'blubiq' ) }
						</Button>
					</>
				}
			>
				<div
					className="zz-fb-progress"
					role="progressbar"
					aria-valuenow={ job.progress }
					aria-valuemin={ 0 }
					aria-valuemax={ 100 }
				>
					<span style={ { width: `${ job.progress }%` } } />
				</div>
				<PaceLine job={ job } />
				<Steps job={ job } />
				{ job.status === 'error' && (
					<p className="zz-fb-error">{ job.error }</p>
				) }
				{ ( running || job.status === 'paused' ) && (
					<p className="zz-fb-hint">
						{ __(
							'You can close this page or turn off the computer: the job keeps going on the site and you’ll find it in Recent jobs. If the site gets few visits it may slow down: reopening this page gets it going again right away.',
							'blubiq'
						) }
					</p>
				) }
				{ ( running ||
					job.status === 'paused' ||
					job.status === 'error' ) && (
					<div className="zz-fb-actions">
						{ running && (
							<Button
								variant="secondary"
								isBusy={ busy }
								disabled={ busy }
								onClick={ onPause }
							>
								<Icon name="pause" size={ 14 } />
								{ _x(
									'Pause',
									'verb, imperative, job action',
									'blubiq'
								) }
							</Button>
						) }
						{ ( job.status === 'paused' ||
							job.status === 'error' ) && (
							<Button
								variant="primary"
								isBusy={ busy }
								disabled={ busy }
								onClick={ onResume }
							>
								<Icon name="play" size={ 14 } />
								{ job.status === 'error'
									? __( 'Resume from here', 'blubiq' )
									: __( 'Resume', 'blubiq' ) }
							</Button>
						) }
						{ job.status !== 'error' && (
							<Button
								variant="secondary"
								isDestructive
								onClick={ onCancel }
							>
								{ __( 'Cancel', 'blubiq' ) }
							</Button>
						) }
					</div>
				) }
			</Card>
			{ job.proposal && (
				<ProposalView
					job={ job }
					proposal={ job.proposal }
					fontsUrl={ config.fontsUrl }
					config={ config }
					busy={ busy }
					onAnswer={ onAnswer }
				/>
			) }
			{ job.status === 'done' &&
				( built ? <Results job={ job } /> : <NextStep job={ job } /> ) }
			<CheckView
				job={ job }
				config={ config }
				busy={ busy }
				onChoose={ onReview }
			/>
			{ ( job.extra?.length ?? 0 ) > 0 && (
				<ExtraView
					job={ job }
					config={ config }
					busy={ busy }
					onAnswer={ onExtra }
				/>
			) }
			<Notes notes={ job.notes } />
			{ job.status === 'done' && (
				<LinksView job={ job } busy={ busy } onLink={ onLink } />
			) }
			{ job.status === 'done' && job.results.pages.length > 0 && (
				<Review job={ job } config={ config } />
			) }
		</div>
	);
}
