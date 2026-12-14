















import { createStore, type StoreApi } from 'zustand/vanilla';
import { useStore } from 'zustand';
import { __, sprintf } from './i18n';
import type { Presence } from './presence';
import { tokensToCss, type Tokens as CssTokens } from '../../schema/tokens-css';
import { googleFaces } from './design/fonts';
import { withLoops } from './loops/query';
import { viewAsRenderOptions } from './canvas/viewAs';
import type { Level } from './document/levels';
import type { DeviceKey } from './document/responsive';
import { restoreOperations } from './document/restore';
import {
	ApiError,
	type Api,
	type ComponentSummary,
	type DocumentId,
	type LibraryStatus,
	type MenuSummary,
	type Operation,
	type SectionSummary,
	type TokensState,
	type ZzDocument,
} from './api/types';
import type { SiteArea, SitePart } from './templates/siteParts';
import { confirmAbPublish } from './ab/publishGuard';
import { confirmSiteDraft, hasSiteDraft } from './components/siteDraft';
import { needsRefresh, type LibraryOffer } from './library/cloudLibrary';
import { setComponentTitles } from './canvas/nodes';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export interface Change {
	 
	ids: string[];
	 
	seq: number;
	 
	reload?: boolean;
	



	before?: ZzDocument | null;
}

export interface Library {
	sections: SectionSummary[];
	components: ComponentSummary[];
	tokens: TokensState | null;
	menus: MenuSummary[];
}

 
export interface HistoryEntry {
	before: ZzDocument;
	after: ZzDocument;
	label: string;
	 
	key: string;
	time: number;
}

const HISTORY_LIMIT = 100;
const MERGE_WINDOW = 3000;





export const DRAFT_INTERVAL = 60_000;

export interface ApplyOptions {
	 
	history?: boolean;
}

 
export interface ApplyOutcome {
	documentVersion: number;
	created: string[][];
}

export interface EditorState {
	postId: DocumentId;
	 
	level: Level;
	document: ZzDocument | null;
	documentVersion: number;
	hasUnpublishedChanges: boolean;
	saveState: SaveState;
	 
	draftVersion: number;
	 
	draftSavedAt: number | null;
	draftSaving: boolean;
	error: string | null;
	change: Change;
	hoveredId: string | null;
	selectedId: string | null;
	



	inspecting: boolean;
	setInspecting: ( inspecting: boolean ) => void;
	



	leftTab: string | null;
	 
	openLeftTab: ( tab: string ) => void;
	 
	leftRequest: number;
	




	previewMode: boolean;
	setPreviewMode: ( previewMode: boolean ) => void;
	



	siteSettings: string | null;
	openSiteSettings: ( page: string | null ) => void;
	 
	popupPreview: number | null;
	previewPopup: ( id: number | null ) => void;
	 
	structureOpen: boolean;
	toggleStructure: () => void;
	 
	statsOpen: boolean;
	toggleStats: () => void;
	 
	editingId: string | null;
	 
	device: DeviceKey;
	 
	manualDevice: DeviceKey;
	 
	viewport: { width: number | null; height: number | null };
	library: Library;

	setHovered: ( id: string | null ) => void;
	select: ( id: string | null ) => void;
	setEditing: ( id: string | null ) => void;
	 
	setDevice: ( device: DeviceKey ) => void;
	 
	followDevice: ( device: DeviceKey ) => void;
	setViewport: ( viewport: {
		width: number | null;
		height: number | null;
	} ) => void;
	load: () => Promise< void >;
	loadLibrary: () => Promise< void >;
	



	libraryStatus: LibraryStatus | null;
	




	syncLibrary: () => Promise< void >;
	 
	setLibraryConsent: ( on: boolean ) => Promise< void >;
	 
	reloadSections: () => Promise< void >;
	 
	libraryOffer: LibraryOffer | null;
	setLibraryOffer: ( offer: LibraryOffer | null ) => void;
	 
	sharedSaveFor: string | null;
	setSharedSaveFor: ( id: string | null ) => void;
	apply: (
		operations: Operation[],
		label?: string,
		options?: ApplyOptions
	) => Promise< ApplyOutcome >;
	undoStack: HistoryEntry[];
	redoStack: HistoryEntry[];
	undo: () => Promise< void >;
	redo: () => Promise< void >;
	 
	restoreRevision: ( id: number | null, label: string ) => Promise< void >;
	 
	nodeMenu: {
		id: string;
		x: number;
		y: number;
		 
		place?: 'toolbar';
	} | null;
	openNodeMenu: (
		id: string,
		x: number,
		y: number,
		place?: 'toolbar'
	) => void;
	closeNodeMenu: () => void;
	 
	addOpen: boolean;
	 
	addIndex: number | null;
	 
	addChoice: 'structure' | 'template' | 'ai';
	setAddOpen: (
		open: boolean,
		index?: number,
		choice?: 'structure' | 'template' | 'ai'
	) => void;
	



	addSlot: number | null;
	setAddSlot: ( index: number | null ) => void;
	 
	saveBlockFor: string | null;
	setSaveBlockFor: ( id: string | null ) => void;
	 
	sitePartFor: { id: string; area: SiteArea } | null;
	setSitePartFor: ( target: { id: string; area: SiteArea } | null ) => void;
	 
	sitePartMenu: ( SitePart & { x: number; y: number } ) | null;
	openSitePartMenu: ( menu: SitePart & { x: number; y: number } ) => void;
	closeSitePartMenu: () => void;
	 
	componentEditor: ComponentEditorTarget | null;
	openComponentEditor: ( target: ComponentEditorTarget ) => void;
	closeComponentEditor: () => void;
	 
	refreshCanvas: () => void;
	 
	postTitle: string;
	setPostTitle: ( title: string ) => void;
	 
	notice: string | null;
	showNotice: ( message: string, duration?: number ) => void;
	 
	presence: Presence | null;
	 
	setPresence: ( presence: Presence ) => Promise< void >;
	 
	liveTokensCss: string | null;
	setLiveTokensCss: ( css: string | null ) => void;
	



	savedTokensCss: string | null;
	saveTokens: ( tokens: TokensState[ 'tokens' ] ) => Promise< boolean >;
	publishedVersion: number | null;
	api: Api;
	publish: () => Promise< void >;
	render: ( ids: string[] ) => ReturnType< Api[ 'renderNodes' ] >;
	dismissError: () => void;
	 
	canRetry: boolean;
	retry: () => void;
	



	trackEdit: ( flush: () => void ) => () => void;
	 
	saveNow: () => Promise< boolean >;
	hasUnsavedChanges: () => boolean;
	




	saveDraft: ( manual?: boolean ) => Promise< boolean >;
	 
	draftDirty: () => boolean;
}

export type EditorStore = StoreApi< EditorState >;

export interface ComponentEditorTarget {
	 
	component?: string;
	 
	nodeId?: string;
}

interface Waiter {
	resolve: ( outcome: ApplyOutcome ) => void;
	reject: ( e: unknown ) => void;
	 
	offset: number;
	count: number;
	history: boolean;
}

interface Pending {
	operations: Operation[];
	labels: string[];
	waiters: Waiter[];
}

 
const mergeBatches = ( first: Pending, second: Pending | null ): Pending =>
	second
		? {
				operations: [ ...first.operations, ...second.operations ],
				labels: [ ...first.labels, ...second.labels ],
				waiters: [
					...first.waiters,
					...second.waiters.map( ( w ) => ( {
						...w,
						offset: w.offset + first.operations.length,
					} ) ),
				],
			}
		: first;

 
const STALE = 'blubiq_stale_tab';







export const changedByAi = ( data: Record< string, unknown > ): boolean => {
	const sources = data.othersSources;
	return (
		Array.isArray( sources ) &&
		sources.length > 0 &&
		sources.every( ( source ) => source === 'mcp' )
	);
};

 
const isRetryable = ( error: unknown ) =>
	error instanceof ApiError && ( error.status === 0 || error.status >= 500 );

const nodeExists = ( document: ZzDocument | null, id: string ): boolean => {
	const walk = ( node: ZzDocument[ 'root' ] ): boolean =>
		node.id === id || ( node.children ?? [] ).some( walk );
	return !! document && walk( document.root );
};

const STRUCTURE_KEY = 'blubiq:structure-open';
const STATS_KEY = 'blubiq:stats-open';

 







function leaveSiteSettings( leaving: boolean, proceed: () => void ): void {
	if ( ! leaving || ! hasSiteDraft() ) {
		proceed();
		return;
	}
	void confirmSiteDraft().then( ( ok ) => ok && proceed() );
}

function readStructureOpen(): boolean {
	return readFlag( STRUCTURE_KEY );
}

 
function readFlag( key: string ): boolean {
	try {
		return window.localStorage.getItem( key ) === '1';
	} catch {
		return false;
	}
}

 
function saveFlag( key: string, on: boolean ): void {
	try {
		window.localStorage.setItem( key, on ? '1' : '0' );
	} catch {}
}

export function createEditorStore(
	api: Api,
	postId: DocumentId,
	level: Level = 'layout'
): EditorStore {
	let inFlight = false;
	let pending: Pending | null = null;
	 
	let failed: Pending | null = null;
	const edits = new Set< () => void >();
	 
	let draftTimer: ReturnType< typeof setTimeout > | null = null;
	let idleWaiters: ( () => void )[] = [];
	const whenIdle = () =>
		inFlight || pending
			? new Promise< void >( ( resolve ) => idleWaiters.push( resolve ) )
			: Promise.resolve();

	const store = createStore< EditorState >()( ( set, get ) => {
		 
		const reloadFresh = async (): Promise< void > => {
			const fresh = await api.getDocument( postId );
			const { selectedId } = get();
			set( {
				document: fresh.document,
				documentVersion: fresh.documentVersion,
				hasUnpublishedChanges: fresh.hasUnpublishedChanges,
				undoStack: [],
				redoStack: [],
				saveState: 'idle',
				error: null,
				selectedId:
					selectedId && nodeExists( fresh.document, selectedId )
						? selectedId
						: null,
				change: {
					ids: [],
					seq: get().change.seq + 1,
					reload: true,
				},
			} );
		};
		const flush = async (): Promise< void > => {
			if ( inFlight || ( ! pending && ! failed ) ) {
				return;
			}
			const batch = failed ? mergeBatches( failed, pending ) : pending!;
			pending = null;
			failed = null;
			inFlight = true;
			set( { saveState: 'saving', error: null } );

			const send = () =>
				api.applyOperations(
					postId,
					get().documentVersion,
					batch.operations,
					batch.labels.filter( Boolean ).join( ', ' ) || undefined
				);

			try {
				let result;
				let reload = false;
				let overwritten = false;
				try {
					result = await send();
				} catch ( error ) {
					if (
						! ( error instanceof ApiError ) ||
						error.code !== 'blubiq_conflict'
					) {
						throw error;
					}
					
					
					
					
					if ( ! changedByAi( error.data ) ) {
						throw new ApiError(
							STALE,
							__(
								'The page had changed in another tab or by another person: the editor reloaded it. Redo your last change.',
								'blubiq'
							),
							409,
							error.data
						);
					}
					overwritten =
						Array.isArray( error.data.conflicts ) &&
						error.data.conflicts.length > 0;
					const fresh = await api.getDocument( postId );
					set( {
						document: fresh.document,
						documentVersion: fresh.documentVersion,
					} );
					reload = true;
					result = await send();
				}
				
				reload = reload || !! result.rebased;
				const { selectedId, document: before, undoStack } = get();
				const label = batch.labels.filter( Boolean ).join( ', ' );
				let history = undoStack;
				let redoStack = get().redoStack;
				if (
					batch.waiters.some( ( w ) => w.history ) &&
					before &&
					! reload
				) {
					const key = result.changed.join( ',' );
					const last = undoStack[ undoStack.length - 1 ];
					const now = Date.now();
					history =
						last &&
						last.label === label &&
						last.key === key &&
						now - last.time < MERGE_WINDOW
							? [
									...undoStack.slice( 0, -1 ),
									{
										...last,
										after: result.document,
										time: now,
									},
								]
							: [
									...undoStack,
									{
										before,
										after: result.document,
										label,
										key,
										time: now,
									},
								].slice( -HISTORY_LIMIT );
					redoStack = [];
				}
				set( {
					
					undoStack: reload ? [] : history,
					redoStack: reload ? [] : redoStack,
					document: result.document,
					documentVersion: result.documentVersion,
					hasUnpublishedChanges: true,
					saveState: 'saved',
					canRetry: false,
					selectedId:
						selectedId && nodeExists( result.document, selectedId )
							? selectedId
							: null,
					change: {
						ids: reload
							? []
							: result.changed.filter(
									( id ) => id !== get().editingId
								),
						seq: get().change.seq + 1,
						reload,
						before: reload ? null : get().document,
					},
				} );
				
				draftTimer ??= setTimeout( () => {
					draftTimer = null;
					void get().saveDraft( false );
				}, DRAFT_INTERVAL );
				if ( overwritten ) {
					get().showNotice(
						__(
							'Someone had just edited the same elements: your version was kept.',
							'blubiq'
						),
						6000
					);
				}
				batch.waiters.forEach( ( w ) =>
					w.resolve( {
						documentVersion: result.documentVersion,
						created: Array.from(
							{ length: w.count },
							( _, i ) =>
								result.created[ String( w.offset + i ) ] ?? []
						),
					} )
				);
			} catch ( error ) {
				const retry = isRetryable( error );
				set( {
					saveState: 'error',
					canRetry: retry,
					error:
						error instanceof Error
							? error.message
							: 'Errore sconosciuto durante il salvataggio.',
				} );
				if ( retry ) {
					
					failed = batch;
				} else {
					batch.waiters.forEach( ( w ) => w.reject( error ) );
				}
				
				if ( error instanceof ApiError && STALE === error.code ) {
					void reloadFresh().then( () =>
						get().showNotice( error.message, 8000 )
					);
				}
				
				
				if (
					error instanceof ApiError &&
					'blubiq_translation_locked' === error.code
				) {
					void get().load();
				}
			} finally {
				inFlight = false;
				if ( pending ) {
					void flush();
				} else {
					const waiters = idleWaiters;
					idleWaiters = [];
					waiters.forEach( ( resolve ) => resolve() );
				}
			}
		};

		return {
			postId,
			level,
			document: null,
			documentVersion: 0,
			hasUnpublishedChanges: false,
			saveState: 'idle',
			draftVersion: 0,
			draftSavedAt: null,
			draftSaving: false,
			error: null,
			change: { ids: [], seq: 0 },
			hoveredId: null,
			selectedId: null,
			inspecting: false,
			setInspecting: ( inspecting ) => set( { inspecting } ),
			leftTab: null,
			leftRequest: 0,
			previewMode: false,
			
			setPreviewMode: ( previewMode ) =>
				set(
					previewMode
						? {
								previewMode,
								selectedId: null,
								hoveredId: null,
								inspecting: false,
							}
						: { previewMode }
				),
			openLeftTab: ( leftTab ) =>
				
				leaveSiteSettings( get().siteSettings !== null, () =>
					set( {
						leftTab,
						inspecting: false,
						siteSettings: null,
						leftRequest: get().leftRequest + 1,
					} )
				),
			popupPreview: null,
			previewPopup: ( popupPreview ) => set( { popupPreview } ),
			siteSettings: null,
			openSiteSettings: ( siteSettings ) =>
				leaveSiteSettings(
					get().siteSettings !== null &&
						get().siteSettings !== siteSettings,
					() =>
						set( {
							siteSettings,
							...( siteSettings === null
								? {}
								: { inspecting: false } ),
						} )
				),
			structureOpen: readStructureOpen(),
			
			toggleStructure: () => {
				const structureOpen = ! get().structureOpen;
				set( { structureOpen } );
				saveFlag( STRUCTURE_KEY, structureOpen );
				if ( structureOpen && get().statsOpen ) {
					set( { statsOpen: false } );
					saveFlag( STATS_KEY, false );
				}
			},
			statsOpen: readFlag( STATS_KEY ) && ! readStructureOpen(),
			toggleStats: () => {
				const statsOpen = ! get().statsOpen;
				set( { statsOpen } );
				saveFlag( STATS_KEY, statsOpen );
				if ( statsOpen && get().structureOpen ) {
					set( { structureOpen: false } );
					saveFlag( STRUCTURE_KEY, false );
				}
			},
			editingId: null,
			device: 'desktop',
			manualDevice: 'desktop',
			library: { sections: [], components: [], tokens: null, menus: [] },

			setHovered: ( hoveredId ) => set( { hoveredId } ),
			
			select: ( selectedId ) =>
				leaveSiteSettings(
					!! selectedId && get().siteSettings !== null,
					() =>
						set( {
							selectedId,
							inspecting: !! selectedId,
							...( selectedId ? { siteSettings: null } : {} ),
						} )
				),
			setEditing: ( editingId ) => set( { editingId } ),
			setDevice: ( device ) =>
				set( {
					device,
					manualDevice: device,
					viewport: { width: null, height: null },
				} ),
			followDevice: ( device ) => set( { device } ),
			viewport: { width: null, height: null },
			setViewport: ( viewport ) => set( { viewport } ),
			dismissError: () =>
				set( { error: null, saveState: failed ? 'error' : 'idle' } ),

			canRetry: false,
			retry: () => void flush(),
			trackEdit: ( fn ) => {
				edits.add( fn );
				return () => edits.delete( fn );
			},
			saveNow: async () => {
				[ ...edits ].forEach( ( fn ) => fn() );
				await whenIdle();
				return ! failed;
			},
			hasUnsavedChanges: () =>
				edits.size > 0 || inFlight || !! pending || !! failed,
			draftDirty: () =>
				get().hasUnsavedChanges() ||
				( !! get().document &&
					get().documentVersion !== get().draftVersion ),
			saveDraft: async ( manual = false ) => {
				if ( draftTimer ) {
					clearTimeout( draftTimer );
					draftTimer = null;
				}
				if ( ! ( await get().saveNow() ) || ! get().document ) {
					return false;
				}
				const version = get().documentVersion;
				if ( version === get().draftVersion || ! api.checkpoint ) {
					if ( manual ) {
						set( { draftSavedAt: Date.now() } );
					}
					return true;
				}
				set( { draftSaving: true } );
				try {
					const result = await api.checkpoint( postId, manual );
					set( {
						draftVersion: result.documentVersion,
						draftSavedAt: Date.now(),
					} );
					return true;
				} catch ( error ) {
					
					if ( manual ) {
						set( {
							error:
								error instanceof Error
									? error.message
									: String( error ),
						} );
					}
					return false;
				} finally {
					set( { draftSaving: false } );
				}
			},

			load: async () => {
				const state = await api.getDocument( postId );
				set( {
					document: state.document,
					documentVersion: state.documentVersion,
					
					draftVersion: state.documentVersion,
					hasUnpublishedChanges: state.hasUnpublishedChanges,
					publishedVersion: state.publishedVersion,
				} );
			},

			apply: ( operations, label, options = {} ) =>
				new Promise< ApplyOutcome >( ( resolve, reject ) => {
					pending ??= { operations: [], labels: [], waiters: [] };
					pending.waiters.push( {
						resolve,
						reject,
						offset: pending.operations.length,
						count: operations.length,
						history: options.history !== false,
					} );
					pending.operations.push( ...operations );
					pending.labels.push( label ?? '' );
					void flush();
				} ),

			loadLibrary: async () => {
				const [ sections, components, tokens, menus ] =
					await Promise.all( [
						api.listSections(),
						api.listComponents(),
						api.getTokens(),
						api.listMenus(),
					] );
				
				setComponentTitles( components );
				set( { library: { sections, components, tokens, menus } } );
			},

			libraryStatus: null,
			syncLibrary: async () => {
				if ( ! api.libraryStatus ) {
					return;
				}
				try {
					const status = await api.libraryStatus();
					set( { libraryStatus: status } );
					if ( ! needsRefresh( status ) || ! api.refreshLibrary ) {
						return;
					}
					const result = await api.refreshLibrary();
					set( { libraryStatus: result.status } );
					await get().reloadSections();
				} catch {
					
				}
			},
			setLibraryConsent: async ( on ) => {
				if ( ! api.setLibraryConsent ) {
					return;
				}
				const result = await api.setLibraryConsent( on );
				set( { libraryStatus: result.status } );
				if ( result.error ) {
					get().showNotice( result.error, 6000 );
				}
				await get().reloadSections();
			},
			reloadSections: async () => {
				const sections = await api.listSections();
				set( { library: { ...get().library, sections } } );
			},
			libraryOffer: null,
			setLibraryOffer: ( libraryOffer ) => set( { libraryOffer } ),
			sharedSaveFor: null,
			setSharedSaveFor: ( id ) =>
				set( { sharedSaveFor: id, nodeMenu: null } ),

			api,

			
			
			render: ( ids ) =>
				api.renderNodes(
					postId,
					withLoops( get().document?.root, ids ),
					viewAsRenderOptions()
				),

			undoStack: [],
			redoStack: [],
			publishedVersion: null,
			nodeMenu: null,
			
			openNodeMenu: ( id, x, y, place ) =>
				set( {
					nodeMenu: { id, x, y, place },
					selectedId: id,
					inspecting: true,
				} ),
			closeNodeMenu: () => set( { nodeMenu: null } ),
			addOpen: false,
			addIndex: null,
			addChoice: 'structure',
			setAddOpen: ( addOpen, index, choice ) =>
				set( {
					addOpen,
					addIndex: addOpen ? ( index ?? null ) : null,
					addChoice: choice ?? 'structure',
					nodeMenu: null,
				} ),
			addSlot: null,
			setAddSlot: ( addSlot ) => set( { addSlot, nodeMenu: null } ),
			saveBlockFor: null,
			setSaveBlockFor: ( id ) =>
				set( { saveBlockFor: id, nodeMenu: null } ),
			sitePartFor: null,
			setSitePartFor: ( target ) =>
				set( { sitePartFor: target, nodeMenu: null } ),
			sitePartMenu: null,
			openSitePartMenu: ( menu ) =>
				set( { sitePartMenu: menu, nodeMenu: null } ),
			closeSitePartMenu: () => set( { sitePartMenu: null } ),
			componentEditor: null,
			openComponentEditor: ( target ) =>
				set( { componentEditor: target } ),
			closeComponentEditor: () => set( { componentEditor: null } ),
			refreshCanvas: () =>
				set( {
					change: {
						ids: [],
						seq: get().change.seq + 1,
						reload: true,
					},
				} ),
			postTitle: '',
			setPostTitle: ( title ) => set( { postTitle: title } ),
			notice: null,
			showNotice: ( message, duration = 2000 ) => {
				set( { notice: message } );
				setTimeout( () => {
					if ( get().notice === message ) {
						set( { notice: null } );
					}
				}, duration );
			},
			presence: null,
			setPresence: async ( presence ) => {
				set( { presence } );
				const state = get();
				if (
					
					presence.lockedBy ||
					presence.version <= state.documentVersion ||
					! state.document ||
					state.hasUnsavedChanges()
				) {
					return;
				}
				
				const fresh = await api.getDocument( postId );
				
				if (
					get().hasUnsavedChanges() ||
					fresh.documentVersion <= get().documentVersion
				) {
					return;
				}
				set( {
					document: fresh.document,
					documentVersion: fresh.documentVersion,
					hasUnpublishedChanges: fresh.hasUnpublishedChanges,
					undoStack: [],
					redoStack: [],
					selectedId:
						get().selectedId &&
						nodeExists( fresh.document, get().selectedId! )
							? get().selectedId
							: null,
					change: {
						ids: [],
						seq: get().change.seq + 1,
						reload: true,
					},
				} );
				get().showNotice(
					presence.ai && presence.ai.version === fresh.documentVersion
						? sprintf(
								/* translators: %s: Name of the user the MCP access belongs to. */
								__(
									'Page updated with the AI’s changes (%s).',
									'blubiq'
								),
								presence.ai.name
							)
						: __(
								'Page updated with the changes made by another user.',
								'blubiq'
							),
					4000
				);
			},
			liveTokensCss: null,
			setLiveTokensCss: ( liveTokensCss ) => set( { liveTokensCss } ),
			savedTokensCss: null,
			saveTokens: async ( tokens ) => {
				set( { saveState: 'saving', error: null } );
				try {
					const before = get().library.tokens?.tokens;
					const saved = await api.saveTokens( tokens );
					
					
					const relayout =
						JSON.stringify( before?.breakpoints ) !==
						JSON.stringify( saved.tokens.breakpoints );
					set( {
						library: { ...get().library, tokens: saved },
						saveState: 'saved',
						liveTokensCss: null,
						
						savedTokensCss: relayout
							? null
							: ( saved.css ||
									tokensToCss(
										saved.tokens as unknown as CssTokens
									) ) + googleFaces(),
						...( relayout
							? {
									change: {
										ids: [],
										seq: get().change.seq + 1,
										reload: true,
									},
								}
							: {} ),
					} );
					return true;
				} catch ( error ) {
					set( {
						saveState: 'error',
						error:
							error instanceof Error
								? error.message
								: String( error ),
					} );
					return false;
				}
			},

			restoreRevision: async ( id, label ) => {
				
				await get().saveDraft( false );
				await whenIdle();
				const before = get().document;
				try {
					const state =
						id === null
							? await api.discardDraft( postId )
							: await api.restoreRevision( postId, id );
					const entry =
						before &&
						( {
							before,
							after: state.document,
							label,
							key: 'restore',
							time: Date.now(),
						} as HistoryEntry );
					set( {
						document: state.document,
						documentVersion: state.documentVersion,
						
						draftVersion: state.documentVersion,
						hasUnpublishedChanges: state.hasUnpublishedChanges,
						selectedId: null,
						saveState: 'saved',
						undoStack: entry
							? [ ...get().undoStack, entry ]
							: get().undoStack,
						redoStack: [],
						change: {
							ids: [],
							seq: get().change.seq + 1,
							reload: true,
						},
					} );
				} catch ( error ) {
					set( {
						saveState: 'error',
						error:
							error instanceof Error
								? error.message
								: String( error ),
					} );
				}
			},

			undo: async () => {
				await whenIdle();
				const { undoStack, document, apply } = get();
				const entry = undoStack[ undoStack.length - 1 ];
				if ( ! entry || ! document ) {
					return;
				}
				const operations = restoreOperations( document, entry.before );
				set( { undoStack: undoStack.slice( 0, -1 ) } );
				try {
					if ( operations.length ) {
						await apply( operations, `Annulla: ${ entry.label }`, {
							history: false,
						} );
					}
					set( { redoStack: [ ...get().redoStack, entry ] } );
				} catch {
					
					set( { undoStack: [], redoStack: [] } );
				}
			},

			redo: async () => {
				await whenIdle();
				const { redoStack, document, apply } = get();
				const entry = redoStack[ redoStack.length - 1 ];
				if ( ! entry || ! document ) {
					return;
				}
				const operations = restoreOperations( document, entry.after );
				set( { redoStack: redoStack.slice( 0, -1 ) } );
				try {
					if ( operations.length ) {
						await apply( operations, `Ripeti: ${ entry.label }`, {
							history: false,
						} );
					}
					set( { undoStack: [ ...get().undoStack, entry ] } );
				} catch {
					set( { undoStack: [], redoStack: [] } );
				}
			},

			publish: async () => {
				
				if ( ! ( await confirmAbPublish() ) ) {
					return;
				}
				if ( ! ( await get().saveNow() ) ) {
					return;
				}
				
				await get().saveDraft( false );
				set( { saveState: 'saving' } );
				try {
					const { publishedVersion } = await api.publish( postId );
					set( {
						hasUnpublishedChanges: false,
						publishedVersion,
						saveState: 'saved',
					} );
				} catch ( error ) {
					set( {
						saveState: 'error',
						error:
							error instanceof Error
								? error.message
								: String( error ),
					} );
				}
			},
		};
	} );
	return store;
}

 
let current: EditorStore | null = null;

export function setEditorStore( store: EditorStore ): void {
	current = store;
}

export function getEditorStore(): EditorStore {
	if ( ! current ) {
		throw new Error( 'blubiq: store dell’editor non inizializzato.' );
	}
	return current;
}

export function useEditorStore< T >(
	selector: ( state: EditorState ) => T
): T {
	return useStore( getEditorStore(), selector );
}
