





import { useEffect, useId, useState } from 'react';
import { __, sprintf } from '../i18n';
import { ToggleControl } from '../ui/Switch';
import {
	deleteLevel,
	resetLevel,
	saveLevel,
	type AccessLevel,
	type AccessState,
	type LevelChanges,
} from './api';
import { ConfirmDialog } from './Dialog';
import { errorText, sameSet, toggleAbility } from './draft';
import { EditorFooter, Facts, Notice, type Status } from './parts';

export function LevelEditor( {
	level,
	state,
	status,
	setStatus,
	onSaved,
	onDirty,
}: {
	level: AccessLevel;
	state: AccessState;
	status: Status | null;
	setStatus: ( status: Status | null ) => void;
	onSaved: ( next: AccessState ) => void;
	onDirty: ( dirty: boolean ) => void;
} ) {
	const nameId = useId();
	const [ label, setLabel ] = useState( level.label );
	const [ abilities, setAbilities ] = useState< string[] >( level.abilities );
	const [ busy, setBusy ] = useState( false );
	const [ confirm, setConfirm ] = useState< 'delete' | 'reset' | null >(
		null
	);

	const dirty =
		label.trim() !== level.label || ! sameSet( abilities, level.abilities );

	useEffect( () => onDirty( dirty ), [ dirty, onDirty ] );

	const roleNames = level.roles.map(
		( key ) => state.roles.find( ( role ) => role.key === key )?.name ?? key
	);
	const fromLabel = level.from
		? ( state.levels.find( ( item ) => item.key === level.from )?.label ??
			level.from )
		: '';

	const save = async () => {
		const changes: LevelChanges = {};
		if ( label.trim() !== level.label ) {
			changes.label = label.trim();
		}
		if ( ! sameSet( abilities, level.abilities ) ) {
			changes.abilities = abilities;
		}
		setBusy( true );
		setStatus( null );
		try {
			onSaved( await saveLevel( level.key, changes ) );
		} catch ( error ) {
			setStatus( { text: errorText( error ), tone: 'error' } );
		} finally {
			setBusy( false );
		}
	};

	




	const confirmed = async ( action: () => Promise< AccessState > ) => {
		try {
			const next = await action();
			setConfirm( null );
			onSaved( next );
		} catch ( error ) {
			setConfirm( null );
			setStatus( { text: errorText( error ), tone: 'error' } );
		}
	};

	const usedBy = roleNames.length
		? sprintf(
				/* translators: %s: List of roles. */
				__( 'Roles: %s', 'blubiq' ),
				roleNames.join( ', ' )
			)
		: __( 'No role uses it', 'blubiq' );

	return (
		<>
			<div className="zz-access-editor">
				<div className="zz-access-editor__head">
					<div className="zz-access-field">
						<label htmlFor={ nameId }>
							{ __( 'Level name', 'blubiq' ) }
						</label>
						<input
							id={ nameId }
							type="text"
							value={ label }
							maxLength={ 60 }
							onChange={ ( event ) => {
								setStatus( null );
								setLabel( event.target.value );
							} }
						/>
						{ level.base &&
							level.defaultLabel &&
							level.defaultLabel !== level.label && (
								<p className="zz-access-hint">
									{ sprintf(
										/* translators: %s: Level slug. */
										__( 'Default name: %s.', 'blubiq' ),
										level.defaultLabel
									) }
								</p>
							) }
					</div>
					<Facts
						items={ [
							level.base
								? __( 'Built-in level', 'blubiq' )
								: sprintf(
										/* translators: %s: Base level it started from. */
										__(
											'Custom, started from %s',
											'blubiq'
										),
										fromLabel
									),
							level.base && level.changed
								? __( 'Changed from the default', 'blubiq' )
								: '',
							usedBy,
						] }
					/>
				</div>
				{ level.key === 'design' && (
					<Notice tone="info">
						{ __(
							'Administrators always have all abilities, even if you change Design: here you decide what someone with this level can do without being an administrator.',
							'blubiq'
						) }
					</Notice>
				) }
				{ abilities.length === 0 && (
					<Notice tone="warn">
						{ __(
							'Without abilities, someone with this level opens the editor but can’t change anything.',
							'blubiq'
						) }
					</Notice>
				) }
				{ abilities.length > 0 && ! abilities.includes( 'texts' ) && (
					<Notice tone="warn">
						{ __(
							'Without “Text, images and links”, someone with this level can’t change page content.',
							'blubiq'
						) }
					</Notice>
				) }
				<p className="zz-access-lead">
					{ __(
						'What someone with this level can change in builder pages, with the editor or with AI via MCP. The server applies it to every change.',
						'blubiq'
					) }
				</p>
				<p className="zz-access-hint">
					{ __(
						'The level applies to all widgets. To choose, widget by widget, who sees and uses them in the editor (roles or individual people), go to',
						'blubiq'
					) }{ ' ' }
					<a href="?page=blubiq-settings&tab=elements">
						{ __( 'Element Manager › Authorization', 'blubiq' ) }
					</a>
					.
				</p>
				<div className="zz-access-grid is-single">
					{ state.abilities.map( ( ability ) => (
						<ToggleControl
							key={ ability.key }
							className="zz-access-switch"
							label={ ability.label }
							help={ ability.help }
							checked={ abilities.includes( ability.key ) }
							disabled={ busy }
							onChange={ ( on ) => {
								setStatus( null );
								setAbilities( ( list ) =>
									toggleAbility( list, ability.key, on )
								);
							} }
						/>
					) ) }
				</div>
			</div>
			<EditorFooter
				status={ status }
				dirty={ dirty }
				busy={ busy }
				readOnly={ false }
				saveLabel={ __( 'Save the level', 'blubiq' ) }
				onSave={ save }
				onDiscard={ () => {
					setLabel( level.label );
					setAbilities( level.abilities );
					setStatus( null );
				} }
				danger={
					level.base
						? undefined
						: {
								label: __( 'Delete the level', 'blubiq' ),
								onClick: () => setConfirm( 'delete' ),
							}
				}
				extra={
					level.base && level.changed
						? {
								label: __( 'Restore defaults', 'blubiq' ),
								onClick: () => setConfirm( 'reset' ),
							}
						: undefined
				}
			/>
			{ confirm === 'delete' && (
				<ConfirmDialog
					danger
					title={ sprintf(
						/* translators: %s: Level name. */
						__( 'Delete the level “%s”?', 'blubiq' ),
						level.label
					) }
					confirmLabel={ __( 'Delete the level', 'blubiq' ) }
					onClose={ () => setConfirm( null ) }
					onConfirm={ () =>
						confirmed( () => deleteLevel( level.key ) )
					}
				>
					<p>
						{ roleNames.length
							? sprintf(
									/* translators: %s: List of roles. */
									__(
										'Used by: %s. They go back to their default level.',
										'blubiq'
									),
									roleNames.join( ', ' )
								)
							: __( 'No role uses it.', 'blubiq' ) }
					</p>
				</ConfirmDialog>
			) }
			{ confirm === 'reset' && (
				<ConfirmDialog
					title={ sprintf(
						/* translators: %s: Level name. */
						__( 'Restore “%s”?', 'blubiq' ),
						level.label
					) }
					confirmLabel={ __( 'Restore defaults', 'blubiq' ) }
					onClose={ () => setConfirm( null ) }
					onConfirm={ () =>
						confirmed( () => resetLevel( level.key ) )
					}
				>
					<p>
						{ sprintf(
							/* translators: %s: Level slug. */
							__(
								'It goes back to the name “%s” and the default abilities, right away for all roles that have it.',
								'blubiq'
							),
							level.defaultLabel ?? level.label
						) }
					</p>
				</ConfirmDialog>
			) }
		</>
	);
}
