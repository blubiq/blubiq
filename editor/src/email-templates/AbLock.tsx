






import { useState } from 'react';
import { Button } from '@wordpress/components';
import { __ } from '../i18n';
import type { ProLocks } from '../config';
import { ModuleProLock } from '../ui/ProLock';
import { zzConfirm } from '../ui/confirm';
import { emailApi, errorText } from './api';
import type { TemplateSummary } from './types';










export function AbLock( {
	t,
	locks,
	notify,
	onChanged,
}: {
	t: TemplateSummary;
	locks: ProLocks | undefined;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	onChanged: () => void;
} ) {
	const [ busy, setBusy ] = useState( false );

	const remove = async () => {
		const ok = await zzConfirm( {
			title: __( 'Delete the test?', 'blubiq' ),
			text: __(
				'Variant B and its numbers disappear; the template stays as it is.',
				'blubiq'
			),
			confirmLabel: __( 'Delete the test', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! ok ) {
			return;
		}
		setBusy( true );
		try {
			await emailApi.abRemove( t.id );
			notify( __( 'Test deleted.', 'blubiq' ) );
			onChanged();
		} catch ( error ) {
			notify( errorText( error ), 'error' );
		} finally {
			setBusy( false );
		}
	};

	return (
		<div className="zz-et-ab">
			<ModuleProLock
				locks={ locks }
				feature="email_ab"
				title={ __( 'A/B tests for email templates', 'blubiq' ) }
				text={
					t.ab
						? __(
								'The test is paused: every email goes out with template A. Variant B and the numbers stay until you delete the test.',
								'blubiq'
							)
						: __(
								'Try two versions of a template: each email gets A or B at random and you see which one gets more opens or clicks.',
								'blubiq'
							)
				}
			/>
			{ t.ab && (
				<Button
					variant="primary"
					isDestructive
					disabled={ busy }
					onClick={ () => void remove() }
				>
					{ __( 'Delete the test', 'blubiq' ) }
				</Button>
			) }
		</div>
	);
}
