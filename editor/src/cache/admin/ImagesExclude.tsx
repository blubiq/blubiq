





import { useRef, useState } from 'react';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { FieldLabel } from './ui';
import type { ExcludedImage } from './types';

 
interface MediaFrame {
	on: ( event: string, callback: () => void ) => void;
	open: () => void;
	state: () => {
		get: ( key: string ) => {
			toJSON: () => Array< {
				id: number;
				title?: string;
				filename?: string;
				url?: string;
				sizes?: Record< string, { url: string } >;
			} >;
		};
	};
}

 
const media = () =>
	(
		window as unknown as {
			wp?: {
				media?: ( options: Record< string, unknown > ) => MediaFrame;
			};
		}
	 ).wp?.media;

export function ExcludeField( {
	ids,
	known,
	pieces,
	onIds,
	onPieces,
}: {
	 
	ids: number[];
	 
	known: ExcludedImage[];
	 
	pieces: string[];
	onIds: ( ids: number[] ) => void;
	onPieces: ( pieces: string[] ) => void;
} ) {
	const [ text, setText ] = useState( '' );
	const [ picked, setPicked ] = useState< ExcludedImage[] >( [] );
	const input = useRef< HTMLInputElement >( null );
	const info = ( id: number ): ExcludedImage =>
		[ ...picked, ...known ].find( ( item ) => item.id === id ) ?? {
			id,
			title: `#${ id }`,
			thumb: '',
		};

	const open = () => {
		const wpMedia = media();
		if ( ! wpMedia ) {
			input.current?.focus();
			return;
		}
		const frame = wpMedia( {
			title: __( 'Images to leave alone', 'blubiq' ),
			button: { text: __( 'Don’t touch these images', 'blubiq' ) },
			library: { type: [ 'image/jpeg', 'image/png' ] },
			multiple: 'add',
		} );
		frame.on( 'select', () => {
			const chosen = frame
				.state()
				.get( 'selection' )
				.toJSON()
				.map( ( item ) => ( {
					id: item.id,
					title: item.title || item.filename || `#${ item.id }`,
					thumb: item.sizes?.thumbnail?.url ?? item.url ?? '',
				} ) );
			setPicked( ( current ) => [ ...chosen, ...current ] );
			onIds( [
				...ids,
				...chosen
					.map( ( item ) => item.id )
					.filter( ( id ) => ! ids.includes( id ) ),
			] );
		} );
		frame.open();
	};

	const add = () => {
		const piece = text.trim();
		if ( piece && ! pieces.includes( piece ) ) {
			onPieces( [ ...pieces, piece ] );
		}
		setText( '' );
	};

	return (
		<div className="zz-field zz-tags is-wide zz-exclude">
			<FieldLabel
				label={ __( 'Images to leave alone', 'blubiq' ) }
				info={ __(
					'They stay as they are: no copies, no compression. If one was already optimized, “Redo” in the Library puts it back as it was.',
					'blubiq'
				) }
			/>
			{   }
			{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */ }
			<div
				className="zz-tags__box"
				onClick={ ( event ) => {
					if ( event.target === event.currentTarget ) {
						open();
					}
				} }
			>
				{ ids.map( ( id ) => {
					const image = info( id );
					return (
						<span key={ id } className="zz-tag zz-tag--image">
							{ image.thumb ? (
								<img src={ image.thumb } alt="" />
							) : (
								<Icon name="image" size={ 14 } />
							) }
							<span className="zz-tag__text">
								{ image.title }
							</span>
							<button
								type="button"
								className="zz-tag__remove"
								aria-label={ sprintf(
									/* translators: %s: Image title. */
									__( 'Remove %s', 'blubiq' ),
									image.title
								) }
								onClick={ () =>
									onIds(
										ids.filter( ( item ) => item !== id )
									)
								}
							>
								<Icon name="x" size={ 12 } />
							</button>
						</span>
					);
				} ) }
				{ pieces.map( ( piece ) => (
					<span key={ piece } className="zz-tag">
						<span className="zz-tag__text">{ piece }</span>
						<button
							type="button"
							className="zz-tag__remove"
							aria-label={ sprintf(
								/* translators: %s: Name or folder. */
								__( 'Remove %s', 'blubiq' ),
								piece
							) }
							onClick={ () =>
								onPieces(
									pieces.filter( ( item ) => item !== piece )
								)
							}
						>
							<Icon name="x" size={ 12 } />
						</button>
					</span>
				) ) }
				<button
					type="button"
					className="zz-exclude__pick"
					onClick={ open }
				>
					<Icon name="plus" size={ 14 } />
					{ __( 'Choose from the library', 'blubiq' ) }
				</button>
				<input
					ref={ input }
					className="zz-tags__input"
					value={ text }
					aria-label={ __(
						'Name or folder to leave alone',
						'blubiq'
					) }
					placeholder={ __( 'or type a folder…', 'blubiq' ) }
					onChange={ ( event ) => setText( event.target.value ) }
					onKeyDown={ ( event ) => {
						if ( event.key === 'Enter' || event.key === ',' ) {
							event.preventDefault();
							add();
						} else if (
							( event.key === 'Backspace' ||
								event.key === 'Delete' ) &&
							'' === text &&
							pieces.length
						) {
							event.preventDefault();
							onPieces( pieces.slice( 0, -1 ) );
						}
					} }
					onBlur={ add }
				/>
			</div>
			<p className="zz-field__help">
				{ __(
					'Click the box to choose images from the library. For a whole folder type part of the path (e.g. 2023/05/ or logo) and press Enter.',
					'blubiq'
				) }
			</p>
		</div>
	);
}
