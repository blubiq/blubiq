







import { useCallback, useEffect, useState } from 'react';
import { Button, Notice } from '@wordpress/components';
import { __, _n, sprintf } from '../../../i18n';
import { Icon } from '../../../ui/Icon';
import { Choice } from '../../../ui/controls';
import { Details } from '../../../ui/Collapse';
import { Skeleton } from '../../../ui/Loader';
import { ago, dateTime } from '../../../cache/admin/common';
import { Card, Pill, errorText, type DotTone } from '../../../pixels/admin/ui';
import { ActionButton } from '../parts';
import type { Notify, SecurityAdminConfig } from '../types';
import {
	advisoriesApi,
	affectedCount,
	type AdvisoriesState,
	type NewsAdvisory,
	type Relevance,
	type SiteAdvisory,
} from './api';
import '../scan/scan.css';
import './advisories.css';
import { uiLocale } from '../../../ui/locale';

type Tone = 'ok' | 'warn' | 'error' | 'off';

 
const RELEVANCE = (): Record< Relevance, { tone: Tone; label: string } > => ( {
	affected: { tone: 'error', label: __( 'Affects you', 'blubiq' ) },
	check: { tone: 'warn', label: __( 'To check', 'blubiq' ) },
	safe: { tone: 'ok', label: __( 'Doesn’t affect you', 'blubiq' ) },
	other: { tone: 'off', label: __( 'Not on the site', 'blubiq' ) },
} );

 
const SEVERITY = (): Record< string, { tone: Tone; label: string } > => ( {
	critical: { tone: 'error', label: __( 'Serious', 'blubiq' ) },
	warning: { tone: 'warn', label: __( 'Media', 'blubiq' ) },
	info: { tone: 'off', label: __( 'Low', 'blubiq' ) },
} );






function dayText( day: string ): string {
	const date = new Date( `${ day }T12:00:00` );
	return Number.isNaN( date.getTime() )
		? day
		: date.toLocaleDateString( uiLocale(), {
				day: 'numeric',
				month: 'long',
				year: 'numeric',
			} );
}






const scoreText = ( score: number ): string =>
	score > 0
		? sprintf(
				/* translators: %s: CVSS score, for example 9.8. */
				__( 'Severity %s', 'blubiq' ),
				score.toLocaleString( undefined, {
					minimumFractionDigits: 1,
					maximumFractionDigits: 1,
				} )
			)
		: '';

export function AdvisoriesView( {
	config,
	notify,
	onCount,
}: {
	config: SecurityAdminConfig;
	notify: Notify;
	 
	onCount: ( count: number ) => void;
} ) {
	const [ state, setState ] = useState< AdvisoriesState | null >( null );
	const [ error, setError ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ filter, setFilter ] = useState( 'mine' );

	const show = useCallback(
		( next: AdvisoriesState ) => {
			setState( next );
			onCount( affectedCount( next ) );
		},
		[ onCount ]
	);

	const refresh = useCallback( async () => {
		setBusy( true );
		try {
			show( await advisoriesApi.refresh() );
			notify( __( 'Issues updated.', 'blubiq' ) );
		} catch ( failure ) {
			notify( errorText( failure ), 'error' );
		}
		setBusy( false );
	}, [ notify, show ] );

	const load = useCallback( async () => {
		setError( '' );
		try {
			const data = await advisoriesApi.get();
			show( data );
			
			if ( ! data.checked ) {
				void refresh();
			}
		} catch ( failure ) {
			setError( errorText( failure ) );
		}
	}, [ show, refresh ] );

	useEffect( () => {
		void load();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	const title = __( 'Issue updates', 'blubiq' );
	if ( error ) {
		return (
			<Card title={ title }>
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
	if ( ! state || ( ! state.checked && busy ) ) {
		return (
			<Card title={ title }>
				<Skeleton
					shape="panel"
					count={ 5 }
					label={ __( 'Looking for new issues…', 'blubiq' ) }
				/>
			</Card>
		);
	}

	const affected = state.news.filter(
		( item ) => item.relevance === 'affected' || item.relevance === 'check'
	);
	const others = state.news.filter(
		( item ) => item.relevance === 'safe' || item.relevance === 'other'
	);
	const news = filter === 'mine' ? affected : others;
	const failed = ( [ 'nvd', 'kev' ] as const ).filter(
		( source ) => state.sources[ source ] === 'error'
	);

	return (
		<div className="zz-sec-adv">
			<Card
				title={ title }
				sub={ sprintf(
					/* translators: %d: Number of days. */
					__(
						'Security flaws discovered in the last %d days in PHP, WordPress, web servers, databases, OpenSSL, Node.js and OpenSSH, plus your site’s versions compared with known flaws. It updates itself every day; “Update now” does it right away.',
						'blubiq'
					),
					state.days
				) }
				actions={
					<ActionButton
						variant="primary"
						icon="refresh"
						disabled={ busy }
						onClick={ refresh }
					>
						{ __( 'Update now', 'blubiq' ) }
					</ActionButton>
				}
			>
				<p className="zz-sec-adv__checked">
					<Icon name="clock" size={ 16 } />
					{ state.checked
						? sprintf(
								/* translators: 1: Time ago (e.g. "3 hours ago"), 2: Date and time. */
								__( 'Last updated %1$s (%2$s).', 'blubiq' ),
								ago( state.checked ),
								dateTime( state.checked )
							)
						: __( 'Not updated yet.', 'blubiq' ) }
				</p>
				{ state.stack.length > 0 && (
					<div className="zz-sec-adv__stack">
						<span className="zz-sec-adv__stack-label">
							{ __( 'Your site uses', 'blubiq' ) }
						</span>
						{ state.stack.map( ( item ) => (
							<span key={ item.key } className="zz-sec-adv__chip">
								{ item.label }
								{ item.version && (
									<strong>{ item.version }</strong>
								) }
							</span>
						) ) }
					</div>
				) }
				{ failed.length > 0 && (
					<Notice status="warning" isDismissible={ false }>
						{ __(
							'A news feed did not respond: the ones from the last successful update remain. Try again later.',
							'blubiq'
						) }
					</Notice>
				) }
			</Card>

			<Card
				title={ __( 'On your site', 'blubiq' ) }
				sub={ __(
					'PHP, web server, database, WordPress, installed plugins and themes, compared with the database of known vulnerabilities (wpvulnerability.net): only names and versions are sent.',
					'blubiq'
				) }
				status={ siteStatus( state ) }
			>
				<SiteList state={ state } config={ config } />
			</Card>

			<Card
				title={ __( 'News from the web', 'blubiq' ) }
				sub={ __(
					'Serious flaws (critical and high) just published in the NIST database (NVD) and those already used in attacks (CISA KEV catalog), for the technologies of WordPress sites.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'Which news', 'blubiq' ) }
					hideLabel
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'mine',
							label: sprintf(
								/* translators: %d: Number of news items. */
								__( 'Affect you (%d)', 'blubiq' ),
								affected.length
							),
						},
						{
							value: 'others',
							label: sprintf(
								/* translators: %d: Number of news items. */
								__( 'The others (%d)', 'blubiq' ),
								others.length
							),
						},
					] }
					value={ filter }
					onChange={ setFilter }
				/>
				{ news.length === 0 ? (
					<p className="zz-sec-adv__empty">
						<Icon name="check" size={ 18 } />
						{ filter === 'mine'
							? __(
									'No news affects your site’s technologies.',
									'blubiq'
								)
							: __( 'No other news.', 'blubiq' ) }
					</p>
				) : (
					<ul className="zz-sec-scan-list zz-sec-adv__list">
						{ news.map( ( item ) => (
							<NewsItem key={ item.id } item={ item } />
						) ) }
					</ul>
				) }
			</Card>
		</div>
	);
}






function siteStatus( state: AdvisoriesState ): DotTone | undefined {
	if ( ! state.siteEnabled || ! state.checked ) {
		return undefined;
	}
	if ( state.site.some( ( item ) => item.severity === 'critical' ) ) {
		return 'error';
	}
	return state.site.length > 0 ? 'off' : 'ok';
}








function SiteList( {
	state,
	config,
}: {
	state: AdvisoriesState;
	config: SecurityAdminConfig;
} ) {
	if ( ! state.siteEnabled ) {
		return (
			<Notice status="info" isDismissible={ false }>
				{ __(
					'Version checking is off: turn it on in Security › Settings, “Known vulnerabilities”. The web news below still updates.',
					'blubiq'
				) }
			</Notice>
		);
	}
	return (
		<>
			{ state.site.length === 0 ? (
				<p className="zz-sec-adv__empty is-ok">
					<Icon name="check" size={ 18 } />
					{ __(
						'No known flaws in the installed versions.',
						'blubiq'
					) }
				</p>
			) : (
				<ul className="zz-sec-scan-list zz-sec-adv__list">
					{ state.site.map( ( item ) => (
						<SiteItem
							key={ item.id }
							item={ item }
							updatesUrl={ config.updatesUrl }
						/>
					) ) }
				</ul>
			) }
			{ state.unchecked > 0 && (
				<p className="zz-sec-adv__note">
					{ sprintf(
						/* translators: %d: Number of components. */
						_n(
							'%d component not checked: the service did not respond in time. Try again with “Update now”.',
							'%d components not checked: the service did not respond in time. Try again with “Update now”.',
							state.unchecked,
							'blubiq'
						),
						state.unchecked
					) }
				</p>
			) }
		</>
	);
}








function SiteItem( {
	item,
	updatesUrl,
}: {
	item: SiteAdvisory;
	updatesUrl: string;
} ) {
	const level = SEVERITY()[ item.severity ] ?? SEVERITY().warning;
	const server = [ 'php', 'apache', 'nginx', 'mysql', 'mariadb' ].includes(
		item.type
	);
	return (
		<li className={ `zz-sec-scan-item is-${ item.severity }` }>
			<Details
				defaultOpen={ false }
				className="zz-sec-scan-item__details"
				summaryClassName="zz-sec-scan-item__summary"
				summary={
					<>
						<Pill tone={ level.tone }>{ level.label }</Pill>
						<span className="zz-sec-scan-item__title">
							{ item.title }
						</span>
						<span className="zz-sec-scan-item__meta">
							{ [
								`${ item.name } ${ item.version }`,
								scoreText( item.score ),
							]
								.filter( Boolean )
								.join( ' · ' ) }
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
					{ item.refs.length > 0 && (
						<p className="zz-sec-adv__refs">
							{ item.refs.join( ', ' ) }
						</p>
					) }
					<Summary text={ item.summary } />
					<div className="zz-sec-scan-fix">
						<strong>{ __( 'What to do', 'blubiq' ) }</strong>
						<p>{ item.fix }</p>
					</div>
					<div className="zz-sec-adv__links">
						{ ! server && item.fixed && (
							<a className="button" href={ updatesUrl }>
								{ __( 'Open updates', 'blubiq' ) }
							</a>
						) }
						{ item.original && (
							<Original
								label={ __(
									'Original title (in English)',
									'blubiq'
								) }
								text={ item.original }
							/>
						) }
						{ item.url && (
							<a
								href={ item.url }
								target="_blank"
								rel="noopener noreferrer"
							>
								{ __( 'Flaw details', 'blubiq' ) }
								<Icon name="external" size={ 14 } />
							</a>
						) }
					</div>
				</div>
			</Details>
		</li>
	);
}







function NewsItem( { item }: { item: NewsAdvisory } ) {
	const relevance = RELEVANCE()[ item.relevance ];
	return (
		<li
			className={ `zz-sec-scan-item is-${
				item.relevance === 'affected' ? 'critical' : 'info'
			}` }
		>
			<Details
				defaultOpen={ false }
				className="zz-sec-scan-item__details"
				summaryClassName="zz-sec-scan-item__summary"
				summary={
					<>
						<Pill tone={ relevance.tone }>{ relevance.label }</Pill>
						<span className="zz-sec-scan-item__title">
							{ item.title || item.label }
						</span>
						{ item.kev && (
							<Pill tone="error">
								{ __( 'Used in attacks', 'blubiq' ) }
							</Pill>
						) }
						<span className="zz-sec-scan-item__meta">
							{ [
								item.id,
								dayText( item.date ),
								scoreText( item.score ),
							]
								.filter( Boolean )
								.join( ' · ' ) }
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
					<Summary text={ item.summary } />
					<div className="zz-sec-scan-fix">
						<strong>{ __( 'What to do', 'blubiq' ) }</strong>
						<p>{ item.fix }</p>
					</div>
					{ item.ransomware && (
						<p className="zz-sec-adv__note is-danger">
							{ __(
								'Also used in ransomware attacks.',
								'blubiq'
							) }
						</p>
					) }
					<div className="zz-sec-adv__links">
						<a
							href={ item.url }
							target="_blank"
							rel="noopener noreferrer"
						>
							{ __( 'Flaw details', 'blubiq' ) }
							<Icon name="external" size={ 14 } />
						</a>
						{ item.description && (
							<Original
								label={ __(
									'Original text (in English)',
									'blubiq'
								) }
								text={ item.description }
							/>
						) }
					</div>
				</div>
			</Details>
		</li>
	);
}







function Summary( { text }: { text: string } ) {
	if ( ! text ) {
		return null;
	}
	return (
		<div className="zz-sec-scan-fix zz-sec-adv__summary">
			<strong>{ __( 'What it means', 'blubiq' ) }</strong>
			<p>{ text }</p>
		</div>
	);
}








function Original( { label, text }: { label: string; text: string } ) {
	return (
		<Details
			defaultOpen={ false }
			className="zz-sec-adv__original"
			summaryClassName="zz-sec-adv__original-summary"
			summary={
				<>
					{ label }
					<Icon name="chevron-down" size={ 14 } />
				</>
			}
		>
			<p className="zz-sec-adv__desc" lang="en">
				{ text }
			</p>
		</Details>
	);
}
