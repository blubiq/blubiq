



import { useEffect, useRef, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { Card } from '../../pixels/admin/ui';
import { fileSize } from './api';
import { StartView } from './StartView';
import type { FastBuilderConfig, StartState } from './types';













function DropZone( {
	label,
	hint,
	accept,
	multiple = false,
	files,
	onChange,
	required = false,
}: {
	label: string;
	hint: string;
	accept: string;
	multiple?: boolean;
	files: File[];
	onChange: ( files: File[] ) => void;
	required?: boolean;
} ) {
	const input = useRef< HTMLInputElement >( null );
	const [ over, setOver ] = useState( false );
	const add = ( list: FileList | null ) => {
		if ( ! list ) {
			return;
		}
		const picked = Array.from( list );
		onChange( multiple ? [ ...files, ...picked ] : picked.slice( 0, 1 ) );
	};
	return (
		<div
			className={ `zz-fb-drop${ over ? ' is-over' : '' }${
				files.length ? ' has-files' : ''
			}` }
			onDragOver={ ( event ) => {
				event.preventDefault();
				setOver( true );
			} }
			onDragLeave={ () => setOver( false ) }
			onDrop={ ( event ) => {
				event.preventDefault();
				setOver( false );
				add( event.dataTransfer.files );
			} }
		>
			<input
				ref={ input }
				type="file"
				accept={ accept }
				multiple={ multiple }
				hidden
				onChange={ ( event ) => {
					add( event.target.files );
					event.target.value = '';
				} }
			/>
			<button
				type="button"
				className="zz-fb-drop__pick"
				onClick={ () => input.current?.click() }
			>
				<Icon name="upload" size={ 20 } />
				<span className="zz-fb-drop__label">
					{ label }
					{ required && <em> *</em> }
				</span>
				<span className="zz-fb-drop__hint">{ hint }</span>
			</button>
			{ files.length > 0 && (
				<ul className="zz-fb-drop__files">
					{ files.map( ( file, index ) => (
						<li key={ `${ file.name }-${ index }` }>
							<Icon name="file-text" size={ 14 } />
							<span className="zz-fb-drop__name">
								{ file.name }
							</span>
							<span className="zz-fb-drop__size">
								{ fileSize( file.size ) }
							</span>
							<button
								type="button"
								className="zz-fb-drop__remove"
								aria-label={ sprintf(
									/* translators: %s: File name. */
									__( 'Remove %s', 'blubiq' ),
									file.name
								) }
								onClick={ () =>
									onChange(
										files.filter( ( _, i ) => i !== index )
									)
								}
							>
								<Icon name="x" size={ 14 } />
							</button>
						</li>
					) ) }
				</ul>
			) }
		</div>
	);
}

export function UploadView( {
	config,
	busy,
	starting = null,
	linkError = '',
	onStart,
}: {
	config: FastBuilderConfig;
	busy: boolean;
	 
	starting?: StartState | null;
	 
	linkError?: string;
	 
	onStart: ( data: FormData, images: File[], maxImages: number ) => void;
} ) {
	const unlinked = ! config.linked || '' !== linkError;
	const [ desktop, setDesktop ] = useState< File[] >( [] );
	const [ mobile, setMobile ] = useState< File[] >( [] );
	const [ images, setImages ] = useState< File[] >( [] );
	const [ title, setTitle ] = useState( '' );
	const [ tokens, setTokens ] = useState( 'ask' );
	const [ maxImages, setMaxImages ] = useState(
		String( config.limits.images )
	);
	const tooBig = [ ...desktop, ...mobile ].some(
		( file ) => file.size > config.limits.pdf
	);
	
	const imageTooBig = images.find(
		( file ) => file.size > config.limits.upload
	);
	
	const maxChoices = [ 100, 300, 800, 2000 ]
		.filter( ( n ) => n < config.limits.maxImages )
		.concat( config.limits.maxImages );
	const panel = useRef< HTMLDivElement >( null );
	const isStarting = null !== starting;
	
	useEffect( () => {
		if ( isStarting ) {
			panel.current?.scrollIntoView( {
				block: 'nearest',
				behavior: 'smooth',
			} );
		}
	}, [ isStarting ] );
	const start = () => {
		const data = new FormData();
		data.append( 'desktop', desktop[ 0 ] );
		if ( mobile[ 0 ] ) {
			data.append( 'mobile', mobile[ 0 ] );
		}
		data.append( 'title', title );
		data.append( 'tokens', tokens );
		data.append( 'max_images', maxImages );
		onStart( data, images, Number( maxImages ) );
	};
	return (
		<Card
			title={ __( 'New site from PDF', 'blubiq' ) }
			sub={ __(
				'Export the design as a vector PDF (Figma, XD, Illustrator, Canva, Affinity): it prepares design system and images, then your AI builds the pages.',
				'blubiq'
			) }
		>
			<div
				className={ `zz-fb-drops${ isStarting ? ' is-locked' : '' }` }
				aria-disabled={ isStarting || undefined }
			>
				<DropZone
					label={ __( 'Desktop PDF', 'blubiq' ) }
					hint={ sprintf(
						/* translators: %s: Maximum size. */
						__( 'One artboard per page, up to %s', 'blubiq' ),
						fileSize( config.limits.pdf )
					) }
					accept="application/pdf,.pdf"
					files={ desktop }
					onChange={ setDesktop }
					required
				/>
				<DropZone
					label={ __( 'Mobile PDF', 'blubiq' ) }
					hint={ __(
						'Optional: the same pages as wide as a phone',
						'blubiq'
					) }
					accept="application/pdf,.pdf"
					files={ mobile }
					onChange={ setMobile }
				/>
				<DropZone
					label={ __( 'Original images', 'blubiq' ) }
					hint={ __(
						'Optional: JPG, PNG, WebP or a zip; they replace those in the PDF',
						'blubiq'
					) }
					accept="image/jpeg,image/png,image/webp,.zip"
					multiple
					files={ images }
					onChange={ setImages }
				/>
			</div>
			<div className="zz-fb-options">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Project name', 'blubiq' ) }
					value={ title }
					placeholder={ __( 'Used for the menu', 'blubiq' ) }
					onChange={ setTitle }
				/>
				<Select
					label={ __( 'Maximum images', 'blubiq' ) }
					info={ __(
						'How many original images (zips included) the job takes at most. They’re sent in groups, so even hundreds get through: the more there are, the longer the upload and the matching with the PDF’s images take. The ones that aren’t on any page are shown at the end, so you can choose the names or leave them out.',
						'blubiq'
					) }
					value={ maxImages }
					onChange={ setMaxImages }
					options={ maxChoices.map( ( n ) => ( {
						value: String( n ),
						label: sprintf(
							/* translators: %d: Number of images. */
							__( '%d images', 'blubiq' ),
							n
						),
					} ) ) }
				/>
				<Select
					label={ __( 'Design system', 'blubiq' ) }
					info={ __(
						'Colors, fonts, text sizes, spacing and corners read from the design. They change the whole site: the previous values stay in the job.',
						'blubiq'
					) }
					value={ tokens }
					onChange={ setTokens }
					options={ [
						{
							value: 'ask',
							label: __( 'Show me the proposal first', 'blubiq' ),
						},
						{
							value: 'apply',
							label: __( 'Apply right away', 'blubiq' ),
						},
						{
							value: 'skip',
							label: __( 'Keep the site’s', 'blubiq' ),
						},
					] }
				/>
			</div>
			{ tooBig && (
				<p className="zz-fb-error">
					{ sprintf(
						/* translators: %s: Maximum size. */
						__(
							'A PDF exceeds %s: make it lighter (web-resolution images) or send it from the Telegram bot with the upload link.',
							'blubiq'
						),
						fileSize( config.limits.pdf )
					) }
				</p>
			) }
			{ imageTooBig && (
				<p className="zz-fb-error">
					{ sprintf(
						/* translators: 1: File name, 2: Maximum size. */
						__(
							'%1$s is larger than %2$s, the most the server accepts in one upload: split it into smaller zips.',
							'blubiq'
						),
						imageTooBig.name,
						fileSize( config.limits.upload )
					) }
				</p>
			) }
			{ unlinked && (
				<div className="zz-fb-link" role="alert">
					<p>
						{ linkError ||
							__(
								'Fast builder works on the blubiq engine: first connect the site to your blubiq account.',
								'blubiq'
							) }
					</p>
					<Button variant="secondary" href={ config.connectUrl }>
						{ __( 'Connect to blubiq', 'blubiq' ) }
					</Button>
				</div>
			) }
			<div ref={ panel }>
				<Collapse open={ isStarting }>
					{ starting && <StartView state={ starting } /> }
				</Collapse>
			</div>
			<div className="zz-fb-actions">
				<Button
					variant="primary"
					disabled={
						! desktop.length ||
						tooBig ||
						!! imageTooBig ||
						busy ||
						! config.linked
					}
					isBusy={ busy }
					onClick={ start }
				>
					<Icon name="wand" size={ 16 } />
					{ isStarting
						? __( 'Starting…', 'blubiq' )
						: __( 'Prepare the site', 'blubiq' ) }
				</Button>
			</div>
		</Card>
	);
}
