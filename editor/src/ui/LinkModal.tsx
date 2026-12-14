






import { useEffect, useId, useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { __ } from '../i18n';
import { Icon } from './Icon';
import { InfoTextControl } from './InfoTextControl';
import { ToggleControl } from './Switch';
import { currentHost } from '../host/current';
import type { LinkResult } from '../host/types';
import './link-modal.css';

export interface LinkValues {
	href: string;
	text: string;
	newTab: boolean;
	nofollow: boolean;
	sponsored: boolean;
	title: string;
	 
	postId?: number;
}

type Found = LinkResult;






export function relOf( values: LinkValues ): string {
	return [
		values.newTab ? 'noopener' : '',
		values.nofollow ? 'nofollow' : '',
		values.sponsored ? 'sponsored' : '',
	]
		.filter( Boolean )
		.join( ' ' );
}







export function linkValues(
	a: HTMLAnchorElement | null,
	text: string
): LinkValues {
	const rel = ( a?.getAttribute( 'rel' ) ?? '' ).split( /\s+/ );
	return {
		href: a?.getAttribute( 'href' ) ?? '',
		text: a?.textContent ?? text,
		newTab: a?.getAttribute( 'target' ) === '_blank',
		nofollow: rel.includes( 'nofollow' ),
		sponsored: rel.includes( 'sponsored' ),
		title: a?.getAttribute( 'title' ) ?? '',
	};
}

export function LinkModal( {
	initial,
	editing,
	withText = true,
	onSave,
	onRemove,
	onClose,
}: {
	initial: LinkValues;
	 
	editing: boolean;
	 
	withText?: boolean;
	onSave: ( values: LinkValues ) => void;
	onRemove: () => void;
	onClose: () => void;
} ) {
	const id = useId();
	const [ values, setValues ] = useState( initial );
	const [ query, setQuery ] = useState( '' );
	const [ found, setFound ] = useState< Found[] >( [] );
	const [ searching, setSearching ] = useState( false );
	const set = ( patch: Partial< LinkValues > ) =>
		setValues( ( current ) => ( { ...current, ...patch } ) );

	
	useEffect( () => {
		let alive = true;
		setSearching( true );
		const timer = window.setTimeout( () => {
			
			Promise.resolve()
				.then( () => currentHost().searchLinks( query ) )
				.then( ( list ) => alive && setFound( list ) )
				.catch( () => alive && setFound( [] ) )
				.finally( () => alive && setSearching( false ) );
		}, 200 );
		return () => {
			alive = false;
			window.clearTimeout( timer );
		};
	}, [ query ] );

	return (
		<Modal
			title={
				editing
					? __( 'Edit the link', 'blubiq' )
					: __( 'Insert a link', 'blubiq' )
			}
			onRequestClose={ onClose }
			className="zz-link-modal"
			size="medium"
		>
			<form
				className="zz-link-modal__form"
				onSubmit={ ( event ) => {
					event.preventDefault();
					if ( values.href.trim() || values.postId ) {
						onSave( values );
					}
				} }
			>
				{   }
				<InfoTextControl
					label={ __( 'Address', 'blubiq' ) }
					info={ __(
						'A page of the site or of another site, an email or a phone number.',
						'blubiq'
					) }
					placeholder={
						values.postId
							? __( 'Linked to site content', 'blubiq' )
							: 'https://'
					}
					value={ values.href }
					
					// eslint-disable-next-line jsx-a11y/no-autofocus
					autoFocus
					onChange={ ( href ) => set( { href, postId: undefined } ) }
				/>
				{ withText && (
					<InfoTextControl
						label={ __( 'Link text', 'blubiq' ) }
						info={ __(
							'The words that get clicked. Empty: the address is shown.',
							'blubiq'
						) }
						value={ values.text }
						onChange={ ( text ) => set( { text } ) }
					/>
				) }
				<div className="zz-link-modal__switches">
					<ToggleControl
						label={ __( 'Open in a new tab', 'blubiq' ) }
						checked={ values.newTab }
						onChange={ ( newTab ) => set( { newTab } ) }
					/>
					<ToggleControl
						label={ __(
							'Nofollow: search engines do not follow the link',
							'blubiq'
						) }
						checked={ values.nofollow }
						onChange={ ( nofollow ) => set( { nofollow } ) }
					/>
					<ToggleControl
						label={ __( 'Sponsored or affiliate link', 'blubiq' ) }
						checked={ values.sponsored }
						onChange={ ( sponsored ) => set( { sponsored } ) }
					/>
				</div>
				<InfoTextControl
					label={ __( 'Title attribute', 'blubiq' ) }
					info={ __(
						'Optional: a short text that explains where the link goes. The browser shows it in a bubble when the mouse stays over the link, and some screen readers read it too.',
						'blubiq'
					) }
					value={ values.title }
					onChange={ ( title ) => set( { title } ) }
				/>
				<div className="zz-link-modal__search">
					<p className="zz-link-modal__label" id={ `${ id }-found` }>
						{ __( 'Or link site content', 'blubiq' ) }
					</p>
					<div className="zz-search">
						<Icon name="search" size={ 17 } />
						<input
							type="search"
							className="zz-search__input"
							placeholder={ __( 'Search by title…', 'blubiq' ) }
							aria-label={ __( 'Search site content', 'blubiq' ) }
							value={ query }
							onChange={ ( event ) =>
								setQuery( event.target.value )
							}
						/>
					</div>
					<ul
						className="zz-link-modal__found"
						aria-labelledby={ `${ id }-found` }
						aria-busy={ searching }
					>
						{ ! searching && ! found.length && (
							<li className="zz-link-modal__empty">
								{ __( 'No content found.', 'blubiq' ) }
							</li>
						) }
						{ found.map( ( item ) => (
							<li key={ item.id }>
								<button
									type="button"
									className={ `zz-link-modal__item${
										values.href === item.url ||
										values.postId === item.id
											? ' is-chosen'
											: ''
									}` }
									onClick={ () =>
										set( {
											href: item.url,
											postId:
												typeof item.id === 'number'
													? item.id
													: undefined,
											text: values.text || item.title,
										} )
									}
								>
									<span>{ item.title }</span>
									<span className="zz-link-modal__type">
										{ item.type }
									</span>
								</button>
							</li>
						) ) }
					</ul>
				</div>
				<div className="zz-link-modal__actions">
					{ editing && (
						<Button
							variant="primary"
							isDestructive
							className="zz-link-modal__remove"
							onClick={ onRemove }
						>
							{ __( 'Remove the link', 'blubiq' ) }
						</Button>
					) }
					<Button variant="tertiary" onClick={ onClose }>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						type="submit"
						accessibleWhenDisabled
						disabled={ ! values.href.trim() && ! values.postId }
					>
						{ editing
							? __( 'Refresh', 'blubiq' )
							: __( 'Insert', 'blubiq' ) }
					</Button>
				</div>
			</form>
		</Modal>
	);
}
