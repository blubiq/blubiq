





import { useMemo } from 'react';
import { Notice } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { ModuleProLock } from '../../ui/ProLock';
import { ProSlot } from '../../proSlots';
import { Card, SaveBar } from '../../pixels/admin/ui';
import { cacheApi } from './api';
import { ago, bytes, number, useDraft, useSave, whole } from './common';
import { MenuButton, TagInput, Toggle, useNotifyAction } from './ui';
import type { CacheSettings, MinError, ViewProps } from './types';

 
export type FilesDraft = Omit< CacheSettings[ 'files' ], 'delayTimeout' > & {
	delayTimeout: string;
};

 
const reason = ( error: MinError ): string =>
	( {
		minify: __( 'Could not minify: the original is used.', 'blubiq' ),
		write: __( 'Could not write the copy.', 'blubiq' ),
		browser: __( 'Error in a visitor’s browser', 'blubiq' ),
	} )[ error.reason ];

export function FilesView( { state, onState, onDirty, locks }: ViewProps ) {
	const files = state.settings.files;
	const initial = useMemo(
		(): FilesDraft => ( {
			...files,
			delayTimeout: String( files.delayTimeout ),
		} ),
		[ files ]
	);
	const [ draft, setDraft, dirty ] = useDraft( initial, onDirty );
	const { busy, result, save } = useSave(
		onState,
		__(
			'File settings saved: the page cache was purged to rebuild pages with the new choices.',
			'blubiq'
		)
	);
	const action = useNotifyAction();
	const set = ( changes: Partial< FilesDraft > ) =>
		setDraft( { ...draft, ...changes } );
	const min = state.minified;
	const browserErrors = min.errors.filter( ( e ) => 'browser' === e.reason );

	return (
		<div className="zz-px-view">
			<Notice status="info" isDismissible={ false }>
				<p>
					{ __(
						'blubiq files already come minified and are left alone. Here you lighten those of the theme and other plugins. After each choice, open the site in an incognito window and check everything is fine.',
						'blubiq'
					) }
				</p>
			</Notice>
			<Card
				title={ __( 'Minified copies', 'blubiq' ) }
				sub={ __(
					'They rebuild themselves when a file changes. Purge them if an error appears here, if there are many old copies or if something looks wrong after an update.',
					'blubiq'
				) }
				actions={
					<MenuButton
						label={ __( 'Purge', 'blubiq' ) }
						icon="trash"
						busy={ !! action.busy }
						busyLabel={ __( 'Cleaning in progress…', 'blubiq' ) }
						
						done={
							action.done === 'min'
								? __( 'Cleaning complete', 'blubiq' )
								: undefined
						}
						disabled={
							! state.minified.html.count &&
							! state.minified.css.count &&
							! state.minified.js.count &&
							! state.minified.stale
						}
						disabledReason={ __(
							'There are no minified copies to purge.',
							'blubiq'
						) }
						items={ [
							{
								value: 'html',
								label: __( 'Minified HTML', 'blubiq' ),
								help: __( 'The cached pages.', 'blubiq' ),
							},
							{
								value: 'css',
								label: __( 'Minified CSS', 'blubiq' ),
							},
							{
								value: 'js',
								label: __( 'Minified JavaScript', 'blubiq' ),
							},
							{
								value: 'all',
								label: __( 'All copies', 'blubiq' ),
							},
						] }
						onPick={ ( type ) =>
							void action.run(
								'min',
								() =>
									cacheApi.purgeMinified(
										type as 'html' | 'css' | 'js' | 'all'
									),
								( next ) => {
									onState( next );
									return __(
										'Copies purged: they rebuild on the next visit.',
										'blubiq'
									);
								}
							)
						}
					/>
				}
			>
				{   }
				<div className="zz-cache-kpis is-compact is-row">
					{ (
						[
							[
								'html',
								__( 'HTML', 'blubiq' ),
								__( 'pages', 'blubiq' ),
							],
							[
								'css',
								__( 'CSS', 'blubiq' ),
								__( 'files', 'blubiq' ),
							],
							[
								'js',
								__( 'JavaScript', 'blubiq' ),
								__( 'files', 'blubiq' ),
							],
						] as const
					 ).map( ( [ type, name, unit ] ) => (
						<div key={ type }>
							<span>{ name }</span>
							<strong>
								{ number( min[ type ].count ) }
								<small> { unit }</small>
							</strong>
							<em>
								{ min[ type ].before > 0
									? sprintf(
											/* translators: 1: Size before, 2: Size after. */
											__( '%1$s → %2$s', 'blubiq' ),
											bytes( min[ type ].before ),
											bytes( min[ type ].after )
										)
									: __( 'no copies', 'blubiq' ) }
							</em>
						</div>
					) ) }
					<div>
						<span>{ __( 'Old copies', 'blubiq' ) }</span>
						<strong>{ number( min.stale ) }</strong>
						<em>
							{ __(
								'of changed files: they only take up space',
								'blubiq'
							) }
						</em>
					</div>
					<div>
						<span>{ __( 'Errors', 'blubiq' ) }</span>
						<strong
							className={ min.errors.length ? 'is-warn' : '' }
						>
							{ number( min.errors.length ) }
						</strong>
						<em>
							{ browserErrors.length
								? __( 'purge and exclude the file', 'blubiq' )
								: __( 'no problems', 'blubiq' ) }
						</em>
					</div>
				</div>
				{ ! draft.html && (
					<p className="zz-px-muted">
						{ __(
							'HTML is counted when HTML minification is on: every page that enters the cache is already minified.',
							'blubiq'
						) }
					</p>
				) }
				{ browserErrors.length > 0 && (
					<Notice status="warning" isDismissible={ false }>
						<p>
							{ __(
								'A JavaScript copy gives errors in visitors’ browsers: add the file to “Scripts not to minify”, save and purge the minified JavaScript.',
								'blubiq'
							) }
						</p>
					</Notice>
				) }
				{ min.errors.length > 0 && (
					<ul className="zz-cache-errors">
						{ min.errors.map( ( error ) => (
							<li
								key={ `${ error.source }-${ error.reason }-${ error.message }` }
							>
								<Icon
									name="triangle-alert"
									size={ 15 }
									className={ `is-${ error.reason }` }
								/>
								<div>
									<strong>
										{ error.type.toUpperCase() } ·{ ' ' }
										<code>{ error.source }</code>
									</strong>
									<span>
										{ reason( error ) }
										{ error.message
											? `: ${ error.message }`
											: '' }
									</span>
									<small>
										{ sprintf(
											/* translators: 1: Times, 2: When. */
											__(
												'%1$s times, the last %2$s',
												'blubiq'
											),
											number( error.count ),
											ago( error.time )
										) }
									</small>
								</div>
							</li>
						) ) }
					</ul>
				) }
			</Card>
			<ProSlot
				name="cache.minify"
				part="files"
				locks={ locks }
				draft={ draft }
				set={ set }
				fallback={
					<ModuleProLock
						locks={ locks }
						feature="cache_speed"
						title={ __(
							'HTML, CSS and JavaScript minification',
							'blubiq'
						) }
						text={ __(
							'Lighter copies of the HTML of pages and of theme and plugin files, without comments and spaces.',
							'blubiq'
						) }
					/>
				}
			/>
			<Card title={ __( 'JavaScript', 'blubiq' ) }>
				<ProSlot
					name="cache.minify"
					part="js"
					locks={ locks }
					draft={ draft }
					set={ set }
					fallback={ null }
				/>
				<div className="zz-cache-toggles">
					<Toggle
						label={ __( 'Defer JavaScript (defer)', 'blubiq' ) }
						info={ __(
							'Theme and plugin scripts download without blocking the page and start when it’s ready. WordPress automatically removes it from scripts that can’t wait.',
							'blubiq'
						) }
						checked={ draft.defer }
						onChange={ ( defer ) => set( { defer } ) }
					/>
					<Toggle
						label={ __( 'Defer jQuery too', 'blubiq' ) }
						info={ __(
							'Faster, but themes with jQuery code written directly in the page break. Leave it off if you’re not sure.',
							'blubiq'
						) }
						checked={ draft.deferJquery }
						disabled={ ! draft.defer }
						onChange={ ( deferJquery ) => set( { deferJquery } ) }
					/>
				</div>
				<TagInput
					label={ __( 'Scripts not to defer', 'blubiq' ) }
					help={ __(
						'Part of the name or address, then Enter.',
						'blubiq'
					) }
					values={ draft.deferExclude }
					disabled={ ! draft.defer }
					onChange={ ( deferExclude ) => set( { deferExclude } ) }
				/>
			</Card>
			<ProSlot
				name="cache.delay"
				locks={ locks }
				draft={ draft }
				set={ set }
				fallback={
					<ModuleProLock
						locks={ locks }
						feature="cache_speed"
						title={ __( 'Third-party JavaScript', 'blubiq' ) }
						text={ __(
							'Statistics, ads and chat start at the visitor’s first movement: the page becomes usable sooner.',
							'blubiq'
						) }
					/>
				}
			/>
			<SaveBar
				onReset={ () => setDraft( initial ) }
				label={ __( 'Save', 'blubiq' ) }
				busy={ busy }
				dirty={ dirty }
				result={ result }
				onSave={ () =>
					void save( {
						files: {
							...draft,
							delayTimeout: whole( draft.delayTimeout, 0, 60 ),
						},
					} )
				}
			/>
		</div>
	);
}
