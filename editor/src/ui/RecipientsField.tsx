





import { __ } from '../i18n';
import { TagField } from './TagField';

export interface AdminUser {
	id: number;
	name: string;
	email: string;
}

 
export const isEmail = ( value: string ): boolean =>
	/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test( value );

 
export const emailsOf = ( raw: string ): string[] =>
	raw
		.split( /[\s,;]+/ )
		.map( ( item ) => item.trim() )
		.filter( Boolean );












export function EmailsField( {
	label,
	info,
	value,
	onChange,
	placeholder,
}: {
	label: string;
	info?: string;
	value: string;
	onChange: ( value: string ) => void;
	placeholder?: string;
} ) {
	return (
		<TagField
			label={ label }
			info={ info }
			values={ emailsOf( value ) }
			onChange={ ( values ) => onChange( values.join( ', ' ) ) }
			normalize={ ( item ) => item.trim().toLowerCase() }
			validate={ ( item ) =>
				isEmail( item )
					? null
					: __( 'Enter a valid email address.', 'blubiq' )
			}
			max={ 10 }
			placeholder={ placeholder ?? 'nome@esempio.it' }
		/>
	);
}












export function RecipientsField( {
	admins,
	adminIds,
	siteEmail,
	onAdmins,
	emails,
	onEmails,
}: {
	admins: AdminUser[];
	adminIds: number[];
	siteEmail?: string;
	onAdmins: ( ids: number[] ) => void;
	emails: string;
	onEmails: ( value: string ) => void;
} ) {
	const labelOf = ( admin: AdminUser ) =>
		`${ admin.name } (${ admin.email })`;
	const valid = adminIds.filter( ( id ) =>
		admins.some( ( admin ) => admin.id === id )
	);
	
	const fallback =
		admins.find( ( admin ) => admin.email === siteEmail ) ?? admins[ 0 ];
	const chosen = valid.length ? valid : ( fallback && [ fallback.id ] ) || [];
	const labels = chosen
		.map( ( id ) => admins.find( ( admin ) => admin.id === id ) )
		.filter( ( admin ): admin is AdminUser => !! admin )
		.map( labelOf );

	return (
		<div className="zz-recipients">
			<TagField
				label={ __( 'Administrators', 'blubiq' ) }
				info={ __(
					'Who manages the site and receives the notices: at least one always stays. Choose from the dropdown next to it; a click on one already chosen removes it.',
					'blubiq'
				) }
				lines
				values={ labels }
				suggestions={ admins.map( labelOf ) }
				suggestionsLabel={ __( 'Choose an administrator…', 'blubiq' ) }
				validate={ ( item ) =>
					admins.some( ( admin ) => labelOf( admin ) === item )
						? null
						: __(
								'Choose an administrator from the list.',
								'blubiq'
							)
				}
				onChange={ ( next ) => {
					const ids = next
						.map(
							( item ) =>
								admins.find(
									( admin ) => labelOf( admin ) === item
								)?.id
						)
						.filter( ( id ): id is number => !! id );
					
					if ( ids.length ) {
						onAdmins( ids );
					}
				} }
				placeholder={ __( 'Choose from the dropdown…', 'blubiq' ) }
			/>
			<EmailsField
				label={ __( 'Other addresses', 'blubiq' ) }
				info={ __(
					'Besides the administrators, up to 10 addresses: a collaborator, the agency, a shared mailbox. Enter or the comma closes an address.',
					'blubiq'
				) }
				value={ emails }
				onChange={ onEmails }
			/>
		</div>
	);
}
