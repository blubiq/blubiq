






import { useEffect, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { __, _x } from '../i18n';
import { getEditorStore, useEditorStore } from '../store';
import { isEmailMode } from '../email/mode';
import { useBreakpoints } from '../document/useBreakpoints';
import { Icon } from '../ui/Icon';
import { editorConfig } from '../config';
import '../ui/ask-ai.css';
import './group-guide.css';
import './fluid-intro.css';






const seenKey = () =>
	isEmailMode() ? 'blubiq:fluid-intro-email' : 'blubiq:fluid-intro';

function seen(): boolean {
	try {
		return window.localStorage.getItem( seenKey() ) === '1';
	} catch {
		return true;
	}
}

function markSeen(): void {
	try {
		window.localStorage.setItem( seenKey(), '1' );
	} catch {
		
	}
}

 
export function FluidIntroModal( { onClose }: { onClose: () => void } ) {
	const fluid = useBreakpoints().mode === 'fluid';
	const email = isEmailMode();
	return (
		<Modal
			title={ __( 'New: fluid mode', 'blubiq' ) }
			className="zz-guide-modal zz-fluid-intro zz-magic-button"
			onRequestClose={ onClose }
		>
			<div className="zz-fluid-intro__demo" aria-hidden="true">
				<span className="zz-fluid-intro__row">
					<b>{ __( 'Classic', 'blubiq' ) }</b>
					<span className="zz-fluid-intro__track">
						<i className="zz-fluid-intro__bar is-steps" />
					</span>
				</span>
				<span className="zz-fluid-intro__row">
					<b>{ __( 'Fluid', 'blubiq' ) }</b>
					<span className="zz-fluid-intro__track">
						<i className="zz-fluid-intro__bar" />
					</span>
				</span>
			</div>
			<p className="zz-guide-modal__caption">
				{ __(
					'The same heading as the screen narrows: in steps or without steps.',
					'blubiq'
				) }
			</p>
			<p className="zz-guide-modal__what">
				{ __(
					'With classic mode you set one value per device (desktop, tablet, mobile) and the size changes in steps when the screen crosses a breakpoint. With fluid mode you set a minimum and a maximum: between the two, the size grows and shrinks continuously, on every screen, even those you haven’t tried.',
					'blubiq'
				) }
			</p>
			{ email && (
				<p className="zz-fluid-intro__email">
					<Icon name="mail" size={ 16 } />
					<span>
						{ __(
							'In email templates, responsiveness is always classic, even if the site is in fluid mode: mailboxes can’t read fluid sizes. Here you set one value for computer, tablet and mobile; fluid mode applies to the site pages made with blubiq.',
							'blubiq'
						) }
					</span>
				</p>
			) }
			{   }
			<div className="zz-fluid-intro__cols">
				<section>
					<h3>{ __( 'Why it’s better', 'blubiq' ) }</h3>
					<ul>
						<li>
							{ __(
								'No jumps: headings, spacing and widths are always in proportion, even between a tablet and a large phone.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'Less work: a single value (minimum, preferred, maximum) instead of one for each device.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'Lighter CSS: one clamp() instead of many media queries, with the calculation done by blubiq.',
								'blubiq'
							) }
						</li>
					</ul>
				</section>
				<section>
					<h3>
						{ _x(
							'How to turn it on',
							'impersonal, intro text',
							'blubiq'
						) }
					</h3>
					<ul>
						<li>
							{ __(
								'Site settings › Responsiveness › Mode: Fluid, then “Save the design system”.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'You switch back to classic in the same place: blubiq converts the pages and the values stay.',
								'blubiq'
							) }
						</li>
					</ul>
				</section>
				<section>
					<h3>{ __( 'How to use it', 'blubiq' ) }</h3>
					<ul>
						<li>
							{ __(
								'Sizes (text, spacing, padding and margins, widths, heights) start from “fluid”: type the minimum (mobile) and the maximum (desktop); “Auto” calculates the preferred value.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'Under the field you see how big it is on a phone and on desktop.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'For a different value on one device, click the crossed-out icon next to the field name; the “fluid” unit in the select takes you back.',
								'blubiq'
							) }
						</li>
					</ul>
				</section>
			</div>
			<div className="zz-fluid-intro__actions">
				<Button variant="tertiary" onClick={ onClose }>
					{ fluid || email
						? __( 'Got it', 'blubiq' )
						: __( 'Later', 'blubiq' ) }
				</Button>
				{ ! fluid && ! email && editorConfig()?.canTheme && (
					<Button
						variant="primary"
						icon={ <Icon name="arrow-right" size={ 16 } /> }
						iconPosition="right"
						onClick={ () => {
							onClose();
							getEditorStore()
								.getState()
								.openSiteSettings( 'breakpoints' );
						} }
					>
						{ __( 'Go to Responsiveness', 'blubiq' ) }
					</Button>
				) }
			</div>
		</Modal>
	);
}







export function FluidIntroOnce() {
	const ready = useEditorStore( ( s ) => !! s.document );
	const [ open, setOpen ] = useState( false );
	useEffect( () => {
		
		
		
		if (
			ready &&
			editorConfig()?.canTheme &&
			! isEmailMode() &&
			! editorConfig()?.welcome &&
			! seen()
		) {
			setOpen( true );
		}
	}, [ ready ] );
	useEffect( () => {
		const onClick = ( event: MouseEvent ) => {
			if (
				( event.target as Element | null )?.closest?.(
					'.zz-select__badge.is-new'
				)
			) {
				setOpen( true );
			}
		};
		document.addEventListener( 'click', onClick );
		return () => document.removeEventListener( 'click', onClick );
	}, [] );
	if ( ! open ) {
		return null;
	}
	return (
		<FluidIntroModal
			onClose={ () => {
				markSeen();
				setOpen( false );
			} }
		/>
	);
}







export function FluidNewBadge( { onChoose }: { onChoose?: () => void } ) {
	const [ open, setOpen ] = useState( false );
	return (
		<>
			<button
				type="button"
				className="zz-new-badge zz-magic-button"
				onClick={ () => {
					onChoose?.();
					setOpen( true );
				} }
			>
				{ __( 'What’s new', 'blubiq' ) }
			</button>
			{ open && <FluidIntroModal onClose={ () => setOpen( false ) } /> }
		</>
	);
}
