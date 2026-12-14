import { useEffect, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { CheckboxControl } from '../ui/CheckboxControl';
import { Modal } from '../ui/Modal';
import { __, _n, sprintf } from '../i18n';
import type { Revision, RevisionSummary } from '../api/types';
import { previewHtml } from '../canvas/previewHtml';
import { useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Skeleton } from '../ui/Loader';
import { zzConfirm } from '../ui/confirm';
import { uiLocale } from '../ui/locale';

const PREVIEW_WIDTH = 1280;
const PREVIEW_HEIGHT = 440;

function when( iso: string ): string {
	const date = new Date( iso );
	const minutes = Math.round( ( Date.now() - date.getTime() ) / 60000 );
	const rtf = new Intl.RelativeTimeFormat( uiLocale(), { numeric: 'auto' } );
	if ( minutes < 60 ) {
		return rtf.format( -minutes, 'minute' );
	}
	if ( minutes < 60 * 24 ) {
		return rtf.format( -Math.round( minutes / 60 ), 'hour' );
	}
	return date.toLocaleString( uiLocale(), {
		dateStyle: 'medium',
		timeStyle: 'short',
	} );
}

function Badge( { source }: { source: string } ) {
	const labels: Record< string, string > = {
		mcp: __( 'AI', 'blubiq' ),
		restore: __( 'Restore', 'blubiq' ),
	};
	return labels[ source ] ? (
		<span className={ `zz-rev__badge is-${ source }` }>
			{ labels[ source ] }
		</span>
	) : null;
}

 
function RevisionModal( {
	summary,
	cssUrl,
	onClose,
}: {
	summary: RevisionSummary;
	cssUrl: string;
	onClose: () => void;
} ) {
	const api = useEditorStore( ( s ) => s.api );
	const postId = useEditorStore( ( s ) => s.postId );
	const tokensCss = useEditorStore( ( s ) => s.library.tokens?.css ?? '' );
	const restore = useEditorStore( ( s ) => s.restoreRevision );
	const [ html, setHtml ] = useState< string | null >( null );
	const [ width, setWidth ] = useState( 900 );
	const box = useRef< HTMLDivElement >( null );

	useEffect( () => {
		let active = true;
		api.getRevision( postId, summary.id )
			.then( ( revision: Revision ) =>
				api.renderNode( revision.document.root )
			)
			.then(
				( result ) =>
					active &&
					setHtml( previewHtml( result, tokensCss, cssUrl ) )
			)
			.catch( () => active && setHtml( '' ) );
		return () => {
			active = false;
		};
	}, [ api, postId, summary.id, tokensCss, cssUrl ] );

	useEffect( () => {
		if ( box.current ) {
			setWidth( box.current.clientWidth );
		}
	}, [ html ] );

	const scale = width / PREVIEW_WIDTH;
	const title = sprintf(
		/* translators: %d: Version number. */
		__( 'Version %d', 'blubiq' ),
		summary.documentVersion
	);

	return (
		<Modal title={ title } onRequestClose={ onClose } size="large">
			<p className="zz-rev__meta">
				{ summary.label || __( 'Edit', 'blubiq' ) } ·{ ' ' }
				{ summary.author.name } · { when( summary.createdAt ) }
			</p>
			<div className="zz-rev__preview" ref={ box }>
				{ html === null ? (
					<Skeleton shape="block" height={ 438 } />
				) : (
					<iframe
						title={ title }
						srcDoc={ html }
						style={ {
							width: PREVIEW_WIDTH,
							height: PREVIEW_HEIGHT / scale,
							transform: `scale(${ scale })`,
						} }
					/>
				) }
			</div>
			<div className="zz-rev__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Close', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					onClick={ () => {
						onClose();
						void restore(
							summary.id,
							sprintf(
								/* translators: %d: Version number. */
								__( 'Restored version %d', 'blubiq' ),
								summary.documentVersion
							)
						);
					} }
				>
					{ __( 'Restore this version', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}






export function RevisionsPanel( { cssUrl }: { cssUrl: string } ) {
	const api = useEditorStore( ( s ) => s.api );
	const postId = useEditorStore( ( s ) => s.postId );
	const documentVersion = useEditorStore( ( s ) => s.documentVersion );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ revisions, setRevisions ] = useState< RevisionSummary[] | null >(
		null
	);
	const [ open, setOpen ] = useState< RevisionSummary | null >( null );
	const [ discarding, setDiscarding ] = useState( false );
	const [ chosen, setChosen ] = useState< number[] >( [] );
	const [ deleting, setDeleting ] = useState( false );
	const hasChanges = useEditorStore( ( s ) => s.hasUnpublishedChanges );
	const publishedVersion = useEditorStore( ( s ) => s.publishedVersion );
	const restore = useEditorStore( ( s ) => s.restoreRevision );

	useEffect( () => {
		let active = true;
		api.listRevisions( postId )
			.then( ( list ) => active && setRevisions( list ) )
			.catch( () => active && setRevisions( [] ) );
		return () => {
			active = false;
		};
	}, [ api, postId, documentVersion ] );

	if ( revisions === null ) {
		return <Skeleton shape="table" count={ 4 } />;
	}
	if ( ! revisions.length ) {
		return (
			<p className="zz-panel__empty">
				{ __( 'No saved changes yet.', 'blubiq' ) }
			</p>
		);
	}
	
	const selected = chosen.filter( ( id ) =>
		revisions.some( ( revision ) => revision.id === id )
	);
	const allChosen = selected.length === revisions.length;
	const toggle = ( id: number, on: boolean ) =>
		setChosen( ( prev ) =>
			on ? [ ...prev, id ] : prev.filter( ( each ) => each !== id )
		);
	const remove = async () => {
		if ( ! api.deleteRevisions || ! selected.length ) {
			return;
		}
		const ok = await zzConfirm( {
			title:
				selected.length === 1
					? __( 'Delete the chosen revision?', 'blubiq' )
					: sprintf(
							/* translators: %d: Number of revisions. */
							__( 'Delete the %d chosen revisions?', 'blubiq' ),
							selected.length
						),
			text: __(
				'You won’t be able to go back to these versions. The page as it is now and the published one don’t change.',
				'blubiq'
			),
			confirmLabel: __( 'Delete', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! ok ) {
			return;
		}
		setDeleting( true );
		try {
			const result = await api.deleteRevisions( postId, selected );
			setRevisions( result.revisions );
			setChosen( [] );
			showNotice(
				sprintf(
					/* translators: %d: Number of deleted revisions. */
					_n(
						'%d revision deleted.',
						'%d revisions deleted.',
						result.deleted,
						'blubiq'
					),
					result.deleted
				),
				3000
			);
		} catch ( error ) {
			showNotice(
				error instanceof Error
					? error.message
					: __( 'Network error.', 'blubiq' ),
				5000
			);
		} finally {
			setDeleting( false );
		}
	};
	return (
		<>
			{ hasChanges && publishedVersion !== null && (
				<div className="zz-rev__published">
					<span>
						{ sprintf(
							/* translators: %d: Published version number. */
							__( 'Published version: v%d', 'blubiq' ),
							publishedVersion
						) }
					</span>
					<Button
						variant="secondary"
						size="small"
						isBusy={ discarding }
						disabled={ discarding }
						onClick={ () => {
							setDiscarding( true );
							void restore(
								null,
								__( 'Back to the published version', 'blubiq' )
							).finally( () => setDiscarding( false ) );
						} }
					>
						{ __( 'Discard changes', 'blubiq' ) }
					</Button>
				</div>
			) }
			{ api.deleteRevisions && (
				<div className="zz-rev__bar">
					<CheckboxControl
						__nextHasNoMarginBottom
						label={
							selected.length
								? sprintf(
										/* translators: %d: Number of selected revisions. */
										__( '%d chosen', 'blubiq' ),
										selected.length
									)
								: __( 'Select all', 'blubiq' )
						}
						checked={ allChosen }
						indeterminate={ selected.length > 0 && ! allChosen }
						onChange={ ( on ) =>
							setChosen(
								on ? revisions.map( ( each ) => each.id ) : []
							)
						}
					/>
					{ selected.length > 0 && (
						<Button
							variant="primary"
							size="small"
							isDestructive
							isBusy={ deleting }
							disabled={ deleting }
							icon={ <Icon name="trash" size={ 14 } /> }
							onClick={ () => void remove() }
						>
							{ __( 'Delete', 'blubiq' ) }
						</Button>
					) }
				</div>
			) }
			<ol className="zz-rev">
				{ revisions.map( ( revision ) => (
					<li
						key={ revision.id }
						className={
							api.deleteRevisions ? 'zz-rev__row' : undefined
						}
					>
						{ api.deleteRevisions && (
							<CheckboxControl
								__nextHasNoMarginBottom
								className="zz-rev__check"
								label={ sprintf(
									/* translators: %d: Version number. */
									__( 'Choose version %d', 'blubiq' ),
									revision.documentVersion
								) }
								checked={ selected.includes( revision.id ) }
								onChange={ ( on ) => toggle( revision.id, on ) }
							/>
						) }
						<button
							type="button"
							className={ `zz-rev__item${
								revision.documentVersion === documentVersion
									? ' is-current'
									: ''
							}` }
							onClick={ () => setOpen( revision ) }
						>
							<span className="zz-rev__title">
								{ revision.label || __( 'Edit', 'blubiq' ) }
								<Badge source={ revision.source } />
							</span>
							<span className="zz-rev__meta">
								{ sprintf(
									/* translators: %d: Version number. */
									__( 'v%d', 'blubiq' ),
									revision.documentVersion
								) }{ ' ' }
								· { revision.author.name } ·{ ' ' }
								{ when( revision.createdAt ) }
							</span>
						</button>
					</li>
				) ) }
			</ol>
			{ open && (
				<RevisionModal
					summary={ open }
					cssUrl={ cssUrl }
					onClose={ () => setOpen( null ) }
				/>
			) }
		</>
	);
}
