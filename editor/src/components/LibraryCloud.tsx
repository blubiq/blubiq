






import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __, sprintf } from '../i18n';
import type { SectionSummary } from '../api/types';
import { typeLabel } from '../canvas/nodes';
import { describeNode, locate } from '../document/tree';
import { categoryLabels } from '../library/categories';
import {
	agencyId,
	agencyTip,
	badgeTip,
	offerText,
	upgradeLabel,
	type LibraryOffer,
	type PlanBadge as Badge,
} from '../library/cloudLibrary';
import { useEditorStore } from '../store';
import { zzConfirm, zzPrompt } from '../ui/confirm';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { ToggleControl } from '../ui/Switch';
import { TagField } from '../ui/TagField';
import { Tooltip } from '../ui/Tooltip';
import '../ui/prompt.css';

 
const errorText = ( error: unknown ) =>
	error instanceof Error && error.message
		? error.message
		: __( 'Something went wrong: try again.', 'blubiq' );










export function PlanBadge( {
	badge,
	locked,
}: {
	badge: Badge;
	locked: boolean;
} ) {
	return (
		<span className={ `zz-sections__plan${ locked ? ' is-locked' : '' }` }>
			{ locked && <Icon name="lock" size={ 11 } /> }
			{ badge }
		</span>
	);
}

 
export function PlanBadgeTip( { badge }: { badge: Badge } ) {
	return (
		<Tooltip text={ badgeTip( badge ) } contents>
			<PlanBadge badge={ badge } locked={ false } />
		</Tooltip>
	);
}







export function LibraryOfferModal() {
	const offer = useEditorStore( ( s ) => s.libraryOffer );
	const setOffer = useEditorStore( ( s ) => s.setLibraryOffer );
	if ( ! offer ) {
		return null;
	}
	return <OfferModal offer={ offer } onClose={ () => setOffer( null ) } />;
}










export function OfferModal( {
	offer,
	onClose: close,
}: {
	offer: LibraryOffer;
	onClose: () => void;
} ) {
	return (
		<Modal
			title={ offer.title }
			onRequestClose={ close }
			size="small"
			className="zz-modal zz-library-offer"
		>
			{ offer.thumbnail && (
				<span className="zz-library-offer__thumb">
					<img src={ offer.thumbnail } alt="" />
				</span>
			) }
			<p>
				<PlanBadge badge={ offer.badge } locked />{ ' ' }
				{ offerText( offer.kind, offer.badge ) }
			</p>
			{ ! offer.buyUrl && (
				<p className="zz-library-offer__note">
					{ __(
						'To upgrade to a higher plan, open Settings › License in the WordPress dashboard.',
						'blubiq'
					) }
				</p>
			) }
			<div className="zz-modal__actions">
				<Button variant="tertiary" onClick={ close }>
					{ __( 'Close', 'blubiq' ) }
				</Button>
				{ offer.buyUrl && (
					<Button
						variant="primary"
						href={ offer.buyUrl }
						target="_blank"
						rel="noopener noreferrer"
						onClick={ close }
					>
						{ upgradeLabel( offer.badge ) }
					</Button>
				) }
			</div>
		</Modal>
	);
}





export function CloudConsentRow() {
	const setConsent = useEditorStore( ( s ) => s.setLibraryConsent );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ busy, setBusy ] = useState( false );
	return (
		<div className="zz-sections__cloud">
			<ToggleControl
				label={ __( 'Also show the cloud library sections', 'blubiq' ) }
				checked={ busy }
				disabled={ busy }
				onChange={ ( on ) => {
					if ( ! on ) {
						return;
					}
					setBusy( true );
					setConsent( true )
						.catch( ( error ) =>
							showNotice( errorText( error ), 6000 )
						)
						.finally( () => setBusy( false ) );
				} }
			/>
		</div>
	);
}











export function AgencyCard( {
	section,
	canManage,
	item,
}: {
	section: SectionSummary;
	canManage: boolean;
	item: React.ButtonHTMLAttributes< HTMLButtonElement >;
} ) {
	const api = useEditorStore( ( s ) => s.api );
	const reload = useEditorStore( ( s ) => s.reloadSections );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const id = agencyId( section.name );

	const rename = async () => {
		if ( ! id || ! api.updateShared ) {
			return;
		}
		const name = await zzPrompt(
			{
				title: __( 'Rename the section', 'blubiq' ),
				text: __(
					'The new name shows on all the sites connected to the agency library.',
					'blubiq'
				),
				confirmLabel: __( 'Rename', 'blubiq' ),
				tone: 'info',
			},
			{ label: __( 'Name', 'blubiq' ), value: section.title }
		);
		if ( ! name?.trim() || name.trim() === section.title ) {
			return;
		}
		try {
			await api.updateShared( id, { name: name.trim() } );
			await reload();
			showNotice( __( 'Section renamed', 'blubiq' ) );
		} catch ( error ) {
			showNotice( errorText( error ), 6000 );
		}
	};

	const remove = async () => {
		if ( ! id || ! api.deleteShared ) {
			return;
		}
		const confirmed = await zzConfirm( {
			title: sprintf(
				/* translators: %s: Section name. */
				__( 'Delete “%s” from the agency library?', 'blubiq' ),
				section.title
			),
			text: __(
				'It disappears from all the connected sites. Pages where it was already added don’t change.',
				'blubiq'
			),
			confirmLabel: __( 'Delete', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! confirmed ) {
			return;
		}
		try {
			await api.deleteShared( id );
			await reload();
			showNotice( __( 'Section deleted', 'blubiq' ) );
		} catch ( error ) {
			showNotice( errorText( error ), 6000 );
		}
	};

	return (
		<div className="zz-sections__agency">
			<Tooltip text={ agencyTip( section ) } side="top" contents wrap>
				<button
					type="button"
					className="zz-sections__item zz-sections__card"
					{ ...item }
				>
					<span
						className="zz-sections__thumb is-agency"
						aria-hidden="true"
					>
						<Icon name="users" size={ 26 } />
					</span>
					<span className="zz-sections__title">
						{ section.title }
					</span>
					{ section.site?.name && (
						<span className="zz-sections__card-variant">
							{ section.site.name }
						</span>
					) }
				</button>
			</Tooltip>
			{ canManage && id && (
				<span className="zz-sections__agency-actions">
					<Tooltip text={ __( 'Rename', 'blubiq' ) }>
						<Button
							size="small"
							variant="secondary"
							icon={ <Icon name="pencil" size={ 14 } /> }
							aria-label={ sprintf(
								/* translators: %s: Section name. */
								__( 'Rename “%s”', 'blubiq' ),
								section.title
							) }
							onClick={ () => void rename() }
						/>
					</Tooltip>
					<Tooltip text={ __( 'Delete', 'blubiq' ) }>
						<Button
							size="small"
							variant="primary"
							isDestructive
							icon={ <Icon name="trash" size={ 14 } /> }
							aria-label={ sprintf(
								/* translators: %s: Section name. */
								__( 'Delete “%s”', 'blubiq' ),
								section.title
							) }
							onClick={ () => void remove() }
						/>
					</Tooltip>
				</span>
			) }
		</div>
	);
}






export function SaveToAgencyModal() {
	const nodeId = useEditorStore( ( s ) => s.sharedSaveFor );
	const setFor = useEditorStore( ( s ) => s.setSharedSaveFor );
	const node = useEditorStore( ( s ) =>
		nodeId ? locate( s.document, nodeId )?.node : undefined
	);
	if ( ! nodeId || ! node ) {
		return null;
	}
	return (
		<SaveToAgencyForm
			key={ nodeId }
			nodeId={ nodeId }
			initialName={
				node.label?.trim() || describeNode( node, typeLabel )
			}
			onClose={ () => setFor( null ) }
		/>
	);
}

function SaveToAgencyForm( {
	nodeId,
	initialName,
	onClose,
}: {
	nodeId: string;
	initialName: string;
	onClose: () => void;
} ) {
	const api = useEditorStore( ( s ) => s.api );
	const postId = useEditorStore( ( s ) => s.postId );
	const saveNow = useEditorStore( ( s ) => s.saveNow );
	const reload = useEditorStore( ( s ) => s.reloadSections );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ name, setName ] = useState( initialName );
	const [ category, setCategory ] = useState( 'content' );
	const [ tags, setTags ] = useState< string[] >( [] );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	
	const options = categoryLabels()
		.filter( ( [ key ] ) => key !== 'email' )
		.map( ( [ value, label ] ) => ( { value, label } ) );

	const save = async () => {
		if ( ! api.saveShared ) {
			return;
		}
		setBusy( true );
		setError( null );
		try {
			if ( ! ( await saveNow() ) ) {
				throw new Error(
					__( 'The page wasn’t saved: try again shortly.', 'blubiq' )
				);
			}
			await api.saveShared( {
				postId,
				nodeId,
				name: name.trim(),
				category,
				tags,
			} );
			onClose();
			showNotice( __( 'Saved to the agency library', 'blubiq' ) );
			await reload().catch( () => {} );
		} catch ( e ) {
			setError( errorText( e ) );
			setBusy( false );
		}
	};

	return (
		<Modal
			title={ __( 'Save to the agency library', 'blubiq' ) }
			onRequestClose={ onClose }
			size="small"
			className="zz-modal zz-agency-save"
		>
			<form
				onSubmit={ ( event ) => {
					event.preventDefault();
					if ( name.trim() && ! busy ) {
						void save();
					}
				} }
			>
				<p>
					{ __(
						'The section, with its images, can be added on all the sites connected to the agency library.',
						'blubiq'
					) }
				</p>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Name', 'blubiq' ) }
					value={ name }
					onChange={ setName }
				/>
				<Select
					label={ __( 'Category', 'blubiq' ) }
					value={ category }
					options={ options }
					onChange={ setCategory }
				/>
				<TagField
					label={ __( 'Tags', 'blubiq' ) }
					values={ tags }
					onChange={ setTags }
					max={ 20 }
					phrases
					placeholder={ __( 'E.g. restaurant, dark', 'blubiq' ) }
				/>
				{ error && (
					<Notice status="error" isDismissible={ false }>
						{ error }
					</Notice>
				) }
				<div className="zz-modal__actions">
					<Button variant="tertiary" onClick={ onClose }>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						type="submit"
						isBusy={ busy }
						disabled={ busy || ! name.trim() }
					>
						{ __( 'Save', 'blubiq' ) }
					</Button>
				</div>
			</form>
		</Modal>
	);
}
