




import {
	createContext,
	useContext,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { createPortal } from 'react-dom';
import { __, sprintf } from '../i18n';
import { Icon } from './Icon';
import { Switch } from './Switch';
import { Tooltip, TOOLTIP_MS } from './Tooltip';
import { placeTooltip, type Placement } from './tooltipPlacement';
import './tooltip.css';
import './info-tip.css';











export function InfoTip( {
	text,
	label,
	children,
	className = 'zz-cache-info',
}: {
	text: string;
	label: string;
	children?: React.ReactNode;
	className?: string;
} ) {
	const host = useRef< HTMLButtonElement >( null );
	const bubble = useRef< HTMLSpanElement >( null );
	
	const [ phase, setPhase ] = useState< 'closed' | 'open' | 'leave' >(
		'closed'
	);
	const open = phase === 'open';
	const setOpen = ( next: boolean ) =>
		setPhase( ( current ) => {
			if ( next ) {
				return 'open';
			}
			return current === 'closed' ? current : 'leave';
		} );
	const [ place, setPlace ] = useState< Placement | null >( null );
	const id = useId();

	useEffect( () => {
		if ( phase !== 'leave' ) {
			return undefined;
		}
		const done = setTimeout( () => setPhase( 'closed' ), TOOLTIP_MS );
		return () => clearTimeout( done );
	}, [ phase ] );

	useLayoutEffect( () => {
		if ( ! open || ! host.current || ! bubble.current ) {
			return;
		}
		setPlace(
			placeTooltip( {
				target: host.current.getBoundingClientRect(),
				
				size: {
					width: bubble.current.offsetWidth,
					height: bubble.current.offsetHeight,
				},
				screen: {
					width: document.documentElement.clientWidth,
					height: document.documentElement.clientHeight,
				},
				side: 'bottom',
			} )
		);
	}, [ open, text ] );

	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const close = () =>
			setPhase( ( current ) =>
				current === 'open' ? 'leave' : current
			);
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				close();
				host.current?.focus();
			}
		};
		const onDown = ( event: MouseEvent ) => {
			const target = event.target as Node;
			if (
				! host.current?.contains( target ) &&
				! bubble.current?.contains( target )
			) {
				close();
			}
		};
		document.addEventListener( 'keydown', onKey );
		document.addEventListener( 'mousedown', onDown );
		window.addEventListener( 'scroll', close, true );
		window.addEventListener( 'resize', close );
		return () => {
			document.removeEventListener( 'keydown', onKey );
			document.removeEventListener( 'mousedown', onDown );
			window.removeEventListener( 'scroll', close, true );
			window.removeEventListener( 'resize', close );
		};
	}, [ open ] );

	return (
		<>
			<button
				ref={ host }
				type="button"
				className={ `${ className }${ open ? ' is-open' : '' }` }
				aria-label={ label }
				aria-expanded={ open }
				aria-controls={ open ? id : undefined }
				onClick={ () => {
					
					
					
					if ( ! open ) {
						setPlace( null );
					}
					setOpen( ! open );
				} }
			>
				{ children ?? <Icon name="info" size={ 15 } /> }
			</button>
			{ phase !== 'closed' &&
				createPortal(
					<span
						ref={ bubble }
						id={ id }
						role="tooltip"
						className="zz-tip zz-tip--pop"
						data-phase={
							phase === 'leave'
								? 'leave'
								: ( place && 'open' ) || 'measure'
						}
						data-side={ place?.side ?? 'bottom' }
						style={
							{
								left: place?.x ?? 0,
								top: place?.y ?? 0,
								'--zz-tip-along': `${ place?.along ?? 0 }px`,
							} as React.CSSProperties
						}
					>
						<span className="zz-tip__box">
							{ text }
							<span className="zz-tip__arrow" />
						</span>
					</span>,
					document.body
				) }
		</>
	);
}

 
export const infoLabel = ( label: string ) =>
	sprintf(
		/* translators: %s: Option name. */
		__( 'What “%s” is', 'blubiq' ),
		label
	);















export function InfoToggle( {
	label,
	info,
	note,
	icon,
	checked,
	onChange,
	disabled = false,
	extra,
}: {
	label: string;
	info?: string;
	note?: React.ReactNode;
	icon?: React.ReactNode;
	 
	extra?: React.ReactNode;
	checked: boolean;
	onChange: ( checked: boolean ) => void;
	disabled?: boolean;
} ) {
	const id = useId();
	return (
		<div className="zz-ctoggle-wrap">
			<div className={ `zz-ctoggle${ disabled ? ' is-disabled' : '' }` }>
				<Switch
					id={ id }
					checked={ checked }
					onChange={ onChange }
					disabled={ disabled }
				/>
				<label className="zz-ctoggle__label" htmlFor={ id }>
					{ icon }
					{ label }
				</label>
				{ info && (
					<InfoTip text={ info } label={ infoLabel( label ) } />
				) }
				{ extra }
			</div>
			{ note && <p className="zz-ctoggle__note">{ note }</p> }
		</div>
	);
}









export function InfoLabel( {
	label,
	info,
	htmlFor,
}: {
	label: string;
	info?: string;
	htmlFor?: string;
} ) {
	return (
		<span className="zz-cache-label">
			<label htmlFor={ htmlFor }>{ label }</label>
			{ info && <InfoTip text={ info } label={ infoLabel( label ) } /> }
		</span>
	);
}














export function FieldLabel( {
	label,
	info,
	warning,
	htmlFor,
	id,
	hidden = false,
	guide,
}: {
	label: React.ReactNode;
	info?: string;
	 
	warning?: string;
	 
	guide?: React.ReactNode;
	htmlFor?: string;
	id?: string;
	hidden?: boolean;
} ) {
	const mark = useDeviceMark();
	const text = htmlFor ? (
		<label id={ id } htmlFor={ htmlFor }>
			{ label }
		</label>
	) : (
		<span id={ id }>{ label }</span>
	);
	if ( hidden ) {
		return <span className="screen-reader-text">{ text }</span>;
	}
	return (
		<span className="zz-field__label zz-field__label--info">
			{ text }
			{ mark }
			{ warning && <WarnTip text={ warning } /> }
			{ info && ! guide && (
				<InfoTip text={ info } label={ infoLabel( String( label ) ) } />
			) }
			{ guide }
		</span>
	);
}









export const HelpTipContext = createContext( false );

 
export const useHelpTip = (): boolean => useContext( HelpTipContext );





export const DeviceMarkContext = createContext< React.ReactNode >( null );

 
export const useDeviceMark = (): React.ReactNode =>
	useContext( DeviceMarkContext );





export const LabelExtraContext = createContext< React.ReactNode >( null );







export function HelpTip( { text }: { text?: React.ReactNode } ) {
	if ( ! text ) {
		return null;
	}
	return (
		<InfoTip
			className="zz-cache-info zz-help-tip"
			
			
			label={ __( 'Field information', 'blubiq' ) }
			text={ text as string }
		/>
	);
}








export function WarnTip( { text }: { text: string } ) {
	return (
		<Tooltip text={ text } side="top" contents>
			<span className="zz-warn-tip" role="img" aria-label={ text }>
				<Icon name="triangle-alert" size={ 14 } />
			</span>
		</Tooltip>
	);
}










export function LabelWithHelp( {
	label,
	help,
	warning,
}: {
	label: React.ReactNode;
	help?: React.ReactNode;
	warning?: string;
} ) {
	const tip = useHelpTip();
	const mark = useDeviceMark();
	const extra = useContext( LabelExtraContext );
	if ( ! ( tip && help ) && ! warning && ! mark && ! extra ) {
		return <>{ label }</>;
	}
	return (
		<span className="zz-label-help">
			<span className="zz-label-help__text">{ label }</span>
			{ mark }
			{ warning && <WarnTip text={ warning } /> }
			{ tip && <HelpTip text={ help } /> }
			{ extra }
		</span>
	);
}
