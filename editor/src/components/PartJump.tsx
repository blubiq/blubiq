








import { useEffect, useState } from 'react';
import { __, sprintf } from '../i18n';
import type { EditorConfig } from '../config';
import { editorUrl } from '../library/globalBlocks';
import { sitePartRect } from '../templates/siteParts';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { exitEditor, leaveEditorTo } from './leaveEditor';

type Area = 'header' | 'footer';

type Box = NonNullable< ReturnType< typeof sitePartRect > >;

export interface OtherPart {
	id: number;
	title: string;
	area: Area;
}







export function otherPart( doc: Document, area: Area ): OtherPart | null {
	const other: Area = area === 'header' ? 'footer' : 'header';
	const el = doc.querySelector< HTMLElement >(
		`[data-zz-template="${ other }"][data-zz-template-id]:not([data-zz-editing])`
	);
	const id = Number( el?.dataset.zzTemplateId ?? 0 );
	return el && id > 0
		? { id, title: el.dataset.zzTemplateTitle ?? '', area: other }
		: null;
}






export function partInPage( config: EditorConfig ): Area | null {
	const type = config.template?.type;
	return ( type === 'header' || type === 'footer' ) && config.template?.inPage
		? type
		: null;
}

 
const PAGE_CONTEXT = '[data-zz-context]';

 
const EDITING_PART = '[data-zz-template][data-zz-editing]';






export function pageContextRect( doc: Document ): Box | null {
	const el = doc.querySelector( PAGE_CONTEXT );
	return el ? sitePartRect( el ) : null;
}

const inside = ( box: Box | null, x: number, y: number ) =>
	!! box &&
	x >= box.left &&
	x <= box.left + box.width &&
	y >= box.top &&
	y <= box.top + box.height;










export function pageContextAt( doc: Document, x: number, y: number ): boolean {
	const part = doc.querySelector( EDITING_PART );
	return (
		inside( pageContextRect( doc ), x, y ) &&
		! inside( part ? sitePartRect( part ) : null, x, y )
	);
}







export const partUrl = ( id: number, exitUrl: string ): string =>
	editorUrl( id, exitUrl );

 
function useOtherPart( area: Area | null ): OtherPart | null {
	const [ part, setPart ] = useState< OtherPart | null >( null );
	useEffect( () => {
		if ( ! area ) {
			return;
		}
		let frame: HTMLIFrameElement | null = null;
		const read = () => {
			const doc = frame?.contentDocument;
			if ( doc?.body ) {
				setPart( otherPart( doc, area ) );
			}
		};
		const attach = () => {
			const found =
				document.querySelector< HTMLIFrameElement >(
					'.zz-canvas__frame'
				);
			if ( found !== frame ) {
				frame?.removeEventListener( 'load', read );
				frame = found;
				frame?.addEventListener( 'load', read );
			}
			read();
		};
		attach();
		
		const timer = window.setInterval( attach, 1500 );
		return () => {
			window.clearInterval( timer );
			frame?.removeEventListener( 'load', read );
		};
	}, [ area ] );
	return part;
}

export function PartJump( { config }: { config: EditorConfig } ) {
	const area = partInPage( config );
	const part = useOtherPart( area );
	if ( ! area ) {
		return null;
	}
	
	
	const pageTip = config.returnTo
		? sprintf(
				/* translators: %s: Page title. */
				__(
					'Go back to editing the page “%s”. If you have changes to save, you’ll be asked first.',
					'blubiq'
				),
				config.returnTo
			)
		: __(
				'Go back to editing the page. If you have changes to save, you’ll be asked first.',
				'blubiq'
			);
	const label =
		part?.area === 'footer'
			? __( 'Footer', 'blubiq' )
			: __( 'Header', 'blubiq' );
	const tip = part
		? sprintf(
				/* translators: 1: Header or Footer, 2: Template name. */
				__(
					'Edit %1$s “%2$s” while staying on this page. Your work here is saved first.',
					'blubiq'
				),
				part.area === 'footer'
					? __( 'the footer', 'blubiq' )
					: __( 'the header', 'blubiq' ),
				part.title || __( '(untitled)', 'blubiq' )
			)
		: '';
	return (
		<>
			<Tooltip text={ pageTip } wrap contents>
				<button
					type="button"
					className="zz-topbar__part-jump zz-topbar__part-jump--page"
					aria-label={ pageTip }
					onClick={ () => void exitEditor() }
				>
					<Icon name="arrow-left" size={ 14 } />
					<span>{ __( 'Page', 'blubiq' ) }</span>
				</button>
			</Tooltip>
			{ part && (
				<Tooltip text={ tip } wrap contents>
					<button
						type="button"
						className="zz-topbar__part-jump"
						aria-label={ tip }
						onClick={ () =>
							void leaveEditorTo(
								partUrl( part.id, config.exitUrl )
							)
						}
					>
						<Icon
							name={
								part.area === 'footer'
									? 'arrow-down'
									: 'arrow-up'
							}
							size={ 14 }
						/>
						<span>{ label }</span>
					</button>
				</Tooltip>
			) }
		</>
	);
}
