



import { __ } from '../i18n';
import { CopyField } from '../ui/CopyBlock';










export function CopyCode( {
	text,
	what,
}: {
	text: string;
	what?: string;
	 
	label?: string;
	doneLabel?: string;
} ) {
	return (
		<CopyField
			text={ text }
			what={ what ?? __( 'the shortcode', 'blubiq' ) }
		/>
	);
}
