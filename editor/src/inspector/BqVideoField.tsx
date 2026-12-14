




import { useEffect, useState } from 'react';
import { area } from '../api/current';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { SearchControl } from '../ui/TextControl';
import { __, sprintf } from '../i18n';
import type { PropDef } from '../api/types';
import {
	bqvideoConfig,
	foundVideo,
	foundVideos,
	SEARCH_DELAY,
	videosError,
	videosStatus,
	type FoundVideo,
} from './bqvideo';
import { formatDuration } from './duration';
import { Collapse } from '../ui/Collapse';
import { Icon } from '../ui/Icon';

 
const known = new Map< number, FoundVideo >();

function Thumb( { video }: { video: FoundVideo } ) {
	return (
		<span className="zz-bqvideo-pick__thumb" aria-hidden="true">
			{ video.poster ? (
				<img src={ video.poster } alt="" loading="lazy" />
			) : (
				<Icon name="play" />
			) }
			{ video.duration > 0 && (
				<span className="zz-bqvideo-pick__duration">
					{ formatDuration( video.duration ) }
				</span>
			) }
		</span>
	);
}

export function BqVideoField( {
	def,
	value,
	onChange,
}: {
	def: PropDef;
	value: unknown;
	onChange: ( value: unknown ) => void;
} ) {
	const config = bqvideoConfig();
	const id =
		typeof value === 'number' && Number.isInteger( value ) && value > 0
			? value
			: 0;
	const [ chosen, setChosen ] = useState< FoundVideo | null >(
		known.get( id ) ?? null
	);
	const [ choosing, setChoosing ] = useState( ! id );
	const [ search, setSearch ] = useState( '' );
	
	const [ found, setFound ] = useState< FoundVideo[] | null >( null );
	const [ error, setError ] = useState( '' );
	const rest = config?.rest ?? '';

	
	useEffect( () => {
		if ( ! rest || ! id ) {
			setChosen( null );
			return;
		}
		const cached = known.get( id );
		if ( cached ) {
			setChosen( cached );
			return;
		}
		let active = true;
		Promise.resolve()
			.then( () => area( 'bqvideo' ).video( rest, id ) )
			.then( ( raw ) => {
				const video = foundVideo( raw );
				if ( active && video ) {
					known.set( id, video );
					setChosen( video );
				}
			} )
			.catch( () => {
				if ( active ) {
					setChosen( {
						id,
						title: sprintf(
							/* translators: %d: Video ID. */
							__(
								'Video %d, no longer in the library',
								'blubiq'
							),
							id
						),
						poster: '',
						duration: 0,
					} );
				}
			} );
		return () => {
			active = false;
		};
	}, [ rest, id ] );

	
	useEffect( () => {
		if ( ! rest || ! choosing ) {
			return;
		}
		let active = true;
		setFound( null );
		setError( '' );
		const timer = setTimeout(
			() => {
				Promise.resolve()
					.then( () => area( 'bqvideo' ).videos( rest, search ) )
					.then( ( raw ) => {
						if ( ! active ) {
							return;
						}
						const list = foundVideos( raw );
						list.forEach( ( video ) =>
							known.set( video.id, video )
						);
						setFound( list );
					} )
					.catch( ( failure: unknown ) => {
						if ( active ) {
							setFound( [] );
							setError( videosError( failure ) );
						}
					} );
			},
			search ? SEARCH_DELAY : 0
		);
		return () => {
			active = false;
			clearTimeout( timer );
		};
	}, [ rest, choosing, search ] );

	if ( ! config ) {
		return (
			<fieldset className="zz-query">
				<legend className="zz-query__legend">{ def.label }</legend>
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'The bqVideo plugin isn’t active: activate it to choose videos from its library.',
						'blubiq'
					) }
				</Notice>
			</fieldset>
		);
	}

	const choose = ( video: FoundVideo ) => {
		known.set( video.id, video );
		setChosen( video );
		setChoosing( false );
		setSearch( '' );
		onChange( video.id );
	};
	const shown = found?.filter( ( video ) => video.id !== id ) ?? null;

	return (
		<fieldset className="zz-query zz-bqvideo-pick">
			<legend className="zz-query__legend">{ def.label }</legend>
			{ id > 0 && (
				<div className="zz-bqvideo-pick__chosen">
					{ chosen ? (
						<Thumb video={ chosen } />
					) : (
						<span className="zz-bqvideo-pick__thumb" />
					) }
					<span className="zz-bqvideo-pick__title">
						{ chosen?.title ?? '…' }
					</span>
					<Button
						size="small"
						icon={ <Icon name="x" /> }
						label={ __( 'Remove the video', 'blubiq' ) }
						onClick={ () => {
							setChoosing( true );
							onChange( undefined );
						} }
					/>
				</div>
			) }
			{ id > 0 && ! choosing && (
				<Button
					variant="secondary"
					size="compact"
					onClick={ () => setChoosing( true ) }
				>
					{ __( 'Change video', 'blubiq' ) }
				</Button>
			) }
			{   }
			<Collapse open={ choosing }>
				{ choosing && (
					<>
						<SearchControl
							__nextHasNoMarginBottom
							label={ __( 'Search for a video', 'blubiq' ) }
							placeholder={ __( 'Video title', 'blubiq' ) }
							value={ search }
							onChange={ setSearch }
						/>
						{ error ? (
							<p className="zz-query__status" role="alert">
								{ error }
							</p>
						) : (
							
							<p className="zz-query__status" aria-live="polite">
								{ found === null
									? __( 'Loading videos…', 'blubiq' )
									: videosStatus(
											shown ? shown.length : 0,
											search
										) }
							</p>
						) }
						{ shown && shown.length > 0 && (
							<ul className="zz-bqvideo-pick__list">
								{ shown.map( ( video ) => (
									<li key={ video.id }>
										<button
											type="button"
											className="zz-bqvideo-pick__item"
											onClick={ () => choose( video ) }
										>
											<Thumb video={ video } />
											<span className="zz-bqvideo-pick__title">
												{ video.title }
											</span>
											{ video.badge && (
												<span className="zz-bqvideo-pick__badge">
													{ video.badge }
												</span>
											) }
										</button>
									</li>
								) ) }
							</ul>
						) }
						<div className="zz-bqvideo-pick__actions">
							{ config.libraryUrl && (
								<a
									className="zz-bqvideo-pick__library"
									href={ config.libraryUrl }
									target="_blank"
									rel="noreferrer"
								>
									<Icon name="upload" />
									{ __( 'Upload to the library', 'blubiq' ) }
									<span className="screen-reader-text">
										{ __(
											'(opens in a new tab)',
											'blubiq'
										) }
									</span>
								</a>
							) }
							{ id > 0 && (
								<Button
									variant="tertiary"
									size="compact"
									onClick={ () => {
										setChoosing( false );
										setSearch( '' );
									} }
								>
									{ __( 'Cancel', 'blubiq' ) }
								</Button>
							) }
						</div>
					</>
				) }
			</Collapse>
		</fieldset>
	);
}
