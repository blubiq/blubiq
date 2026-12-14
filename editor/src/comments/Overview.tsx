



import { useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { Button, Notice } from '@wordpress/components';
import { Icon } from '../ui/Icon';
import { commentsApi, errorMessage } from './api';
import { missing } from './chart';
import { DayChart } from './DayChart';
import type { ViewProps } from './CommentsApp';

export function Overview( { config, state, setState, notify, go }: ViewProps ) {
	const { report } = state;
	const [ busy, setBusy ] = useState( '' );
	
	const [ ask, setAsk ] = useState( false );
	const number = ( value: number ) =>
		new Intl.NumberFormat( config.locale ).format( value );
	const blocked = report.totals.spam + report.totals.discard;
	const topReason = Math.max( 1, ...report.reasons.map( ( r ) => r.count ) );
	const learned = report.learning.totals;

	const train = async () => {
		setBusy( 'train' );
		let ham = 0;
		let spam = 0;
		try {
			
			for ( let round = 0; round < 20; round++ ) {
				const result = await commentsApi.train();
				ham += result.ham;
				spam += result.spam;
				setState( { ...state, report: result.report } );
				if (
					result.remaining === 0 ||
					result.ham + result.spam === 0
				) {
					break;
				}
			}
			notify( {
				status: 'success',
				text: sprintf(
					/* translators: 1: Good comments, 2: Spam comments. */
					__(
						'The filter learned from %1$s good comments and %2$s spam.',
						'blubiq'
					),
					number( ham ),
					number( spam )
				),
			} );
		} catch ( error ) {
			notify( {
				status: 'error',
				text: errorMessage( error, __( 'Training failed.', 'blubiq' ) ),
			} );
		}
		setBusy( '' );
	};

	const forget = async () => {
		setAsk( false );
		setBusy( 'forget' );
		try {
			const next = await commentsApi.forget();
			setState( { ...state, report: next } );
			notify( {
				status: 'success',
				text: __(
					'The filter forgot everything: it starts learning again from your decisions.',
					'blubiq'
				),
			} );
		} catch ( error ) {
			notify( {
				status: 'error',
				text: errorMessage(
					error,
					__( 'It wasn’t possible.', 'blubiq' )
				),
			} );
		}
		setBusy( '' );
	};

	const tiles = [
		{
			key: 'blocked',
			icon: 'x',
			label: __( 'Spam stopped', 'blubiq' ),
			value: blocked,
			note: sprintf(
				/* translators: %s: Unsaved comments. */
				__( 'Not saved because obvious: %s', 'blubiq' ),
				number( report.totals.discard )
			),
		},
		{
			key: 'hold',
			icon: 'clock',
			label: __( 'Held for moderation', 'blubiq' ),
			value: report.totals.hold,
			note: __( 'Doubts: the moderator decides.', 'blubiq' ),
		},
		{
			key: 'ham',
			icon: 'check',
			label: __( 'Passed', 'blubiq' ),
			value: report.totals.ham,
			note: __( 'With WordPress rules.', 'blubiq' ),
		},
		
		{
			key: 'approved',
			icon: 'check',
			label: __( 'Approved', 'blubiq' ),
			value: report.totals.approved,
			note: __(
				'Published right away or approved by a moderator.',
				'blubiq'
			),
		},
		{
			key: 'rejected',
			icon: 'x',
			label: __( 'Rejected', 'blubiq' ),
			value: report.totals.rejected,
			note: __(
				'Marked as spam or sent to the trash by a moderator.',
				'blubiq'
			),
		},
		{
			key: 'deleted',
			icon: 'trash',
			label: __( 'Deleted', 'blubiq' ),
			value: report.totals.deleted,
			note: __(
				'Deleted forever, including old emptied spam.',
				'blubiq'
			),
		},
	];

	return (
		<>
			{ state.conflict && (
				<Notice status="warning" isDismissible={ false }>
					{ sprintf(
						/* translators: %s: Plugin name (wpDiscuz, Disqus). */
						__(
							'%s is active and manages the comments area: while it stays active, the blubiq one appears only where you put the Comments widget. The blubiq antispam works anyway.',
							'blubiq'
						),
						state.conflict
					) }
				</Notice>
			) }
			{ state.others.length > 0 && report.enabled && (
				<Notice status="info" isDismissible={ false }>
					{ sprintf(
						/* translators: %s: Plugin names. */
						__(
							'You also have %s active: the blubiq antispam does the same job, so you can deactivate it. Keeping both does no harm, but every comment goes through two checks.',
							'blubiq'
						),
						state.others.join( ', ' )
					) }{ ' ' }
					<a href={ config.urls.plugins }>
						{ __( 'Plugin', 'blubiq' ) }
					</a>
				</Notice>
			) }
			{ ! report.enabled && (
				<Notice status="warning" isDismissible={ false }>
					{ __( 'Comment antispam is off.', 'blubiq' ) }{ ' ' }
					<Button variant="link" onClick={ () => go( 'antispam' ) }>
						{ __( 'Turn it on', 'blubiq' ) }
					</Button>
				</Notice>
			) }

			<div className="zz-cm-tiles">
				{ tiles.map( ( tile ) => (
					<div key={ tile.key } className="zz-cm-tile">
						<span
							className={ `zz-cm-tile__label is-${ tile.key }` }
						>
							<Icon name={ tile.icon } size={ 14 } />
							{ tile.label }
						</span>
						<span className="zz-cm-tile__value">
							{ number( tile.value ) }
						</span>
						<span className="zz-cm-tile__note">{ tile.note }</span>
					</div>
				) ) }
				<div className="zz-cm-tile is-queue">
					<span className="zz-cm-tile__label">
						<Icon name="info" size={ 14 } />
						{ __( 'Pending now', 'blubiq' ) }
					</span>
					<span className="zz-cm-tile__value">
						{ number( report.queue.pending ) }
					</span>
					<a
						className="zz-cm-tile__note"
						href={ config.urls.moderate }
					>
						{ report.queue.pending
							? __( 'Moderate comments', 'blubiq' )
							: __( 'Open comments', 'blubiq' ) }
					</a>
				</div>
			</div>

			<section className="zz-cm-card">
				<DayChart days={ report.days } locale={ config.locale } />
			</section>

			<div className="zz-cm-grid">
				<section className="zz-cm-card">
					<h2>{ __( 'Why they were stopped', 'blubiq' ) }</h2>
					{ report.reasons.length === 0 ? (
						<p className="zz-cm-muted">
							{ __(
								'Nothing to report yet: the most frequent reasons will appear here.',
								'blubiq'
							) }
						</p>
					) : (
						<ul className="zz-cm-reasons">
							{ report.reasons.slice( 0, 8 ).map( ( reason ) => (
								<li key={ reason.code }>
									<span className="zz-cm-reasons__label">
										{ reason.label }
									</span>
									<span className="zz-cm-reasons__value">
										{ number( reason.count ) }
									</span>
									<span
										className="zz-cm-reasons__bar"
										aria-hidden="true"
										style={ {
											width: `${
												( reason.count / topReason ) *
												100
											}%`,
										} }
									/>
								</li>
							) ) }
						</ul>
					) }
				</section>

				<section className="zz-cm-card zz-cm-learning">
					<h2>
						<Icon name="sparkles" size={ 16 } />
						{ __( 'The learning filter', 'blubiq' ) }
					</h2>
					<p>
						{ sprintf(
							/* translators: 1: Spam comments learned, 2: Good comments learned. */
							__(
								'It learned from %1$s spam comments and %2$s good comments.',
								'blubiq'
							),
							number( learned.spam ),
							number( learned.ham )
						) }
					</p>
					{ report.learning.ready ? (
						<p className="zz-cm-ok">
							<Icon name="check" size={ 14 } />
							{ __(
								'It’s active: every new comment is compared with those already seen.',
								'blubiq'
							) }
						</p>
					) : (
						<>
							<p className="zz-cm-muted">
								{ sprintf(
									/* translators: 1: Spam comments, 2: Good comments still to learn. */
									__(
										'It activates when it knows enough: %1$s spam comments and %2$s good ones are missing. Mark spam with "Spam" in Comments, or train it with those already on the site.',
										'blubiq'
									),
									number(
										missing(
											learned.spam,
											report.learning.min
										)
									),
									number(
										missing(
											learned.ham,
											report.learning.min
										)
									)
								) }
							</p>
							<div
								className="zz-cm-progress"
								role="progressbar"
								aria-label={ __(
									'Comments learned',
									'blubiq'
								) }
								aria-valuemin={ 0 }
								aria-valuemax={ report.learning.min * 2 }
								aria-valuenow={
									Math.min(
										learned.spam,
										report.learning.min
									) +
									Math.min( learned.ham, report.learning.min )
								}
							>
								<span
									style={ {
										width: `${
											( ( Math.min(
												learned.spam,
												report.learning.min
											) +
												Math.min(
													learned.ham,
													report.learning.min
												) ) /
												( report.learning.min * 2 ) ) *
											100
										}%`,
									} }
								/>
							</div>
						</>
					) }
					<p className="zz-cm-muted">
						{ sprintf(
							/* translators: 1: Connections, 2: Emails, 3: Sites remembered as spam. */
							__(
								'Spammers remembered: %1$s connections, %2$s emails, %3$s sites. Only fingerprints are kept, not the addresses.',
								'blubiq'
							),
							number( report.sources.ip ?? 0 ),
							number( report.sources.email ?? 0 ),
							number(
								( report.sources.site ?? 0 ) +
									( report.sources.link ?? 0 )
							)
						) }
					</p>
					<div className="zz-cm-actions">
						<Button
							variant="primary"
							isBusy={ busy === 'train' }
							disabled={ busy !== '' }
							onClick={ train }
						>
							{ __(
								'Train with the comments already on the site',
								'blubiq'
							) }
						</Button>
						{ ! ask && (
							<Button
								variant="tertiary"
								isDestructive
								isBusy={ busy === 'forget' }
								disabled={ busy !== '' }
								onClick={ () => setAsk( true ) }
							>
								{ __( 'Forget everything', 'blubiq' ) }
							</Button>
						) }
					</div>
					{ ask && (
						<div className="zz-cm-confirm" role="alert">
							<p>
								{ __(
									'The filter forgets everything it learned, and the spammers it remembered. This can’t be undone.',
									'blubiq'
								) }
							</p>
							<div className="zz-cm-actions">
								<Button
									variant="primary"
									isDestructive
									onClick={ forget }
								>
									{ __( 'Yes, forget everything', 'blubiq' ) }
								</Button>
								<Button
									variant="tertiary"
									onClick={ () => setAsk( false ) }
								>
									{ __( 'Cancel', 'blubiq' ) }
								</Button>
							</div>
						</div>
					) }
				</section>

				<section className="zz-cm-card">
					<h2>{ __( 'Email subscriptions', 'blubiq' ) }</h2>
					<p>
						{ sprintf(
							/* translators: %s: Confirmed subscriptions. */
							_n(
								'%s subscription confirmed',
								'%s subscriptions confirmed',
								state.report.subscriptions.confirmed,
								'blubiq'
							),
							number( state.report.subscriptions.confirmed )
						) }
						{ state.report.subscriptions.pending > 0 &&
							` · ${ sprintf(
								/* translators: %s: Subscriptions awaiting confirmation. */
								_n(
									'%s awaiting confirmation',
									'%s awaiting confirmation',
									state.report.subscriptions.pending,
									'blubiq'
								),
								number( state.report.subscriptions.pending )
							) }` }
					</p>
					<p className="zz-cm-muted">
						{ state.settings.subscriptions
							? __(
									'Emails go out with the service chosen in blubiq › SMTP email; anyone not logged in confirms their address first.',
									'blubiq'
								)
							: __( 'Subscriptions are off.', 'blubiq' ) }{ ' ' }
						<a href={ config.urls.email }>
							{ __( 'Site email', 'blubiq' ) }
						</a>
					</p>
				</section>
			</div>
		</>
	);
}
