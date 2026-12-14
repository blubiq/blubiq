




import { __ } from '../i18n';

 
export const BASE_TEXT_STYLES = [
	'display',
	'h1',
	'h2',
	'h3',
	'h4',
	'h5',
	'h6',
	'lead',
	'body',
	'small',
];






export function textStyleName( key: string ): string {
	const names: Record< string, string > = {
		display: __( 'Display', 'blubiq' ),
		h1: __( 'Heading 1 (h1)', 'blubiq' ),
		h2: __( 'Heading 2 (h2)', 'blubiq' ),
		h3: __( 'Heading 3 (h3)', 'blubiq' ),
		h4: __( 'Heading 4 (h4)', 'blubiq' ),
		h5: __( 'Heading 5 (h5)', 'blubiq' ),
		h6: __( 'Heading 6 (h6)', 'blubiq' ),
		lead: __( 'Intro paragraph (lead)', 'blubiq' ),
		body: __( 'Paragraph (body)', 'blubiq' ),
		small: __( 'Small text (small)', 'blubiq' ),
	};
	return names[ key ] ?? key;
}






export function textStyleUse( key: string ): string {
	const uses: Record< string, string > = {
		display: __(
			'The largest text on the site: the slogan of the first section (hero) or a number to make stand out. One per page, two at most.',
			'blubiq'
		),
		h1: __(
			'The page title: only one per page, it tells readers and search engines what the page is about.',
			'blubiq'
		),
		h2: __(
			'Main section headings: Services, About us, FAQ, Contact.',
			'blubiq'
		),
		h3: __(
			'Headings inside a section: cards, services, steps, questions.',
			'blubiq'
		),
		h4: __(
			'Small headings: footer columns, lists, card details.',
			'blubiq'
		),
		h5: __(
			'Labels and minor headings, for example above a group of links.',
			'blubiq'
		),
		h6: __(
			'The smallest heading: rarely used, for notes or labels.',
			'blubiq'
		),
		lead: __(
			'The sentence under the heading that sums up the section: larger than the paragraph, so it gets read first.',
			'blubiq'
		),
		body: __(
			'Normal paragraph text: the most-read text, it must be comfortable on mobile too.',
			'blubiq'
		),
		small: __(
			'Notes, captions, dates, legal text and small labels.',
			'blubiq'
		),
	};
	return (
		uses[ key ] ??
		__(
			'A style added to the design system: use it where the same look is needed in several places on the site.',
			'blubiq'
		)
	);
}
