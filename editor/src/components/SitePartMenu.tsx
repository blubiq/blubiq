




import { useMemo, useState } from 'react';
import { MenuGroup, MenuItem, NavigableMenu } from '../ui/Menu';
import { Popover } from '../ui/Popover';
import { __, sprintf } from '../i18n';
import type { EditorConfig } from '../config';
import { getEditorStore, useEditorStore } from '../store';
import {
	areaLabel,
	forConditions,
	getTemplate,
	withoutPage,
} from '../templates/siteParts';
import { ConditionsModal } from './ConditionsModal';
import { editorUrl } from '../library/globalBlocks';
import { leaveEditorTo } from './leaveEditor';
import { editorConfig } from '../config';
import { method } from '../api/current';

type ConditionsTemplate = NonNullable< EditorConfig[ 'template' ] >;

export function SitePartMenu() {
	const menu = useEditorStore( ( s ) => s.sitePartMenu );
	const close = useEditorStore( ( s ) => s.closeSitePartMenu );
	const postId = useEditorStore( ( s ) => s.postId );
	const api = useEditorStore( ( s ) => s.api );
	const [ conditions, setConditions ] = useState< ConditionsTemplate | null >(
		null
	);
	const options = editorConfig()?.siteParts;

	const anchor = useMemo(
		() =>
			menu
				? {
						getBoundingClientRect: () =>
							new DOMRect( menu.x, menu.y, 0, 0 ),
					}
				: null,
		[ menu ]
	);
	const notify = ( message: string ) =>
		getEditorStore().getState().showNotice( message, 4000 );
	const failed = ( error: unknown ) =>
		notify( ( error as Error ).message ?? String( error ) );

	const edit = async ( id: number ) => {
		close();
		
		await leaveEditorTo( editorUrl( id, window.location.href ) );
	};
	const openConditions = async ( id: number ) => {
		close();
		if ( ! options ) {
			return;
		}
		try {
			setConditions( forConditions( await getTemplate( id ), options ) );
		} catch ( error ) {
			failed( error );
		}
	};
	const hideHere = async ( id: number, area: 'header' | 'footer' ) => {
		close();
		try {
			const template = await getTemplate( id );
			await method( api, 'updateTemplate' )( id, {
				conditions: withoutPage( template.conditions, postId ),
			} );
			getEditorStore().getState().refreshCanvas();
			notify(
				area === 'header'
					? __(
							'Header hidden on this page: you can bring it back from the template conditions.',
							'blubiq'
						)
					: __(
							'Footer hidden on this page: you can bring it back from the template conditions.',
							'blubiq'
						)
			);
		} catch ( error ) {
			failed( error );
		}
	};

	return (
		<>
			{ menu && anchor && (
				<Popover
					anchor={ anchor }
					placement="bottom-start"
					onClose={ close }
					onFocusOutside={ close }
					className="zz-node-menu"
				>
					<p className="zz-node-menu__title">
						{ sprintf(
							/* translators: 1: Site header or Site footer, 2: Template name. */
							__( '%1$s: %2$s', 'blubiq' ),
							areaLabel( menu.area ),
							menu.title
						) }
					</p>
					<NavigableMenu aria-label={ areaLabel( menu.area ) }>
						<MenuGroup>
							<MenuItem onClick={ () => void edit( menu.id ) }>
								{ menu.area === 'header'
									? __( 'Edit the header', 'blubiq' )
									: __( 'Edit the footer', 'blubiq' ) }
							</MenuItem>
							{ options && (
								<MenuItem
									onClick={ () =>
										void openConditions( menu.id )
									}
								>
									{ __(
										'Where it appears (conditions)…',
										'blubiq'
									) }
								</MenuItem>
							) }
						</MenuGroup>
						{ options && (
							<MenuGroup>
								<MenuItem
									onClick={ () =>
										void hideHere( menu.id, menu.area )
									}
								>
									{ __( 'Hide on this page', 'blubiq' ) }
								</MenuItem>
							</MenuGroup>
						) }
					</NavigableMenu>
				</Popover>
			) }
			{ conditions && (
				<ConditionsModal
					template={ conditions }
					onClose={ () => setConditions( null ) }
					onSaved={ ( _saved, summary ) => {
						setConditions( null );
						getEditorStore().getState().refreshCanvas();
						notify(
							sprintf(
								/* translators: %s: Where the template appears, e.g. Whole site. */
								__( 'Now showing: %s', 'blubiq' ),
								summary
							)
						);
					} }
				/>
			) }
		</>
	);
}
