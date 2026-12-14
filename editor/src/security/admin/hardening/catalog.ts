




import { __, _x } from '../../../i18n';
import type { Explain } from '../../../cache/admin/ui';
import type { ProtectionId, Where } from './api';

export interface ProtectionText {
	title: string;
	 
	short: string;
	explain: Explain;
	 
	confirm?: string;
}

 
export const PROTECTIONS = (): Record< ProtectionId, ProtectionText > => ( {
	indexes: {
		title: __( 'No file listing', 'blubiq' ),
		short: __(
			'Folders without an index page no longer show the file list.',
			'blubiq'
		),
		explain: {
			title: __( 'No file listing', 'blubiq' ),
			what: __(
				'When you open a folder like /wp-content/uploads/2026/ in the browser, many servers show all the files it contains, even those you never published.',
				'blubiq'
			),
			how: __(
				'blubiq writes “Options -Indexes” in .htaccess: the server responds 403 instead of showing the list. Files remain reachable at their own address.',
				'blubiq'
			),
			when: [
				__( 'Always: no site needs to show the file list.', 'blubiq' ),
			],
			careful: [
				__(
					'Some hosting providers don’t allow the Options directive in .htaccess: blubiq notices (the site responds with an error) and puts the file back as it was.',
					'blubiq'
				),
			],
		},
	},
	protectFiles: {
		title: __( 'Reserved files', 'blubiq' ),
		short: __(
			'wp-config.php, logs, copies and system files can’t be downloaded from the browser.',
			'blubiq'
		),
		explain: {
			title: __( 'Reserved files', 'blubiq' ),
			what: __(
				'Blocks direct requests to files that must never leave the server: wp-config.php, .htaccess, readme.html and license.txt (they reveal the version), .log logs, .sql, .bak, .old, .swp copies, .env files and .git folders.',
				'blubiq'
			),
			how: __(
				'FilesMatch rules in .htaccess that respond 403 to those names and extensions, in all the site’s folders.',
				'blubiq'
			),
			when: [
				__(
					'Always, and right away if the scan finds a reachable debug.log or database copies.',
					'blubiq'
				),
			],
			careful: [
				__(
					'If you offer visitors a .log or .sql file to download (rare), it will no longer download.',
					'blubiq'
				),
			],
		},
	},
	uploadsPhp: {
		title: __( 'No PHP in uploads', 'blubiq' ),
		short: __(
			'The server doesn’t run PHP files in the uploads folder.',
			'blubiq'
		),
		explain: {
			title: __( 'No PHP in uploads', 'blubiq' ),
			what: __(
				'Anyone who manages to upload a file to the site (through a vulnerable plugin or a poorly made form) usually uploads a PHP file to uploads and then opens it from the browser to take control of the site.',
				'blubiq'
			),
			how: __(
				'blubiq writes an .htaccess in the uploads folder that responds 403 to .php, .phtml, .phar and similar files. Images and documents work as before; blubiq’s PHP files in uploads are already closed to the browser.',
				'blubiq'
			),
			when: [
				__(
					'Always: it’s one of the most useful protections.',
					'blubiq'
				),
			],
			careful: [
				__(
					'Some old plugins open PHP files they saved in uploads: if something stops working after turning it on, turn it off and ask the plugin author.',
					'blubiq'
				),
			],
		},
	},
	xmlrpcFile: {
		title: __( 'xmlrpc.php closed on the server', 'blubiq' ),
		short: __(
			'The server responds 403 to xmlrpc.php, even before WordPress.',
			'blubiq'
		),
		explain: {
			title: __( 'xmlrpc.php closed on the server', 'blubiq' ),
			what: __(
				'XML-RPC is an old way to connect to WordPress from outside. Today it is mostly used by bots, which try hundreds of passwords with a single request.',
				'blubiq'
			),
			how: __(
				'A rule in .htaccess blocks the file: requests don’t even reach PHP, so they put no load on the server. Stronger than “XML-RPC off”, which lets WordPress respond.',
				'blubiq'
			),
			when: [
				__(
					'If you don’t use Jetpack, the WordPress app with a site not connected to Jetpack, or services that publish via XML-RPC.',
					'blubiq'
				),
			],
			careful: [
				__(
					'Jetpack and some apps stop connecting. Pingbacks from other sites no longer arrive.',
					'blubiq'
				),
			],
		},
		confirm: __(
			'Jetpack, old apps and services that publish via XML-RPC will no longer be able to connect. Close xmlrpc.php?',
			'blubiq'
		),
	},
	headers: {
		title: __( 'Security headers', 'blubiq' ),
		short: __(
			'Instructions for the browser against clickjacking and files mistaken for scripts.',
			'blubiq'
		),
		explain: {
			title: __( 'Security headers', 'blubiq' ),
			what: __(
				'The site tells the browser not to open it inside other sites’ pages (X-Frame-Options: SAMEORIGIN, against clickjacking), not to guess the file type (nosniff), to send other sites only the domain and not the full address (Referrer-Policy) and that the pages don’t use camera, microphone and USB (Permissions-Policy).',
				'blubiq'
			),
			how: __(
				'WordPress sends them on every page, cached pages included; on Apache and LiteSpeed blubiq also writes them in .htaccess for the files served without WordPress. If a page already sends one, that one stays.',
				'blubiq'
			),
			when: [
				__(
					'Almost always. The builder and the preview work as before (same site).',
					'blubiq'
				),
			],
			careful: [
				__(
					'If another site shows yours inside an iframe (a portal, an app), it will stop seeing it.',
					'blubiq'
				),
				__(
					'Without the server rules, pages served from the page cache don’t have these headers.',
					'blubiq'
				),
			],
		},
	},
	hsts: {
		title: __( 'HSTS (HTTPS only)', 'blubiq' ),
		short: __(
			'The browser will use only https for the site, for one year.',
			'blubiq'
		),
		explain: {
			title: __( 'HSTS (HTTPS only)', 'blubiq' ),
			what: __(
				'After the first visit the browser no longer opens the site over http, even if someone types the address without https or a public network tries to redirect it.',
				'blubiq'
			),
			how: __(
				'Strict-Transport-Security header with a max-age of one year, sent only on https pages, without subdomains.',
				'blubiq'
			),
			when: [
				__(
					'When the site has been running on https for a while, with a certificate that renews itself.',
					'blubiq'
				),
			],
			careful: [
				__(
					'If the certificate expires or you remove https, anyone who has already visited the site won’t be able to open it for a year: turning the option off doesn’t undo it.',
					'blubiq'
				),
			],
		},
		confirm: __(
			'With HSTS, if the SSL certificate expires or you remove https, anyone who has already visited the site won’t be able to open it for a year, even if you turn the option off. Does the certificate renew itself?',
			'blubiq'
		),
	},
	xmlrpc: {
		title: __( 'XML-RPC off', 'blubiq' ),
		short: __(
			'WordPress no longer responds to XML-RPC methods, pingbacks included.',
			'blubiq'
		),
		explain: {
			title: __( 'XML-RPC off', 'blubiq' ),
			what: __(
				'Removes all XML-RPC methods: no logins with username and password from xmlrpc.php, no pingbacks used for attacks on other sites.',
				'blubiq'
			),
			how: __(
				'WordPress filters (xmlrpc_enabled and xmlrpc_methods); the X-Pingback header and the RSD link are also removed from the pages. Works on every server.',
				'blubiq'
			),
			when: [
				__(
					'If you don’t use Jetpack or apps or services that publish via XML-RPC.',
					'blubiq'
				),
			],
			careful: [
				__(
					'Jetpack no longer connects to WordPress.com. The WordPress app uses REST with application passwords: that keeps working.',
					'blubiq'
				),
			],
		},
		confirm: __(
			'Jetpack uses XML-RPC to connect to WordPress.com: with this protection it stops working. Turn it on anyway?',
			'blubiq'
		),
	},
	enumeration: {
		title: __( 'Usernames hidden', 'blubiq' ),
		short: __(
			'People who aren’t logged in can’t discover the names used to log in to the site.',
			'blubiq'
		),
		explain: {
			title: __( 'Usernames hidden', 'blubiq' ),
			what: __(
				'Bots discover usernames from ?author=1, from the REST /wp/v2/users, from oEmbeds and from the authors sitemap: then they only have to guess the password.',
				'blubiq'
			),
			how: __(
				'?author=N leads to the home page, /wp/v2/users responds 401 to people who aren’t logged in, oEmbeds don’t reveal the author and the users sitemap disappears. Author pages remain.',
				'blubiq'
			),
			when: [ __( 'Always.', 'blubiq' ) ],
			careful: [
				__(
					'External services that read authors from REST without logging in no longer see them.',
					'blubiq'
				),
			],
		},
	},
	version: {
		title: __( 'Version hidden', 'blubiq' ),
		short: __(
			'The WordPress version doesn’t appear in pages and file addresses.',
			'blubiq'
		),
		explain: {
			title: __( 'Version hidden', 'blubiq' ),
			what: __(
				'The “generator” meta tag and the “?ver=” of core files reveal the exact WordPress version: bots use it to pick sites with known problems.',
				'blubiq'
			),
			how: __(
				'Removes the meta tag and the feeds’ generator; in core files the version becomes a code that changes with every update, so the browser cache refreshes as before.',
				'blubiq'
			),
			when: [
				__(
					'Always. Keeping WordPress updated still matters more.',
					'blubiq'
				),
			],
		},
	},
	fileEditor: {
		title: __( 'File editor off', 'blubiq' ),
		short: __(
			'Theme and plugin code can’t be edited from the dashboard.',
			'blubiq'
		),
		explain: {
			title: __( 'File editor off', 'blubiq' ),
			what: __(
				'Appearance › Theme file editor and Plugins › Plugin file editor let you write PHP code on the server: someone who logs in with a stolen account uses it to install a backdoor.',
				'blubiq'
			),
			how: __(
				'Like DISALLOW_FILE_EDIT in wp-config.php: no user, not even the administrator, has those permissions anymore. The site editor (blocks and builder) remains.',
				'blubiq'
			),
			when: [
				__(
					'Always: code is edited with an FTP program or Git, not from the dashboard.',
					'blubiq'
				),
			],
		},
	},
	registration: {
		title: __( 'Registration page closed', 'blubiq' ),
		short: __(
			'With registrations closed, wp-login.php?action=register responds 403.',
			'blubiq'
		),
		explain: {
			title: __( 'Registration page closed', 'blubiq' ),
			what: __(
				'When “Anyone can register” is off in Settings › General, bots look for the registration page anyway. This way they find a 403 and no form.',
				'blubiq'
			),
			how: __(
				'If registrations are open the protection does nothing: the page stays.',
				'blubiq'
			),
			when: [ __( 'Always.', 'blubiq' ) ],
		},
	},
} );







export function whereLabel(
	where: Where,
	enabled: boolean
): { tone: 'ok' | 'warn' | 'error' | 'off'; text: string } {
	switch ( where ) {
		case 'server':
			return { tone: 'ok', text: __( 'Active on the server', 'blubiq' ) };
		case 'php':
			return { tone: 'ok', text: __( 'On', 'blubiq' ) };
		case 'constant':
			return {
				tone: 'ok',
				text: __( 'Active from wp-config.php', 'blubiq' ),
			};
		case 'pending':
			return { tone: 'warn', text: __( 'To write', 'blubiq' ) };
		case 'pending-php':
			return {
				tone: 'ok',
				text: __( 'Active from WordPress', 'blubiq' ),
			};
		case 'ignored':
			return {
				tone: 'error',
				text: __( 'Ignored by the server', 'blubiq' ),
			};
		case 'manual':
			return {
				tone: 'warn',
				text: __( 'To copy to the server', 'blubiq' ),
			};
	}
	return {
		tone: 'off',
		text: enabled
			? _x( 'On', 'status, feminine', 'blubiq' )
			: __( 'Off', 'blubiq' ),
	};
}
