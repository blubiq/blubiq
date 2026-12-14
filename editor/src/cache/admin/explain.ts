



import { __, _x } from '../../i18n';
import type { Explain } from './ui';

 
export const OPTIMIZATIONS = (): Record< string, Explain > => ( {
	server: {
		title: __( 'Pages served by the server', 'blubiq' ),
		what: __(
			'Apache or LiteSpeed send cached pages without starting PHP: the response arrives in a few milliseconds.',
			'blubiq'
		),
		how: __(
			'blubiq writes rules at the top of .htaccess that look for the copy of the requested page and send it directly. Anyone logged in, with a cart or a parameter in the address goes through WordPress as usual.',
			'blubiq'
		),
		when: [
			__( 'High-traffic sites on shared hosting.', 'blubiq' ),
			__(
				'When the response time is already good but you want the maximum.',
				'blubiq'
			),
		],
		careful: [
			__(
				'Requires page cache on and an Apache or LiteSpeed server.',
				'blubiq'
			),
			__(
				'Pages served this way don’t count in the Overview numbers.',
				'blubiq'
			),
		],
	},
	html: {
		title: __( 'Minified HTML', 'blubiq' ),
		what: __(
			'Removes unneeded comments and spaces from the pages’ HTML.',
			'blubiq'
		),
		how: __(
			'It does it once, when the page enters the cache. A space stays between two elements, so text and buttons don’t stick together; scripts, styles and preformatted text are left alone.',
			'blubiq'
		),
		when: [ __( 'Long pages with lots of HTML.', 'blubiq' ) ],
		careful: [
			__(
				'The gain is small with gzip compression already on.',
				'blubiq'
			),
		],
	},
	css: {
		title: _x( 'Minified CSS', 'plural, explanation text', 'blubiq' ),
		what: __(
			'A lighter copy of every theme and plugin stylesheet.',
			'blubiq'
		),
		how: __(
			'The copies are in wp-content/cache/blubiq/min and take the place of the originals in the same order. Files are not combined: with HTTP/2 it isn’t needed, and changing the order breaks sites.',
			'blubiq'
		),
		when: [ __( 'Themes or plugins with unminified CSS.', 'blubiq' ) ],
		careful: [
			__(
				'After turning it on, check the site in an incognito window: if something looks wrong, exclude that stylesheet.',
				'blubiq'
			),
		],
	},
	js: {
		title: __( 'Minified JavaScript', 'blubiq' ),
		what: __(
			'A lighter copy of theme and plugin scripts: comments and spaces removed.',
			'blubiq'
		),
		how: __(
			'The code isn’t rewritten and names aren’t shortened: only comments and spaces are removed, keeping line breaks. If blubiq doesn’t understand a file, the original stays. WordPress and blubiq scripts are left alone.',
			'blubiq'
		),
		when: [
			__(
				'Themes or plugins that load large unminified scripts.',
				'blubiq'
			),
		],
		careful: [
			__(
				'If a visitor runs into an error in a copy, the Files tab shows it: exclude that file and purge the copies.',
				'blubiq'
			),
		],
	},
	defer: {
		title: __( 'Deferred JavaScript', 'blubiq' ),
		what: __(
			'Scripts download without blocking page rendering and start when it’s ready.',
			'blubiq'
		),
		how: __(
			'It uses WordPress loading strategies, which automatically remove the deferral from scripts that can’t wait.',
			'blubiq'
		),
		when: [
			__( 'When Google reports “render-blocking resources”.', 'blubiq' ),
		],
		careful: [
			__(
				'jQuery stays out unless you choose it: many themes use it in code written in the page.',
				'blubiq'
			),
		],
	},
	delay: {
		title: __( 'Delayed third-party scripts', 'blubiq' ),
		what: __(
			'Analytics, ads and chat start at the visitor’s first movement.',
			'blubiq'
		),
		how: __(
			'The scripts in the list load on the first touch, key press, scroll or mouse movement, in the same order, one after the other.',
			'blubiq'
		),
		when: [
			__(
				'Sites with Google Analytics, the Meta pixel, Hotjar or a chat.',
				'blubiq'
			),
			__( 'When the Google score on mobile is low.', 'blubiq' ),
		],
		careful: [
			__(
				'Someone who opens a page and leaves without touching anything isn’t counted: if you need them, choose a few seconds in “Start anyway after”.',
				'blubiq'
			),
		],
	},
	lcp: {
		title: __( 'Main image right away', 'blubiq' ),
		what: __(
			'The first large image and the first section’s background download first.',
			'blubiq'
		),
		how: __(
			'The first image loses lazy loading and gets high priority; the first section’s background is preloaded in the head, because the browser would only discover it by reading the CSS.',
			'blubiq'
		),
		when: [
			__( 'Always: it’s what Google measures most (LCP).', 'blubiq' ),
		],
	},
	iframes: {
		title: __( 'Iframes on demand', 'blubiq' ),
		what: __(
			'Videos, maps and embedded content load when they reach the screen.',
			'blubiq'
		),
		when: [ __( 'Pages with maps or videos lower down.', 'blubiq' ) ],
	},
	videos: {
		title: __( 'Videos with a preview', 'blubiq' ),
		what: __(
			'In place of the YouTube or Vimeo player there is the cover with a play button: the player loads on click.',
			'blubiq'
		),
		how: __(
			'The cover is saved on the site, so YouTube and Vimeo receive nothing until the visitor presses play. The player weighs about a megabyte.',
			'blubiq'
		),
		when: [ __( 'Pages with one or more embedded videos.', 'blubiq' ) ],
		careful: [
			__(
				'On mobile some browsers ask for a second tap to start the video.',
				'blubiq'
			),
		],
	},
	fonts: {
		title: __( 'Preloaded fonts', 'blubiq' ),
		what: __(
			'Heading and text fonts download together with the page.',
			'blubiq'
		),
		how: __(
			'Only the Latin alphabet of the two design system fonts, at the weight they use: at most two files.',
			'blubiq'
		),
		when: [ __( 'Always, with the design system fonts.', 'blubiq' ) ],
	},
	shop: {
		title: __( 'Shop only where needed', 'blubiq' ),
		what: __(
			'WooCommerce styles and scripts are removed from pages without the shop.',
			'blubiq'
		),
		when: [
			__(
				'Sites with a blog or institutional pages besides the shop.',
				'blubiq'
			),
		],
		careful: [
			__(
				'If the theme shows products in the sidebar or footer, check they still have their style.',
				'blubiq'
			),
		],
	},
	images: {
		title: __( 'Optimized images', 'blubiq' ),
		what: __(
			'Library images become WebP or AVIF and are compressed.',
			'blubiq'
		),
		how: __(
			'The copies sit next to the originals and pages use them instead. The originals are kept to go back.',
			'blubiq'
		),
		when: [
			__(
				'Always: images are almost always the heaviest part.',
				'blubiq'
			),
		],
	},
	browser: {
		title: __( 'Browser cache', 'blubiq' ),
		what: __(
			'Images, fonts, CSS and JavaScript stay in the visitor’s browser for a year.',
			'blubiq'
		),
		how: __(
			'Rules in .htaccess (Apache and LiteSpeed). When a file changes, WordPress changes its address, so the visitor gets the new one.',
			'blubiq'
		),
		when: [ __( 'Always, on Apache and LiteSpeed.', 'blubiq' ) ],
	},
	database: {
		title: __( 'Automatic database cleanup', 'blubiq' ),
		what: __(
			'The database cleans itself with the frequency and items you choose.',
			'blubiq'
		),
		careful: [
			__(
				'With the unsafe items keep the backup of removed rows on.',
				'blubiq'
			),
		],
	},
	cloudflare: {
		title: __( 'Cloudflare connected', 'blubiq' ),
		what: __(
			'When you publish, the copies on Cloudflare are purged too.',
			'blubiq'
		),
		when: [ __( 'Sites that go through Cloudflare.', 'blubiq' ) ],
	},
	cdn: {
		title: __( 'CDN', 'blubiq' ),
		what: __(
			'Images, fonts, CSS and JavaScript come from the CDN address.',
			'blubiq'
		),
		careful: [
			__(
				'The CDN must already pull the files from the site (pull zone): blubiq only changes the addresses.',
				'blubiq'
			),
		],
	},
} );

 
export const SPECULATION = (): Record< string, Explain > => ( {
	auto: {
		title: __( 'Preloading: like WordPress', 'blubiq' ),
		what: __(
			'WordPress decides (from version 6.8 it downloads the next page when the visitor is about to click).',
			'blubiq'
		),
		when: [ __( 'If you don’t know what to choose.', 'blubiq' ) ],
	},
	prefetch: {
		title: __( 'Preloading: download', 'blubiq' ),
		what: __(
			'When the mouse rests on a link, the browser downloads the HTML of the next page.',
			'blubiq'
		),
		how: __(
			'On click the page has already arrived: it only needs to be drawn. With page cache it costs the server very little.',
			'blubiq'
		),
		when: [ __( 'The cautious choice for almost all sites.', 'blubiq' ) ],
	},
	prerender: {
		title: __( 'Preloading: prepare it all', 'blubiq' ),
		what: __(
			'The browser prepares the next page in full, scripts included: on click it appears instantly.',
			'blubiq'
		),
		when: [ __( 'Fast sites, without external analytics.', 'blubiq' ) ],
		careful: [
			__(
				'The next page’s scripts run too: external analytics might count visits that didn’t happen.',
				'blubiq'
			),
		],
	},
	off: {
		title: __( 'Preloading: off', 'blubiq' ),
		what: __( 'No pages prepared in advance.', 'blubiq' ),
		when: [
			__(
				'Very limited hosting, or if analytics count strange visits.',
				'blubiq'
			),
		],
	},
} );

 
export const HEARTBEAT = (): Explain => ( {
	title: __( 'Heartbeat', 'blubiq' ),
	what: __(
		'The request WordPress sends to the server every 15–60 seconds from an open page: autosave, notices, who is editing what.',
		'blubiq'
	),
	how: __(
		'In the blubiq editor and the WordPress one it always stays on, whatever you choose here: it’s needed for autosave and to know who is editing a page. The choices apply to the other dashboard pages and to the site.',
		'blubiq'
	),
	when: [
		__(
			'Like WordPress: if you have no problems, or if plugins such as WooCommerce or a chat plugin show real-time data in the dashboard.',
			'blubiq'
		),
		__(
			'Every minute: shared hosting with CPU limits, when you keep the dashboard open for a long time.',
			'blubiq'
		),
		__(
			'Off: sites with many administrators logged in together and hosting that reports too many requests to admin-ajax.php.',
			'blubiq'
		),
	],
	careful: [
		__(
			'Off in the dashboard: plugins’ real-time notifications (new orders, chat) arrive only by reloading the page.',
			'blubiq'
		),
	],
} );
