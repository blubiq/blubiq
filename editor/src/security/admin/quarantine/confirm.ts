



import { __, sprintf } from '../../../i18n';
import { zzConfirm } from '../../../ui/confirm';






export const confirmAdd = ( path: string ): Promise< boolean > =>
	zzConfirm( {
		title: __( 'Quarantine this file?', 'blubiq' ),
		text: sprintf(
			/* translators: %s: File path. */
			__(
				'“%s” is moved to a folder closed to the web and no longer runs on the site. If the site or a plugin needs it, it will stop working until you restore it from the Quarantine tab.',
				'blubiq'
			),
			path
		),
		confirmLabel: __( 'Quarantine', 'blubiq' ),
		tone: 'warning',
	} );






export const confirmRestore = ( path: string ): Promise< boolean > =>
	zzConfirm( {
		title: __( 'Put the file back?', 'blubiq' ),
		text: sprintf(
			/* translators: %s: File path. */
			__(
				'“%s” goes back where it was. If it was a suspicious file, it runs on the site again.',
				'blubiq'
			),
			path
		),
		confirmLabel: __( 'Reset', 'blubiq' ),
		tone: 'warning',
	} );






export const confirmOverwrite = ( path: string ): Promise< boolean > =>
	zzConfirm( {
		title: __( 'Overwrite the existing file?', 'blubiq' ),
		text: sprintf(
			/* translators: %s: File path. */
			__(
				'In “%s” there is already a file different from this one. Restoring loses it: it is replaced.',
				'blubiq'
			),
			path
		),
		confirmLabel: __( 'Overwrite', 'blubiq' ),
		tone: 'warning',
	} );






export const confirmDelete = ( path: string ): Promise< boolean > =>
	zzConfirm( {
		title: __( 'Delete this file forever?', 'blubiq' ),
		text: sprintf(
			/* translators: %s: File path. */
			__(
				'“%s” disappears from the server and can no longer be restored.',
				'blubiq'
			),
			path
		),
		confirmLabel: __( 'Delete forever', 'blubiq' ),
		tone: 'danger',
	} );
