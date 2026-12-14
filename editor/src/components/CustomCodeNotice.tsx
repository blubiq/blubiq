








import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { __, sprintf, _x } from '../i18n';
import type { DocNode, Operation } from '../api/types';
import { canvasNode } from '../canvas/frame';
import {
	codeConflicts,
	hidingDeclarations,
	withoutProperties,
} from '../canvas/customCode';

 
function keyLabel( key: string ): string {
	const labels: Record< string, string > = {
		background: __( 'Background', 'blubiq' ),
		padding: _x( 'Padding', 'custom code notice, inner spacing', 'blubiq' ),
		margin: __( 'Margins', 'blubiq' ),
		radius: __( 'Corners', 'blubiq' ),
		border: __( 'Border', 'blubiq' ),
		shadow: __( 'Shadow', 'blubiq' ),
		color: __( 'Color', 'blubiq' ),
		typography: __( 'Typography', 'blubiq' ),
		textAlign: __( 'Text alignment', 'blubiq' ),
		width: __( 'Width', 'blubiq' ),
		maxWidth: __( 'Maximum width', 'blubiq' ),
		height: __( 'Height', 'blubiq' ),
		minHeight: __( 'Minimum height', 'blubiq' ),
		opacity: __( 'Opacity', 'blubiq' ),
		gap: __( 'Space between elements', 'blubiq' ),
		direction: __( 'Direction', 'blubiq' ),
		justify: __( 'Distribution', 'blubiq' ),
		align: __( 'Alignment', 'blubiq' ),
		overflow: __( 'Overflow', 'blubiq' ),
		position: __( 'Position', 'blubiq' ),
	};
	return labels[ key ] ?? key;
}






function invisibleInCanvas( id: string ): boolean {
	const el = canvasNode( id );
	const view = el?.ownerDocument.defaultView;
	if ( ! el || ! view ) {
		return false;
	}
	const rect = el.getBoundingClientRect();
	const style = view.getComputedStyle( el );
	return (
		( rect.width < 1 && rect.height < 1 ) ||
		style.visibility === 'hidden' ||
		Number( style.opacity ) === 0
	);
}

export function CustomCodeNotice( {
	node,
	canEdit,
	run,
}: {
	node: DocNode;
	 
	canEdit: boolean;
	run: ( operations: Operation[], label: string ) => void;
} ) {
	const style = node.style as Record< string, unknown > | undefined;
	const css = typeof style?.customCss === 'string' ? style.customCss : '';
	const js = typeof style?.customJs === 'string' ? style.customJs : '';
	const conflicts = codeConflicts( style );
	const hiding = hidingDeclarations( css );
	
	const [ hidden, setHidden ] = useState( false );
	useEffect( () => {
		if ( ! css.trim() && ! js.trim() ) {
			setHidden( false );
			return;
		}
		const timer = setTimeout(
			() => setHidden( invisibleInCanvas( node.id ) ),
			600
		);
		return () => clearTimeout( timer );
	}, [ node, css, js ] );

	if ( ! conflicts.length && ! hiding.length && ! ( hidden && js.trim() ) ) {
		return null;
	}

	const fix = () => {
		let next = css;
		const normal = conflicts
			.filter( ( c ) => ! c.hover )
			.flatMap( ( c ) => c.properties );
		const hover = conflicts
			.filter( ( c ) => c.hover )
			.flatMap( ( c ) => c.properties );
		if ( normal.length ) {
			next = withoutProperties( next, normal );
		}
		if ( hover.length ) {
			next = withoutProperties( next, hover, true );
		}
		run(
			[
				next.trim()
					? {
							op: 'update',
							nodeId: node.id,
							set: { 'style.customCss': next },
						}
					: {
							op: 'update',
							nodeId: node.id,
							unset: [ 'style.customCss' ],
						},
			],
			__( 'Element CSS: panel properties removed', 'blubiq' )
		);
	};

	return (
		<div className="zz-inspector__code-notice">
			{ conflicts.length > 0 && (
				<Notice status="warning" isDismissible={ false }>
					<p>
						{ sprintf(
							/* translators: %s: Panel entries with the CSS properties. */
							__(
								'The CSS of this element already sets: %s. For these settings the panel choices are not visible, in the editor and on the site.',
								'blubiq'
							),
							conflicts
								.map(
									( c ) =>
										`${ keyLabel( c.key ) }${
											c.hover
												? ` ${ __(
														'(on hover)',
														'blubiq'
													) }`
												: ''
										} (${ c.properties.join( ', ' ) })`
								)
								.join( '; ' )
						) }
					</p>
					{ canEdit && (
						<Button
							variant="secondary"
							size="compact"
							onClick={ fix }
						>
							{ __( 'Use the panel settings', 'blubiq' ) }
						</Button>
					) }
				</Notice>
			) }
			{ hiding.length > 0 && (
				<Notice status="warning" isDismissible={ false }>
					{ sprintf(
						/* translators: %s: CSS properties that hide the element. */
						__(
							"The CSS of this element hides it (%s): that's why you don't see it. Change it in Advanced › Custom code.",
							'blubiq'
						),
						hiding.join( ', ' )
					) }
				</Notice>
			) }
			{ hidden && js.trim() !== '' && hiding.length === 0 && (
				<Notice status="info" isDismissible={ false }>
					{ __(
						'In the editor the element is not visible: its JavaScript (Advanced › Custom code) runs only on the site. If the code is what shows or animates it, here it stays as it is before. Check it in the preview.',
						'blubiq'
					) }
				</Notice>
			) }
		</div>
	);
}
