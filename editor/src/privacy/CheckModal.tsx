





import { __, _n, sprintf } from '../i18n';
import { Button, Modal } from '@wordpress/components';
import { statusLabel } from './format';
import { PIcon } from './icons';
import { StatusBadge } from './parts';
import type { Check, Status } from './types';

 
const heading = ( status: Status ): string =>
	( {
		error: __( 'What’s wrong', 'blubiq' ),
		warning: __( 'What to check', 'blubiq' ),
		info: __( 'Good to know', 'blubiq' ),
		ok: __( 'Why it’s fine', 'blubiq' ),
	} )[ status ];

 
const consequence = ( status: Status ): string =>
	( {
		error: __(
			'It needs fixing: as it is, the site doesn’t meet a legal obligation and the published documents are incomplete.',
			'blubiq'
		),
		warning: __(
			'It doesn’t block anything, but it is a risk: check it as soon as you can.',
			'blubiq'
		),
		info: __(
			'It is not an error: it is useful information or an optional step.',
			'blubiq'
		),
		ok: __(
			'You don’t have to do anything. The check repeats by itself when you change data, services or pages.',
			'blubiq'
		),
	} )[ status ];

 
export const checkWhere = ( tab: string ): string =>
	(
		( {
			owner: __(
				'In the controller’s details (first step of the guided procedure or the “Controller and shop” tab).',
				'blubiq'
			),
			shop: __(
				'In the “Controller and shop” tab, Shop section.',
				'blubiq'
			),
			settings: __(
				'In the “Controller and shop” tab, under “What the site does”.',
				'blubiq'
			),
			services: __(
				'In the “Services and cookies” tab: repeat the analysis and confirm or discard the services.',
				'blubiq'
			),
			banner: __( 'In the “Banner” tab.', 'blubiq' ),
			documents: __(
				'In the “Documents” tab: create or connect the pages.',
				'blubiq'
			),
			accessibility: __( 'In the “Accessibility” tab.', 'blubiq' ),
			overview: __(
				'Outside the builder: in the hosting panel (HTTPS certificate) or in WordPress settings.',
				'blubiq'
			),
		} ) as Record< string, string >
	 )[ tab ] ?? '';

export function CheckModal( {
	check,
	checks,
	onClose,
	onOpen,
	onFix,
	fixLabel,
}: {
	check: Check;
	 
	checks: Check[];
	onClose: () => void;
	 
	onOpen: ( check: Check ) => void;
	 
	onFix?: ( check: Check ) => void;
	fixLabel?: string;
} ) {
	const others = checks.filter(
		( item ) =>
			item.id !== check.id &&
			item.tab === check.tab &&
			item.status !== 'ok'
	);
	const where = checkWhere( check.tab );
	return (
		<Modal
			title={ check.label }
			onRequestClose={ onClose }
			className={ `zz-pv-modal zz-pv-checkmodal is-${ check.status }` }
		>
			<div className="zz-pv-checkmodal__status">
				<StatusBadge status={ check.status } />
				<span>{ consequence( check.status ) }</span>
			</div>
			<h3>{ heading( check.status ) }</h3>
			<p>
				{ check.description ||
					__( 'No further details for this check.', 'blubiq' ) }
			</p>
			{ check.status !== 'ok' && where && (
				<>
					<h3>{ __( 'Where to fix it', 'blubiq' ) }</h3>
					<p>{ where }</p>
				</>
			) }
			{ others.length > 0 && (
				<>
					<h3>
						{ sprintf(
							/* translators: %d: Other notices. */
							_n(
								'%d more notice in this section',
								'%d more notices in this section',
								others.length,
								'blubiq'
							),
							others.length
						) }
					</h3>
					<ul className="zz-pv-checkmodal__others">
						{ others.map( ( item ) => (
							<li key={ item.id }>
								<button
									type="button"
									className="zz-pv-checkmodal__other"
									onClick={ () => onOpen( item ) }
								>
									<StatusBadge status={ item.status } />
									<span>{ item.label }</span>
									<PIcon name="arrow-right" size={ 14 } />
								</button>
							</li>
						) ) }
					</ul>
				</>
			) }
			<footer className="zz-pv-form__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Close', 'blubiq' ) }
				</Button>
				{ onFix && check.status !== 'ok' && (
					<Button variant="primary" onClick={ () => onFix( check ) }>
						{ fixLabel ?? __( 'Fix', 'blubiq' ) }
						<PIcon name="arrow-right" size={ 16 } />
					</Button>
				) }
			</footer>
		</Modal>
	);
}

 
export function CheckBadgeButton( {
	check,
	onOpen,
}: {
	check: Check;
	onOpen: ( check: Check ) => void;
} ) {
	return (
		<button
			type="button"
			className="zz-pv-badge-button"
			onClick={ () => onOpen( check ) }
			aria-haspopup="dialog"
			aria-label={ sprintf(
				/* translators: 1: Status, e.g. To do, 2: Check. */
				__( '%1$s: %2$s. Open the explanation', 'blubiq' ),
				statusLabel( check.status ),
				check.label
			) }
		>
			<StatusBadge status={ check.status } />
		</button>
	);
}
