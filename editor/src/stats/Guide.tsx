






import { createPortal } from 'react-dom';
import { useEffect, useState, type RefObject } from 'react';
import { Button, Modal } from '@wordpress/components';
import { __, sprintf } from '../i18n';
import { Icon } from '../ui/Icon';
import { guideFor, settingGuide } from './guides';
import type { View } from './context';
import './guide.css';

 
function Part( {
	icon,
	title,
	tone,
	items,
}: {
	icon: string;
	title: string;
	tone?: 'good' | 'bad' | 'idea';
	items: string[];
} ) {
	if ( ! items.length ) {
		return null;
	}
	return (
		<section className={ `zz-guide__part${ tone ? ` is-${ tone }` : '' }` }>
			<h3>
				<span className="zz-guide__icon" aria-hidden="true">
					<Icon name={ icon } size={ 15 } />
				</span>
				{ title }
			</h3>
			{ items.length === 1 ? (
				<p>{ items[ 0 ] }</p>
			) : (
				<ul>
					{ items.map( ( item ) => (
						<li key={ item }>{ item }</li>
					) ) }
				</ul>
			) }
		</section>
	);
}










function GuideModal( {
	title,
	intro,
	onClose,
	children,
}: {
	title: string;
	intro: string;
	onClose: () => void;
	children: React.ReactNode;
} ) {
	return (
		<Modal
			title={ title }
			onRequestClose={ onClose }
			className="zz-modal zz-guide"
			size="medium"
		>
			<p className="zz-guide__intro">{ intro }</p>
			<div className="zz-guide__parts">{ children }</div>
			<div className="zz-guide__actions">
				<Button variant="primary" onClick={ onClose }>
					{ __( 'Got it', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}








function InfoOpener( {
	label,
	children,
}: {
	label: string;
	children: ( close: () => void ) => React.ReactNode;
} ) {
	const [ open, setOpen ] = useState( false );
	return (
		<>
			<button
				type="button"
				className={ `zz-cache-info zz-guide__button${
					open ? ' is-open' : ''
				}` }
				aria-haspopup="dialog"
				aria-label={ label }
				onClick={ () => setOpen( true ) }
			>
				<Icon name="info" size={ 15 } />
			</button>
			{ open && children( () => setOpen( false ) ) }
		</>
	);
}







export function ViewGuide( { view }: { view: View | 'cleanup' } ) {
	const guide = guideFor( view );
	if ( ! guide ) {
		return null;
	}
	return (
		<InfoOpener
			label={ sprintf(
				/* translators: %s: Guide title, e.g. "How to read the Overview". */
				__( 'Guide: %s', 'blubiq' ),
				guide.title
			) }
		>
			{ ( close ) => (
				<GuideModal
					title={ guide.title }
					intro={ guide.intro }
					onClose={ close }
				>
					<Part
						icon="eye"
						title={ __( 'How to read them', 'blubiq' ) }
						tone="good"
						items={ guide.read }
					/>
					<Part
						icon="triangle-alert"
						title={ __( 'How not to read them', 'blubiq' ) }
						tone="bad"
						items={ guide.dontRead }
					/>
					<Part
						icon="check"
						title={ __( 'What they’re for', 'blubiq' ) }
						items={ guide.useFor }
					/>
					<Part
						icon="x"
						title={ __( 'What they’re not for', 'blubiq' ) }
						items={ guide.notFor }
					/>
					<Part
						icon="sparkles"
						title={ __( 'An example', 'blubiq' ) }
						tone="idea"
						items={ [ guide.example ] }
					/>
				</GuideModal>
			) }
		</InfoOpener>
	);
}







export function SettingGuide( {
	name,
}: {
	name: Parameters< typeof settingGuide >[ 0 ];
} ) {
	const guide = settingGuide( name );
	return (
		<InfoOpener
			label={ sprintf(
				/* translators: %s: Setting name. */
				__( 'What “%s” is', 'blubiq' ),
				guide.title
			) }
		>
			{ ( close ) => (
				<GuideModal
					title={ guide.title }
					intro={ guide.what }
					onClose={ close }
				>
					<Part
						icon="settings"
						title={ __( 'How it behaves', 'blubiq' ) }
						items={ guide.how }
					/>
					<Part
						icon="sparkles"
						title={ __( 'When it’s useful', 'blubiq' ) }
						tone="idea"
						items={ guide.useful }
					/>
				</GuideModal>
			) }
		</InfoOpener>
	);
}

 
const FIRST_TITLE =
	'.zz-stats-card .zz-stats-card__head h2, .zz-stats-card .zz-stats-chart__title';










export function GuideSlot( {
	view,
	root,
}: {
	view: View | 'cleanup';
	root: RefObject< HTMLElement | null >;
} ) {
	const [ host, setHost ] = useState< HTMLElement | null >( null );
	useEffect( () => {
		const box = root.current;
		if ( ! box || ! guideFor( view ) ) {
			setHost( null );
			return;
		}
		const place = () => {
			const title = box.querySelector< HTMLElement >( FIRST_TITLE );
			if ( ! title ) {
				setHost( null );
				return;
			}
			let slot = title.querySelector< HTMLElement >(
				':scope > .zz-guide-slot'
			);
			if ( ! slot ) {
				
				box.querySelectorAll( '.zz-guide-slot' ).forEach( ( old ) =>
					old.remove()
				);
				slot = document.createElement( 'span' );
				slot.className = 'zz-guide-slot';
				title.append( slot );
			}
			setHost( ( prev ) => ( prev === slot ? prev : slot ) );
		};
		place();
		const observer = new MutationObserver( place );
		observer.observe( box, { childList: true, subtree: true } );
		return () => observer.disconnect();
	}, [ view, root ] );
	return host ? createPortal( <ViewGuide view={ view } />, host ) : null;
}
