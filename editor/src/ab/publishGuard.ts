




import { __ } from '../i18n';
import { getConfig } from '../config';
import { zzConfirm } from '../ui/confirm';




function running(): boolean {
	try {
		return getConfig().ab?.test?.status === 'running';
	} catch {
		return false;
	}
}






export async function confirmAbPublish(): Promise< boolean > {
	if ( ! running() ) {
		return true;
	}
	return zzConfirm( {
		title: __( 'The A/B test starts over from zero', 'blubiq' ),
		text: __(
			'This page is in a running A/B test. If you publish, visitors will see a different version from the one measured so far: the counted visits no longer apply and the count starts again from now.',
			'blubiq'
		),
		confirmLabel: __( 'Publish anyway', 'blubiq' ),
		tone: 'warning',
	} );
}
