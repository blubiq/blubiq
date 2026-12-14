








import { useCallback, useEffect, useState } from 'react';
import {
	Button,
	CheckboxControl,
	Modal,
	TextControl,
} from '@wordpress/components';
import { __, sprintf, _nx } from '../../i18n';
import { Choice } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { confirmMessage } from '../../ui/confirm';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import { bytes, dateTime, partLabel } from './format';
import { ActionButton } from './parts';
import { busyReason, useJob } from './useJob';
import type { BackupSet, BrowseListing, Part } from './types';
import { Skeleton } from '../../ui/Loader';








export function BrowseDialog( {
	set,
	onClose,
}: {
	set: BackupSet;
	onClose: () => void;
} ) {
	const { config, notify } = useBackup();
	const control = useJob();
	const [ part, setPart ] = useState< Part | '' >( '' );
	const [ dir, setDir ] = useState( '' );
	const [ listing, setListing ] = useState< BrowseListing | null >( null );
	const [ loading, setLoading ] = useState( true );
	const [ error, setError ] = useState( '' );
	
	const [ chosen, setChosen ] = useState< string[] >( [] );
	
	const [ phrase, setPhrase ] = useState( '' );
	const [ phraseKnown, setPhraseKnown ] = useState< boolean | null >( null );

	const load = useCallback(
		async ( nextPart: Part | '', nextDir: string ) => {
			setLoading( true );
			setError( '' );
			try {
				const next = await backupApi.browse(
					set.id,
					nextPart,
					nextDir
				);
				setListing( next );
				setPart( next.part );
				setDir( next.dir );
				
				if ( typeof next.phraseKnown === 'boolean' ) {
					setPhraseKnown( next.phraseKnown );
				}
			} catch ( failure ) {
				setError(
					errorText(
						failure,
						__(
							'The backup files can’t be read: try again.',
							'blubiq'
						)
					)
				);
			} finally {
				setLoading( false );
			}
		},
		[ set.id ]
	);

	useEffect( () => {
		void load( '', '' );
	}, [ load ] );

	const toggle = ( path: string, on: boolean ) =>
		setChosen( ( list ) =>
			on
				? [ ...list.filter( ( item ) => item !== path ), path ]
				: list.filter( ( item ) => item !== path )
		);
	const inside = ( path: string ) =>
		chosen.some(
			( item ) =>
				item === path ||
				( item.endsWith( '/' ) && path.startsWith( item ) )
		);

	const busy = control.running ? busyReason() : '';
	const encrypted = listing?.encrypted ?? set.encrypted;
	let none = chosen.length
		? ''
		: __( 'Choose at least one file or folder.', 'blubiq' );
	if ( ! none && encrypted && false === phraseKnown && ! phrase.trim() ) {
		none = __( 'Enter the backup passphrase.', 'blubiq' );
	}

	const start = async ( mode: 'restore' | 'download' ) => {
		if (
			mode === 'restore' &&
			! ( await confirmMessage(
				__(
					'Put the selected files back in place? Those that are there now with the same name are replaced; their current versions are set aside until tomorrow.',
					'blubiq'
				),
				{
					confirmLabel: __( 'Put back in place', 'blubiq' ),
					tone: 'warning',
				}
			) )
		) {
			return;
		}
		try {
			const job = await backupApi.pick( set.id, {
				part: part as Part,
				paths: chosen,
				mode,
				...( encrypted && phrase ? { phrase } : {} ),
			} );
			control.start( job );
			onClose();
		} catch ( failure ) {
			notify(
				errorText(
					failure,
					__( 'It didn’t start: try again.', 'blubiq' )
				),
				'error'
			);
		}
	};

	const crumbs = dir ? dir.split( '/' ) : [];

	return (
		<Modal
			title={ __( 'Browse the backup files', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-modal zz-bk-modal zz-bk-browse"
		>
			<p className="zz-px-muted">
				{ sprintf(
					/* translators: %s: Backup date. */
					__(
						'Backup of %s: choose the files or folders to put back in place or to download.',
						'blubiq'
					),
					dateTime( set.created, config.timezone )
				) }
			</p>
			{ listing && listing.parts.length > 1 && (
				<Choice
					label={ __( 'Part of the site', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ part }
					options={ listing.parts.map( ( item ) => ( {
						value: item,
						label: partLabel( item ),
					} ) ) }
					onChange={ ( next ) => {
						setChosen( [] );
						void load( next as Part, '' );
					} }
				/>
			) }
			<nav
				className="zz-bk-browse__crumbs"
				aria-label={ __( 'Folder', 'blubiq' ) }
			>
				<button
					type="button"
					className="zz-bk-browse__crumb"
					onClick={ () => void load( part, '' ) }
				>
					{ part ? partLabel( part as Part ) : '…' }
				</button>
				{ crumbs.map( ( name, i ) => (
					<span key={ crumbs.slice( 0, i + 1 ).join( '/' ) }>
						<Icon name="chevron-right" size={ 14 } />
						<button
							type="button"
							className="zz-bk-browse__crumb"
							aria-current={
								i === crumbs.length - 1 ? 'location' : undefined
							}
							onClick={ () =>
								void load(
									part,
									crumbs.slice( 0, i + 1 ).join( '/' )
								)
							}
						>
							{ name }
						</button>
					</span>
				) ) }
			</nav>
			{ loading && (
				<Skeleton
					shape="table"
					count={ 5 }
					label={ __( 'Reading the backup files…', 'blubiq' ) }
				/>
			) }
			{ ! loading && error && (
				<p className="zz-bk-job__error" role="alert">
					<Icon name="triangle-alert" size={ 16 } />
					{ error }
				</p>
			) }
			{ ! loading && listing && (
				<ul className="zz-bk-browse__list">
					{ ! listing.folders.length && ! listing.files.length && (
						<li className="zz-px-muted">
							{ __( 'Empty folder.', 'blubiq' ) }
						</li>
					) }
					{ listing.folders.map( ( name ) => {
						const path = `${ dir ? `${ dir }/` : '' }${ name }/`;
						return (
							<li key={ path } className="zz-bk-browse__row">
								<CheckboxControl
									__nextHasNoMarginBottom
									label={ name }
									className="zz-bk-browse__check"
									checked={ inside( path ) }
									disabled={
										inside( path ) &&
										! chosen.includes( path )
									}
									onChange={ ( on ) => toggle( path, on ) }
								/>
								<button
									type="button"
									className="zz-bk-browse__open"
									onClick={ () =>
										void load(
											part,
											path.replace( /\/$/, '' )
										)
									}
								>
									<Icon name="layers" size={ 15 } />
									{ __( 'Open', 'blubiq' ) }
								</button>
							</li>
						);
					} ) }
					{ listing.files.map( ( file ) => (
						<li key={ file.path } className="zz-bk-browse__row">
							<CheckboxControl
								__nextHasNoMarginBottom
								label={ file.name }
								className="zz-bk-browse__check"
								checked={ inside( file.path ) }
								disabled={
									! file.local ||
									( inside( file.path ) &&
										! chosen.includes( file.path ) )
								}
								onChange={ ( on ) => toggle( file.path, on ) }
							/>
							<span className="zz-px-muted zz-bk-nowrap">
								{ bytes( file.size ) }
							</span>
							<span className="zz-px-muted zz-bk-nowrap">
								{ file.mtime
									? dateTime( file.mtime, config.timezone )
									: '' }
							</span>
						</li>
					) ) }
				</ul>
			) }
			{ encrypted && listing && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					type="password"
					autoComplete="off"
					label={ __( 'Passphrase', 'blubiq' ) }
					help={
						phraseKnown
							? __(
									'The backup is encrypted: the selected files are decrypted on the server only to extract them. Leave it empty to use the saved one.',
									'blubiq'
								)
							: __(
									'The backup is encrypted: its passphrase is needed to extract the selected files. They are decrypted on the server only for the time of extraction.',
									'blubiq'
								)
					}
					value={ phrase }
					onChange={ setPhrase }
				/>
			) }
			<div className="zz-bk-modal__actions">
				<span className="zz-px-muted zz-bk-browse__count">
					{ sprintf(
						/* translators: %d: Selected items. */
						_nx(
							'%d selected',
							'%d selected',
							chosen.length,
							'masculine, browse dialog',
							'blubiq'
						),
						chosen.length
					) }
				</span>
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<ActionButton
					icon="download"
					reason={ none || busy }
					onClick={ () => start( 'download' ) }
				>
					{ __( 'Download', 'blubiq' ) }
				</ActionButton>
				<ActionButton
					variant="primary"
					icon="rotate-ccw-clock"
					reason={ none || busy }
					onClick={ () => start( 'restore' ) }
				>
					{ __( 'Put back in place', 'blubiq' ) }
				</ActionButton>
			</div>
		</Modal>
	);
}
