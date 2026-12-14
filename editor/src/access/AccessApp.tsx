







import { useCallback, useEffect, useRef, useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { Tabs } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { loadAccess, type AccessAdminConfig, type AccessState } from './api';
import { ConfirmDialog, NativeDialog } from './Dialog';
import { errorText } from './draft';
import { LevelEditor } from './LevelEditor';
import { Notice, type Status } from './parts';
import { RoleEditor } from './RoleEditor';
import { Skeleton } from '../ui/Loader';

type Tab = 'roles' | 'levels';

export function AccessApp( { config }: { config: AccessAdminConfig } ) {
	const [ open, setOpen ] = useState( false );
	const [ data, setData ] = useState< AccessState | null >( null );
	const [ loadError, setLoadError ] = useState( '' );
	const [ attempt, setAttempt ] = useState( 0 );
	const [ tab, setTab ] = useState< Tab >( 'roles' );
	const [ roleKey, setRoleKey ] = useState( '' );
	const [ levelKey, setLevelKey ] = useState( '' );
	const [ version, setVersion ] = useState( 0 );
	const [ dirty, setDirty ] = useState( false );
	const [ pending, setPending ] = useState< { run: () => void } | null >(
		null
	);
	const [ status, setStatus ] = useState< Status | null >( null );
	
	const saved = useRef( false );

	
	useEffect( () => {
		const buttons = Array.from(
			document.querySelectorAll< HTMLElement >( '[data-zz-access]' )
		);
		const show = ( event: Event ) => {
			event.preventDefault();
			setOpen( true );
		};
		buttons.forEach( ( button ) =>
			button.addEventListener( 'click', show )
		);
		return () =>
			buttons.forEach( ( button ) =>
				button.removeEventListener( 'click', show )
			);
	}, [] );

	
	useEffect( () => {
		if ( ! open ) {
			return;
		}
		let live = true;
		setData( null );
		setLoadError( '' );
		loadAccess()
			.then( ( next ) => {
				if ( live ) {
					setData( next );
				}
			} )
			.catch( ( error ) => {
				if ( live ) {
					setLoadError( errorText( error ) );
				}
			} );
		return () => {
			live = false;
		};
	}, [ open, attempt ] );

	const onDirty = useCallback( ( value: boolean ) => setDirty( value ), [] );

	




	const guard = ( run: () => void ) => {
		if ( dirty ) {
			setPending( { run } );
		} else {
			run();
		}
	};

	const close = () =>
		guard( () => {
			setOpen( false );
			setDirty( false );
			setStatus( null );
			if ( saved.current ) {
				window.location.assign( config.reload );
			}
		} );

	const applied = ( next: AccessState ) => {
		saved.current = true;
		setData( next );
		setDirty( false );
		setVersion( ( value ) => value + 1 );
		setStatus( next.message ? { text: next.message, tone: 'ok' } : null );
	};

	const role =
		data?.roles.find( ( item ) => item.key === roleKey ) ??
		data?.roles[ 0 ];
	const level =
		data?.levels.find( ( item ) => item.key === levelKey ) ??
		data?.levels[ 0 ];
	const levelLabel = ( key: string ) =>
		data?.levels.find( ( item ) => item.key === key )?.label ?? key;

	if ( ! open ) {
		return null;
	}

	return (
		<NativeDialog
			className="zz-access"
			labelledBy="zz-access-title"
			onCancel={ close }
		>
			<div className="zz-access__head">
				<div className="zz-dialog__icon" aria-hidden="true">
					<Icon name="sliders" size={ 22 } />
				</div>
				<div className="zz-access__title">
					<h2 id="zz-access-title">
						{ __( 'Manage roles and levels', 'blubiq' ) }
					</h2>
					<p>
						{ __(
							'Rename roles and levels, change permissions and abilities, delete custom ones. Built-in ones can’t be deleted.',
							'blubiq'
						) }
					</p>
				</div>
				<button
					type="button"
					className="zz-access__close"
					aria-label={ __( 'Close', 'blubiq' ) }
					onClick={ close }
				>
					<Icon name="x" size={ 18 } />
				</button>
			</div>
			<div className="zz-access__tabs">
				<Tabs< Tab >
					label={ __( 'What to manage', 'blubiq' ) }
					tabs={ [
						[ 'roles', __( 'Roles', 'blubiq' ) ],
						[ 'levels', __( 'Levels', 'blubiq' ) ],
					] }
					value={ tab }
					onChange={ ( next ) =>
						guard( () => {
							setTab( next );
							setStatus( null );
						} )
					}
				/>
			</div>
			{ ! data && ! loadError && (
				<Skeleton
					shape="form"
					count={ 4 }
					label={ __( 'Loading roles and levels…', 'blubiq' ) }
				/>
			) }
			{ loadError && (
				<div className="zz-access__failed">
					<Notice tone="warn">{ loadError }</Notice>
					<button
						type="button"
						className="button"
						onClick={ () => setAttempt( ( value ) => value + 1 ) }
					>
						{ __( 'Try again', 'blubiq' ) }
					</button>
				</div>
			) }
			{ data && (
				<div className="zz-access__body">
					<nav
						className="zz-access-list"
						aria-label={
							tab === 'roles'
								? __( 'Roles', 'blubiq' )
								: __( 'Levels', 'blubiq' )
						}
					>
						<ul>
							{ tab === 'roles' &&
								data.roles.map( ( item ) => (
									<li key={ item.key }>
										<button
											type="button"
											className="zz-access-list__item"
											aria-current={
												item.key === role?.key
													? 'true'
													: undefined
											}
											onClick={ () =>
												item.key !== role?.key &&
												guard( () => {
													setRoleKey( item.key );
													setStatus( null );
												} )
											}
										>
											<span className="zz-access-list__name">
												{ item.name }
												{ item.custom && (
													<span className="zz-access-pill">
														{ __(
															'Custom',
															'blubiq'
														) }
													</span>
												) }
												{ item.originalName && (
													<span className="zz-access-pill is-info">
														{ __(
															'Renamed',
															'blubiq'
														) }
													</span>
												) }
											</span>
											<span className="zz-access-list__meta">
												{ sprintf(
													/* translators: 1: Number of users, 2: Editing level. */
													_n(
														'%1$d user · %2$s',
														'%1$d users · %2$s',
														item.users,
														'blubiq'
													),
													item.users,
													levelLabel( item.level )
												) }
											</span>
										</button>
									</li>
								) ) }
							{ tab === 'levels' &&
								data.levels.map( ( item ) => (
									<li key={ item.key }>
										<button
											type="button"
											className="zz-access-list__item"
											aria-current={
												item.key === level?.key
													? 'true'
													: undefined
											}
											onClick={ () =>
												item.key !== level?.key &&
												guard( () => {
													setLevelKey( item.key );
													setStatus( null );
												} )
											}
										>
											<span className="zz-access-list__name">
												{ item.label }
												{ ! item.base && (
													<span className="zz-access-pill">
														{ __(
															'Custom',
															'blubiq'
														) }
													</span>
												) }
												{ item.base && item.changed && (
													<span className="zz-access-pill is-info">
														{ __(
															'Modified',
															'blubiq'
														) }
													</span>
												) }
											</span>
											<span className="zz-access-list__meta">
												{ sprintf(
													/* translators: %d: Number of capabilities. */
													_n(
														'%d ability',
														'%d abilities',
														item.abilities.length,
														'blubiq'
													),
													item.abilities.length
												) }
												{ ' · ' }
												{ sprintf(
													/* translators: %d: Number of roles. */
													_n(
														'%d role',
														'%d roles',
														item.roles.length,
														'blubiq'
													),
													item.roles.length
												) }
											</span>
										</button>
									</li>
								) ) }
						</ul>
					</nav>
					<div className="zz-access__main">
						{ tab === 'roles' && role && (
							<RoleEditor
								key={ `${ role.key }:${ version }` }
								role={ role }
								state={ data }
								levelLabel={ levelLabel( role.level ) }
								status={ status }
								setStatus={ setStatus }
								onSaved={ applied }
								onDirty={ onDirty }
							/>
						) }
						{ tab === 'levels' && level && (
							<LevelEditor
								key={ `${ level.key }:${ version }` }
								level={ level }
								state={ data }
								status={ status }
								setStatus={ setStatus }
								onSaved={ applied }
								onDirty={ onDirty }
							/>
						) }
					</div>
				</div>
			) }
			{ pending && (
				<ConfirmDialog
					title={ __( 'Leave the changes?', 'blubiq' ) }
					confirmLabel={ __( 'Leave the changes', 'blubiq' ) }
					cancelLabel={ __( 'Keep editing', 'blubiq' ) }
					onClose={ () => setPending( null ) }
					onConfirm={ () => {
						const { run } = pending;
						setPending( null );
						setDirty( false );
						run();
					} }
				>
					<p>
						{ __(
							'You changed this item without saving: if you continue, the changes will be lost.',
							'blubiq'
						) }
					</p>
				</ConfirmDialog>
			) }
		</NativeDialog>
	);
}
