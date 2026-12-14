






import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { __, sprintf } from '../i18n';
import { typeLabel } from '../canvas/nodes';
import { describeNode, locate } from '../document/tree';
import { useEditorStore } from '../store';
import { zzConfirmWith } from '../ui/confirm';
import { Icon } from '../ui/Icon';
import { highlightMentions } from '../ui/mentions';
import { RichText } from '../ui/RichText';
import { keys, NODE_KEYS } from '../ui/shortcuts';
import { Tooltip } from '../ui/Tooltip';
import { notesOf, type Note, useNotesStore } from './store';
import './notes.css';
import { uiLocale } from '../ui/locale';

 
const when = ( seconds: number ): string =>
	new Date( seconds * 1000 ).toLocaleString( uiLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short',
	} );







export async function confirmDelete(
	count: number,
	images: boolean
): Promise< { confirmed: boolean; images: boolean } > {
	const { confirmed, checked } = await zzConfirmWith( {
		title:
			count === 1
				? __( 'Delete the note?', 'blubiq' )
				: sprintf(
						/* translators: %d: Number of notes. */
						__( 'Delete all %d notes on the page?', 'blubiq' ),
						count
					),
		text: images
			? __(
					'This can’t be undone. With the option on, the images inserted in the notes are deleted too, from the media library: only those also used elsewhere on the site stay.',
					'blubiq'
				)
			: __( 'This can’t be undone.', 'blubiq' ),
		tone: 'danger',
		confirmLabel: __( 'Delete', 'blubiq' ),
		check: images
			? {
					label: __( 'Also delete the notes’ images', 'blubiq' ),
					checked: true,
				}
			: undefined,
	} );
	return { confirmed, images: images && checked };
}







function NoteItem( { note }: { note: Note } ) {
	const users = useNotesStore( ( s ) => s.users );
	const me = useNotesStore( ( s ) => s.me );
	const setDone = useNotesStore( ( s ) => s.setDone );
	const edit = useNotesStore( ( s ) => s.edit );
	const remove = useNotesStore( ( s ) => s.remove );
	const [ draft, setDraft ] = useState< string | null >( null );
	const mine = note.mentions.includes( me );
	const doneLabel = note.done
		? __( 'Mark as unread', 'blubiq' )
		: __( 'Mark as read', 'blubiq' );
	const tool = (
		icon: string,
		label: string,
		onClick: () => void,
		danger = false,
		pressed?: boolean
	) => (
		<Tooltip text={ label }>
			<button
				type="button"
				className={ `zz-note__tool${ danger ? ' is-danger' : '' }` }
				aria-label={ label }
				aria-pressed={ pressed }
				onClick={ onClick }
			>
				<Icon name={ icon } size={ 16 } />
			</button>
		</Tooltip>
	);
	return (
		<li
			className={ `zz-note${ note.done ? ' is-done' : '' }${
				mine ? ' is-mine' : ''
			}` }
		>
			<div className="zz-note__head">
				{ note.authorAvatar && (
					<img
						src={ note.authorAvatar }
						alt=""
						width={ 24 }
						height={ 24 }
					/>
				) }
				<span className="zz-note__author">{ note.authorName }</span>
				<span className="zz-note__date">{ when( note.created ) }</span>
				{ mine && ! note.done && (
					<span className="zz-note__badge">
						{ __( 'For you', 'blubiq' ) }
					</span>
				) }
				<span className="zz-note__tools">
					{   }
					{ tool(
						'check-check',
						doneLabel,
						() => void setDone( note.id, ! note.done ),
						false,
						note.done
					) }
					{ draft === null &&
						tool( 'pencil', __( 'Edit the note', 'blubiq' ), () =>
							setDraft( note.html )
						) }
					{ tool(
						'trash',
						__( 'Delete the note', 'blubiq' ),
						async () => {
							const answer = await confirmDelete(
								1,
								note.html.includes( '<img' )
							);
							if ( answer.confirmed ) {
								void remove( note.id, answer.images );
							}
						},
						true
					) }
				</span>
			</div>
			{ draft === null ? (
				<div
					className="zz-note__body"
					
					dangerouslySetInnerHTML={ {
						__html: highlightMentions( note.html, users ),
					} }
				/>
			) : (
				<>
					<RichText
						label={ __( 'Note text', 'blubiq' ) }
						value={ draft }
						onChange={ setDraft }
						mentions={ users }
					/>
					<div className="zz-note__edit-actions">
						<Button
							variant="tertiary"
							onClick={ () => setDraft( null ) }
						>
							{ __( 'Cancel', 'blubiq' ) }
						</Button>
						<Button
							variant="primary"
							onClick={ async () => {
								if ( await edit( note.id, draft ) ) {
									setDraft( null );
								}
							} }
						>
							{ __( 'Save', 'blubiq' ) }
						</Button>
					</div>
				</>
			) }
		</li>
	);
}

 
export function NotesModal() {
	const openFor = useNotesStore( ( s ) => s.openFor );
	const open = useNotesStore( ( s ) => s.open );
	const notes = useNotesStore( ( s ) => s.notes );
	const users = useNotesStore( ( s ) => s.users );
	const busy = useNotesStore( ( s ) => s.busy );
	const add = useNotesStore( ( s ) => s.add );
	const document = useEditorStore( ( s ) => s.document );
	const [ draft, setDraft ] = useState( '' );
	
	const [ round, setRound ] = useState( 0 );
	if ( openFor === null ) {
		return null;
	}
	const found = locate( document, openFor );
	const name = found?.parent
		? describeNode( found.node, typeLabel )
		: __( 'Page', 'blubiq' );
	const list = notesOf( notes, openFor, document?.root.id );
	return (
		<Modal
			title={ sprintf(
				/* translators: %s: Page element. */
				__( 'Notes · %s', 'blubiq' ),
				name
			) }
			onRequestClose={ () => open( null ) }
			className="zz-notes-modal"
			size="medium"
		>
			<div className="zz-notes__body">
				<p className="zz-notes__intro">
					<Icon name="info" size={ 16 } />
					<span>
						{ sprintf(
							/* translators: %s: Keyboard shortcut for notes. */
							__(
								'Only people who can edit the page see them, never visitors. Tag someone with @: in the Pages list they will see the note meant for them. All the page’s notes are managed from the three-dot menu (More options) at the top right of the builder: show or hide them, mark them all as read, delete them. Shortcut: %s.',
								'blubiq'
							),
							keys( NODE_KEYS.notes )
						) }
					</span>
				</p>
				{ list.length ? (
					<ul className="zz-notes__list">
						{ list.map( ( note ) => (
							<NoteItem key={ note.id } note={ note } />
						) ) }
					</ul>
				) : (
					<p className="zz-notes__empty">
						{ __( 'No notes on this element yet.', 'blubiq' ) }
					</p>
				) }
				<RichText
					key={ round }
					label={ __( 'New note', 'blubiq' ) }
					placeholder={ __(
						'Write a note; @ to tag someone',
						'blubiq'
					) }
					value={ draft }
					onChange={ setDraft }
					mentions={ users }
				/>
				<div className="zz-notes__add-actions">
					<Button
						variant="primary"
						isBusy={ busy }
						accessibleWhenDisabled
						disabled={
							busy ||
							( ! draft.replace( /<[^>]+>/g, '' ).trim() &&
								! draft.includes( '<img' ) )
						}
						onClick={ async () => {
							if ( await add( openFor, draft ) ) {
								setDraft( '' );
								setRound( round + 1 );
							}
						} }
					>
						<Icon name="plus" size={ 16 } />
						{ __( 'Add the note', 'blubiq' ) }
					</Button>
				</div>
			</div>
		</Modal>
	);
}
