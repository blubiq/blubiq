





import { useState } from 'react';
import { Button, Modal } from '@wordpress/components';
import { __, sprintf, _x } from '../i18n';
import { Icon } from '../ui/Icon';
import { PIcon } from './icons';
import { formatDay } from './format';
import type { LegalDocument, NormItem, Norms } from './types';

type Tone = 'info' | 'warning' | 'danger' | 'ok';

function Note( {
	tone,
	icon,
	children,
}: {
	tone: Tone;
	icon: string;
	children: React.ReactNode;
} ) {
	return (
		<li className={ `zz-pv-docinfo__note is-${ tone }` }>
			<Icon name={ icon } size={ 16 } />
			<span>{ children }</span>
		</li>
	);
}

 
const laws = (): [ string, string ][] => [
	[
		__( 'GDPR (EU Regulation 2016/679)', 'blubiq' ),
		__(
			'Privacy policy, legal bases, people’s rights, transfers outside the EU, record of processing.',
			'blubiq'
		),
	],
	[
		__(
			'Privacy Code (Legislative Decree 196/2003, as amended by Legislative Decree 101/2018)',
			'blubiq'
		),
		__(
			'The Italian rules that complete the GDPR, including those on cookies and electronic communications.',
			'blubiq'
		),
	],
	[
		__( 'Garante’s cookie guidelines (June 10, 2021)', 'blubiq' ),
		__(
			'Banner, free and granular consent, “Reject all” with the same weight as “Accept”, no scrolling as consent, cookie policy.',
			'blubiq'
		),
	],
	[
		__(
			'Consumer Code (Legislative Decree 206/2005) and e-commerce (Legislative Decree 70/2003)',
			'blubiq'
		),
		__(
			'Legal notice with the mandatory data, terms of sale, right of withdrawal with the form, shipping and returns: needed with the shop.',
			'blubiq'
		),
	],
	[
		__(
			'AI Act (EU Regulation 2024/1689) and the Italian AI law (Law 132/2025)',
			'blubiq'
		),
		__(
			'The notice about the use of artificial intelligence: when content or a chat is made with AI, it must be stated.',
			'blubiq'
		),
	],
	[
		__( 'Digital Services Act (EU Regulation 2022/2065)', 'blubiq' ),
		__(
			'Rules for user content (comments, reviews): how to report it and how it is moderated.',
			'blubiq'
		),
	],
	[
		__(
			'European Accessibility Act (EU Directive 2019/882, Legislative Decree 82/2022)',
			'blubiq'
		),
		__(
			'Accessibility statement, mandatory since June 28, 2025 for many sites that sell to consumers.',
			'blubiq'
		),
	],
];

function DocumentsModal( {
	documents,
	onClose,
}: {
	documents: LegalDocument[];
	onClose: () => void;
} ) {
	const available = documents.filter( ( doc ) => doc.available );
	return (
		<Modal
			title={ __( 'What these documents are', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-pv-modal zz-pv-docinfo"
		>
			<p className="zz-pv-docinfo__lead">
				{ __(
					'bqLegal writes for you the legal texts a site must have: templates drafted on Italian and European rules, filled in with the data on this page (who the controller is, which services the site uses, whether there is a shop) and with what the site scan finds.',
					'blubiq'
				) }
			</p>

			<h3>{ __( 'Your site’s documents', 'blubiq' ) }</h3>
			<ul className="zz-pv-docinfo__docs">
				{ available.map( ( doc ) => (
					<li key={ doc.id }>
						<PIcon name="file" size={ 16 } />
						<span>
							<strong>{ doc.title }</strong>
							{ doc.description && (
								<small>{ doc.description }</small>
							) }
						</span>
					</li>
				) ) }
			</ul>

			<h3>{ __( 'Which rules they are written on', 'blubiq' ) }</h3>
			<dl className="zz-pv-docinfo__laws">
				{ laws().map( ( [ law, what ] ) => (
					<div key={ law }>
						<dt>{ law }</dt>
						<dd>{ what }</dd>
					</div>
				) ) }
			</dl>
			<ul className="zz-pv-docinfo__notes">
				<Note tone="info" icon="globe">
					{ __(
						'If the site is also aimed at Switzerland or the United Kingdom, turn on their laws in Controller and shop: the documents add the parts that are needed (Swiss FADP, UK GDPR).',
						'blubiq'
					) }
				</Note>
			</ul>

			<h3>{ __( 'How they update', 'blubiq' ) }</h3>
			<p>
				{ __(
					'The texts redo themselves when you change this page’s data, when the scan finds a new service (a plugin, a video, a contact form) and when you activate or update a plugin. If the text changes, a new version is created, with its own “Last updated” date: old versions stay in the archive, so you can always prove what was written on a given day.',
					'blubiq'
				) }
			</p>
			<ul className="zz-pv-docinfo__notes">
				<Note tone="ok" icon="check">
					{ __(
						'Pages published with “Create the missing pages” always show the latest version: there is nothing to copy by hand.',
						'blubiq'
					) }
				</Note>
				<Note tone="info" icon="file-pen">
					{ __(
						'Change what you want in the texts from bqLegal’s fields (Controller and shop, Services and cookies, Documents), not by writing in the page: a hand-written text doesn’t update with the rules and with the site’s services.',
						'blubiq'
					) }
				</Note>
			</ul>

			<h3>{ __( 'Who is responsible', 'blubiq' ) }</h3>
			<p>
				{ __(
					'You are the data controller (or the company you build the site for): the documents must describe what the site really does. bqLegal gives you complete, up-to-date templates, not legal advice.',
					'blubiq'
				) }
			</p>
			<ul className="zz-pv-docinfo__notes">
				<Note tone="warning" icon="triangle-alert">
					{ __(
						'Check the services found by the scan: a service the site uses but that doesn’t appear (for example a script added by the theme or by hand) stays out of the privacy notice and the banner.',
						'blubiq'
					) }
				</Note>
				<Note tone="warning" icon="triangle-alert">
					{ __(
						'Missing data in Controller and shop (registered office, VAT number, PEC, email) means incomplete documents: the Overview lists them among the things to do.',
						'blubiq'
					) }
				</Note>
				<Note tone="danger" icon="shield-alert">
					{ __(
						'Have them reviewed by a lawyer or a privacy consultant if you handle health or other special-category data, data of minors, if you do profiling or targeted marketing, if the activity is regulated (banks, insurance, healthcare professions, drugs, gambling) or if you transfer data outside the EU on a regular basis. In these cases a template isn’t enough and GDPR fines go up to 20 million euros or 4 percent of worldwide turnover.',
						'blubiq'
					) }
				</Note>
			</ul>
		</Modal>
	);
}

 
function NormSource( { item }: { item: NormItem } ) {
	if ( ! item.url ) {
		return item.law ? (
			<span className="zz-pv-muted">{ item.law }</span>
		) : null;
	}
	return (
		<a href={ item.url } target="_blank" rel="noopener noreferrer">
			{ item.law ||
				_x( 'Source', 'credit or reference source', 'blubiq' ) }
		</a>
	);
}









function NormsSummary( { norms, locale }: { norms?: Norms; locale: string } ) {
	const last = norms?.changes[ 0 ];
	const upcoming = norms?.upcoming.slice( 0, 3 ) ?? [];
	if ( ! last && ! upcoming.length ) {
		return null;
	}
	return (
		<div className="zz-pv-norms">
			{ last && (
				<p>
					<strong>
						{ sprintf(
							/* translators: %s: Date. */
							__( 'Updated to the laws of %s', 'blubiq' ),
							formatDay( norms?.updated || last.date, locale )
						) }
					</strong>
					<br />
					<span className="zz-pv-muted">{ last.text }</span>{ ' ' }
					<NormSource item={ last } />
				</p>
			) }
			{ upcoming.length > 0 && (
				<>
					<h3>{ __( 'Coming up', 'blubiq' ) }</h3>
					<ul>
						{ upcoming.map( ( item ) => (
							<li key={ item.id || item.date + item.text }>
								<strong>
									{ sprintf(
										/* translators: %s: Date. */
										_x(
											'From %s',
											'start date, masculine',
											'blubiq'
										),
										formatDay( item.date, locale )
									) }
								</strong>{ ' ' }
								{ item.text } <NormSource item={ item } />
							</li>
						) ) }
					</ul>
					<p className="zz-pv-muted">
						{ __(
							'The texts update themselves when the law takes effect; if you rewrote a text by hand, we flag it for you to reread.',
							'blubiq'
						) }
					</p>
				</>
			) }
		</div>
	);
}









export function DocumentsInfoCard( {
	documents,
	norms,
	locale,
}: {
	documents: LegalDocument[];
	norms?: Norms;
	locale: string;
} ) {
	const [ open, setOpen ] = useState( false );
	return (
		<section className="zz-stats-card zz-pv-docinfo-card">
			<h2>
				{ _x( 'Legal documents', 'with article, info page', 'blubiq' ) }
			</h2>
			<p className="zz-pv-muted">
				{ __(
					'Templates on Italian and European rules, filled in with the data on this page and updated automatically.',
					'blubiq'
				) }
			</p>
			<NormsSummary norms={ norms } locale={ locale } />
			<Button
				variant="secondary"
				icon={ <Icon name="info" size={ 16 } /> }
				aria-haspopup="dialog"
				onClick={ () => setOpen( true ) }
			>
				{ __( 'What these documents are', 'blubiq' ) }
			</Button>
			{ open && (
				<DocumentsModal
					documents={ documents }
					onClose={ () => setOpen( false ) }
				/>
			) }
		</section>
	);
}
