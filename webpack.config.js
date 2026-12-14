


const path = require( 'path' );

// eslint-disable-next-line import/no-extraneous-dependencies
const CopyPlugin = require( 'copy-webpack-plugin' );
const { optimize: optimizeSvg } = require( 'svgo' );
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

 
const PRO_OUT = '../../pro/build/';






function proEntries( list ) {
	return Object.fromEntries(
		Object.entries( list ).map( ( [ name, [ host, source ] ] ) => [
			PRO_OUT + name,
			{ import: path.resolve( __dirname, source ), dependOn: host },
		] )
	);
}
















const FLAG_TRANSFORM = {
	transformer: ( content, file ) =>
		Buffer.from(
			optimizeSvg( content.toString(), {
				path: file,
				multipass: true,
				floatPrecision: 0,
				plugins: [
					{
						name: 'preset-default',
						params: { overrides: { removeViewBox: false } },
					},
				],
			} ).data
		),
	cache: true,
};

const ADMIN_ENTRIES = new Set( [
	'editor',
	'seo',
	'edit-with',
	'admin',
	'page-head',
	'ui-motion',
	'cache-admin',
	'seo-admin',
	'template-cards',
	'ask-ai',
	'onboarding',
	'comments-admin',
	'fonts-admin',
	'access-admin',
	'elements-admin',
	'license-admin',
	'media-rename',
	'media-optimize',
	'media-usage',
	'notices',
	'dashboard',
	'stats-admin',
	'privacy-admin',
	'security-admin',
	'security-profile',
	'menu-items',
	'chat-admin',
	'fast-builder',
	'fast-builder-review',
	'email-templates-admin',
	'backup-admin',
	'archives-admin',
	'video/admin',
] );

 
const ADMIN_COMMON = 'zz-admin-common';










const ADMIN_RUNTIME = 'zz-admin-runtime';







function adminChunk( chunk ) {
	const name = chunk.name || '';
	return ADMIN_ENTRIES.has( name ) || name.startsWith( PRO_OUT );
}






class AdminChunksPlugin {
	apply( compiler ) {
		const { Compilation, sources } = compiler.webpack;
		compiler.hooks.thisCompilation.tap(
			'AdminChunksPlugin',
			( compilation ) => {
				compilation.hooks.processAssets.tap(
					{
						name: 'AdminChunksPlugin',
						stage: Compilation.PROCESS_ASSETS_STAGE_SUMMARIZE,
					},
					() => {
						const names = [];
						const hasCommonCss = Boolean(
							compilation.getAsset( ADMIN_COMMON + '.css' )
						);
						for ( const [
							name,
							entry,
						] of compilation.entrypoints ) {
							const common =
								entry.chunks.some(
									( chunk ) => chunk.name === ADMIN_COMMON
								) ||
								entry.getRuntimeChunk()?.name === ADMIN_RUNTIME;
							if ( ! common ) {
								continue;
							}
							names.push( name );
							if (
								! hasCommonCss ||
								name.startsWith( PRO_OUT )
							) {
								continue;
							}
							for ( const file of [
								name + '.css',
								name + '-rtl.css',
							] ) {
								if ( ! compilation.getAsset( file ) ) {
									compilation.emitAsset(
										file,
										new sources.RawSource(
											`/* blubiq: CSS in ${ ADMIN_COMMON }.css (ZB-2188). */\n`
										)
									);
								}
							}
						}
						names.sort();
						compilation.emitAsset(
							'admin-chunks.php',
							new sources.RawSource(
								"<?php defined( 'ABSPATH' ) || exit;\nreturn array( 'entries' => array( " +
									names
										.map( ( n ) => `'${ n }'` )
										.join( ', ' ) +
									' ) );\n'
							)
						);
					}
				);
			}
		);
	}
}

const blubiq = {
	...defaultConfig,
	name: 'blubiq',
	entry: {
		editor: path.resolve( __dirname, 'editor/src/index.tsx' ),
		
		seo: path.resolve( __dirname, 'editor/src/compat/seo.ts' ),
		
		'edit-with': path.resolve( __dirname, 'editor/src/admin/edit-with.ts' ),
		
		admin: path.resolve( __dirname, 'editor/src/admin/admin.ts' ),
		
		'page-head': path.resolve(
			__dirname,
			'editor/src/admin/page-head-entry.ts'
		),
		
		'ui-motion': path.resolve( __dirname, 'editor/src/motion/index.ts' ),
		
		'cache-admin': path.resolve(
			__dirname,
			'editor/src/cache/admin/index.tsx'
		),
		
		
		
		'seo-admin': path.resolve( __dirname, 'editor/src/seo/admin/index.ts' ),
		
		'template-cards': path.resolve(
			__dirname,
			'editor/src/templates/cards.tsx'
		),
		
		'ask-ai': path.resolve( __dirname, 'editor/src/admin/ask-ai.tsx' ),
		
		onboarding: path.resolve(
			__dirname,
			'editor/src/onboarding/index.tsx'
		),
		
		'comments-admin': path.resolve(
			__dirname,
			'editor/src/comments/index.tsx'
		),
		
		'fonts-admin': path.resolve(
			__dirname,
			'editor/src/fonts/admin/index.tsx'
		),
		
		'access-admin': path.resolve(
			__dirname,
			'editor/src/access/index.tsx'
		),
		
		'elements-admin': path.resolve(
			__dirname,
			'editor/src/elements/index.tsx'
		),
		
		'license-admin': path.resolve(
			__dirname,
			'editor/src/license/index.tsx'
		),
		
		'media-rename': path.resolve( __dirname, 'editor/src/media/rename.ts' ),
		
		'media-optimize': path.resolve(
			__dirname,
			'editor/src/media/optimize.ts'
		),
		
		'media-usage': path.resolve( __dirname, 'editor/src/media/usage.ts' ),
		
		notices: path.resolve( __dirname, 'editor/src/notices/index.ts' ),
		
		dashboard: path.resolve( __dirname, 'editor/src/dashboard/index.tsx' ),
		runtime: path.resolve( __dirname, 'runtime/src/index.ts' ),
		
		'site-all': path.resolve( __dirname, 'runtime/src/site-all.ts' ),
		
		form: path.resolve( __dirname, 'runtime/src/form.ts' ),
		
		picker: path.resolve( __dirname, 'runtime/src/picker-site.ts' ),
		
		select: path.resolve( __dirname, 'runtime/src/select-site.ts' ),
		
		motion: path.resolve( __dirname, 'runtime/src/motion-site.ts' ),
		
		
		'fx-enter': path.resolve( __dirname, 'runtime/src/styles/effects.css' ),
		'fx-hover': path.resolve(
			__dirname,
			'runtime/src/styles/effects-hover.css'
		),
		'fx-text': path.resolve(
			__dirname,
			'runtime/src/styles/effects-text.css'
		),
		'fx-image': path.resolve(
			__dirname,
			'runtime/src/styles/effects-image.css'
		),
		'fx-loop': path.resolve(
			__dirname,
			'runtime/src/styles/effects-loop.css'
		),
		
		'bg-fx': path.resolve( __dirname, 'runtime/src/styles/bg-fx.css' ),
		
		masonry: path.resolve( __dirname, 'runtime/src/masonry-site.ts' ),
		
		interactions: path.resolve(
			__dirname,
			'runtime/src/interactions-site.ts'
		),
		
		header: path.resolve( __dirname, 'runtime/src/header-site.ts' ),
		
		smooth: path.resolve( __dirname, 'runtime/src/smooth-site.ts' ),
		
		'page-effects': path.resolve(
			__dirname,
			'runtime/src/page-effects-site.ts'
		),
		
		popup: path.resolve( __dirname, 'runtime/src/popup-site.ts' ),
		
		cart: path.resolve( __dirname, 'runtime/src/cart-site.ts' ),
		
		stats: path.resolve( __dirname, 'runtime/src/stats-site.ts' ),
		
		'stats-admin': path.resolve( __dirname, 'editor/src/stats/index.tsx' ),
		
		consent: path.resolve( __dirname, 'runtime/src/consent-site.ts' ),
		
		a11y: path.resolve( __dirname, 'runtime/src/a11y-site.ts' ),
		
		'post-head': path.resolve( __dirname, 'runtime/src/post-head-site.ts' ),
		
		legal: path.resolve( __dirname, 'runtime/src/legal-site.ts' ),
		
		'privacy-admin': path.resolve(
			__dirname,
			'editor/src/privacy/index.tsx'
		),
		
		'security-admin': path.resolve(
			__dirname,
			'editor/src/security/admin/index.tsx'
		),
		
		'security-profile': path.resolve(
			__dirname,
			'editor/src/security/profile/index.tsx'
		),
		
		'menu-items': path.resolve(
			__dirname,
			'editor/src/admin/menu-items/index.tsx'
		),
		
		'chat-admin': path.resolve(
			__dirname,
			'editor/src/chat/admin/index.tsx'
		),
		
		'fast-builder': path.resolve(
			__dirname,
			'editor/src/fastbuilder/admin/index.tsx'
		),
		
		'fast-builder-review': path.resolve(
			__dirname,
			'editor/src/fastbuilder/review/index.ts'
		),
		
		'email-templates-admin': path.resolve(
			__dirname,
			'editor/src/email-templates/index.tsx'
		),
		
		'backup-admin': path.resolve(
			__dirname,
			'editor/src/backup/admin/index.tsx'
		),
		
		'archives-admin': path.resolve(
			__dirname,
			'editor/src/archives/index.tsx'
		),
		
		chat: path.resolve( __dirname, 'runtime/src/chat-site.ts' ),
		
		comments: path.resolve( __dirname, 'runtime/src/comments-site.ts' ),
		
		account: path.resolve( __dirname, 'runtime/src/account-site.ts' ),
		
		loops: path.resolve( __dirname, 'runtime/src/loops-site.ts' ),
		
		booking: path.resolve( __dirname, 'runtime/src/booking-site.ts' ),
		
		woocommerce: path.resolve(
			__dirname,
			'runtime/src/woocommerce-site.ts'
		),
		
		
		'video/admin': path.resolve(
			__dirname,
			'editor/src/video/admin/index.tsx'
		),
		
		'video/player': path.resolve(
			__dirname,
			'editor/src/video/player/index.ts'
		),
		
		'video/block': path.resolve(
			__dirname,
			'editor/src/video/block/index.tsx'
		),
		
		'video/player-pro': path.resolve(
			__dirname,
			'editor/src/video/pro/player/index.ts'
		),
		
		'video/courses-block-pro': path.resolve(
			__dirname,
			'editor/src/video/pro/courses/block.tsx'
		),
		
		
		
		
		...proEntries( {
			'editor-pro': [ 'editor', 'editor/src/pro/editor/index.ts' ],
			'template-cards-pro': [
				'template-cards',
				'editor/src/pro/templates/cards.ts',
			],
			'custom-admin-pro': [
				'fonts-admin',
				'editor/src/pro/custom/index.ts',
			],
			
			'security-admin-pro': [
				'security-admin',
				'editor/src/pro/security/admin/index.ts',
			],
			'security-profile-pro': [
				'security-profile',
				'editor/src/pro/security/profile/index.ts',
			],
			
			'mail-admin-pro': [ 'admin', 'editor/src/pro/mail/index.ts' ],
			
			'backup-admin-pro': [
				'backup-admin',
				'editor/src/pro/backup/index.ts',
			],
			
			
			'cache-admin-pro': [
				'cache-admin',
				'editor/src/pro/cache/index.ts',
			],
			'chat-admin-pro': [ 'chat-admin', 'editor/src/pro/chat/index.ts' ],
			
			
			'seo-admin-pro': [
				'seo-admin',
				'editor/src/pro/seo/admin/index.ts',
			],
			
			
			'stats-admin-pro': [
				'stats-admin',
				'editor/src/pro/stats/index.ts',
			],
			'dashboard-pro': [
				'dashboard',
				'editor/src/pro/stats/dashboard.ts',
			],
			
			
			'privacy-admin-pro': [
				'privacy-admin',
				'editor/src/pro/privacy/index.ts',
			],
			
			'email-templates-admin-pro': [
				'email-templates-admin',
				'editor/src/pro/email-templates/index.ts',
			],
			'onboarding-pro': [
				'onboarding',
				'editor/src/pro/seo/onboarding.ts',
			],
		} ),
	},
	resolve: {
		...defaultConfig.resolve,
		alias: {
			...defaultConfig.resolve?.alias,
			
			
			
			
			[ path.resolve( __dirname, 'editor/src/i18n' ) + '$' ]:
				path.resolve( __dirname, 'editor/src/i18n/wordpress.ts' ),
		},
	},
	output: {
		...defaultConfig.output,
		path: path.resolve( __dirname, 'blubiq/build' ),
	},
	optimization: {
		...defaultConfig.optimization,
		splitChunks: {
			...defaultConfig.optimization.splitChunks,
			cacheGroups: {
				...defaultConfig.optimization.splitChunks.cacheGroups,
				
				adminCommon: {
					name: ADMIN_COMMON,
					chunks: adminChunk,
					minChunks: 2,
					enforce: true,
				},
			},
		},
	},
	plugins: [
		...defaultConfig.plugins,
		new AdminChunksPlugin(),
		
		new CopyPlugin( {
			patterns: [
				{
					from: 'node_modules/@fontsource/poppins/LICENSE',
					to: 'fonts/LICENSE-poppins.txt',
				},
				{
					from: 'node_modules/@fontsource-variable/source-sans-3/LICENSE',
					to: 'fonts/LICENSE-source-sans-3.txt',
				},
				
				{
					from: 'node_modules/flag-icons/flags/4x3/*.svg',
					to: 'flags/[name][ext]',
					transform: FLAG_TRANSFORM,
				},
				{
					from: 'node_modules/flag-icons/LICENSE',
					to: 'flags/LICENSE-flag-icons.txt',
				},
				
				{
					from: 'node_modules/lottie-web/build/player/lottie_light.min.js',
					to: 'vendor/lottie_light.min.js',
				},
				{
					from: 'node_modules/lottie-web/LICENSE.md',
					to: 'vendor/LICENSE-lottie-web.txt',
				},
				
				{
					from: 'node_modules/leaflet/dist/leaflet.js',
					to: 'vendor/leaflet/leaflet.js',
				},
				{
					from: 'node_modules/leaflet/dist/leaflet.css',
					to: 'vendor/leaflet/leaflet.css',
				},
				{
					from: 'node_modules/leaflet/LICENSE',
					to: 'vendor/leaflet/LICENSE-leaflet.txt',
				},
				
				{
					from: 'node_modules/hls.js/dist/hls.light.min.js',
					to: 'video/vendor/hls.light.min.js',
				},
				{
					from: 'node_modules/hls.js/LICENSE',
					to: 'video/vendor/LICENSE-hls.js.txt',
				},
				
				{
					from: 'node_modules/hls.js/dist/hls.min.js',
					to: 'video/hls-pro.min.js',
				},
				
				{
					from: 'node_modules/pdfjs-dist/build/pdf.worker.min.mjs',
					to: 'vendor/pdfjs/pdf.worker.min.js',
				},
				{
					from: 'node_modules/pdfjs-dist/LICENSE',
					to: 'vendor/pdfjs/LICENSE-pdfjs.txt',
				},
			],
		} ),
	],
};





function freshDefaultConfig() {
	const id = require.resolve( '@wordpress/scripts/config/webpack.config' );
	delete require.cache[ id ];
	return require( id );
}

const proDefault = freshDefaultConfig();





const pro = {
	...proDefault,
	name: 'pro',
	entry: {
		
		'mcp-admin': path.resolve(
			__dirname,
			'editor/src/mcp/admin/index.tsx'
		),
		
		'migration-admin': path.resolve(
			__dirname,
			'editor/src/migration/admin/index.ts'
		),
		
		
		
		
		'video-admin-pro': path.resolve(
			__dirname,
			'editor/src/pro/video/admin/index.tsx'
		),
		
		
		'pixels-admin': path.resolve(
			__dirname,
			'editor/src/pro/pixels/admin/index.tsx'
		),
		
		'seo-explain': path.resolve(
			__dirname,
			'editor/src/pro/seo/explain/admin.tsx'
		),
		
		
		'booking-admin': path.resolve(
			__dirname,
			'editor/src/pro/booking/admin/index.tsx'
		),
		
		
		'translate-admin': path.resolve(
			__dirname,
			'editor/src/pro/translate/admin/index.tsx'
		),
		
		
		
		'currencies-admin': path.resolve(
			__dirname,
			'editor/src/pro/currencies/index.tsx'
		),
		'invoicing-admin': path.resolve(
			__dirname,
			'editor/src/pro/invoicing/index.tsx'
		),
		
		pixel: path.resolve( __dirname, 'runtime/src/pro/pixel-site.ts' ),
		
		
		'chat-pro': path.resolve( __dirname, 'runtime/src/pro/chat-pro.ts' ),
		
		'login-captcha': path.resolve(
			__dirname,
			'editor/src/pro/security/login/login-captcha.ts'
		),
		
		'login-2fa': path.resolve(
			__dirname,
			'editor/src/pro/security/login/login-2fa.ts'
		),
		
		'login-passkey': path.resolve(
			__dirname,
			'editor/src/pro/security/login/login-passkey.ts'
		),
	},
	resolve: blubiq.resolve,
	plugins: [
		...proDefault.plugins,
		
		
		new CopyPlugin( {
			patterns: [
				{
					from: 'node_modules/flag-icons/flags/4x3/*.svg',
					to: 'flags/[name][ext]',
					transform: FLAG_TRANSFORM,
				},
				{
					from: 'node_modules/flag-icons/LICENSE',
					to: 'flags/LICENSE-flag-icons.txt',
				},
			],
		} ),
	],
	output: {
		...proDefault.output,
		path: path.resolve( __dirname, 'pro/build' ),
		
		
		uniqueName: 'blubiqPro',
		
		clean: {
			keep: /^(editor|template-cards|custom-admin|security-admin|security-profile|mail-admin|backup-admin|cache-admin|chat-admin|seo-admin|onboarding|stats-admin|dashboard)-pro[.-]/,
		},
	},
};



for ( const name of ADMIN_ENTRIES ) {
	const entry = blubiq.entry[ name ];
	if ( typeof entry === 'string' || Array.isArray( entry ) ) {
		blubiq.entry[ name ] = { import: entry, runtime: ADMIN_RUNTIME };
	} else if ( entry ) {
		throw new Error( `ADMIN_ENTRIES: entry ${ name } non è un percorso` );
	} else {
		throw new Error( `ADMIN_ENTRIES: entry ${ name } non esiste` );
	}
}

module.exports = [ blubiq, pro ];
