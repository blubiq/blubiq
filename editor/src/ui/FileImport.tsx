






import { useId, useRef, useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { __, sprintf, _x } from '../i18n';
import { Choice } from './controls';
import { Icon } from './Icon';
import './file-import.css';

export type ImportMode = 'replace' | 'append';

 
const size = ( bytes: number ): string =>
	bytes < 1024 * 1024
		? sprintf(
				/* translators: %s: Kilobytes. */
				__( '%s KB', 'blubiq' ),
				String( Math.max( 1, Math.round( bytes / 1024 ) ) )
			)
		: sprintf(
				/* translators: %s: Megabytes. */
				__( '%s MB', 'blubiq' ),
				( bytes / 1024 / 1024 ).toFixed( 1 )
			);

 
const carriesFiles = ( transfer: DataTransfer | null ): boolean =>
	Array.from( transfer?.types ?? [] ).includes( 'Files' );

export function FileImport( {
	title,
	accept,
	formats,
	read,
	preview,
	appendLabel = __( 'Add at the cursor', 'blubiq' ),
	maxBytes = 5 * 1024 * 1024,
	onImport,
	onClose,
}: {
	title: string;
	 
	accept: string;
	 
	formats: string;
	 
	read: ( file: File ) => Promise< string >;
	 
	preview: ( value: string ) => React.ReactNode;
	appendLabel?: string;
	maxBytes?: number;
	onImport: ( value: string, mode: ImportMode ) => void;
	onClose: () => void;
} ) {
	const id = useId();
	const input = useRef< HTMLInputElement >( null );
	const [ file, setFile ] = useState< File | null >( null );
	const [ value, setValue ] = useState< string | null >( null );
	const [ error, setError ] = useState( '' );
	const [ reading, setReading ] = useState( false );
	const [ over, setOver ] = useState( false );
	const [ mode, setMode ] = useState< ImportMode >( 'replace' );

	const load = async ( picked: File | undefined ) => {
		if ( ! picked ) {
			return;
		}
		setFile( picked );
		setValue( null );
		setError( '' );
		if ( picked.size > maxBytes ) {
			setError(
				sprintf(
					/* translators: %s: Maximum size. */
					__( 'The file is too large: at most %s.', 'blubiq' ),
					size( maxBytes )
				)
			);
			return;
		}
		setReading( true );
		try {
			setValue( await read( picked ) );
		} catch ( reason ) {
			setError(
				( reason as { message?: string } )?.message ||
					__( 'I can’t read this file.', 'blubiq' )
			);
		} finally {
			setReading( false );
		}
	};

	return (
		<Modal
			title={ title }
			onRequestClose={ onClose }
			className="zz-import"
			size="medium"
		>
			<div className="zz-import__body">
				<div
					className={ `zz-import__drop${ over ? ' is-over' : '' }${
						file ? ' has-file' : ''
					}` }
					onDragOver={ ( event ) => {
						if ( carriesFiles( event.dataTransfer ) ) {
							event.preventDefault();
							setOver( true );
						}
					} }
					onDragLeave={ () => setOver( false ) }
					onDrop={ ( event ) => {
						event.preventDefault();
						setOver( false );
						void load( event.dataTransfer.files?.[ 0 ] );
					} }
				>
					<span className="zz-import__icon" aria-hidden="true">
						<Icon name="file-up" size={ 22 } />
					</span>
					{ file ? (
						<p className="zz-import__file">
							<strong>{ file.name }</strong>
							<span>{ size( file.size ) }</span>
						</p>
					) : (
						<p className="zz-import__hint">
							{ __( 'Drag the file here', 'blubiq' ) }
							<span>
								{ sprintf(
									/* translators: %s: Formats, e.g. .docx, .html. */
									__( 'Formats: %s', 'blubiq' ),
									formats
								) }
							</span>
						</p>
					) }
					<Button
						variant="secondary"
						onClick={ () => input.current?.click() }
						aria-describedby={ `${ id }-formats` }
					>
						{ file
							? __( 'Choose another file', 'blubiq' )
							: __( 'Choose from your computer', 'blubiq' ) }
					</Button>
					<span
						id={ `${ id }-formats` }
						className="screen-reader-text"
					>
						{ formats }
					</span>
					<input
						ref={ input }
						type="file"
						accept={ accept }
						className="zz-import__input"
						tabIndex={ -1 }
						aria-hidden="true"
						onChange={ ( event ) => {
							const picked = event.target.files?.[ 0 ];
							event.target.value = '';
							void load( picked );
						} }
					/>
				</div>
				{ reading && (
					<p className="zz-import__status" role="status">
						{ __( 'Reading the file…', 'blubiq' ) }
					</p>
				) }
				{ error && (
					<p className="zz-import__error" role="alert">
						{ error }
					</p>
				) }
				{ value !== null && (
					<div className="zz-import__preview zz-view-in">
						<p className="zz-import__label">
							{ __(
								'Preview: this is how it will be imported',
								'blubiq'
							) }
						</p>
						<div className="zz-import__box">
							{ preview( value ) }
						</div>
						<Choice
							label={ _x(
								'Where it goes',
								'file import, destination',
								'blubiq'
							) }
							variant="segmented"
							options={ [
								{
									value: 'replace',
									label: __( 'Replace everything', 'blubiq' ),
								},
								{ value: 'append', label: appendLabel },
							] }
							value={ mode }
							onChange={ ( next ) =>
								setMode( next as ImportMode )
							}
						/>
					</div>
				) }
				<div className="zz-import__actions">
					<Button variant="tertiary" onClick={ onClose }>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						accessibleWhenDisabled
						disabled={ value === null }
						onClick={ () => {
							if ( value !== null ) {
								onImport( value, mode );
							}
						} }
					>
						{ __( 'Import', 'blubiq' ) }
					</Button>
				</div>
			</div>
		</Modal>
	);
}
