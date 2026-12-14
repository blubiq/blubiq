import { useEffect, useSyncExternalStore } from 'react';
import type { EditorConfig } from './config';
import { getEditorStore, useEditorStore } from './store';
import { TopBar } from './components/TopBar';
import { Canvas } from './components/Canvas';
import { ErrorBanner } from './components/ErrorBanner';
import { LeftPanel } from './components/LeftPanel';
import { StructurePanel } from './components/StructurePanel';
import { ProSlot } from './proSlots';
import type { ElementorInfo } from './document/elementorInfo';
import { NodeMenu } from './components/NodeMenu';
import { SaveGlobalBlockModal } from './components/GlobalBlockPanel';
import { EditLockModal } from './components/EditLockModal';
import { SitePartMenu } from './components/SitePartMenu';
import {
	LibraryOfferModal,
	SaveToAgencyModal,
} from './components/LibraryCloud';
import { SitePartModal } from './components/SitePartModal';
import { AddModal } from './components/AddModal';
import { ErrorBoundary } from './ui/ErrorBoundary';
import { SeoColumn } from './seo/SeoColumn';
import { NotesModal } from './notes/NotesModal';
import { getNotesStore } from './notes/store';
import { ProgressBar } from './ui/ProgressBar';
import { PanelResizer, RIGHT_PANEL, usePanelWidth } from './ui/PanelResizer';
import { STATS_DOCK } from './stats/SectionStats';
import { progressBusy, subscribeProgress } from './ui/progress';
import {
	isLeavingEditor,
	onLeaveClick,
	pendingWork,
} from './components/leaveEditor';
import { hasSiteDraft } from './components/siteDraft';
import { FluidIntroOnce } from './components/FluidIntro';
import { WelcomeOnce } from './components/WelcomeModal';
import { useViewAs, viewAsUrl } from './canvas/viewAs';
import { editorConfig } from './config';
import { currentHost } from './host/current';






function RightDock( { children }: { children: React.ReactNode } ) {
	const [ width, setWidth ] = usePanelWidth( RIGHT_PANEL );
	return (
		<div className="zz-rightdock">
			<PanelResizer
				width={ width }
				onResize={ setWidth }
				spec={ RIGHT_PANEL }
			/>
			<div className="zz-rightdock__panels" style={ { width } }>
				{ children }
				<div id={ STATS_DOCK } className="zz-rightdock__slot" />
			</div>
		</div>
	);
}

export function App( { config }: { config: EditorConfig } ) {
	const saveBlockFor = useEditorStore( ( s ) => s.saveBlockFor );
	const addOpen = useEditorStore( ( s ) => s.addOpen );
	const setAddOpen = useEditorStore( ( s ) => s.setAddOpen );
	const setSaveBlockFor = useEditorStore( ( s ) => s.setSaveBlockFor );
	const sitePartFor = useEditorStore( ( s ) => s.sitePartFor );
	const setSitePartFor = useEditorStore( ( s ) => s.setSitePartFor );
	const structureOpen = useEditorStore( ( s ) => s.structureOpen );
	
	
	const lockedBy =
		useEditorStore( ( s ) => s.presence?.lockedBy ) ?? config.lockedBy;
	
	const viewAs = useViewAs();
	
	const working = useSyncExternalStore( subscribeProgress, progressBusy );
	
	
	const saving = useEditorStore(
		( s ) =>
			s.draftSaving || ( s.saveState === 'saving' && ! s.draftDirty() )
	);
	useEffect( () => {
		const onBeforeUnload = ( event: BeforeUnloadEvent ) => {
			const state = getEditorStore().getState();
			
			void state.saveNow();
			
			
			if (
				! isLeavingEditor() &&
				( 'none' !== pendingWork() || hasSiteDraft() )
			) {
				event.preventDefault();
				event.returnValue = '';
			}
		};
		
		
		void getNotesStore()
			.getState()
			.load()
			.then( () => {
				const wanted = editorConfig()?.notes?.open;
				const note = getNotesStore()
					.getState()
					.notes.find( ( item ) => item.id === wanted );
				const editor = getEditorStore().getState();
				if ( note ) {
					editor.select(
						note.node || editor.document?.root.id || null
					);
				}
			} );
		const onOnline = () => getEditorStore().getState().retry();
		window.addEventListener( 'beforeunload', onBeforeUnload );
		window.addEventListener( 'online', onOnline );
		
		document.addEventListener( 'click', onLeaveClick, true );
		return () => {
			window.removeEventListener( 'beforeunload', onBeforeUnload );
			document.removeEventListener( 'click', onLeaveClick, true );
			window.removeEventListener( 'online', onOnline );
		};
	}, [] );

	return (
		<div className="zz-editor">
			<ProgressBar busy={ working || saving } />
			<TopBar config={ config } />
			<ErrorBanner />
			{   }
			{ config.elementor && (
				<ProSlot< { info: ElementorInfo } >
					name="editor.elementor"
					info={ config.elementor }
					fallback={ null }
				/>
			) }
			<div className="zz-editor__body">
				<LeftPanel cssUrl={ config.cssUrl } />
				<Canvas
					src={ viewAsUrl(
						currentHost().canvasUrl( config.postId, {
							draft: true,
						} ),
						viewAs
					) }
				/>
				<RightDock>
					{ structureOpen && <StructurePanel /> }
					<SeoColumn />
				</RightDock>
			</div>
			{   }
			<ProSlot< { cssUrl: string; runtimeUrl?: string } >
				name="component.editor"
				cssUrl={ config.cssUrl }
				runtimeUrl={ config.runtimeUrl }
				fallback={ null }
			/>
			<NodeMenu />
			<NotesModal />
			{ addOpen && (
				
				<ErrorBoundary
					name="Aggiungi alla pagina"
					onClose={ () => setAddOpen( false ) }
				>
					<AddModal onClose={ () => setAddOpen( false ) } />
				</ErrorBoundary>
			) }
			{ saveBlockFor && (
				<SaveGlobalBlockModal
					sectionId={ saveBlockFor }
					onClose={ () => setSaveBlockFor( null ) }
				/>
			) }
			{ sitePartFor && (
				<SitePartModal
					sectionId={ sitePartFor.id }
					area={ sitePartFor.area }
					onClose={ () => setSitePartFor( null ) }
				/>
			) }
			<SitePartMenu />
			{   }
			<LibraryOfferModal />
			<SaveToAgencyModal />
			{   }
			<WelcomeOnce blocked={ !! lockedBy } />
			{   }
			<FluidIntroOnce />
			{ lockedBy && <EditLockModal holder={ lockedBy } /> }
		</div>
	);
}
