








import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { useEffect, useState } from 'react';
import { __, sprintf } from '../i18n';
import { SearchField, Tabs } from '../ui/controls';
import { Skeleton } from '../ui/Loader';
import type { MediaSelection } from './media';
import { area } from '../api/current';
import { editorConfig } from '../config';
import './stock-images.css';

 
export interface StockPhoto {
	id: string;
	provider: string;
	thumb: string;
	width: number;
	height: number;
	alt: string;
	author: string;
	authorUrl: string;
	pageUrl: string;
}

export interface StockSearch {
	items: StockPhoto[];
	more: boolean;
	error?: string;
}

 
export const stockProviders = (): { key: string; label: string }[] =>
	editorConfig()?.stockImages ?? [];









export function StockImagesButton( {
	title,
	onPicked,
}: {
	title: string;
	onPicked: ( media: MediaSelection ) => void;
} ) {
	const [ open, setOpen ] = useState( false );
	if ( ! stockProviders().length ) {
		return null;
	}
	return (
		<>
			<Button
				variant="link"
				className="zz-stock__open"
				onClick={ () => setOpen( true ) }
			>
				{ __( 'Free images', 'blubiq' ) }
			</Button>
			{ open && (
				<StockImagesModal
					title={ title }
					onClose={ () => setOpen( false ) }
					onPicked={ ( media ) => {
						setOpen( false );
						onPicked( media );
					} }
				/>
			) }
		</>
	);
}











function StockImagesModal( {
	title,
	onClose,
	onPicked,
}: {
	title: string;
	onClose: () => void;
	onPicked: ( media: MediaSelection ) => void;
} ) {
	const providers = stockProviders();
	const [ provider, setProvider ] = useState( providers[ 0 ]?.key ?? '' );
	const [ query, setQuery ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ items, setItems ] = useState< StockPhoto[] >( [] );
	const [ more, setMore ] = useState( false );
	const [ busy, setBusy ] = useState( true );
	const [ error, setError ] = useState( '' );
	const [ saving, setSaving ] = useState( '' );

	useEffect( () => {
		const timer = window.setTimeout( () => {
			setSearch( query.trim() );
			setPage( 1 );
		}, 400 );
		return () => window.clearTimeout( timer );
	}, [ query ] );

	useEffect( () => {
		const controller = new AbortController();
		setBusy( true );
		Promise.resolve()
			.then( () =>
				area( 'stockImages' ).search(
					provider,
					search,
					page,
					controller.signal
				)
			)
			.then( ( response ) => {
				setItems( ( previous ) =>
					page > 1
						? [ ...previous, ...response.items ]
						: response.items
				);
				setMore( response.more );
				setError( response.error ?? '' );
			} )
			.catch( ( reason: { message?: string } ) => {
				if ( ! controller.signal.aborted ) {
					setError(
						reason?.message ||
							__(
								'The service is not responding: try again shortly.',
								'blubiq'
							)
					);
				}
			} )
			.finally( () => {
				if ( ! controller.signal.aborted ) {
					setBusy( false );
				}
			} );
		return () => controller.abort();
	}, [ provider, search, page ] );

	const pick = ( photo: StockPhoto ) => {
		setSaving( photo.id );
		setError( '' );
		Promise.resolve()
			.then( () =>
				area( 'stockImages' ).import( photo.provider, photo.id )
			)
			.then( ( media ) => onPicked( media ) )
			.catch( ( reason: { message?: string } ) => {
				setError(
					reason?.message ||
						__( 'The photo didn’t arrive: try again.', 'blubiq' )
				);
				setSaving( '' );
			} );
	};

	const label =
		providers.find( ( item ) => item.key === provider )?.label ?? '';

	return (
		<Modal
			title={ sprintf(
				/* translators: %s: Field name. */
				__( 'Free images: %s', 'blubiq' ),
				title
			) }
			onRequestClose={ onClose }
			className="zz-stock"
			size="large"
		>
			{ providers.length > 1 && (
				<Tabs
					label={ __( 'Service', 'blubiq' ) }
					tabs={ providers.map(
						( item ) =>
							[ item.key, item.label ] as [ string, string ]
					) }
					value={ provider }
					onChange={ ( next ) => {
						setProvider( next );
						setPage( 1 );
					} }
				/>
			) }
			<div className="zz-stock__bar">
				<SearchField
					value={ query }
					onChange={ setQuery }
					label={ __( 'Search for a photo', 'blubiq' ) }
					placeholder={ __(
						'Search: sea, office, coffee…',
						'blubiq'
					) }
				/>
			</div>
			{ error && (
				<Notice status="warning" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ busy && ! items.length && (
				<Skeleton
					shape="tiles"
					count={ 8 }
					label={ __( 'Loading photos…', 'blubiq' ) }
				/>
			) }
			{ items.length > 0 && (
				<ul className="zz-stock__grid">
					{ items.map( ( photo ) => (
						<li key={ `${ photo.provider }-${ photo.id }` }>
							<button
								type="button"
								className="zz-stock__photo"
								disabled={ !! saving }
								aria-busy={ saving === photo.id }
								onClick={ () => pick( photo ) }
							>
								<img
									src={ photo.thumb }
									alt={ photo.alt }
									loading="lazy"
									width={ photo.width }
									height={ photo.height }
								/>
								{ saving === photo.id && (
									<span className="zz-stock__saving">
										{ __( 'Downloading…', 'blubiq' ) }
									</span>
								) }
							</button>
							{ photo.author && (
								<a
									className="zz-stock__author"
									href={ photo.pageUrl || photo.authorUrl }
									target="_blank"
									rel="noopener noreferrer"
								>
									{ photo.author }
								</a>
							) }
						</li>
					) ) }
				</ul>
			) }
			{ ! busy && ! error && ! items.length && (
				<p className="zz-stock__empty">
					{ __( 'No photos found: try another word.', 'blubiq' ) }
				</p>
			) }
			{ more && (
				<p className="zz-stock__more">
					<Button
						variant="secondary"
						isBusy={ busy }
						disabled={ busy }
						onClick={ () => setPage( page + 1 ) }
					>
						{ __( 'More photos', 'blubiq' ) }
					</Button>
				</p>
			) }
			<p className="zz-stock__note">
				{ sprintf(
					/* translators: %s: Pexels or Pixabay. */
					__(
						'Photo by %s. The one you choose is downloaded to the media library with the author’s name in the caption.',
						'blubiq'
					),
					label
				) }
			</p>
		</Modal>
	);
}
