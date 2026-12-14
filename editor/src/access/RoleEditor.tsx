





import { useEffect, useId, useMemo, useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { SearchField } from '../ui/controls';
import { ToggleControl } from '../ui/Switch';
import {
	deleteRole,
	saveRole,
	type AccessRole,
	type AccessState,
	type RoleChanges,
} from './api';
import { ConfirmDialog } from './Dialog';
import { capChanges, errorText, sameSet } from './draft';
import { EditorFooter, Facts, Notice, type Status } from './parts';

export function RoleEditor( {
	role,
	state,
	levelLabel,
	status,
	setStatus,
	onSaved,
	onDirty,
}: {
	role: AccessRole;
	state: AccessState;
	 
	levelLabel: string;
	status: Status | null;
	setStatus: ( status: Status | null ) => void;
	onSaved: ( next: AccessState ) => void;
	onDirty: ( dirty: boolean ) => void;
} ) {
	const nameId = useId();
	const [ name, setName ] = useState( role.name );
	const [ caps, setCaps ] = useState< string[] >( role.capabilities );
	const [ search, setSearch ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ confirm, setConfirm ] = useState< 'delete' | null >( null );

	const readOnly = ! state.canRoles || ! state.rolesWritable;
	const dirty =
		name.trim() !== role.name || ! sameSet( caps, role.capabilities );

	useEffect( () => onDirty( dirty ), [ dirty, onDirty ] );

	const groups = useMemo( () => {
		const query = search.trim().toLowerCase();
		return state.groups
			.map( ( group ) => ( {
				...group,
				caps: group.caps.filter(
					( item ) =>
						! query ||
						item.label.toLowerCase().includes( query ) ||
						item.cap.toLowerCase().includes( query )
				),
			} ) )
			.filter( ( group ) => group.caps.length > 0 );
	}, [ state.groups, search ] );

	const run = async ( changes: RoleChanges ) => {
		setBusy( true );
		setStatus( null );
		try {
			onSaved( await saveRole( role.key, changes ) );
		} catch ( error ) {
			setStatus( { text: errorText( error ), tone: 'error' } );
		} finally {
			setBusy( false );
		}
	};

	const save = () => {
		const changes: RoleChanges = {};
		if ( name.trim() !== role.name ) {
			changes.name = name.trim();
		}
		const capabilities = capChanges( role.capabilities, caps );
		if ( Object.keys( capabilities ).length ) {
			changes.capabilities = capabilities;
		}
		return run( changes );
	};

	const toggle = ( cap: string, on: boolean ) => {
		setStatus( null );
		setCaps( ( list ) =>
			on
				? [ ...list.filter( ( item ) => item !== cap ), cap ]
				: list.filter( ( item ) => item !== cap )
		);
	};

	const moved = role.users
		? sprintf(
				/* translators: 1: Number of users, 2: Role that receives them. */
				_n(
					'%1$d user moves to the role “%2$s”.',
					'%1$d users move to the role “%2$s”.',
					role.users,
					'blubiq'
				),
				role.users,
				state.defaultRole.name
			)
		: __( 'No user has this role.', 'blubiq' );

	return (
		<>
			<div className="zz-access-editor">
				<div className="zz-access-editor__head">
					<div className="zz-access-field">
						<label htmlFor={ nameId }>
							{ __( 'Role name', 'blubiq' ) }
						</label>
						<input
							id={ nameId }
							type="text"
							value={ name }
							maxLength={ 60 }
							disabled={ readOnly }
							onChange={ ( event ) => {
								setStatus( null );
								setName( event.target.value );
							} }
						/>
						{ role.originalName && (
							<p className="zz-access-hint">
								{ sprintf(
									/* translators: %s: Role slug. */
									__( 'Default name: %s.', 'blubiq' ),
									role.originalName
								) }{ ' ' }
								<button
									type="button"
									className="button-link"
									disabled={ readOnly || busy || dirty }
									onClick={ () => run( { resetName: true } ) }
								>
									{ __( 'Restore the name', 'blubiq' ) }
								</button>
							</p>
						) }
					</div>
					<Facts
						items={ [
							<>
								{ __( 'Key:', 'blubiq' ) }{ ' ' }
								<code>{ role.key }</code>
							</>,
							sprintf(
								/* translators: %d: Number of users. */
								_n(
									'%d user',
									'%d users',
									role.users,
									'blubiq'
								),
								role.users
							),
							role.levelChosen
								? sprintf(
										/* translators: %s: Editing level. */
										__( 'Editing level: %s', 'blubiq' ),
										levelLabel
									)
								: sprintf(
										/* translators: %s: Editing level. */
										__(
											'Editing level: %s (default)',
											'blubiq'
										),
										levelLabel
									),
							role.custom
								? __( 'Created with blubiq', 'blubiq' )
								: __( 'Built-in role', 'blubiq' ),
							role.mine ? __( 'It’s your role', 'blubiq' ) : '',
						] }
					/>
				</div>
				{ ! state.canRoles && (
					<Notice tone="warn">
						{ __(
							'To change roles you also need permission to change users’ roles (promote_users).',
							'blubiq'
						) }
					</Notice>
				) }
				{ state.canRoles && ! state.rolesWritable && (
					<Notice tone="warn">
						{ __(
							'This site’s roles are written in code ($wp_user_roles): from here you can only view them.',
							'blubiq'
						) }
					</Notice>
				) }
				{ role.key === 'administrator' && (
					<Notice tone="info">
						{ __(
							'The administrator can’t lose the permissions needed to manage the site: access to the dashboard, settings, users and plugins. In the builder they always have all abilities.',
							'blubiq'
						) }
					</Notice>
				) }
				<p className="zz-access-lead">
					{ __(
						'WordPress permissions: they decide what the role can do on the site. What it can change in builder pages is decided by the editing level.',
						'blubiq'
					) }
				</p>
				<div className="zz-access-search">
					<SearchField
						label={ __( 'Search for a permission', 'blubiq' ) }
						placeholder={ __(
							'Search for a permission',
							'blubiq'
						) }
						value={ search }
						onChange={ setSearch }
					/>
				</div>
				{ groups.length === 0 && (
					<p className="zz-access-empty">
						{ __( 'No permissions found.', 'blubiq' ) }
					</p>
				) }
				{ groups.map( ( group ) => {
					const on = group.caps.filter( ( item ) =>
						caps.includes( item.cap )
					).length;
					return (
						<section key={ group.key } className="zz-access-group">
							<h3 className="zz-access-group__title">
								{ group.label }
								<span className="zz-access-count">
									{ on }/{ group.caps.length }
								</span>
							</h3>
							<div className="zz-access-grid">
								{ group.caps.map( ( item ) => {
									const checked = caps.includes( item.cap );
									const locked =
										checked &&
										role.locked.includes( item.cap );
									const notMine =
										! checked &&
										! state.grantable.includes(
											item.cap
										) &&
										! role.capabilities.includes(
											item.cap
										);
									let help: React.ReactNode =
										item.label !== item.cap ? (
											<code>{ item.cap }</code>
										) : undefined;
									if ( locked ) {
										help = __(
											'The administrator needs it: it can’t be removed.',
											'blubiq'
										);
									} else if ( notMine ) {
										help = __(
											'You can’t grant it: you don’t have it either.',
											'blubiq'
										);
									}
									return (
										<ToggleControl
											key={ item.cap }
											className="zz-access-switch"
											label={ item.label }
											help={ help }
											checked={ checked }
											disabled={
												readOnly ||
												busy ||
												locked ||
												notMine
											}
											onChange={ ( value ) =>
												toggle( item.cap, value )
											}
										/>
									);
								} ) }
							</div>
						</section>
					);
				} ) }
			</div>
			<EditorFooter
				status={ status }
				dirty={ dirty }
				busy={ busy }
				readOnly={ readOnly }
				saveLabel={ __( 'Save the role', 'blubiq' ) }
				onSave={ save }
				onDiscard={ () => {
					setName( role.name );
					setCaps( role.capabilities );
					setStatus( null );
				} }
				danger={
					role.custom && ! readOnly
						? {
								label: __( 'Delete the role', 'blubiq' ),
								onClick: () => setConfirm( 'delete' ),
							}
						: undefined
				}
			/>
			{ confirm === 'delete' && (
				<ConfirmDialog
					danger
					title={ sprintf(
						/* translators: %s: Role name. */
						__( 'Delete the role “%s”?', 'blubiq' ),
						role.name
					) }
					confirmLabel={ __( 'Delete the role', 'blubiq' ) }
					onClose={ () => setConfirm( null ) }
					onConfirm={ async () => {
						try {
							const next = await deleteRole( role.key );
							setConfirm( null );
							onSaved( next );
						} catch ( error ) {
							setConfirm( null );
							setStatus( {
								text: errorText( error ),
								tone: 'error',
							} );
						}
					} }
				>
					<p>{ moved }</p>
					{ role.mine && (
						<p>
							{ __(
								'It’s your role: if you need it to manage the site, blubiq won’t delete it.',
								'blubiq'
							) }
						</p>
					) }
					{ dirty && (
						<p>
							{ __(
								'Unsaved changes to this role will be lost.',
								'blubiq'
							) }
						</p>
					) }
				</ConfirmDialog>
			) }
		</>
	);
}
