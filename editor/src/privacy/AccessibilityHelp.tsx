





import { __ } from '../i18n';

 
export const statementTips = () => ( {
	entity: __(
		'Decides which accessibility rules apply: European Accessibility Act (Legislative Decree 82/2022) for those who sell online, even large companies; Law 4/2004 with the AgID template for public administration.',
		'blubiq'
	),
	contactEmail: __(
		'Where visitors report inaccessible content or ask for information in an accessible format. At least the email or the phone is needed.',
		'blubiq'
	),
	contactPhone: __(
		'As an alternative or in addition to email, for those who prefer to talk to a person.',
		'blubiq'
	),
	date: __(
		'When you last checked the site in full: it is the date the statement shows.',
		'blubiq'
	),
	status: __(
		'Compliant: the site meets all the criteria of the standard. Partial: most of them, with exceptions to list in “Inaccessible content”. Non-compliant: most criteria are not met.',
		'blubiq'
	),
	standard: __(
		'The criteria you used to evaluate the site. If in doubt, WCAG 2.1 AA, the one in the European standard EN 301 549; 2.2 if you also checked its new criteria. Details in the “i” of “Publish the statement”.',
		'blubiq'
	),
	service: __(
		'What the site offers and how it is used (Annex IV of Legislative Decree 82/2022), e.g. “Online clothing shop: you search for products, add them to the cart and pay by card or PayPal”.',
		'blubiq'
	),
	issues: __(
		'One per item: what is not accessible and why, e.g. “Embedded maps can’t be used with the keyboard”. Enter adds the item, a click edits it, the × removes it.',
		'blubiq'
	),
	burden: __(
		'Only if you assessed that fixing a part would cost too much compared to the benefits: which part and why. The assessment must be documented.',
		'blubiq'
	),
	alternatives: __(
		'How to get the same information or service another way, e.g. by phone or email.',
		'blubiq'
	),
	evaluation: __(
		'Self-assessment: you did it yourselves, even with automatic tools. By third parties: an expert or an outside company, whose name you write.',
		'blubiq'
	),
	evaluator: __(
		'Name of the person or company that did the assessment.',
		'blubiq'
	),
	methods: __(
		'E.g. “Checked with axe and WAVE, tested with NVDA and keyboard only”.',
		'blubiq'
	),
	reviewDate: __(
		'Re-check the site at least once a year and after major changes.',
		'blubiq'
	),
	responseDays: __(
		'Within how many days you reply to a report: AgID indicates 30 days at most.',
		'blubiq'
	),
	agidUrl: __(
		'The address of the statement completed on form.agid.gov.it (every year by September 23): the site page links it.',
		'blubiq'
	),
} );

 
export function StatementHelp() {
	return (
		<>
			<h3>{ __( 'What it is', 'blubiq' ) }</h3>
			<p>
				{ __(
					'A public page where you state how accessible the site is to people with disabilities, what is not yet, and how to ask for help or report a problem. blubiq writes it with the data in this tab and keeps it up to date.',
					'blubiq'
				) }
			</p>
			<h3>{ __( 'Who must publish it', 'blubiq' ) }</h3>
			<ul>
				<li>
					{ __(
						'Those who sell products or services to consumers online (European Accessibility Act, Legislative Decree 82/2022, since June 28, 2025): information about the service’s accessibility must be given to the public. Microenterprises providing services (fewer than 10 people and turnover up to 2 million) are exempt, but can publish it anyway.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Public administration and the bodies covered by Law 4/2004: with the AgID template, completed on form.agid.gov.it every year by September 23, and the link in the footer.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Everyone else is not obliged: publishing it is still a sign of care toward visitors.',
						'blubiq'
					) }
				</li>
			</ul>
			<h3>{ __( 'What it contains', 'blubiq' ) }</h3>
			<ul>
				<li>
					{ __(
						'The compliance status and the standard used to assess it.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'The inaccessible content, the reason (including disproportionate burden) and the alternatives.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'How and when the assessment was done, and when it is redone.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Email or phone for reports, the days within which you reply and, if no reply comes, how to contact AgID.',
						'blubiq'
					) }
				</li>
			</ul>
			<h3>
				{ __( 'The reference standard: which to choose', 'blubiq' ) }
			</h3>
			<p>
				{ __(
					'The W3C’s WCAG (Web Content Accessibility Guidelines) are the criteria used to measure a site’s accessibility; level AA is what European and Italian rules require.',
					'blubiq'
				) }
			</p>
			<ul>
				<li>
					<strong>
						{ __( 'WCAG 2.1 AA (EN 301 549):', 'blubiq' ) }
					</strong>{ ' ' }
					{ __(
						'is the level referenced by the European standard EN 301 549 and AgID’s guidelines. Choose it if you don’t know which to use.',
						'blubiq'
					) }
				</li>
				<li>
					<strong>{ __( 'WCAG 2.2 AA:', 'blubiq' ) }</strong>{ ' ' }
					{ __(
						'the most recent version (2023) adds criteria such as always-visible focus, buttons big enough to tap, an alternative to dragging and logins without puzzles to solve. Whoever meets it also meets 2.1: choose it if you checked these criteria too.',
						'blubiq'
					) }
				</li>
			</ul>
			<h3>{ __( 'The other data we ask for', 'blubiq' ) }</h3>
			<ul>
				<li>
					{ __(
						'Compliance status: tell the truth, “Partial” is the most common answer and is better than an unverified “Compliant”.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Service description: what can be done on the site, in a few lines (required by Annex IV of Legislative Decree 82/2022).',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Assessment: done by you or by third parties, with which tools, and the date of the last review, to be redone at least once a year.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'Contacts and days to reply: AgID indicates 30 days at most.',
						'blubiq'
					) }
				</li>
			</ul>
			<p className="zz-pv-infomodal__note">
				{ __(
					'The statement describes the site as it is: it doesn’t make it accessible. Improving it takes fixes to the theme, pages and content (alt text, contrast, headings, keyboard use).',
					'blubiq'
				) }
			</p>
		</>
	);
}
