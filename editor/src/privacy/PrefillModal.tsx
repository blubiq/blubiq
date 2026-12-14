





import { __, _n, sprintf } from '../i18n';
import { Button, Modal } from '@wordpress/components';
import { PIcon } from './icons';
import type { PrefillItem } from './types';

 
const statusLabel = ( status: PrefillItem[ 'status' ] ): string =>
	( {
		copied: __( 'Copied', 'blubiq' ),
		same: __( 'Already the same', 'blubiq' ),
		kept: __( 'Not changed: the field was already filled in', 'blubiq' ),
	} )[ status ];






export function prefillSummary( items: PrefillItem[] ): string {
	const copied = items.filter( ( item ) => item.status === 'copied' ).length;
	if ( ! items.length ) {
		return __(
			'I found no data to copy: in bqSEO (organization data) and in invoicing the controller’s fields are empty.',
			'blubiq'
		);
	}
	if ( ! copied ) {
		return sprintf(
			/* translators: %d: Data found. */
			_n(
				'I found %d piece of data, but the field was already filled in: I changed nothing.',
				'I found %d pieces of data, but the fields were already filled in: I changed nothing.',
				items.length,
				'blubiq'
			),
			items.length
		);
	}
	return sprintf(
		/* translators: 1: Data copied, 2: Data found. */
		_n(
			'I copied %1$d piece of data out of %2$d found into the empty fields. Check them before saving.',
			'I copied %1$d pieces of data out of %2$d found into the empty fields. Check them before saving.',
			copied,
			'blubiq'
		),
		copied,
		items.length
	);
}








export function PrefillModal( {
	items,
	onClose,
}: {
	items: PrefillItem[];
	onClose: () => void;
} ) {
	return (
		<Modal
			title={ __( 'Data from SEO and invoicing', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-pv-modal zz-pv-prefill"
			size="medium"
		>
			<p className="zz-pv-prefill__intro">{ prefillSummary( items ) }</p>
			{ items.length > 0 ? (
				<ul className="zz-pv-prefill__list zz-pv-stagger">
					{ items.map( ( item ) => (
						<li
							key={ item.field }
							className={ `zz-pv-prefill__item is-${ item.status }` }
						>
							<span
								className="zz-pv-prefill__icon"
								aria-hidden="true"
							>
								<PIcon
									name={
										item.status === 'kept'
											? 'info'
											: 'check'
									}
									size={ 15 }
								/>
							</span>
							<span className="zz-pv-prefill__text">
								<strong>{ item.label }</strong>
								<span className="zz-pv-prefill__value">
									{ item.value }
								</span>
								<span className="zz-pv-muted">
									{ sprintf(
										/* translators: 1: Source, e.g. Billing, 2: Status. */
										__( 'From: %1$s · %2$s', 'blubiq' ),
										item.source,
										statusLabel( item.status )
									) }
								</span>
							</span>
						</li>
					) ) }
				</ul>
			) : (
				<p className="zz-pv-muted">
					{ __(
						'Enter the data here, or first fill in the organization data in bqSEO or the data of the invoice issuer: next time I will copy them from there.',
						'blubiq'
					) }
				</p>
			) }
			<footer className="zz-pv-form__actions">
				<Button variant="primary" onClick={ onClose }>
					{ __( 'Got it', 'blubiq' ) }
				</Button>
			</footer>
		</Modal>
	);
}
