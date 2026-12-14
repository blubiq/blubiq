import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { __, _n, sprintf, _x } from '../i18n';
import { CODES, WIDTHS } from '../../../schema/breakpoints';
import {
	customRangeLabel,
	deviceIcon,
	deviceName,
	isDevice,
	type Device,
	viewportSize,
	VIEWPORT_MAX,
	VIEWPORT_MIN,
} from '../document/responsive';
import { useBarDevices, useBreakpoints } from '../document/useBreakpoints';
import { deviceForWidth } from '../canvas/deviceForWidth';
import { NewBreakpointModal } from './NewBreakpointModal';
import type { EditorConfig } from '../config';
import { popupSummary } from '../document/popup';
import { atLeast } from '../document/levels';
import { getEditorStore, useEditorStore } from '../store';
import { isDarkTheme, switchTheme, THEME_EVENT } from '../ui/theme';
import { exitEditor } from './leaveEditor';

import '../ui/theme-switch.css';
import { Tooltip } from '../ui/Tooltip';
import { useActiveInView } from '../ui/controls';
import { SliderMark, useSlider } from '../ui/motion';
import { Icon } from '../ui/Icon';
import { keys, NODE_KEYS } from '../ui/shortcuts';
import { allMarkedRead, getNotesStore, useNotesStore } from '../notes/store';
import { confirmDelete } from '../notes/NotesModal';
import '../ui/switch.css';
import { ConditionsModal } from './ConditionsModal';
import { ViewAsControl } from './ViewAsControl';
import { PageSwitcher } from './PageSwitcher';
import { PartJump } from './PartJump';
import { AbLock } from '../ab/AbLock';
import { EmailReviewLock } from '../email/EmailReviewLock';
import { LanguageMenuItems } from '../translate/editor/LanguageSwitch';
import { PopupSettingsModal } from './PopupSettingsModal';
import { SaveAsTemplateModal } from './SaveAsTemplateModal';
import { SeoToolbar } from '../seo/SeoTopBar';
import { PAGE_TEMPLATE } from '../templates/pageTemplates';
import { isEmailMode } from '../email/mode';
import { ProSlot } from '../proSlots';
import { TestEmailModal } from '../email/TestEmailModal';
import { offers } from '../api/current';

function SaveStatus() {
	const saveState = useEditorStore( ( s ) => s.saveState );
	const notice = useEditorStore( ( s ) => s.notice );
	const canRetry = useEditorStore( ( s ) => s.canRetry );
	const unpublished = useEditorStore( ( s ) => s.hasUnpublishedChanges );
	const neverPublished = useEditorStore(
		( s ) => s.publishedVersion === null
	);
	const loaded = useEditorStore( ( s ) => !! s.document );
	
	
	const dirty = useEditorStore( ( s ) => s.draftDirty() );
	const draftSaving = useEditorStore( ( s ) => s.draftSaving );
	const savedAt = useEditorStore( ( s ) => s.draftSavedAt );
	
	let idle: string = __( 'Published', 'blubiq' );
	if ( ! loaded ) {
		idle = '';
	} else if ( neverPublished ) {
		idle = __( 'Draft, never published', 'blubiq' );
	} else if ( unpublished ) {
		idle = __( 'Draft saved', 'blubiq' );
	}
	const saved = savedAt
		? sprintf(
				/* translators: %s: Save time, e.g. 14:32. */
				__( 'Draft saved at %s', 'blubiq' ),
				new Date( savedAt ).toLocaleTimeString( [], {
					hour: '2-digit',
					minute: '2-digit',
				} )
			)
		: idle || __( 'Draft saved', 'blubiq' );
	const labels: Record< string, string > = {
		idle: savedAt ? saved : idle,
		saving: __( 'Unsaved changes', 'blubiq' ),
		saved,
		error: canRetry ? __( 'Not saved', 'blubiq' ) : __( 'Error', 'blubiq' ),
	};
	let state: string = saveState;
	if ( saveState !== 'error' ) {
		if ( draftSaving ) {
			state = 'draft';
		} else if ( dirty ) {
			state = 'saving';
		}
	}
	labels.draft = __( 'Saving the draft…', 'blubiq' );
	return (
		<span className={ `zz-topbar__status is-${ state }` } role="status">
			<span className="zz-topbar__dot" aria-hidden="true" />
			{ notice ?? labels[ state ] ?? '' }
		</span>
	);
}





function TipButton( {
	label,
	icon,
	...props
}: {
	label: string;
	icon: string;
	className?: string;
	disabled?: boolean;
	isPressed?: boolean;
	onClick?: () => void;
} ) {
	return (
		<Tooltip text={ label }>
			<Button
				className="zz-topbar__icon"
				icon={ <Icon name={ icon } /> }
				aria-label={ label }
				{ ...props }
			/>
		</Tooltip>
	);
}





function PresenceBadges() {
	const presence = useEditorStore( ( s ) => s.presence );
	if ( ! presence ) {
		return null;
	}
	const names = presence.editors.map( ( editor ) => editor.name );
	return (
		<>
			{ names.length > 0 && (
				<Tooltip
					wrap
					contents
					text={ __(
						'Changes to different elements are merged; on the same elements, the last one saved stays.',
						'blubiq'
					) }
				>
					<span
						className="zz-topbar__badge zz-topbar__badge--warning"
						role="status"
					>
						{ sprintf(
							/* translators: %s: User names. */
							_n(
								'%s is editing this page',
								'%s are editing this page',
								names.length,
								'blubiq'
							),
							names.join( ', ' )
						) }
					</span>
				</Tooltip>
			) }
		</>
	);
}

 
const ICON_SIZE: Partial< Record< Device, number > > = {
	ultraSlim: 13,
	slim: 14,
	mobile: 15,
	largeMobile: 16,
};







function DeviceSwitcher() {
	const device = useEditorStore( ( s ) => s.device );
	const setDevice = useEditorStore( ( s ) => s.setDevice );
	const items = useBarDevices();
	useEffect( () => {
		if ( ! items.some( ( item ) => item.key === device ) ) {
			setDevice( 'desktop' );
		}
	}, [ items, device, setDevice ] );
	const [ ref, box ] = useSlider< HTMLDivElement >( [
		device,
		items.map( ( item ) => item.key ).join(),
	] );
	
	useActiveInView( ref, [ device ] );
	return (
		<div
			ref={ ref }
			className="zz-topbar__group zz-topbar__devices"
			role="group"
			aria-label={ __( 'Preview by device', 'blubiq' ) }
		>
			<SliderMark box={ box } className="zz-topbar__device-mark" />
			{ items.map( ( item ) => {
				const key = item.key;
				const standard = isDevice( key ) ? key : null;
				const name = deviceName(
					key,
					item.custom ? [ item.custom ] : []
				);
				const label = item.custom
					? sprintf(
							/* translators: 1: Custom breakpoint name, 2: Range (e.g. "from 1921 px to 2400 px"). */
							__( '%1$s (%2$s)', 'blubiq' ),
							name,
							customRangeLabel( item.custom )
						)
					: sprintf(
							/* translators: 1: Device, 2: Breakpoint (e.g. md), 3: Width in px. */
							__( '%1$s (%2$s, from %3$d px)', 'blubiq' ),
							name,
							CODES[ standard as Device ],
							WIDTHS[ standard as Device ]
						);
				return (
					<Tooltip key={ key } text={ label }>
						<button
							type="button"
							className={ `zz-topbar__device${
								device === key ? ' is-active' : ''
							}${ item.custom ? ' is-custom' : '' }` }
							aria-pressed={ device === key }
							aria-label={ label }
							onClick={ () => setDevice( key ) }
						>
							<Icon
								name={
									standard
										? deviceIcon( standard )
										: 'devices'
								}
								size={
									standard
										? ( ICON_SIZE[ standard ] ?? 17 )
										: 16
								}
							/>
							<span
								className="zz-topbar__device-code"
								aria-hidden="true"
							>
								{ standard ? CODES[ standard ] : name }
							</span>
							{   }
						</button>
					</Tooltip>
				);
			} ) }
		</div>
	);
}







function ViewportSizes() {
	const viewport = useEditorStore( ( s ) => s.viewport );
	const setViewport = useEditorStore( ( s ) => s.setViewport );
	const setDevice = useEditorStore( ( s ) => s.setDevice );
	const followDevice = useEditorStore( ( s ) => s.followDevice );
	const items = useBarDevices();
	const bp = useBreakpoints();
	const [ open, setOpen ] = useState( false );
	const [ text, setText ] = useState( { width: '', height: '' } );
	const device = useEditorStore( ( s ) => s.device );
	const manualDevice = useEditorStore( ( s ) => s.manualDevice );

	
	useEffect( () => {
		setText( ( current ) => {
			const next = { ...current };
			( [ 'width', 'height' ] as const ).forEach( ( axis ) => {
				const value = viewport[ axis ];
				if ( value !== null ) {
					if ( viewportSize( current[ axis ] ) !== value ) {
						next[ axis ] = String( value );
					}
				} else if ( viewportSize( current[ axis ] ) !== null ) {
					next[ axis ] = '';
				}
			} );
			return next.width === current.width &&
				next.height === current.height
				? current
				: next;
		} );
	}, [ viewport ] );

	
	useEffect( () => {
		if ( viewport.width === null ) {
			return;
		}
		const match = deviceForWidth( viewport.width, items );
		if ( match && match !== device ) {
			followDevice( match );
		}
	}, [ viewport.width, items, device, followDevice ] );

	const change = ( axis: 'width' | 'height', next: string ) => {
		const copy = { ...text, [ axis ]: next };
		setText( copy );
		setViewport( {
			width: viewportSize( copy.width ),
			height: viewportSize( copy.height ),
		} );
		
		if ( axis === 'width' && next.trim() === '' ) {
			followDevice( manualDevice );
		}
	};
	const invalid = ( value: string ) =>
		value.trim() !== '' && viewportSize( value ) === null;
	const width = viewport.width;
	const canSave =
		width !== null &&
		! Object.values( WIDTHS ).includes( width ) &&
		! items.some( ( item ) => item.width === width );
	const field = ( axis: 'width' | 'height', short: string, name: string ) => (
		<Tooltip text={ name }>
			<div className="zz-topbar__size">
				<span aria-hidden="true">{ short }</span>
				<input
					type="number"
					inputMode="numeric"
					min={ VIEWPORT_MIN }
					max={ VIEWPORT_MAX }
					placeholder="px"
					value={ text[ axis ] }
					aria-label={ name }
					aria-invalid={ invalid( text[ axis ] ) }
					onChange={ ( event ) => change( axis, event.target.value ) }
				/>
			</div>
		</Tooltip>
	);
	return (
		<div
			className="zz-topbar__group zz-topbar__sizes"
			role="group"
			aria-label={ __( 'Custom preview sizes', 'blubiq' ) }
		>
			{ field(
				'width',
				__( 'W', 'blubiq' ),
				__( 'Page width in px', 'blubiq' )
			) }
			{ field(
				'height',
				__( 'H', 'blubiq' ),
				__( 'Page height in px', 'blubiq' )
			) }
			{ canSave && (
				<TipButton
					icon="plus"
					label={ __( 'Save as a new breakpoint', 'blubiq' ) }
					onClick={ () => setOpen( true ) }
				/>
			) }
			{ open && (
				<NewBreakpointModal
					width={ width }
					existing={ bp.custom }
					onClose={ () => setOpen( false ) }
					onCreated={ ( key ) => {
						setOpen( false );
						setDevice( key );
					} }
				/>
			) }
		</div>
	);
}






function MoreMenu() {
	const { phase, isOpen, root, toggle, show, hide, onMenuKey, onToggleKey } =
		useBarMenu();
	const canUndo = useEditorStore( ( s ) => s.undoStack.length > 0 );
	const canRedo = useEditorStore( ( s ) => s.redoStack.length > 0 );
	const undo = useEditorStore( ( s ) => s.undo );
	const redo = useEditorStore( ( s ) => s.redo );
	const [ dark, setDark ] = useState( isDarkTheme );
	useEffect( () => {
		const sync = () => setDark( isDarkTheme() );
		document.addEventListener( THEME_EVENT, sync );
		return () => document.removeEventListener( THEME_EVENT, sync );
	}, [] );
	const label = __( 'More options', 'blubiq' );
	
	const notes = useNotesStore( ( s ) => s.notes );
	const notesShown = useNotesStore( ( s ) => s.shown );
	const allRead = allMarkedRead( notes );
	const toggleItem = (
		icon: string,
		text: string,
		checked: boolean,
		onClick: () => void,
		disabled = false
	) => (
		<button
			type="button"
			role="menuitemcheckbox"
			aria-checked={ checked }
			className="zz-publish__item zz-topbar__check"
			disabled={ disabled }
			onClick={ onClick }
		>
			<Icon name={ icon } size={ 16 } />
			{ text }
			<span
				className="zz-switch"
				data-state={ checked ? 'checked' : 'unchecked' }
				aria-hidden="true"
			>
				<span className="zz-switch__thumb" />
			</span>
		</button>
	);
	const item = (
		icon: string,
		text: string,
		onClick: () => void,
		disabled = false,
		shortcut = ''
	) => (
		<button
			type="button"
			role="menuitem"
			className="zz-publish__item"
			disabled={ disabled }
			onClick={ onClick }
		>
			<Icon name={ icon } size={ 16 } />
			{ text }
			{ shortcut && (
				<kbd className="zz-topbar__kbd" aria-hidden="true">
					{ shortcut }
				</kbd>
			) }
		</button>
	);
	return (
		<div className="zz-topbar__more" ref={ root }>
			<Tooltip text={ label }>
				<button
					ref={ toggle }
					type="button"
					className="zz-topbar__more-toggle"
					aria-haspopup="menu"
					aria-expanded={ isOpen }
					aria-label={ label }
					onClick={ () => ( isOpen ? hide() : show() ) }
					onKeyDown={ onToggleKey }
				>
					<Icon name="more-vertical" size={ 18 } />
				</button>
			</Tooltip>
			{ phase !== 'closed' && (
				
				// eslint-disable-next-line jsx-a11y/interactive-supports-focus
				<div
					className="zz-publish__menu"
					role="menu"
					aria-label={ label }
					data-phase={ phase }
					onKeyDown={ onMenuKey }
				>
					{ item(
						'undo',
						__( 'Cancel', 'blubiq' ),
						() => void undo(),
						! canUndo,
						keys( NODE_KEYS.undo )
					) }
					{ item(
						'redo',
						__( 'Redo', 'blubiq' ),
						() => void redo(),
						! canRedo,
						keys( NODE_KEYS.redo )
					) }
					<span className="zz-topbar__menu-sep" role="separator" />
					{ toggleItem(
						'note',
						__( 'Show notes', 'blubiq' ),
						notesShown,
						() =>
							getNotesStore().getState().setShown( ! notesShown )
					) }
					{ toggleItem(
						'check-check',
						__( 'All notes read', 'blubiq' ),
						allRead,
						() =>
							void getNotesStore()
								.getState()
								.markAll( ! allRead ),
						! notes.length
					) }
					{ item(
						'trash',
						__( 'Delete all notes', 'blubiq' ),
						async () => {
							hide( true );
							const answer = await confirmDelete(
								notes.length,
								notes.some( ( note ) =>
									note.html.includes( '<img' )
								)
							);
							if ( answer.confirmed ) {
								const done = await getNotesStore()
									.getState()
									.clear( answer.images );
								getEditorStore()
									.getState()
									.showNotice(
										answer.images
											? sprintf(
													/* translators: 1: Deleted images, 2: Kept images. */
													__(
														'Notes deleted, with %1$d images (%2$d kept: also used elsewhere).',
														'blubiq'
													),
													done.images,
													done.kept
												)
											: __( 'Notes deleted.', 'blubiq' )
									);
							}
						},
						! notes.length
					) }
					{   }
					<LanguageMenuItems onDone={ () => hide( true ) } />
					<span className="zz-topbar__menu-sep" role="separator" />
					{ item(
						dark ? 'sun' : 'moon',
						dark
							? __( 'Light theme', 'blubiq' )
							: __( 'Dark theme', 'blubiq' ),
						() => {
							switchTheme( ! dark );
							hide( true );
						}
					) }
				</div>
			) }
		</div>
	);
}

 
function StructureToggle() {
	const open = useEditorStore( ( s ) => s.structureOpen );
	const toggle = useEditorStore( ( s ) => s.toggleStructure );
	return (
		<TipButton
			icon="layers"
			label={ __( 'Structure', 'blubiq' ) }
			isPressed={ open }
			onClick={ toggle }
		/>
	);
}

 
function StatsToggle() {
	const open = useEditorStore( ( s ) => s.statsOpen );
	const toggle = useEditorStore( ( s ) => s.toggleStats );
	return (
		<TipButton
			icon="chart"
			label={ __( 'Page statistics', 'blubiq' ) }
			isPressed={ open }
			onClick={ toggle }
		/>
	);
}

 
function PageSettings() {
	const rootId = useEditorStore( ( s ) => s.document?.root.id );
	const select = useEditorStore( ( s ) => s.select );
	const setInspecting = useEditorStore( ( s ) => s.setInspecting );
	
	const open = useEditorStore(
		( s ) =>
			!! rootId &&
			s.selectedId === rootId &&
			s.inspecting &&
			s.siteSettings === null
	);
	return (
		<TipButton
			icon="sliders"
			label={
				isEmailMode()
					? __( 'Email body settings', 'blubiq' )
					: __( 'Page settings', 'blubiq' )
			}
			disabled={ ! rootId }
			isPressed={ open }
			onClick={ () => {
				if ( open ) {
					setInspecting( false );
				} else if ( rootId ) {
					select( rootId );
				}
			} }
		/>
	);
}

 
function SiteSettingsToggle() {
	const open = useEditorStore( ( s ) => s.siteSettings !== null );
	const openSiteSettings = useEditorStore( ( s ) => s.openSiteSettings );
	return (
		<TipButton
			icon="globe"
			label={ __( 'Site settings', 'blubiq' ) }
			isPressed={ open }
			onClick={ () => openSiteSettings( open ? null : '' ) }
		/>
	);
}

 
const MENU_MS = 160;






function useBarMenu() {
	const [ phase, setPhase ] = useState<
		'closed' | 'enter' | 'open' | 'leave'
	>( 'closed' );
	const root = useRef< HTMLDivElement >( null );
	const toggle = useRef< HTMLButtonElement >( null );
	const isOpen = phase === 'enter' || phase === 'open';

	const show = () => setPhase( 'enter' );
	const hide = useCallback( ( refocus = false ) => {
		setPhase( ( current ) =>
			current === 'closed' || current === 'leave' ? current : 'leave'
		);
		if ( refocus ) {
			toggle.current?.focus();
		}
	}, [] );

	useEffect( () => {
		if ( phase === 'enter' ) {
			const frame = requestAnimationFrame( () => setPhase( 'open' ) );
			return () => cancelAnimationFrame( frame );
		}
		if ( phase === 'leave' ) {
			const done = setTimeout( () => setPhase( 'closed' ), MENU_MS );
			return () => clearTimeout( done );
		}
		return undefined;
	}, [ phase ] );

	
	useEffect( () => {
		if ( ! isOpen ) {
			return undefined;
		}
		const onDown = ( event: PointerEvent ) => {
			if ( ! root.current?.contains( event.target as Node ) ) {
				hide();
			}
		};
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				event.stopPropagation();
				hide( true );
			}
		};
		document.addEventListener( 'pointerdown', onDown );
		document.addEventListener( 'keydown', onKey, true );
		return () => {
			document.removeEventListener( 'pointerdown', onDown );
			document.removeEventListener( 'keydown', onKey, true );
		};
	}, [ isOpen, hide ] );

	
	useEffect( () => {
		if (
			phase === 'open' &&
			root.current?.contains( root.current?.ownerDocument.activeElement )
		) {
			root.current
				.querySelector< HTMLElement >( '[role="menuitem"]' )
				?.focus();
		}
	}, [ phase ] );

	const onMenuKey = ( event: React.KeyboardEvent ) => {
		const items = Array.from(
			root.current?.querySelectorAll< HTMLElement >(
				'[role="menuitem"]:not(:disabled), [role="menuitemcheckbox"]:not(:disabled)'
			) ?? []
		);
		const index = items.indexOf(
			root.current?.ownerDocument.activeElement as HTMLElement
		);
		let next = -1;
		if ( event.key === 'ArrowDown' ) {
			next = ( index + 1 ) % items.length;
		} else if ( event.key === 'ArrowUp' ) {
			next = ( index - 1 + items.length ) % items.length;
		} else if ( event.key === 'Home' ) {
			next = 0;
		} else if ( event.key === 'End' ) {
			next = items.length - 1;
		}
		if ( next >= 0 && items.length ) {
			event.preventDefault();
			items[ next ].focus();
		}
	};

	
	const onToggleKey = ( event: React.KeyboardEvent ) => {
		if ( event.key === 'ArrowDown' && ! isOpen ) {
			event.preventDefault();
			show();
		}
	};

	return {
		phase,
		isOpen,
		root,
		toggle,
		show,
		hide,
		onMenuKey,
		onToggleKey,
	};
}






function PublishMenu( {
	busy,
	canSaveTemplate,
}: {
	busy: boolean;
	canSaveTemplate: boolean;
} ) {
	const { phase, isOpen, root, toggle, show, hide, onMenuKey, onToggleKey } =
		useBarMenu();
	const [ working, setWorking ] = useState( false );
	const [ templateOpen, setTemplateOpen ] = useState( false );
	const [ testOpen, setTestOpen ] = useState( false );
	const canTestEmail = useEditorStore(
		( s ) => !! s.api.previewEmail && !! s.api.sendTestEmail
	);
	const openLeftTab = useEditorStore( ( s ) => s.openLeftTab );
	const showNotice = useEditorStore( ( s ) => s.showNotice );

	const saveDraft = async () => {
		setWorking( true );
		try {
			
			if ( await getEditorStore().getState().saveDraft( true ) ) {
				showNotice( __( 'Draft saved', 'blubiq' ) );
			}
		} finally {
			setWorking( false );
			hide( true );
		}
	};

	const loading = busy || working;
	const label = __( 'More save actions', 'blubiq' );
	return (
		<div className="zz-publish__menu-wrap" ref={ root }>
			<Tooltip text={ label }>
				<button
					ref={ toggle }
					type="button"
					className="zz-publish__arrow"
					aria-haspopup="menu"
					aria-expanded={ isOpen }
					aria-label={ label }
					aria-busy={ loading }
					onClick={ () => ( isOpen ? hide() : show() ) }
					onKeyDown={ onToggleKey }
				>
					{ loading ? (
						<span
							className="zz-publish__spinner"
							aria-hidden="true"
						/>
					) : (
						<Icon name="chevron-down" size={ 16 } />
					) }
				</button>
			</Tooltip>
			{ phase !== 'closed' && (
				
				// eslint-disable-next-line jsx-a11y/interactive-supports-focus
				<div
					className="zz-publish__menu"
					role="menu"
					data-phase={ phase }
					onKeyDown={ onMenuKey }
				>
					<button
						type="button"
						role="menuitem"
						className="zz-publish__item"
						disabled={ loading }
						onClick={ () => void saveDraft() }
					>
						<Icon name="check" size={ 16 } />
						{ __( 'Save as draft', 'blubiq' ) }
						{ working ? (
							<span
								className="zz-publish__spinner"
								aria-hidden="true"
							/>
						) : (
							<kbd className="zz-topbar__kbd" aria-hidden="true">
								{ keys( NODE_KEYS.save ) }
							</kbd>
						) }
					</button>
					{ canSaveTemplate && (
						<button
							type="button"
							role="menuitem"
							className="zz-publish__item"
							disabled={ loading }
							onClick={ () => {
								hide();
								setTemplateOpen( true );
							} }
						>
							<Icon name="layout-template" size={ 16 } />
							{ __( 'Save as template', 'blubiq' ) }
						</button>
					) }
					<button
						type="button"
						role="menuitem"
						className="zz-publish__item"
						onClick={ () => {
							openLeftTab( 'history' );
							hide();
						} }
					>
						<Icon name="clock" size={ 16 } />
						{ __( 'Previous versions', 'blubiq' ) }
					</button>
					{   }
					{ isEmailMode() && canTestEmail && (
						<button
							type="button"
							role="menuitem"
							className="zz-publish__item"
							onClick={ () => {
								hide();
								setTestOpen( true );
							} }
						>
							<Icon name="send" size={ 16 } />
							{ __( 'Send a test', 'blubiq' ) }
						</button>
					) }
				</div>
			) }
			{ testOpen && (
				<TestEmailModal
					onClose={ () => {
						setTestOpen( false );
						toggle.current?.focus();
					} }
				/>
			) }
			{ templateOpen && (
				<SaveAsTemplateModal
					onClose={ () => {
						setTemplateOpen( false );
						toggle.current?.focus();
					} }
				/>
			) }
		</div>
	);
}








function useLasting( value: boolean, ms = 400 ): boolean {
	const [ lasting, setLasting ] = useState( false );
	useEffect( () => {
		if ( ! value ) {
			setLasting( false );
			return;
		}
		const timer = setTimeout( () => setLasting( true ), ms );
		return () => clearTimeout( timer );
	}, [ value, ms ] );
	return value && lasting;
}

export function TopBar( { config }: { config: EditorConfig } ) {
	const hasChanges = useEditorStore( ( s ) => s.hasUnpublishedChanges );
	
	const design = useEditorStore( ( s ) => atLeast( s.level, 'design' ) );
	
	const postTitle = useEditorStore( ( s ) => s.postTitle );
	const saving = useEditorStore( ( s ) => s.saveState === 'saving' );
	const slow = useLasting( saving );
	const publish = useEditorStore( ( s ) => s.publish );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ template, setTemplate ] = useState( config.template ?? null );
	const [ conditionsOpen, setConditionsOpen ] = useState( false );
	const [ popupOpen, setPopupOpen ] = useState( false );
	const refreshCanvas = useEditorStore( ( s ) => s.refreshCanvas );
	
	
	
	const email = isEmailMode();
	
	const canSaveTemplate =
		! config.template &&
		! config.block &&
		!! config.canTheme &&
		! email &&
		offers( 'templates' );

	
	const exitLabel = config.returnTo
		? sprintf(
				/* translators: %s: Page title. */
				__( 'Back to “%s”', 'blubiq' ),
				config.returnTo
			)
		: __( 'Exit', 'blubiq' );

	
	const exit = ( event: React.MouseEvent ) => {
		event.preventDefault();
		void exitEditor();
	};

	
	const preview = async ( event: React.MouseEvent ) => {
		const state = getEditorStore().getState();
		if ( ! state.hasUnsavedChanges() ) {
			return;
		}
		event.preventDefault();
		const win = window.open( 'about:blank', '_blank' );
		await state.saveNow();
		if ( win ) {
			win.opener = null;
			win.location.href = config.draftUrl;
		}
	};

	return (
		<header className="zz-topbar">
			<div className="zz-topbar__group zz-topbar__doc">
				<Tooltip text={ exitLabel }>
					<a
						className="zz-topbar__exit"
						href={ config.exitUrl }
						aria-label={ exitLabel }
						onClick={ exit }
					>
						<Icon name="log-out" size={ 20 } />
					</a>
				</Tooltip>
				<span className="zz-topbar__sep" aria-hidden="true" />
				<div className="zz-topbar__heading">
					<span className="zz-topbar__title">
						{ template && (
							<span className="zz-topbar__badge">
								{ template.typeLabel }
							</span>
						) }
						{ config.block && (
							<Tooltip
								wrap
								contents
								text={ __(
									'Published changes apply to all pages that use the block.',
									'blubiq'
								) }
							>
								<span className="zz-topbar__badge">
									{ sprintf(
										/* translators: %d: Number of pages that use the block. */
										_n(
											'Global block · %d page',
											'Global block · %d pages',
											config.block.usage,
											'blubiq'
										),
										config.block.usage
									) }
								</span>
							</Tooltip>
						) }
						<PageSwitcher
							title={ postTitle }
							switcher={ config.switcher }
						/>
						<PartJump config={ config } />
					</span>
					<div className="zz-topbar__meta">
						<SaveStatus />
						{   }
						{   }
						<ProSlot name="ab.switch" fallback={ <AbLock /> } />
					</div>
				</div>
			</div>
			<div className="zz-topbar__group">
				<StructureToggle />
				{ config.stats && <StatsToggle /> }
				<PageSettings />
				{   }
				{ email && (
					<ProSlot
						name="email.review"
						fallback={ <EmailReviewLock /> }
					/>
				) }
				{ design && ! email && <SiteSettingsToggle /> }
			</div>
			{   }
			<SeoToolbar />
			<div className="zz-topbar__center">
				<DeviceSwitcher />
				<ViewportSizes />
				{   }
				{ ! email && <ViewAsControl /> }
			</div>
			<PresenceBadges />
			<div className="zz-topbar__actions">
				{ template?.popup && (
					<button
						className="zz-button"
						onClick={ () => setPopupOpen( true ) }
					>
						{ __( 'Opening and appearance', 'blubiq' ) }
					</button>
				) }
				{   }
				{ template &&
					template.type !== 'maintenance' &&
					template.type !== PAGE_TEMPLATE && (
						<button
							className="zz-button"
							onClick={ () => setConditionsOpen( true ) }
						>
							{ __( 'Conditions', 'blubiq' ) }
						</button>
					) }
				<div
					className={ `zz-publish${
						hasChanges && ! saving ? '' : ' is-idle'
					}` }
				>
					<Tooltip text={ __( 'Preview', 'blubiq' ) }>
						<a
							className="zz-publish__preview"
							href={ config.draftUrl }
							target="_blank"
							rel="noreferrer"
							aria-label={ __( 'Preview', 'blubiq' ) }
							onClick={ ( event ) => void preview( event ) }
						>
							<Icon name="eye" size={ 18 } />
						</a>
					</Tooltip>
					<span className="zz-publish__sep" aria-hidden="true" />
					<button
						className="zz-publish__main"
						disabled={ ! hasChanges || saving }
						aria-busy={ saving }
						onClick={ () => void publish() }
					>
						{ slow && (
							<span
								className="zz-publish__spinner"
								aria-hidden="true"
							/>
						) }
						{ hasChanges
							? __( 'Publish', 'blubiq' )
							: _x(
									'Published',
									'masculine, template',
									'blubiq'
								) }
					</button>
					<span className="zz-publish__sep" aria-hidden="true" />
					<PublishMenu
						busy={ slow }
						canSaveTemplate={ canSaveTemplate }
					/>
				</div>
				<MoreMenu />
			</div>
			{ template && conditionsOpen && (
				<ConditionsModal
					template={ template }
					onClose={ () => setConditionsOpen( false ) }
					onSaved={ ( conditions, summary ) => {
						setTemplate( { ...template, conditions } );
						setConditionsOpen( false );
						showNotice( summary );
					} }
				/>
			) }
			{ template?.popup && popupOpen && (
				<PopupSettingsModal
					id={ template.id }
					settings={ template.popup }
					onClose={ () => setPopupOpen( false ) }
					onSaved={ ( popup ) => {
						setTemplate( { ...template, popup } );
						setPopupOpen( false );
						showNotice( popupSummary( popup ) );
						
						refreshCanvas();
					} }
				/>
			) }
		</header>
	);
}
