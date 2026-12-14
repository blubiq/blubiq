





import { __, sprintf } from '../i18n';
import { categoryLabel } from './format';
import { InfoModalButton } from './InfoModal';
import type { Category } from './types';

 
export const categoryGuide = (
	category: Category
): { meaning: string; consent: string; examples: string[] } =>
	( {
		necessary: {
			meaning: __(
				'They are needed to make the site or a service the visitor asked for work: pages, login, cart, payment, security, the cookie choice.',
				'blubiq'
			),
			consent: __(
				'They don’t require consent (Art. 122 of the Privacy Code and the Garante’s 2021 guidelines): describing them in the cookie policy is enough.',
				'blubiq'
			),
			examples: [
				__(
					'WordPress login cookies (wordpress_logged_in_…).',
					'blubiq'
				),
				__(
					'WooCommerce cart and session (woocommerce_cart_hash, wp_woocommerce_session_…).',
					'blubiq'
				),
				__( 'Form spam protection and anti-bot checks.', 'blubiq' ),
				__(
					'The cookie that remembers the banner choice (blubiq_consent).',
					'blubiq'
				),
			],
		},
		preferences: {
			meaning: __(
				'They remember choices and features that improve the visit but are not essential: language, currency, embedded content, chat.',
				'blubiq'
			),
			consent: __(
				'They require consent: until the visitor accepts “Preferences”, blubiq blocks them.',
				'blubiq'
			),
			examples: [
				__(
					'Embedded YouTube or Vimeo videos and Google maps.',
					'blubiq'
				),
				__(
					'Third-party support chat that remembers the conversation.',
					'blubiq'
				),
				__(
					'Language or currency chosen by an external service.',
					'blubiq'
				),
			],
		},
		statistics: {
			meaning: __(
				'They count visits and behavior to understand how the site is used: pages viewed, source, time on the page.',
				'blubiq'
			),
			consent: __(
				'They require consent, unless the tool is anonymous like technical cookies (aggregated data, shortened IP, no cross-referencing with other data): blubiq’s bqStatistics is, Google Analytics is not.',
				'blubiq'
			),
			examples: [
				__( 'Google Analytics 4 (_ga, _ga_…).', 'blubiq' ),
				__( 'Microsoft Clarity (_clck, _clsk).', 'blubiq' ),
				__( 'Hotjar and other heatmaps or recordings.', 'blubiq' ),
			],
		},
		marketing: {
			meaning: __(
				'They follow the visitor outside the site too to show them ads, measure campaigns or build similar audiences.',
				'blubiq'
			),
			consent: __(
				'They always require consent: it is the most sensitive category, and its services stay blocked until the visitor accepts it.',
				'blubiq'
			),
			examples: [
				__( 'Meta pixel (Facebook and Instagram, _fbp).', 'blubiq' ),
				__( 'Google Ads and remarketing (_gcl_au, IDE).', 'blubiq' ),
				__(
					'TikTok Pixel, LinkedIn Insight, Pinterest Tag.',
					'blubiq'
				),
			],
		},
	} )[ category ];















export function CategoryInfo( {
	name,
	category,
	kind,
	purpose,
	provider,
	chosen = false,
	base,
	suggested = false,
	known = true,
}: {
	name: string;
	category: Category;
	kind: 'service' | 'cookie';
	purpose?: string;
	provider?: string;
	chosen?: boolean;
	base?: Category;
	suggested?: boolean;
	known?: boolean;
} ) {
	const guide = categoryGuide( category );
	const label = categoryLabel( category );
	let why: string;
	if ( chosen ) {
		why = base
			? sprintf(
					/* translators: 1: Chosen category, 2: Catalog category. */
					__(
						'You chose it: “%1$s” instead of “%2$s”, the catalog’s category. Documents and banner follow your choice.',
						'blubiq'
					),
					label,
					categoryLabel( base )
				)
			: sprintf(
					/* translators: %s: Category. */
					__(
						'You chose it: “%s”. Documents and banner follow your choice.',
						'blubiq'
					),
					label
				);
	} else if ( kind === 'cookie' && ! known ) {
		why = suggested
			? __(
					'The blubiq catalog doesn’t know it: the category comes from the Open Cookie Database’s suggestion, which describes over 2,000 cookies. Check it and confirm.',
					'blubiq'
				)
			: __(
					'No catalog knows it: for now it is among the necessary ones. If it isn’t needed for the site to work, choose the right category and describe it.',
					'blubiq'
				);
	} else {
		why =
			kind === 'service'
				? __(
						'This is the blubiq catalog’s category for this service: it comes from what it does (the purpose), from what the provider says in its privacy notice and from the Garante’s guidelines. If on your site you use it differently, change it from the select next to it.',
						'blubiq'
					)
				: __(
						'It is the category of the service it belongs to, in the blubiq catalog.',
						'blubiq'
					);
	}
	const title = sprintf(
		/* translators: 1: Service or cookie, 2: Category. */
		__( 'Why “%1$s” is in “%2$s”', 'blubiq' ),
		name,
		label
	);
	return (
		<InfoModalButton title={ title }>
			<h3>{ __( 'The reason', 'blubiq' ) }</h3>
			<p>{ why }</p>
			{ ( purpose || provider ) && (
				<dl className="zz-pv-infomodal__facts">
					{ provider && (
						<>
							<dt>
								{ kind === 'service'
									? __( 'Provider', 'blubiq' )
									: __( 'Service', 'blubiq' ) }
							</dt>
							<dd>{ provider }</dd>
						</>
					) }
					{ purpose && (
						<>
							<dt>{ __( 'What it’s for', 'blubiq' ) }</dt>
							<dd>{ purpose }</dd>
						</>
					) }
				</dl>
			) }
			<h3>
				{ sprintf(
					/* translators: %s: Category. */
					__( 'What “%s” means', 'blubiq' ),
					label
				) }
			</h3>
			<p>{ guide.meaning }</p>
			<p className="zz-pv-infomodal__note">{ guide.consent }</p>
			<h3>{ __( 'Examples for this category', 'blubiq' ) }</h3>
			<ul>
				{ guide.examples.map( ( example ) => (
					<li key={ example }>{ example }</li>
				) ) }
			</ul>
		</InfoModalButton>
	);
}
