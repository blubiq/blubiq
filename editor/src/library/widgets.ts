




import { __, sprintf, _x } from '../i18n';
import type { ComponentSummary, DocNode, ZzDocument } from '../api/types';
import { canContain } from '../document/move';
import { sectionIndex } from '../document/pageEnd';
import { locate } from '../document/tree';
import { ROW_STYLE, columnWidth } from './structures';
export interface Widget {
	 
	key: string;
	label: string;
	 
	group: string;
	 
	icon: string;
	 
	keywords: string[];
	 
	node: DocNode;
	 
	focus?: number;
	



	preview?: DocNode;
	 
	description?: string;
	



	previewSize?: 'narrow' | 'wide';
}

export interface WidgetGroup {
	key: string;
	label: string;
	widgets: Widget[];
}

const ID = 'n_widget';

 
function examples() {
	let count = 0;
	const id = () => `n_example${ ++count }`;
	const heading = ( text: string, level = 3 ): DocNode => ( {
		id: id(),
		type: 'heading',
		props: { text, level },
	} );
	const text = ( html: string ): DocNode => ( {
		id: id(),
		type: 'text',
		props: { html: `<p>${ html }</p>` },
	} );
	const button = ( label: string ): DocNode => ( {
		id: id(),
		type: 'container',
		props: { layout: 'row' },
		children: [
			{
				id: id(),
				type: 'button',
				props: { text: label, link: { url: '#' } },
			},
		],
	} );
	
	const box = ( children: DocNode[] ): DocNode => ( {
		id: id(),
		type: 'container',
		props: { layout: 'stack' },
		style: {
			background: { color: 'surface' },
			padding: 'l',
			radius: 'l',
			gap: 's',
		},
		children,
	} );
	const column = ( n: number ): DocNode =>
		box( [
			{
				id: id(),
				type: 'image',
				props: { image: { url: 'placeholder:landscape', alt: '' } },
			},
			heading(
				sprintf(
					/* translators: %d: Column number. */
					__( 'Column %d', 'blubiq' ),
					n
				)
			),
			text(
				__(
					'Each column is a container: put the widgets you want inside.',
					'blubiq'
				)
			),
		] );
	
	const between = (
		middle: DocNode,
		gap: string,
		above: string,
		below: string
	) =>
		( {
			id: id(),
			type: 'container',
			props: { layout: 'stack' },
			style: { gap },
			children: [ text( above ), middle, text( below ) ],
		} ) as DocNode;
	return {
		heading: heading(
			__( 'A heading that reads at a glance', 'blubiq' ),
			2
		),
		text: text(
			__(
				'A paragraph of text with <strong>bold</strong>, <em>italic</em> and a <a href="#">link</a>. You write it directly on the page, like in a text editor.',
				'blubiq'
			)
		),
		button: {
			id: id(),
			type: 'container',
			props: { layout: 'row' },
			children: [
				{
					id: id(),
					type: 'button',
					props: {
						text: __( 'Learn more', 'blubiq' ),
						link: { url: '#' },
					},
				},
				{
					id: id(),
					type: 'button',
					props: {
						text: __( 'Contact us', 'blubiq' ),
						link: { url: '#' },
						variant: 'outline',
					},
				},
			],
		} as DocNode,
		icon: {
			id: id(),
			type: 'container',
			props: { layout: 'row' },
			style: { gap: 'l', color: 'primary' },
			children: [ 'star', 'heart', 'rocket', 'map-pin' ].map(
				( name ): DocNode => ( {
					id: id(),
					type: 'icon',
					props: { icon: `lucide:${ name }`, size: '2xl' },
				} )
			),
		} as DocNode,
		html: {
			id: id(),
			type: 'html',
			props: {
				html: `<div class="zz-html-example"><code>&lt;iframe src="https://www.google.com/maps/embed?…"&gt;&lt;/iframe&gt;</code><span>${ __(
					'Maps, embeds and third-party code, written by hand.',
					'blubiq'
				) }</span></div>`,
			},
		} as DocNode,
		spacer: between(
			{ id: id(), type: 'spacer', props: { size: 'xl' } },
			'none',
			__( 'An element above the space.', 'blubiq' ),
			__( 'And one below: the spacer keeps them apart.', 'blubiq' )
		),
		divider: between(
			{ id: id(), type: 'divider', props: { thickness: '3px' } },
			'm',
			__( 'A text above the line.', 'blubiq' ),
			__( 'And one below: the divider separates the content.', 'blubiq' )
		),
		section: {
			id: id(),
			type: 'section',
			style: { background: { color: 'surface' } },
			children: [
				{
					id: id(),
					type: 'container',
					props: { layout: 'stack' },
					style: { align: 'center', textAlign: 'center', gap: 'm' },
					children: [
						heading( __( 'A section of the page', 'blubiq' ), 2 ),
						text(
							__(
								'A full-width band: headings, text, images and buttons go inside.',
								'blubiq'
							)
						),
						button( __( 'Learn more', 'blubiq' ) ),
					],
				},
			],
		} as DocNode,
		container: box( [
			heading( __( 'Container', 'blubiq' ) ),
			text(
				__(
					'Groups several elements and puts them in a column or a row.',
					'blubiq'
				)
			),
			button( __( 'Learn more', 'blubiq' ) ),
		] ),
		columns: {
			id: id(),
			type: 'container',
			props: { layout: 'row' },
			style: { ...ROW_STYLE, gap: 'l' },
			children: [ column( 1 ), column( 2 ) ].map( ( each ) => ( {
				...each,
				style: { ...each.style, width: columnWidth( 50 ) },
			} ) ),
		} as DocNode,
	};
}





export function nativeWidgets( { html }: { html: boolean } ): Widget[] {
	
	const stack = ( id: string, width?: number ): DocNode => ( {
		id,
		type: 'container',
		props: { layout: 'stack' },
		...( width ? { style: { width: columnWidth( width ) } } : {} ),
		children: [],
	} );
	const example = examples();
	const widgets: Widget[] = [
		{
			key: 'section',
			label: __( 'Section', 'blubiq' ),
			group: 'layout',
			icon: 'layout-panel-top',
			keywords: [ 'fascia', 'blocco', 'section' ],
			node: { id: ID, type: 'section', props: {}, children: [] },
			preview: example.section,
		},
		{
			key: 'container',
			label: __( 'Container', 'blubiq' ),
			group: 'layout',
			icon: 'square-dashed',
			keywords: [ 'gruppo', 'box', 'riquadro', 'container' ],
			node: stack( ID ),
			preview: example.container,
		},
		{
			key: 'columns',
			label: __( 'Columns', 'blubiq' ),
			group: 'layout',
			icon: 'columns-2',
			keywords: [ 'griglia', 'due colonne', 'grid' ],
			node: {
				id: ID,
				type: 'container',
				props: { layout: 'row' },
				style: { ...ROW_STYLE },
				children: [ stack( `${ ID }1`, 50 ), stack( `${ ID }2`, 50 ) ],
			},
			preview: example.columns,
		},
		{
			key: 'spacer',
			label: __( 'Spacer', 'blubiq' ),
			group: 'layout',
			icon: 'move-vertical',
			keywords: [ 'spazio', 'distanza', 'spacer' ],
			node: { id: ID, type: 'spacer', props: { size: 'l' } },
			preview: example.spacer,
		},
		{
			key: 'divider',
			label: __( 'Divider', 'blubiq' ),
			group: 'layout',
			icon: 'separator-horizontal',
			keywords: [ 'linea', 'separatore', 'divider' ],
			node: { id: ID, type: 'divider', props: {} },
			preview: example.divider,
		},
		{
			key: 'heading',
			label: __( 'Title', 'blubiq' ),
			group: 'base',
			icon: 'heading',
			keywords: [ 'heading', 'h1', 'h2', 'intestazione' ],
			node: {
				id: ID,
				type: 'heading',
				props: {
					text: __( 'Write the heading here', 'blubiq' ),
					level: 2,
				},
			},
		},
		{
			key: 'text',
			label: __( 'Text', 'blubiq' ),
			group: 'base',
			icon: 'text-align-start',
			keywords: [ 'paragrafo', 'editor di testo', 'text' ],
			node: {
				id: ID,
				type: 'text',
				props: {
					html: `<p>${ __(
						'Write the text here: double-click to edit it.',
						'blubiq'
					) }</p>`,
				},
			},
		},
		{
			key: 'image',
			label: __( 'Image', 'blubiq' ),
			group: 'base',
			icon: 'image',
			keywords: [ 'foto', 'image' ],
			node: {
				id: ID,
				type: 'image',
				props: { image: { url: 'placeholder:landscape', alt: '' } },
			},
		},
		{
			key: 'button',
			label: __( 'Button', 'blubiq' ),
			group: 'base',
			icon: 'mouse-pointer-click',
			keywords: [ 'bottone', 'link', 'button', 'cta' ],
			
			
			node: {
				id: ID,
				type: 'container',
				props: { layout: 'row' },
				style: { flexGrow: 0, flexShrink: 0 },
				children: [
					{
						id: `${ ID }b`,
						type: 'button',
						props: {
							text: __( 'Learn more', 'blubiq' ),
							link: { url: '#' },
						},
					},
				],
			},
			focus: 1,
		},
		{
			key: 'icon',
			label: __( 'Icon', 'blubiq' ),
			group: 'base',
			icon: 'star',
			keywords: [ 'simbolo', 'icon' ],
			node: { id: ID, type: 'icon', props: { icon: 'lucide:star' } },
		},
		{
			key: 'video',
			label: __( 'Video', 'blubiq' ),
			group: 'base',
			icon: 'square-play',
			keywords: [ 'youtube', 'vimeo', 'filmato' ],
			node: {
				id: ID,
				type: 'video',
				props: { source: 'youtube', url: '', aspectRatio: '16/9' },
			},
		},
		{
			key: 'form',
			label: __( 'Form', 'blubiq' ),
			group: 'form',
			icon: 'text-cursor-input',
			keywords: [ 'modulo', 'contatti', 'form' ],
			node: {
				id: ID,
				type: 'form',
				props: {
					name: __( 'Contacts', 'blubiq' ),
					fields: [
						{
							name: 'nome',
							type: 'text',
							label: __( 'Name', 'blubiq' ),
							required: true,
						},
						{
							name: 'email',
							type: 'email',
							label: __( 'Email', 'blubiq' ),
							required: true,
						},
						{
							name: 'messaggio',
							type: 'textarea',
							label: __( 'Message', 'blubiq' ),
							required: true,
						},
						{
							name: 'privacy',
							type: 'consent',
							label: __(
								'I have read the <a href="/privacy">privacy policy</a>',
								'blubiq'
							),
							required: true,
						},
					],
					submitText: __( 'Send', 'blubiq' ),
				},
			},
		},
	];
	if ( html ) {
		widgets.push( {
			key: 'html',
			label: __( 'HTML code', 'blubiq' ),
			group: 'advanced',
			icon: 'code-xml',
			keywords: [ 'html', 'codice', 'embed', 'script' ],
			node: {
				id: ID,
				type: 'html',
				props: { html: '<div></div>' },
			},
		} );
	}
	const descriptions: Record< string, string > = {
		section: __(
			'A full-width band of the page: it contains the other elements.',
			'blubiq'
		),
		container: __(
			'Groups several elements, in a column or a row, with a shared background and spacing.',
			'blubiq'
		),
		columns: __(
			'Two columns side by side, which stack one below the other on smartphones.',
			'blubiq'
		),
		spacer: __(
			'An empty space between two elements, as tall as you choose.',
			'blubiq'
		),
		divider: __(
			'A horizontal line that separates the content.',
			'blubiq'
		),
		heading: __(
			'A heading, from H1 to H6, with the site’s text styles.',
			'blubiq'
		),
		text: __( 'A paragraph with bold, italic, links and lists.', 'blubiq' ),
		image: __(
			'An image from the media library, with alt text and link.',
			'blubiq'
		),
		button: __(
			'A button with a link: primary, secondary, outlined or as a link.',
			'blubiq'
		),
		icon: __( 'An icon, in the size and color you choose.', 'blubiq' ),
		video: __(
			'A YouTube or Vimeo video, or a file uploaded to the site.',
			'blubiq'
		),
		form: __(
			'A contact form: fields, email notification, auto-reply and integrations.',
			'blubiq'
		),
		html: __(
			'Hand-written HTML: maps, embeds and third-party code.',
			'blubiq'
		),
	};
	const previews = example as Record< string, DocNode | undefined >;
	const narrow = new Set( [
		'heading',
		'text',
		'image',
		'button',
		'icon',
		'video',
		'form',
		'html',
	] );
	return widgets.map( ( widget ) => ( {
		...widget,
		description: descriptions[ widget.key ],
		preview: widget.preview ?? previews[ widget.key ],
		previewSize: narrow.has( widget.key ) ? 'narrow' : 'wide',
	} ) );
}





export function componentWidgets( components: ComponentSummary[] ): Widget[] {
	const node = ( component: ComponentSummary ): DocNode => ( {
		id: ID,
		type: 'component',
		component: `${ component.name }@${ component.version }`,
		props: Object.fromEntries(
			Object.entries( component.preview ?? {} ).filter(
				( [ key ] ) => component.props?.[ key ]?.type !== 'menu'
			)
		),
	} );
	const grid = components.find( ( c ) => c.name === 'zz/product-grid' );
	return components.map( ( component ) => {
		let preview: DocNode | undefined;
		
		if (
			component.category === 'menus' ||
			component.name === 'zz/mini-cart'
		) {
			preview = inHeader( node( component ) );
		}
		
		if ( component.name === 'zz/recently-viewed' && grid ) {
			preview = {
				id: `${ ID }rv`,
				type: 'container',
				props: { layout: 'stack' },
				style: { gap: 'm' },
				children: [
					{
						id: `${ ID }rvt`,
						type: 'heading',
						props: {
							text: __( 'Recently used', 'blubiq' ),
							level: 3,
						},
					},
					node( grid ),
				],
			};
		}
		return {
			key: `component:${ component.name }@${ component.version }`,
			label: component.title,
			group: `component:${ component.category }`,
			icon: component.icon,
			keywords: [ component.description, ...( component.tags ?? [] ) ],
			node: node( component ),
			preview,
			description: component.description,
			previewSize: NARROW_COMPONENTS.has( component.name )
				? 'narrow'
				: 'wide',
		};
	} );
}

 
const NARROW_COMPONENTS = new Set( [
	'zz/accordion',
	'zz/product-buy',
	'zz/product-gallery',
	'zz/product-tabs',
] );

 
export function inHeader( node: DocNode ): DocNode {
	return {
		id: `${ ID }hdr`,
		type: 'container',
		props: { layout: 'row' },
		style: {
			justify: 'between',
			align: 'center',
			padding: 'm',
			background: { color: 'surface' },
			radius: 'l',
		},
		children: [
			{
				id: `${ ID }logo`,
				type: 'heading',
				props: {
					text: __( 'Your site', 'blubiq' ),
					level: 4,
				},
			},
			node,
		],
	};
}

 
function groupLabels(): [ string, string ][] {
	return [
		[ 'layout', _x( 'Layout', 'site settings, English term', 'blubiq' ) ],
		[ 'base', __( 'Base', 'blubiq' ) ],
		[ 'form', __( 'Form', 'blubiq' ) ],
		[
			'component:content',
			_x( 'Content', 'plural, content items', 'blubiq' ),
		],
		
		[ 'component:blog', __( 'Blog', 'blubiq' ) ],
		[ 'component:cards', __( 'Card', 'blubiq' ) ],
		[ 'component:menus', __( 'Menu', 'blubiq' ) ],
		[ 'component:shop', __( 'Shop', 'blubiq' ) ],
		
		
		[ 'component:media', __( 'Media', 'blubiq' ) ],
		[ 'component:numbers', __( 'Numbers and prices', 'blubiq' ) ],
		[ 'component:interactive', __( 'Interaction', 'blubiq' ) ],
		[ 'advanced', _x( 'Advanced', 'masculine plural, widgets', 'blubiq' ) ],
	];
}








export const elementKey = ( widgetKey: string ): string =>
	widgetKey.replace( /@\d+$/, '' );









export function groupTintIndex( key: string ): number {
	const order = groupLabels().map( ( [ group ] ) => group );
	const index = order.indexOf( key );
	if ( index >= 0 ) {
		return index;
	}
	let hash = 0;
	for ( const char of key ) {
		hash = ( hash * 31 + char.charCodeAt( 0 ) ) % 9973;
	}
	return order.length + hash;
}






function extraGroupLabel( group: string ): string {
	
	if ( group === 'component:email' ) {
		return __( 'Email', 'blubiq' );
	}
	
	if ( group === 'component:host' ) {
		return __( 'Built-in', 'blubiq' );
	}
	return group.replace( /^component:/, '' );
}

 
export function groupWidgets( widgets: Widget[], query = '' ): WidgetGroup[] {
	const q = query.trim().toLowerCase();
	const matches = ( widget: Widget ) =>
		! q ||
		[ widget.label, ...widget.keywords ].some( ( text ) =>
			text.toLowerCase().includes( q )
		);
	const labels = groupLabels();
	const known = new Set( labels.map( ( [ key ] ) => key ) );
	
	const extra = [ ...new Set( widgets.map( ( w ) => w.group ) ) ]
		.filter( ( group ) => ! known.has( group ) )
		.map( ( group ): [ string, string ] => [
			group,
			extraGroupLabel( group ),
		] );
	return [ ...labels.slice( 0, -1 ), ...extra, labels[ labels.length - 1 ] ]
		.map( ( [ key, label ] ) => ( {
			key,
			label,
			widgets: widgets.filter( ( w ) => w.group === key && matches( w ) ),
		} ) )
		.filter( ( group ) => group.widgets.length );
}

 
export interface InsertPlace {
	parentId: string;
	index: number;
}











export function insertPlace(
	document: ZzDocument,
	selectedId: string | null,
	type: string
): InsertPlace | null {
	const root = document.root;
	const sections = root.children ?? [];
	if ( canContain( root.type, type ) ) {
		return {
			parentId: root.id,
			index: sectionIndex( document, selectedId ),
		};
	}
	let current = selectedId ? locate( document, selectedId ) : null;
	if ( current && canContain( current.node.type, type ) ) {
		return {
			parentId: current.node.id,
			index: current.node.children?.length ?? 0,
		};
	}
	while ( current?.parent ) {
		if ( canContain( current.parent.type, type ) ) {
			return { parentId: current.parent.id, index: current.index + 1 };
		}
		current = locate( document, current.parent.id );
	}
	const last = [ ...sections ]
		.reverse()
		.find( ( section ) => canContain( section.type, type ) );
	return last
		? { parentId: last.id, index: last.children?.length ?? 0 }
		: null;
}

 
export const inSection = ( node: DocNode ): DocNode => ( {
	id: `${ ID }s`,
	type: 'section',
	props: {},
	children: [ node ],
} );
