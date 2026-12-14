



import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './Icon';
import { Tooltip } from './Tooltip';
import './loader.css';
import './menu-button.css';


















export function MenuButton( {
	label,
	icon,
	items,
	onPick,
	busy = false,
	busyLabel,
	tone = 'violet',
	done,
	disabled = false,
	disabledReason,
}: {
	label: string;
	icon?: string;
	items: {
		value: string;
		label: string;
		help?: string;
		 
		disabled?: boolean;
	}[];
	onPick: ( value: string ) => void;
	busy?: boolean;
	busyLabel?: string;
	tone?: 'violet' | 'default';
	 
	done?: string;
	 
	disabled?: boolean;
	disabledReason?: string;
} ) {
	const [ open, setOpen ] = useState( false );
	const box = useRef< HTMLDivElement >( null );
	const id = useId();
	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const onDown = ( event: MouseEvent ) => {
			if ( ! box.current?.contains( event.target as Node ) ) {
				setOpen( false );
			}
		};
		const onKey = ( event: KeyboardEvent ) =>
			event.key === 'Escape' && setOpen( false );
		document.addEventListener( 'mousedown', onDown );
		document.addEventListener( 'keydown', onKey );
		return () => {
			document.removeEventListener( 'mousedown', onDown );
			document.removeEventListener( 'keydown', onKey );
		};
	}, [ open ] );
	const off = disabled && ! busy && ! done;
	const trigger = (
		<button
			type="button"
			className={ `zz-menu-button__trigger is-${ tone }${
				done ? ' is-done' : ''
			}` }
			aria-haspopup="menu"
			aria-expanded={ open }
			aria-controls={ `${ id }-menu` }
			disabled={ busy || !! done || off }
			aria-busy={ busy }
			onClick={ () => setOpen( ! open ) }
		>
			{ busy && <span className="zz-loader__spin" aria-hidden="true" /> }
			{ done && ! busy && <Icon name="check" size={ 16 } /> }
			{ ! busy && ! done && icon && <Icon name={ icon } size={ 16 } /> }
			<span aria-live="polite">
				{ ( busy && busyLabel ) || done || label }
			</span>
			{ ! busy && ! done && <Icon name="chevron-down" size={ 14 } /> }
		</button>
	);
	return (
		<div className="zz-menu-button" ref={ box }>
			{ off && disabledReason ? (
				<Tooltip text={ disabledReason } wrap>
					{ trigger }
				</Tooltip>
			) : (
				trigger
			) }
			{ open && (
				<div
					className="zz-menu-button__menu"
					id={ `${ id }-menu` }
					role="menu"
				>
					{ items.map( ( item ) => (
						<button
							key={ item.value }
							type="button"
							role="menuitem"
							disabled={ item.disabled }
							onClick={ () => {
								setOpen( false );
								onPick( item.value );
							} }
						>
							<strong>{ item.label }</strong>
							{ item.help && <span>{ item.help }</span> }
						</button>
					) ) }
				</div>
			) }
		</div>
	);
}
