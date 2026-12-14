




import { useState } from 'react';
import { Button } from '../ui/Button';
import { CheckboxControl } from '../ui/CheckboxControl';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __, sprintf } from '../i18n';
import { deleteNode } from '../document/actions';
import { locate } from '../document/tree';
import { getEditorStore, useEditorStore } from '../store';
import {
	createSitePart,
	FULL_WIDTH_LAYOUT,
	hidesSiteParts,
	type Placement,
	placementConditions,
	type SiteArea,
} from '../templates/siteParts';
import { Icon } from '../ui/Icon';
import { LabelWithHelp } from '../ui/InfoTip';
import { ContentSearch } from './ContentSearch';
import { editorConfig } from '../config';
import { method } from '../api/current';

export function SitePartModal( {
	sectionId,
	area,
	onClose,
}: {
	sectionId: string;
	area: SiteArea;
	onClose: () => void;
} ) {
	const postId = useEditorStore( ( s ) => s.postId );
	const section = useEditorStore(
		( s ) => locate( s.document, sectionId )?.node
	);
	const [ title, setTitle ] = useState< string >(
		area === 'header' ? __( 'Header', 'blubiq' ) : __( 'Footer', 'blubiq' )
	);
	const sectionName = section?.label ?? __( 'Section', 'blubiq' );
	const [ placement, setPlacement ] = useState< Placement >( 'all' );
	const [ pages, setPages ] = useState< { id: number; title: string }[] >(
		[]
	);
	const [ remove, setRemove ] = useState( true );
	
	const layout = editorConfig()?.pageLayout;
	const canvas = hidesSiteParts( layout );
	const [ showHere, setShowHere ] = useState( true );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );

	const choices: [ Placement, string, string ][] = [
		[
			'all',
			__( 'Across the whole site', 'blubiq' ),
			__( 'In place of the theme’s one, on every page.', 'blubiq' ),
		],
		[
			'page',
			__( 'On this page only', 'blubiq' ),
			__( 'The other pages keep their own.', 'blubiq' ),
		],
		[
			'pages',
			__( 'On pages I choose', 'blubiq' ),
			__( 'Search pages or posts by name.', 'blubiq' ),
		],
	];

	const create = async () => {
		setBusy( true );
		setError( null );
		try {
			const state = getEditorStore().getState();
			
			if ( ! ( await state.saveNow() ) ) {
				throw new Error(
					__( 'The page isn’t saved: try again shortly.', 'blubiq' )
				);
			}
			const template = await createSitePart( {
				area,
				title: title.trim(),
				postId,
				nodeId: sectionId,
				conditions: placementConditions(
					placement,
					postId,
					pages.map( ( page ) => page.id )
				),
			} );
			onClose();
			if ( remove ) {
				deleteNode( sectionId );
				await state.saveNow();
			}
			if ( canvas && showHere && layout ) {
				try {
					await method( state.api, 'setPageTemplate' )(
						layout.restPath,
						FULL_WIDTH_LAYOUT
					);
					
					layout.value = FULL_WIDTH_LAYOUT;
				} catch {
					state.showNotice(
						__(
							'Layout not changed: choose “Full width” in the page settings.',
							'blubiq'
						),
						6000
					);
					state.refreshCanvas();
					return;
				}
			}
			
			state.refreshCanvas();
			state.showNotice(
				remove
					? sprintf(
							/* translators: %s: Template name, e.g. Header. */
							__(
								'“%s” is active. Publish the page to remove the section from the site too.',
								'blubiq'
							),
							template.title
						)
					: sprintf(
							/* translators: %s: Template name, e.g. Header. */
							__(
								'“%s” is active. To edit it, click it on the page.',
								'blubiq'
							),
							template.title
						),
				6000
			);
		} catch ( e ) {
			setError( ( e as Error ).message );
			setBusy( false );
		}
	};

	return (
		<Modal
			title={
				area === 'header'
					? __( 'Use as the site header', 'blubiq' )
					: __( 'Use as the site footer', 'blubiq' )
			}
			onRequestClose={ onClose }
			className="zz-modal zz-site-part"
		>
			<p>
				{ area === 'header'
					? sprintf(
							/* translators: %s: Section name. */
							__(
								'The section “%s” becomes the site header: you edit it once and it changes everywhere it appears.',
								'blubiq'
							),
							sectionName
						)
					: sprintf(
							/* translators: %s: Section name. */
							__(
								'The section “%s” becomes the site footer: you edit it once and it changes everywhere it appears.',
								'blubiq'
							),
							sectionName
						) }
			</p>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Name', 'blubiq' ) }
				value={ title }
				onChange={ setTitle }
			/>
			<fieldset className="zz-site-part__where">
				<legend>{ __( 'Where it appears', 'blubiq' ) }</legend>
				{ choices.map( ( [ value, label, help ] ) => (
					<div key={ value } className="zz-site-part__choice">
						<input
							id={ `zz-site-part-${ value }` }
							type="radio"
							name="zz-site-part-where"
							value={ value }
							checked={ placement === value }
							aria-describedby={ `zz-site-part-${ value }-help` }
							onChange={ () => setPlacement( value ) }
						/>
						<span className="zz-site-part__text">
							<label htmlFor={ `zz-site-part-${ value }` }>
								{ label }
							</label>
							<small id={ `zz-site-part-${ value }-help` }>
								{ help }
							</small>
						</span>
					</div>
				) ) }
			</fieldset>
			{ placement === 'pages' && (
				<div className="zz-site-part__pages">
					<ul className="zz-conditions__rules">
						{ pages.map( ( page ) => (
							<li key={ page.id }>
								{ page.title }
								<Button
									size="small"
									icon={ <Icon name="x" /> }
									label={ __( 'Remove', 'blubiq' ) }
									onClick={ () =>
										setPages(
											pages.filter(
												( p ) => p.id !== page.id
											)
										)
									}
								/>
							</li>
						) ) }
					</ul>
					<ContentSearch
						onPick={ ( id, name ) =>
							setPages(
								pages.some( ( p ) => p.id === id )
									? pages
									: [ ...pages, { id, title: name } ]
							)
						}
					/>
				</div>
			) }
			{ canvas && (
				<CheckboxControl
					__nextHasNoMarginBottom
					label={
						(
							<LabelWithHelp
								label={ __(
									'Show the site header and footer on this page',
									'blubiq'
								) }
								help={
									showHere
										? __(
												'The page is in “Canvas”, with no header or footer: switch to “Full width”.',
												'blubiq'
											)
										: __(
												'With “Canvas” on this page it won’t show.',
												'blubiq'
											)
								}
							/>
						 ) as unknown as string
					}
					checked={ showHere }
					onChange={ setShowHere }
				/>
			) }
			<CheckboxControl
				__nextHasNoMarginBottom
				label={
					(
						<LabelWithHelp
							label={ __(
								'Remove the section from this page',
								'blubiq'
							) }
							help={ __(
								'Otherwise it would appear twice on this page.',
								'blubiq'
							) }
						/>
					 ) as unknown as string
				}
				checked={ remove }
				onChange={ setRemove }
			/>
			<p className="zz-site-part__note">
				{ __(
					'Conditions can be changed later, by right-clicking the header or footer, or from blubiq → Templates.',
					'blubiq'
				) }
			</p>
			<div className="zz-modal__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={
						busy ||
						! title.trim() ||
						( placement === 'pages' && ! pages.length )
					}
					onClick={ () => void create() }
				>
					{ area === 'header'
						? __( 'Create the header', 'blubiq' )
						: __( 'Create the footer', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}
