








import { useEffect, useId, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { NativeDialog } from '../access/Dialog';
import { SearchField, radioKeyDown } from '../ui/controls';
import { Icon } from '../ui/Icon';
import {
	elementsApi,
	errorText,
	type ElementAccess,
	type ElementRole,
	type Person,
} from './api';
import type { ElementRow } from './model';
import { WidgetTile } from './parts';

const MODES: ElementAccess[ 'mode' ][] = [ 'all', 'roles', 'users' ];

export function AccessDialog( {
	row,
	access,
	roles,
	people,
	onPeople,
	onApply,
	onClose,
}: {
	row: ElementRow;
	access: ElementAccess;
	roles: ElementRole[];
	 
	people: Map< number, Person >;
	onPeople: ( found: Person[] ) => void;
	onApply: ( access: ElementAccess ) => void;
	onClose: () => void;
} ) {
	const titleId = useId();
	const [ mode, setMode ] = useState( access.mode );
	const [ chosenRoles, setRoles ] = useState< string[] >(
		access.mode === 'roles' ? access.roles : []
	);
	const [ users, setUsers ] = useState< number[] >(
		access.mode === 'users' ? access.users : []
	);
	const [ search, setSearch ] = useState( '' );
	const [ found, setFound ] = useState< Person[] | null >( null );
	const [ searching, setSearching ] = useState( false );
	const [ failed, setFailed ] = useState( '' );
	const timer = useRef< number | undefined >( undefined );

	
	useEffect( () => {
		if ( mode !== 'users' ) {
			return undefined;
		}
		window.clearTimeout( timer.current );
		let live = true;
		timer.current = window.setTimeout( () => {
			setSearching( true );
			setFailed( '' );
			elementsApi
				.users( search.trim() )
				.then( ( result ) => {
					if ( live ) {
						setFound( result.users );
						onPeople( result.users );
					}
				} )
				.catch( ( error ) => live && setFailed( errorText( error ) ) )
				.finally( () => live && setSearching( false ) );
		}, 250 );
		return () => {
			live = false;
			window.clearTimeout( timer.current );
		};
	}, [ search, mode, onPeople ] );

	const labels: Record< ElementAccess[ 'mode' ], [ string, string ] > = {
		all: [
			__( 'Everyone who uses the editor', 'blubiq' ),
			__(
				'Whoever opens the editor sees it in the Widget panel, within the limits of their level.',
				'blubiq'
			),
		],
		roles: [
			__( 'Only some roles', 'blubiq' ),
			__(
				'Only people with one of the chosen roles see and use it.',
				'blubiq'
			),
		],
		users: [
			__( 'Only some people', 'blubiq' ),
			__( 'Only the people chosen below see and use it.', 'blubiq' ),
		],
	};

	const toggleRole = ( key: string, on: boolean ) =>
		setRoles( ( list ) =>
			on ? [ ...list, key ] : list.filter( ( item ) => item !== key )
		);
	const addUser = ( id: number ) =>
		setUsers( ( list ) =>
			list.includes( id ) ? list : [ ...list, id ]
		);
	const removeUser = ( id: number ) =>
		setUsers( ( list ) => list.filter( ( item ) => item !== id ) );

	const empty =
		( mode === 'roles' && ! chosenRoles.length ) ||
		( mode === 'users' && ! users.length );

	return (
		<NativeDialog
			className="zz-el-dialog zz-el-access"
			labelledBy={ titleId }
			onCancel={ onClose }
		>
			<div className="zz-el-dialog__head">
				<WidgetTile row={ row } />
				<div className="zz-el-dialog__title">
					<h2 id={ titleId }>
						{ sprintf(
							/* translators: %s: Widget name. */
							__( 'Who can use “%s”', 'blubiq' ),
							row.title
						) }
					</h2>
					<p>
						{ __(
							'Who sees it in the Widget panel and can add it to pages, with the editor or with AI. Where it’s already used, it stays as it is.',
							'blubiq'
						) }
					</p>
				</div>
				<button
					type="button"
					className="zz-el-dialog__close"
					aria-label={ __( 'Close', 'blubiq' ) }
					onClick={ onClose }
				>
					<Icon name="x" size={ 18 } />
				</button>
			</div>

			<div className="zz-el-dialog__body">
				<div
					className="zz-el-modes"
					role="radiogroup"
					aria-label={ __( 'Who can use the widget', 'blubiq' ) }
				>
					{ MODES.map( ( key, index ) => (
						<button
							key={ key }
							type="button"
							role="radio"
							aria-checked={ mode === key }
							tabIndex={ mode === key ? 0 : -1 }
							className={ `zz-el-mode${
								mode === key ? ' is-active' : ''
							}` }
							onClick={ () => setMode( key ) }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									MODES.length,
									( next ) => setMode( MODES[ next ] )
								)
							}
						>
							<span
								className="zz-el-mode__dot"
								aria-hidden="true"
							/>
							<span className="zz-el-mode__text">
								<span className="zz-el-mode__label">
									{ labels[ key ][ 0 ] }
								</span>
								<span className="zz-el-mode__help">
									{ labels[ key ][ 1 ] }
								</span>
							</span>
						</button>
					) ) }
				</div>

				{ mode === 'roles' && (
					<fieldset className="zz-el-roles">
						<legend>{ __( 'Roles', 'blubiq' ) }</legend>
						{ roles.map( ( role ) => (
							<span key={ role.key } className="zz-el-check">
								<input
									id={ `${ titleId }-role-${ role.key }` }
									type="checkbox"
									checked={ chosenRoles.includes( role.key ) }
									onChange={ ( event ) =>
										toggleRole(
											role.key,
											event.target.checked
										)
									}
								/>
								<label
									htmlFor={ `${ titleId }-role-${ role.key }` }
								>
									{ role.name }
								</label>
							</span>
						) ) }
					</fieldset>
				) }

				{ mode === 'users' && (
					<div className="zz-el-people">
						{ users.length > 0 && (
							<ul
								className="zz-el-chips"
								aria-label={ __( 'Chosen people', 'blubiq' ) }
							>
								{ users.map( ( id ) => {
									const person = people.get( id );
									const name =
										person?.name ??
										sprintf(
											/* translators: %d: User ID. */
											__( 'User %d', 'blubiq' ),
											id
										);
									return (
										<li key={ id } className="zz-el-chip">
											<span>{ name }</span>
											<button
												type="button"
												aria-label={ sprintf(
													/* translators: %s: Person's name. */
													__( 'Remove %s', 'blubiq' ),
													name
												) }
												onClick={ () =>
													removeUser( id )
												}
											>
												<Icon name="x" size={ 13 } />
											</button>
										</li>
									);
								} ) }
							</ul>
						) }
						<SearchField
							className="zz-el-search"
							label={ __( 'Search for a person', 'blubiq' ) }
							placeholder={ __(
								'Search by name, username or email…',
								'blubiq'
							) }
							value={ search }
							onChange={ setSearch }
						/>
						{ failed && (
							<p className="zz-el-error" role="alert">
								{ failed }
							</p>
						) }
						<ul
							className="zz-el-results"
							aria-busy={ searching || undefined }
						>
							{ ( found ?? [] ).map( ( person ) => {
								const chosen = users.includes( person.id );
								return (
									<li key={ person.id }>
										<span className="zz-el-results__who">
											<span className="zz-el-results__name">
												{ person.name }
											</span>
											<span className="zz-el-results__detail">
												{ person.detail }
											</span>
										</span>
										{ person.admin ? (
											<span className="zz-el-pill">
												{ __(
													'Always uses it',
													'blubiq'
												) }
											</span>
										) : (
											<button
												type="button"
												className="button"
												disabled={ chosen }
												onClick={ () =>
													addUser( person.id )
												}
											>
												{ chosen
													? __( 'Choice', 'blubiq' )
													: __( 'Add', 'blubiq' ) }
											</button>
										) }
									</li>
								);
							} ) }
							{ found && ! found.length && ! searching && (
								<li className="zz-el-results__empty">
									{ __(
										'No people found among those who can edit content.',
										'blubiq'
									) }
								</li>
							) }
						</ul>
					</div>
				) }

				{ empty && (
					<p className="zz-el-note is-warn">
						<Icon name="triangle-alert" size={ 16 } />
						<span>
							{ mode === 'roles'
								? __(
										'No role chosen: only administrators will use it.',
										'blubiq'
									)
								: __(
										'No one chosen: only administrators will use it.',
										'blubiq'
									) }
						</span>
					</p>
				) }
				<p className="zz-el-note">
					<Icon name="info" size={ 16 } />
					<span>
						{ __(
							'Administrators can always use all active widgets. The role’s editing level also applies (Levels by role).',
							'blubiq'
						) }
						{ row.key === 'html' &&
							' ' +
								__(
									'The HTML code widget also needs the permission to write unfiltered HTML (unfiltered_html).',
									'blubiq'
								) }
					</span>
				</p>
			</div>

			<div className="zz-el-dialog__foot">
				<span className="zz-el-dialog__hint">
					{ __( 'Then save with “Save” at the bottom.', 'blubiq' ) }
				</span>
				<button type="button" className="button" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</button>
				<button
					type="button"
					className="button button-primary"
					onClick={ () =>
						onApply( { mode, roles: chosenRoles, users } )
					}
				>
					{ __( 'Apply', 'blubiq' ) }
				</button>
			</div>
		</NativeDialog>
	);
}
