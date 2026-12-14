





import { useMemo } from 'react';
import { TextControl } from '@wordpress/components';
import { __, _x } from '../../i18n';
import { Choice } from '../../ui/controls';
import { ModuleProLock } from '../../ui/ProLock';
import { ProSlot } from '../../proSlots';
import { Card, SaveBar } from '../../pixels/admin/ui';
import { useDraft, useSave, whole } from './common';
import { HEARTBEAT, SPECULATION } from './explain';
import { ChoiceInfo, FieldLabel, TagInput, Toggle } from './ui';
import type { CacheSettings, ViewProps } from './types';

interface LoadingDraft {
	loading: CacheSettings[ 'loading' ];
	cleanup: CacheSettings[ 'cleanup' ];
}

export function LoadingView( { state, onState, onDirty, locks }: ViewProps ) {
	const initial = useMemo(
		(): LoadingDraft => ( {
			loading: state.settings.loading,
			cleanup: state.settings.cleanup,
		} ),
		[ state ]
	);
	const [ draft, setDraft, dirty ] = useDraft( initial, onDirty );
	const { busy, result, save } = useSave(
		onState,
		__( 'Loading settings saved.', 'blubiq' )
	);
	const loading = ( changes: Partial< LoadingDraft[ 'loading' ] > ) =>
		setDraft( { ...draft, loading: { ...draft.loading, ...changes } } );
	const cleanup = ( changes: Partial< LoadingDraft[ 'cleanup' ] > ) =>
		setDraft( { ...draft, cleanup: { ...draft.cleanup, ...changes } } );
	const limit = draft.cleanup.revisions >= 0;
	const speculation = SPECULATION();
	const speculationOptions = [
		{ value: 'auto', label: __( 'Like WordPress', 'blubiq' ) },
		{ value: 'prefetch', label: __( 'Download', 'blubiq' ) },
		{ value: 'prerender', label: __( 'Prepare all', 'blubiq' ) },
		{ value: 'off', label: _x( 'Off', 'status, masculine', 'blubiq' ) },
	];

	return (
		<div className="zz-px-view">
			<Card
				title={ __( 'Images, videos and fonts', 'blubiq' ) }
				sub={ __(
					'They apply to all pages, even without page cache.',
					'blubiq'
				) }
			>
				<div className="zz-cache-toggles">
					<ProSlot
						name="cache.lcp"
						locks={ locks }
						checked={ draft.loading.lcp }
						onChange={ ( lcp: boolean ) => loading( { lcp } ) }
						fallback={ null }
					/>
					<Toggle
						label={ __( 'Iframes only when needed', 'blubiq' ) }
						info={ __(
							'YouTube videos, maps and other embedded content load when they reach the screen.',
							'blubiq'
						) }
						checked={ draft.loading.iframes }
						onChange={ ( iframes ) => loading( { iframes } ) }
					/>
					<Toggle
						label={ __(
							'YouTube and Vimeo videos with a preview',
							'blubiq'
						) }
						info={ __(
							'In place of the player there is the video cover with the play button, saved on the site: the player (about a megabyte) downloads only on click, and YouTube and Vimeo receive nothing until the visitor presses it. Background videos stay as they are.',
							'blubiq'
						) }
						checked={ draft.loading.videos }
						onChange={ ( videos ) => loading( { videos } ) }
					/>
					<Toggle
						label={ __( 'Preloaded fonts', 'blubiq' ) }
						info={ __(
							'The design system’s heading and text fonts download right away, together with the page: the text doesn’t change typeface while loading.',
							'blubiq'
						) }
						checked={ draft.loading.fonts }
						onChange={ ( fonts ) => loading( { fonts } ) }
					/>
				</div>
				<ProSlot
					name="cache.lcp"
					part="lock"
					locks={ locks }
					fallback={
						<ModuleProLock
							locks={ locks }
							feature="cache_speed"
							title={ __( 'Main image right away', 'blubiq' ) }
							text={ __(
								'The first large image and the background of the first section load first: it improves the loading time that Google measures (LCP).',
								'blubiq'
							) }
						/>
					}
				/>
			</Card>
			{ state.shop && (
				<Card
					title={ __( 'Shop', 'blubiq' ) }
					sub={ __(
						'WooCommerce loads its styles and script on all pages, even where there’s nothing to buy.',
						'blubiq'
					) }
				>
					<Toggle
						label={ __(
							'Shop styles and scripts only where needed',
							'blubiq'
						) }
						info={ __(
							'On pages without the shop, products, shortcodes or WooCommerce blocks, they are removed. The cart in the header and order attribution stay. If the theme shows WooCommerce products in the sidebar or footer, check they still have their style.',
							'blubiq'
						) }
						checked={ draft.loading.shop }
						onChange={ ( shop ) => loading( { shop } ) }
					/>
				</Card>
			) }
			<Card
				title={ __( 'Next pages', 'blubiq' ) }
				sub={ __(
					'When the visitor hovers over a link with the mouse, the browser prepares the page in advance: on click it opens almost instantly. The “i” inside each choice explains when to use it.',
					'blubiq'
				) }
			>
				<ChoiceInfo
					label={ __( 'Link preloading', 'blubiq' ) }
					value={ draft.loading.speculation }
					options={ speculationOptions.map( ( option ) => ( {
						...option,
						explain: speculation[ option.value ],
					} ) ) }
					onChange={ ( value ) =>
						loading( {
							speculation:
								value as LoadingDraft[ 'loading' ][ 'speculation' ],
						} )
					}
				/>
				<TagInput
					wide
					label={ __( 'Early connections (preconnect)', 'blubiq' ) }
					help={ __(
						'External domains used on all pages (external fonts, a CDN, a payment script): the browser connects before it needs them. Type the domain, then Enter.',
						'blubiq'
					) }
					placeholder="https://fonts.gstatic.com"
					values={ draft.loading.preconnect }
					onChange={ ( preconnect ) => loading( { preconnect } ) }
				/>
				<TagInput
					wide
					label={ __( 'Early DNS (dns-prefetch)', 'blubiq' ) }
					help={ __(
						'Domains used only on some pages: the browser only looks up their address, which costs less than a connection. Type the domain, then Enter.',
						'blubiq'
					) }
					values={ draft.loading.dnsPrefetch }
					onChange={ ( dnsPrefetch ) => loading( { dnsPrefetch } ) }
				/>
			</Card>
			<Card
				title={ __( 'WordPress cleanup', 'blubiq' ) }
				sub={ __(
					'Things WordPress adds to every page and that are usually not needed.',
					'blubiq'
				) }
			>
				<div className="zz-cache-toggles">
					<Toggle
						label={ __( 'Remove WordPress emoji', 'blubiq' ) }
						info={ __(
							'The script that draws them: browsers already show them on their own.',
							'blubiq'
						) }
						checked={ draft.cleanup.emoji }
						onChange={ ( emoji ) => cleanup( { emoji } ) }
					/>
					<Toggle
						label={ __( 'Remove WordPress embeds', 'blubiq' ) }
						info={ __(
							'The script to embed the site’s pages in other WordPress sites.',
							'blubiq'
						) }
						checked={ draft.cleanup.embeds }
						onChange={ ( embeds ) => cleanup( { embeds } ) }
					/>
					<Toggle
						label={ __( 'Cleaner head', 'blubiq' ) }
						info={ __(
							'Removes the links for old writing programs, the short link and the WordPress version.',
							'blubiq'
						) }
						checked={ draft.cleanup.head }
						onChange={ ( head ) => cleanup( { head } ) }
					/>
					<Toggle
						label={ __( 'Remove jQuery Migrate', 'blubiq' ) }
						info={ __(
							'It’s only needed by old themes and plugins: if something stops working, turn it back on.',
							'blubiq'
						) }
						checked={ draft.cleanup.jqueryMigrate }
						onChange={ ( jqueryMigrate ) =>
							cleanup( { jqueryMigrate } )
						}
					/>
					<Toggle
						label={ __(
							'Remove admin icons for visitors',
							'blubiq'
						) }
						info={ __(
							'The Dashicons font, which is only needed by logged-in users. Some themes use it: check the site’s icons.',
							'blubiq'
						) }
						checked={ draft.cleanup.dashicons }
						onChange={ ( dashicons ) => cleanup( { dashicons } ) }
					/>
					<Toggle
						label={ __(
							'Remove block CSS where not needed',
							'blubiq'
						) }
						info={ __(
							'On pages made entirely with blubiq (content, header and footer) without WordPress blocks, the block styles and global styles are removed. If the theme or a widget shows blocks, they stay.',
							'blubiq'
						) }
						checked={ draft.cleanup.blockCss }
						onChange={ ( blockCss ) => cleanup( { blockCss } ) }
					/>
				</div>
				<div className="zz-cache-heartbeat">
					<FieldLabel
						label={ __( 'Heartbeat', 'blubiq' ) }
						explain={ HEARTBEAT() }
					/>
					<Choice
						label={ __( 'On the site', 'blubiq' ) }
						variant="segmented"
						allowUnset={ false }
						value={ draft.cleanup.heartbeatFront }
						options={ [
							{
								value: 'default',
								label: __( 'Like WordPress', 'blubiq' ),
							},
							{
								value: 'off',
								label: _x(
									'Off',
									'status, masculine',
									'blubiq'
								),
							},
						] }
						onChange={ ( heartbeatFront ) =>
							cleanup( {
								heartbeatFront:
									heartbeatFront as LoadingDraft[ 'cleanup' ][ 'heartbeatFront' ],
							} )
						}
					/>
					<Choice
						label={ __( 'In the dashboard', 'blubiq' ) }
						variant="segmented"
						allowUnset={ false }
						value={ draft.cleanup.heartbeatAdmin }
						options={ [
							{
								value: 'default',
								label: __( 'Like WordPress', 'blubiq' ),
							},
							{
								value: 'slow',
								label: __( 'Every minute', 'blubiq' ),
							},
							{
								value: 'off',
								label: _x(
									'Off',
									'status, masculine',
									'blubiq'
								),
							},
						] }
						onChange={ ( heartbeatAdmin ) =>
							cleanup( {
								heartbeatAdmin:
									heartbeatAdmin as LoadingDraft[ 'cleanup' ][ 'heartbeatAdmin' ],
							} )
						}
					/>
					<p className="zz-px-muted">
						{ __(
							'Even when off in the dashboard, Heartbeat stays on in the blubiq editor and the WordPress one: there it’s needed for autosave and to know who is editing a page. Off applies to the other dashboard pages.',
							'blubiq'
						) }
					</p>
				</div>
				<Toggle
					label={ __( 'Limit WordPress revisions', 'blubiq' ) }
					info={ __(
						'How many previous versions each post or page written with the WordPress editor keeps. blubiq page versions have their own limit.',
						'blubiq'
					) }
					checked={ limit }
					onChange={ ( on ) =>
						cleanup( { revisions: on ? 10 : -1 } )
					}
				/>
				{ limit && (
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 0 }
						max={ 100 }
						className="zz-cache-narrow"
						label={ __( 'Revisions per post', 'blubiq' ) }
						value={ String( draft.cleanup.revisions ) }
						onChange={ ( value ) =>
							cleanup( { revisions: whole( value, 0, 100 ) } )
						}
					/>
				) }
			</Card>
			<SaveBar
				onReset={ () => setDraft( initial ) }
				label={ __( 'Save', 'blubiq' ) }
				busy={ busy }
				dirty={ dirty }
				result={ result }
				onSave={ () =>
					void save( {
						loading: draft.loading,
						cleanup: draft.cleanup,
					} )
				}
			/>
		</div>
	);
}
