




import { __, sprintf } from '../i18n';
import type { DocNode, ZzDocument, DocumentId } from '../api/types';
import { editorConfig } from '../config';

 
function sectionName( node: DocNode ): string {
	return node.label || __( 'unnamed', 'blubiq' );
}

 
const named = ( node: DocNode ): string =>
	sprintf(
		/* translators: 1: Section name, 2: Node ID. */
		__( '“%1$s” (ID %2$s)', 'blubiq' ),
		sectionName( node ),
		node.id
	);







export function insertPoint( document: ZzDocument | null, at: number ): string {
	const sections = document?.root.children ?? [];
	const before = sections[ at - 1 ];
	const after = sections[ at ];
	if ( before && after ) {
		return sprintf(
			/* translators: 1: Section above, 2: Section below (name and ID). */
			__( 'between section %1$s and section %2$s', 'blubiq' ),
			named( before ),
			named( after )
		);
	}
	
	const email = !! editorConfig()?.email;
	if ( after ) {
		return email
			? sprintf(
					/* translators: %s: First section of the email (name and ID). */
					__( 'at the top of the email, above section %s', 'blubiq' ),
					named( after )
				)
			: sprintf(
					/* translators: %s: First section of the page (name and ID). */
					__( 'at the top of the page, above section %s', 'blubiq' ),
					named( after )
				);
	}
	if ( before ) {
		return email
			? sprintf(
					/* translators: %s: Last section of the email (name and ID). */
					__(
						'at the bottom of the email, after section %s',
						'blubiq'
					),
					named( before )
				)
			: sprintf(
					/* translators: %s: Last section of the page (name and ID). */
					__(
						'at the bottom of the page, after section %s',
						'blubiq'
					),
					named( before )
				);
	}
	return email
		? __( 'in the body of the email, which is empty now', 'blubiq' )
		: __( 'on the page, which is empty now', 'blubiq' );
}









export function aiRequest(
	title: string,
	postId: DocumentId,
	document: ZzDocument | null,
	at: number
): string {
	if ( typeof window !== 'undefined' && editorConfig()?.email ) {
		return sprintf(
			/* translators: 1: Email template title, 2: ID, 3: Position in the email (e.g. "between the section … and the section …"). */
			__(
				'In the email template “%1$s” (ID %2$s), %3$s, add a section with three featured products, using the blubiq library’s email sections and only the widgets allowed in emails.',
				'blubiq'
			),
			title,
			String( postId ),
			insertPoint( document, at )
		);
	}
	return sprintf(
		/* translators: 1: Page title, 2: ID, 3: Position on the page (e.g. "between the section … and the section …"). */
		__(
			'On the page “%1$s” (ID %2$s), %3$s, add a section with three services, using the blubiq library sections.',
			'blubiq'
		),
		title,
		String( postId ),
		insertPoint( document, at )
	);
}
