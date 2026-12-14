








import '../../api/wordpressPage';
import { createRoot } from 'react-dom/client';
import { useEffect, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { BuilderIcon, IconPickerModal } from '../../inspector/IconField';
import { chooseMedia } from '../../inspector/media';
import { Tooltip } from '../../ui/Tooltip';
import '../../ui/fonts.css';
import '../../ui/theme.css';
import './menu-items.css';

interface MenuItemsConfig {
	colors: { key: string; value: string }[];
}

declare global {
	interface Window {
		blubiqMenuItems?: MenuItemsConfig;
	}
}

type Field = 'icon' | 'badge' | 'accent';







function input( box: HTMLElement, field: Field ): HTMLInputElement | null {
	return box.querySelector< HTMLInputElement >( `.zz-menu-item-${ field }` );
}









function write( box: HTMLElement, field: Field, value: string ) {
	const el = input( box, field );
	if ( el && el.value !== value ) {
		el.value = value;
		el.dispatchEvent( new Event( 'change', { bubbles: true } ) );
	}
}







function themed( on: boolean ) {
	document.body.classList.toggle( 'zz-ui-screen', on );
}

function ItemFields( {
	box,
	colors,
}: {
	box: HTMLElement;
	colors: MenuItemsConfig[ 'colors' ];
} ) {
	const [ icon, setIcon ] = useState( input( box, 'icon' )?.value ?? '' );
	const [ imageUrl, setImageUrl ] = useState( box.dataset.iconUrl ?? '' );
	const [ badge, setBadge ] = useState( input( box, 'badge' )?.value ?? '' );
	const [ accent, setAccent ] = useState(
		input( box, 'accent' )?.value ?? ''
	);
	const [ picking, setPicking ] = useState( false );

	useEffect( () => {
		themed( picking );
		return () => themed( false );
	}, [ picking ] );

	const changeIcon = ( next: string, url = '' ) => {
		setIcon( next );
		setImageUrl( url );
		write( box, 'icon', next );
	};
	const isImage = icon.startsWith( 'media:' );
	const swatch = ( value: string ) =>
		value.startsWith( '#' ) || value.startsWith( 'var(' )
			? value
			: ( colors.find( ( color ) => color.key === value )?.value ?? '' );

	return (
		<div className="zz-menu-item-ui">
			<p className="zz-menu-item-ui__title">
				{ __( 'Mega menu', 'blubiq' ) }
				<span>
					{ __(
						'Icon, badge and color of the item in the Mega menu and in the Drill-down menu. The line below the title is the Description (turn it on in Screen Options).',
						'blubiq'
					) }
				</span>
			</p>
			<div className="zz-menu-item-ui__icon">
				<span
					className="zz-menu-item-ui__preview"
					style={
						accent
							? ( {
									'--zz-menu-item-accent': swatch( accent ),
								} as React.CSSProperties )
							: undefined
					}
				>
					{ icon && isImage && imageUrl && (
						<img
							src={ imageUrl }
							alt=""
							width={ 20 }
							height={ 20 }
						/>
					) }
					{ icon && ! isImage && <BuilderIcon name={ icon } /> }
				</span>
				<Button
					variant="secondary"
					size="compact"
					onClick={ () => setPicking( true ) }
				>
					{ icon && ! isImage
						? __( 'Change icon', 'blubiq' )
						: __( 'Choose an icon', 'blubiq' ) }
				</Button>
				<Button
					variant="secondary"
					size="compact"
					onClick={ () =>
						chooseMedia(
							__( 'Image or SVG for the item', 'blubiq' )
						).then( ( media ) => {
							if ( media ) {
								changeIcon( `media:${ media.id }`, media.url );
							}
						} )
					}
				>
					{ __( 'Image from the library', 'blubiq' ) }
				</Button>
				{ icon && (
					<Button
						variant="tertiary"
						size="compact"
						isDestructive
						onClick={ () => changeIcon( '' ) }
					>
						{ __( 'Remove', 'blubiq' ) }
					</Button>
				) }
			</div>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Badge', 'blubiq' ) }
				help={ __( 'Short, e.g. New. Empty: no badge.', 'blubiq' ) }
				value={ badge }
				maxLength={ 24 }
				onChange={ ( next ) => {
					setBadge( next );
					write( box, 'badge', next );
				} }
			/>
			<div
				className="zz-menu-item-ui__accent"
				role="radiogroup"
				aria-label={ __( 'Accent color', 'blubiq' ) }
			>
				<span className="zz-menu-item-ui__label">
					{ __( 'Accent color', 'blubiq' ) }
				</span>
				<Tooltip text={ __( 'None: the primary color', 'blubiq' ) }>
					<button
						type="button"
						role="radio"
						aria-checked={ accent === '' }
						aria-label={ __( 'None', 'blubiq' ) }
						className="zz-menu-item-ui__swatch is-none"
						onClick={ () => {
							setAccent( '' );
							write( box, 'accent', '' );
						} }
					/>
				</Tooltip>
				{ colors.map( ( color ) => (
					<Tooltip key={ color.key } text={ color.key }>
						<button
							type="button"
							role="radio"
							aria-checked={ accent === color.key }
							aria-label={ sprintf(
								/* translators: %s: Color key. */
								__( 'Color %s', 'blubiq' ),
								color.key
							) }
							className="zz-menu-item-ui__swatch"
							style={ { background: color.value } }
							onClick={ () => {
								setAccent( color.key );
								write( box, 'accent', color.key );
							} }
						/>
					</Tooltip>
				) ) }
			</div>
			{ picking && (
				<IconPickerModal
					value={ isImage ? '' : icon }
					onPick={ ( name ) => {
						changeIcon( name );
						setPicking( false );
					} }
					onClose={ () => setPicking( false ) }
				/>
			) }
		</div>
	);
}

const config = window.blubiqMenuItems;






function mount( scope: ParentNode ) {
	if ( ! config ) {
		return;
	}
	scope
		.querySelectorAll< HTMLElement >(
			'.zz-menu-item-fields:not([data-zz-ready])'
		)
		.forEach( ( box ) => {
			box.dataset.zzReady = '1';
			const host = document.createElement( 'div' );
			
			host.className = 'zz-modal zz-menu-item-host';
			box.appendChild( host );
			createRoot( host ).render(
				<ItemFields box={ box } colors={ config.colors } />
			);
		} );
}

const list = document.getElementById( 'menu-to-edit' );
if ( list ) {
	mount( list );
	new MutationObserver( () => mount( list ) ).observe( list, {
		childList: true,
		subtree: true,
	} );
}
