








import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf } from '../../i18n';
import { formatBytes } from '../../admin/overview';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { Tooltip } from '../../ui/Tooltip';
import {
	errorText,
	type FontLimits,
	type FontsState,
	fontsApi,
	type UploadError,
} from './api';
import type { Notify } from './FamilyCard';
import { acceptAttribute, batches, BUDGET_SHARE, checkFiles } from './upload';






const carriesFiles = ( transfer: DataTransfer | null ): boolean =>
	Array.from( transfer?.types ?? [] ).includes( 'Files' );










export function UploadZone( {
	limits,
	canUpload,
	mediaUrl,
	onState,
	onUploaded,
	notify,
}: {
	limits: FontLimits;
	canUpload: boolean;
	mediaUrl: string;
	onState: ( state: FontsState ) => void;
	onUploaded: ( added: string[] ) => void;
	notify: Notify;
} ) {
	const input = useRef< HTMLInputElement >( null );
	
	const depth = useRef( 0 );
	const [ dragging, setDragging ] = useState( false );
	const [ sending, setSending ] = useState( 0 );
	const [ report, setReport ] = useState< {
		errors: UploadError[];
		partial: boolean;
	} | null >( null );
	
	const [ listOpen, setListOpen ] = useState( true );
	const listId = `${ useId() }-errors`;
	const busy = sending > 0;
	const enabled = canUpload && ! busy;

	
	useEffect( () => {
		const guard = ( event: DragEvent ) => {
			const target = event.target as HTMLElement | null;
			if (
				carriesFiles( event.dataTransfer ) &&
				! target?.closest?.( 'input[type="file"]' )
			) {
				event.preventDefault();
			}
		};
		window.addEventListener( 'dragover', guard );
		window.addEventListener( 'drop', guard );
		return () => {
			window.removeEventListener( 'dragover', guard );
			window.removeEventListener( 'drop', guard );
		};
	}, [] );

	const upload = async ( list: File[] ) => {
		if ( ! enabled || ! list.length ) {
			return;
		}
		const { accepted, rejected } = checkFiles( list, limits );
		const errors: UploadError[] = [ ...rejected ];
		const added: string[] = [];
		setReport( null );
		if ( accepted.length ) {
			setSending( accepted.length );
			const groups = batches(
				accepted,
				Math.floor( limits.upload * BUDGET_SHARE )
			);
			for ( const group of groups ) {
				try {
					const result = await fontsApi.upload( group );
					onState( {
						families: result.families,
						kits: result.kits,
						css: result.css,
						limits: result.limits,
						assets: result.assets,
					} );
					added.push(
						...result.added.filter(
							( id ) => ! added.includes( id )
						)
					);
					errors.push( ...result.errors );
				} catch ( error ) {
					const message = errorText(
						error,
						sprintf(
							/* translators: %s: Maximum size (e.g. 200 MB). */
							__(
								'The server didn’t accept the file: it may be too large (at most %s per upload).',
								'blubiq'
							),
							formatBytes( limits.upload )
						)
					);
					errors.push(
						...group.map( ( file ) => ( {
							name: file.name,
							message,
						} ) )
					);
				}
			}
			setSending( 0 );
		}
		if ( input.current ) {
			input.current.value = '';
		}
		if ( errors.length ) {
			setReport( { errors, partial: added.length > 0 } );
			setListOpen( true );
		}
		if ( added.length ) {
			notify(
				sprintf(
					/* translators: %d: Number of families. */
					_n(
						'%d family uploaded',
						'%d families uploaded',
						added.length,
						'blubiq'
					),
					added.length
				)
			);
			onUploaded( added );
		} else if ( errors.length ) {
			notify( __( 'No fonts uploaded', 'blubiq' ), 'error' );
		}
	};

	return (
		<div className="zz-fonts-upload">
			<div
				className={ `zz-fonts-drop${ dragging ? ' is-dragging' : '' }${
					busy ? ' is-busy' : ''
				}${ canUpload ? '' : ' is-disabled' }` }
				aria-busy={ busy }
				onDragEnter={ ( event ) => {
					if ( ! carriesFiles( event.dataTransfer ) || ! enabled ) {
						return;
					}
					event.preventDefault();
					depth.current += 1;
					setDragging( true );
				} }
				onDragOver={ ( event ) => {
					if ( ! carriesFiles( event.dataTransfer ) ) {
						return;
					}
					event.preventDefault();
					event.dataTransfer.dropEffect = enabled ? 'copy' : 'none';
				} }
				onDragLeave={ () => {
					depth.current = Math.max( 0, depth.current - 1 );
					if ( ! depth.current ) {
						setDragging( false );
					}
				} }
				onDrop={ ( event ) => {
					event.preventDefault();
					depth.current = 0;
					setDragging( false );
					upload( Array.from( event.dataTransfer.files ) );
				} }
			>
				<span className="zz-fonts-drop__icon">
					<Icon name="upload" size={ 26 } />
				</span>
				<span className="zz-fonts-drop__title">
					{ dragging
						? __( 'Drop the files here', 'blubiq' )
						: __( 'Drag the font files here', 'blubiq' ) }
				</span>
				<span className="zz-fonts-drop__sub">
					{ limits.zip
						? __(
								'WOFF2, WOFF, TTF, OTF or EOT, even several files together, or a zip with all the weights.',
								'blubiq'
							)
						: __(
								'WOFF2, WOFF, TTF, OTF or EOT, even several files together.',
								'blubiq'
							) }
				</span>
				<Button
					variant="primary"
					className="zz-fonts-drop__button"
					isBusy={ busy }
					disabled={ ! enabled }
					onClick={ () => input.current?.click() }
				>
					{ busy ? (
						sprintf(
							/* translators: %d: Number of files. */
							_n(
								'Uploading %d file…',
								'Uploading %d files…',
								sending,
								'blubiq'
							),
							sending
						)
					) : (
						<>
							<Icon name="upload" size={ 16 } />
							{ __( 'Choose files', 'blubiq' ) }
						</>
					) }
				</Button>
				<input
					ref={ input }
					type="file"
					multiple
					hidden
					accept={ acceptAttribute( limits ) }
					onChange={ ( event ) =>
						upload( Array.from( event.target.files ?? [] ) )
					}
				/>
			</div>

			{ ! canUpload && (
				<p className="zz-fonts__error">
					{ __(
						'To upload fonts you need permission to upload files: ask a site administrator. You can still connect Adobe Fonts.',
						'blubiq'
					) }
				</p>
			) }

			{ report && (
				<div
					className={ `zz-fonts-errors zz-view-in${
						listOpen ? ' is-open' : ''
					}` }
					role="alert"
				>
					<div className="zz-fonts-errors__head">
						<button
							type="button"
							className="zz-fonts-errors__toggle"
							aria-expanded={ listOpen }
							aria-controls={ listId }
							onClick={ () => setListOpen( ( open ) => ! open ) }
						>
							<Icon name="triangle-alert" size={ 18 } />
							<strong>
								{ report.partial
									? __(
											'Some files weren’t uploaded',
											'blubiq'
										)
									: __( 'No fonts uploaded', 'blubiq' ) }
							</strong>
							<span className="zz-fonts-errors__count">
								{ sprintf(
									/* translators: %d: Number of files not uploaded. */
									_n(
										'%d file',
										'%d files',
										report.errors.length,
										'blubiq'
									),
									report.errors.length
								) }
							</span>
							<span className="screen-reader-text">
								{ listOpen
									? __( 'Collapse the list', 'blubiq' )
									: __( 'Show the list', 'blubiq' ) }
							</span>
							<Icon
								name="chevron-down"
								size={ 16 }
								className="zz-chevron zz-fonts-errors__chevron"
							/>
						</button>
						<Tooltip text={ __( 'Close', 'blubiq' ) }>
							<button
								type="button"
								className="zz-fonts-icon-button"
								aria-label={ __(
									'Close the list of files not uploaded',
									'blubiq'
								) }
								onClick={ () => setReport( null ) }
							>
								<Icon name="x" size={ 16 } />
							</button>
						</Tooltip>
					</div>
					<Collapse open={ listOpen } id={ listId }>
						<ul>
							{ report.errors.map( ( error, index ) => (
								<li key={ `${ error.name }-${ index }` }>
									{ error.name && (
										<span className="zz-fonts-errors__name">
											{ error.name }
										</span>
									) }
									<span>{ error.message }</span>
								</li>
							) ) }
						</ul>
					</Collapse>
				</div>
			) }

			<div className="zz-fonts-upload__info">
				<div className="zz-fonts-tip">
					<Icon name="sparkles" size={ 18 } />
					<p>
						{ __(
							'The best format for the web is WOFF2: it’s the lightest and all of today’s browsers read it. TTF and OTF are fine too; if the zip has several formats of the same weight, the browser uses the best one.',
							'blubiq'
						) }
					</p>
				</div>
				<ul className="zz-fonts-upload__limits">
					{ limits.upload > 0 && limits.file > 0 && (
						<li>
							{ sprintf(
								/* translators: 1: Maximum size of an upload (e.g. 200 MB), 2: Of a font (e.g. 15 MB). */
								__(
									'Up to %1$s per upload and %2$s per font, even inside a zip.',
									'blubiq'
								),
								formatBytes( limits.upload ),
								formatBytes( limits.file )
							) }
						</li>
					) }
					{ limits.upload > 0 && ! limits.file && (
						<li>
							{ sprintf(
								/* translators: %s: Maximum size (e.g. 200 MB). */
								__( 'Up to %s per upload.', 'blubiq' ),
								formatBytes( limits.upload )
							) }
						</li>
					) }
					{ ! limits.zip && (
						<li className="is-warning">
							{ __(
								'Zips can’t be uploaded here: the server is missing PHP’s ZipArchive. Upload the font files, even all together.',
								'blubiq'
							) }
						</li>
					) }
					<li>
						{ __(
							'Files end up in the WordPress media library.',
							'blubiq'
						) }{ ' ' }
						<a href={ mediaUrl } target="_blank" rel="noreferrer">
							{ __( 'Open the media library', 'blubiq' ) }
							<Icon name="external" size={ 14 } />
						</a>
					</li>
				</ul>
			</div>
		</div>
	);
}
