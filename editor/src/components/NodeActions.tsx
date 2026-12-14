







import { useEffect, useState } from 'react';
import { MenuGroup, MenuItem, NavigableMenu } from '../ui/Menu';
import { __, sprintf } from '../i18n';
import {
	canEditStructure,
	canSaveAsBlock,
	saveBlockReason,
	canStyle,
	canUseAsSitePart,
	copyNodeStyle,
	copySelected,
	deleteNode,
	duplicateNode,
	duplicatePage,
	pasteClipboard,
	pasteNodeStyle,
	resetNodeStyle,
	selectParent,
	showInStructure,
} from '../document/actions';
import { readClipboard } from '../document/clipboard';
import {
	CLIPBOARD_EVENT,
	hasStyle,
	readStyle,
} from '../document/styleClipboard';
import { locate } from '../document/tree';
import { can } from '../permissions';
import { getEditorStore, useEditorStore } from '../store';
import { hasMethod } from '../api/current';
import {
	emailLocked,
	codeLocked,
	editorConfig,
	getConfig,
	hasFeature,
	proText,
} from '../config';
import { openAskAi } from '../ui/AskAi';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { isEmailMode } from '../email/mode';
import { keys, NODE_KEYS } from '../ui/shortcuts';
import { applyProFilter } from '../proSlots';
import { getNotesStore, notesOf, useNotesStore } from '../notes/store';
import { canSaveToAgency } from '../library/cloudLibrary';

export interface NodeAction {
	key: string;
	icon: string;
	label: string;
	 
	shortcut?: string;
	 
	info?: string;
	disabled?: boolean;
	danger?: boolean;
	onClick: () => void;
}

 
export type MenuPlace = 'toolbar' | 'context' | 'card';







function saveBlockInfo( blockable: boolean, id: string ): string | undefined {
	
	if ( emailLocked() ) {
		return __(
			'In emails, global blocks are part of the full editor, from bqPro up.',
			'blubiq'
		);
	}
	return blockable ? undefined : saveBlockReason( id );
}

 
export function useClipboard(): { node: boolean; style: boolean } {
	const read = () => ( { node: !! readClipboard(), style: !! readStyle() } );
	const [ state, setState ] = useState( read );
	useEffect( () => {
		const sync = () => setState( read() );
		window.addEventListener( CLIPBOARD_EVENT, sync );
		window.addEventListener( 'storage', sync );
		return () => {
			window.removeEventListener( CLIPBOARD_EVENT, sync );
			window.removeEventListener( 'storage', sync );
		};
	}, [] );
	return state;
}







export function useNodeActions( id: string, place: MenuPlace ): NodeAction[][] {
	const document = useEditorStore( ( s ) => s.document );
	const level = useEditorStore( ( s ) => s.level );
	const api = useEditorStore( ( s ) => s.api );
	const postId = useEditorStore( ( s ) => s.postId );
	const libraryStatus = useEditorStore( ( s ) => s.libraryStatus );
	const notes = useNotesStore( ( s ) => s.notes );
	const clipboard = useClipboard();
	const found = locate( document, id );
	if ( ! found ) {
		return [];
	}
	const { node } = found;
	const isRoot = ! found.parent;
	const structure = canEditStructure( id );
	const state = getEditorStore().getState;
	const styleable = canStyle();
	const open = notesOf( notes, node.id, document?.root.id ).filter(
		( note ) => ! note.done
	).length;

	const select: NodeAction[] = [
		...( isRoot
			? []
			: [
					{
						key: 'parent',
						icon: 'arrow-up',
						label: __( 'Select the container', 'blubiq' ),
						shortcut: NODE_KEYS.parent,
						onClick: () => selectParent( id ),
					},
				] ),
		{
			key: 'structure',
			icon: 'structure',
			label: __( 'Show in structure', 'blubiq' ),
			shortcut: NODE_KEYS.structure,
			onClick: () => showInStructure( id ),
		},
	];

	const clip: NodeAction[] = [
		...( isRoot
			? []
			: [
					{
						key: 'copy',
						icon: 'clipboard-copy',
						label: __( 'Copy', 'blubiq' ),
						shortcut: NODE_KEYS.copy,
						onClick: () => {
							state().select( id );
							copySelected();
						},
					},
					...( structure
						? [
								{
									key: 'cut',
									icon: 'scissors',
									label: __( 'Cut', 'blubiq' ),
									shortcut: NODE_KEYS.cut,
									onClick: () => {
										state().select( id );
										copySelected( true );
									},
								},
							]
						: [] ),
				] ),
		...( can( 'sections', level )
			? [
					{
						key: 'paste',
						icon: 'clipboard-paste',
						label: __( 'Paste', 'blubiq' ),
						shortcut: NODE_KEYS.paste,
						disabled: ! clipboard.node,
						info: clipboard.node
							? undefined
							: __( 'Copy an element first', 'blubiq' ),
						onClick: () => {
							state().select( id );
							void pasteClipboard();
						},
					},
				]
			: [] ),
		
		...( structure && ! isRoot && place !== 'toolbar'
			? [
					{
						key: 'duplicate',
						icon: 'copy',
						label: __( 'Duplicate', 'blubiq' ),
						shortcut: NODE_KEYS.duplicate,
						onClick: () => void duplicateNode( id ),
					},
				]
			: [] ),
		...( isRoot &&
		place === 'card' &&
		editorConfig()?.duplicable &&
		hasMethod( api, 'duplicate' )
			? [
					{
						key: 'duplicate-page',
						icon: 'copy',
						label: __( 'Duplicate the page', 'blubiq' ),
						info: __(
							'Creates a draft copy and opens it',
							'blubiq'
						),
						onClick: () => void duplicatePage(),
					},
				]
			: [] ),
	];

	const style: NodeAction[] = styleable
		? [
				{
					key: 'copy-style',
					icon: 'copy-style',
					label: __( 'Copy style', 'blubiq' ),
					shortcut: NODE_KEYS.copyStyle,
					onClick: () => copyNodeStyle( id ),
				},
				{
					key: 'paste-style',
					icon: 'paste-style',
					label: __( 'Paste style', 'blubiq' ),
					shortcut: NODE_KEYS.pasteStyle,
					disabled: ! clipboard.style,
					info: clipboard.style
						? undefined
						: __( 'Copy an element’s style first', 'blubiq' ),
					onClick: () => pasteNodeStyle( id ),
				},
				{
					key: 'reset-style',
					icon: 'reset-style',
					label: __( 'Reset style', 'blubiq' ),
					shortcut: NODE_KEYS.resetStyle,
					disabled: ! hasStyle( node ),
					info: hasStyle( node )
						? undefined
						: __( 'It already has the starting style', 'blubiq' ),
					onClick: () => resetNodeStyle( id ),
				},
			]
		: [];

	const blockable = canSaveAsBlock( id );
	const more: NodeAction[] = [
		{
			key: 'notes',
			icon: 'note',
			label: open
				? sprintf(
						/* translators: %d: Notes to read. */
						__( 'Notes (%d to read)', 'blubiq' ),
						open
					)
				: __( 'Notes', 'blubiq' ),
			shortcut: NODE_KEYS.notes,
			onClick: () => getNotesStore().getState().open( id ),
		},
		...( can( 'sections', level ) && ! editorConfig()?.block && ! isRoot
			? [
					{
						key: 'save-block',
						icon: 'globe',
						label: __( 'Save as global block', 'blubiq' ),
						shortcut: NODE_KEYS.saveBlock,
						
						disabled: ! blockable || emailLocked(),
						info: saveBlockInfo( blockable, id ),
						onClick: () => state().setSaveBlockFor( id ),
					},
				]
			: [] ),
		
		...( ! isRoot &&
		node.type === 'section' &&
		! isEmailMode() &&
		canSaveToAgency( libraryStatus, !! editorConfig()?.canTheme )
			? [
					{
						key: 'save-agency',
						icon: 'users',
						label: __( 'Save to the agency library', 'blubiq' ),
						onClick: () => state().setSharedSaveFor( id ),
					},
				]
			: [] ),
		...( canUseAsSitePart( id )
			? [
					{
						key: 'header',
						icon: 'layout-template',
						label: __( 'Use as the site header…', 'blubiq' ),
						onClick: () =>
							state().setSitePartFor( { id, area: 'header' } ),
					},
					{
						key: 'footer',
						icon: 'layout-template',
						label: __( 'Use as the site footer…', 'blubiq' ),
						onClick: () =>
							state().setSitePartFor( { id, area: 'footer' } ),
					},
				]
			: [] ),
		...( node.type === 'component' &&
		node.component &&
		can( 'code', level ) &&
		hasMethod( api, 'saveComponent' ) &&
		! codeLocked()
			? [
					{
						key: 'code',
						icon: 'code',
						label: __( 'Edit the code', 'blubiq' ),
						onClick: () =>
							state().openComponentEditor( {
								component: node.component as string,
								nodeId: node.id,
							} ),
					},
				]
			: [] ),
		...( place === 'card' && structure && ! isRoot
			? [
					{
						key: 'add',
						icon: 'plus',
						label: __( 'Add a widget next to this one', 'blubiq' ),
						onClick: () => state().openLeftTab( 'widgets' ),
					},
				]
			: [] ),
	];

	
	const askAi =
		( isRoot || node.type === 'section' ) &&
		can( 'texts', level ) &&
		hasFeature( 'ai' );
	const ask = ( name: string, section?: string ) =>
		openAskAi( { name, args: { post: postId, section } }, getConfig().ai );
	const ai: NodeAction[] = askAi
		? [
				{
					key: 'ai-rewrite',
					icon: 'sparkles',
					label: __( 'Rewrite with AI', 'blubiq' ),
					onClick: () =>
						ask( 'rewrite-section', isRoot ? undefined : id ),
				},
				...( isRoot && can( 'seo', level ) && ! isEmailMode()
					? [
							{
								key: 'ai-seo',
								icon: 'search',
								label: __( 'Check SEO with AI', 'blubiq' ),
								onClick: () => ask( 'seo-check' ),
							},
						]
					: [] ),
			]
		: [];

	
	
	
	const ab = isRoot ? getConfig().ab : undefined;
	const tests: NodeAction[] = ab
		? applyProFilter< NodeAction[] >(
				'ab.nodeActions',
				! ab.test && ab.testable
					? [
							{
								key: 'ab-try',
								icon: 'lock',
								label: __( 'Try a variant', 'blubiq' ),
								info: proText( 'ab_tests' ),
								onClick: () =>
									window.open(
										getConfig().upgradeUrl,
										'_blank',
										'noopener'
									),
							},
						]
					: [],
				{ postId, askAi: !! askAi }
			)
		: [];

	const remove: NodeAction[] =
		structure && ! isRoot && place !== 'toolbar'
			? [
					{
						key: 'delete',
						icon: 'trash',
						label: __( 'Delete', 'blubiq' ),
						shortcut: 'delete',
						danger: true,
						onClick: () => deleteNode( id ),
					},
				]
			: [];

	return [ select, clip, style, more, ai, tests, remove ].filter(
		( group ) => group.length > 0
	);
}









export function NodeActionsList( {
	groups,
	label,
	onDone,
}: {
	groups: NodeAction[][];
	label: string;
	onDone: () => void;
} ) {
	return (
		<NavigableMenu
			role="menu"
			aria-label={ label }
			className="zz-node-actions"
		>
			{ groups.map( ( group ) => (
				<MenuGroup key={ group[ 0 ].key }>
					{ group.map( ( action ) => {
						const item = (
							<MenuItem
								key={ action.key }
								icon={
									<Icon name={ action.icon } size={ 16 } />
								}
								iconPosition="left"
								isDestructive={ action.danger }
								disabled={ action.disabled }
								
								accessibleWhenDisabled={ !! action.disabled }
								
								aria-label={
									action.info
										? `${ action.label } (${ action.info })`
										: undefined
								}
								shortcut={
									action.shortcut
										? keys( action.shortcut )
										: undefined
								}
								onClick={ () => {
									onDone();
									action.onClick();
								} }
							>
								{ action.label }
							</MenuItem>
						);
						
						return action.disabled && action.info ? (
							<Tooltip
								key={ action.key }
								text={ action.info }
								side="right"
								wrap
							>
								{ item }
							</Tooltip>
						) : (
							item
						);
					} ) }
				</MenuGroup>
			) ) }
		</NavigableMenu>
	);
}
