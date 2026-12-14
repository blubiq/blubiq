







import { useEffect, useMemo, useRef } from 'react';
import { __ } from '../i18n';
import { area } from '../api/current';
import type { DocNode, Operation } from '../api/types';
import { applyStyleUpdate } from '../design/themeStyle';
import { ColorControl } from '../inspector/ColorControl';
import { useEditorStore } from '../store';
import { Details } from '../ui/Collapse';
import { GroupGuide } from './GroupGuide';
import { canvasDocument, onCanvasLoad } from './canvasLive';
import { StylePanel } from './StylePanel';

type Values = Record< string, unknown >;








export function placeSiteEffect( doc: Document, html: string ): void {
	doc.querySelectorAll( '.zz-bg--site' ).forEach( ( el ) => el.remove() );
	if ( html ) {
		
		doc.body.insertAdjacentHTML( 'afterbegin', html );
	}
}







function useSiteEffectPreview( effect: unknown ): void {
	const html = useRef< string | null >( null );
	const key = JSON.stringify( effect ?? null );
	useEffect( () => {
		const timer = setTimeout( () => {
			const ask: Promise< { html: string } > =
				effect && typeof effect === 'object'
					? Promise.resolve().then( () =>
							area( 'site' ).backgroundPreview( effect )
						)
					: Promise.resolve( { html: '' } );
			void ask
				.then( ( result ) => {
					html.current = result.html;
					const doc = canvasDocument();
					if ( doc ) {
						placeSiteEffect( doc, result.html );
					}
				} )
				.catch( () => {} );
		}, 200 );
		return () => clearTimeout( timer );
		// eslint-disable-next-line react-hooks/exhaustive-deps -- La chiave è il JSON dell'effetto.
	}, [ key ] );
	
	useEffect(
		() =>
			onCanvasLoad( ( doc ) => {
				if ( html.current !== null ) {
					placeSiteEffect( doc, html.current );
				}
			} ),
		[]
	);
}

export function SiteBackground( {
	values,
	onStyle,
	onBrowser,
}: {
	 
	values: Values | undefined;
	 
	onStyle: ( style: Values | undefined ) => void;
	 
	onBrowser: ( color: string | undefined ) => void;
} ) {
	const device = useEditorStore( ( s ) => s.device );
	const style = values?.style as Values | undefined;
	useSiteEffectPreview( ( style?.background as Values | undefined )?.effect );
	
	const node = useMemo(
		(): DocNode =>
			( {
				id: 'zz-theme-background',
				type: 'page',
				props: {},
				style: style ?? {},
			} ) as DocNode,
		[ style ]
	);
	const run = ( operations: Operation[] ) => {
		let next = style;
		for ( const operation of operations ) {
			if ( operation.op === 'update' ) {
				next = applyStyleUpdate(
					next,
					operation as { set?: Values; unset?: string[] }
				);
			}
		}
		
		onStyle(
			next?.background ? { background: next.background } : undefined
		);
	};
	const browserTitle = __( 'Browser bar', 'blubiq' );
	return (
		<>
			<StylePanel
				node={ node }
				device={ device }
				run={ run }
				hint={ () => null }
				tab="style"
				scope="theme"
				only={ [ __( 'Background', 'blubiq' ) ] }
			/>
			<div className="zz-style">
				<Details
					className="zz-style__group"
					summaryClassName="zz-style__title"
					summary={ browserTitle }
					aside={ <GroupGuide title={ browserTitle } /> }
					defaultOpen={ false }
				>
					<div className="zz-style__fields zz-stagger">
						<ColorControl
							label={ __( 'Bar color', 'blubiq' ) }
							help={ __(
								'On Android phones (Chrome) and in Safari, the bar with the address takes this color. Empty: the browser’s own.',
								'blubiq'
							) }
							value={ values?.browser as string | undefined }
							free
							onChange={ onBrowser }
						/>
					</div>
				</Details>
			</div>
		</>
	);
}
