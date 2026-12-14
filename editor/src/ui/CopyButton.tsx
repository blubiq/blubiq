












import { useEffect, useRef, useState } from 'react';
import { Button } from './Button';
import { __ } from '../i18n';
import { Icon } from './Icon';
import { Tooltip } from './Tooltip';
import { tipLayer, type Side } from './tooltipPlacement';
import './copy-block.css';

 
export const COPY_MS = 1600;








export async function copyText( text: string ): Promise< boolean > {
	try {
		if ( window.navigator.clipboard?.writeText ) {
			await window.navigator.clipboard.writeText( text );
			return true;
		}
	} catch {}
	const area = document.createElement( 'textarea' );
	area.value = text;
	area.setAttribute( 'readonly', '' );
	area.style.position = 'fixed';
	area.style.opacity = '0';
	
	tipLayer( document.querySelector( 'dialog[open]' ) ).append( area );
	area.select();
	let done = false;
	try {
		done = document.execCommand( 'copy' );
	} catch {}
	area.remove();
	return done;
}

 
export type CopyValue = string | ( () => string | Promise< string > );

 
export type CopyState = 'idle' | 'copied' | 'failed';





export function useCopied() {
	const [ state, setState ] = useState< CopyState >( 'idle' );
	const timer = useRef< ReturnType< typeof setTimeout > >( undefined );
	useEffect( () => () => clearTimeout( timer.current ), [] );
	const copy = async ( value: CopyValue ): Promise< boolean > => {
		let text = '';
		try {
			text = String(
				await ( typeof value === 'function' ? value() : value )
			);
		} catch {
			return false;
		}
		if ( ! text ) {
			return false;
		}
		const ok = await copyText( text );
		setState( ok ? 'copied' : 'failed' );
		clearTimeout( timer.current );
		timer.current = setTimeout( () => setState( 'idle' ), COPY_MS );
		return ok;
	};
	return { copied: state === 'copied', failed: state === 'failed', copy };
}












export function CopyTip( {
	label,
	copied,
	failed = false,
	side = 'top',
	children,
}: {
	label: string;
	copied: boolean;
	failed?: boolean;
	side?: Side;
	children: React.ReactNode;
} ) {
	let text = label;
	if ( copied ) {
		text = __( 'Copied', 'blubiq' );
	} else if ( failed ) {
		text = __(
			'Not copied: select the text and press Ctrl/Cmd+C',
			'blubiq'
		);
	}
	return (
		<Tooltip
			text={ text }
			side={ side }
			open={ copied || failed ? true : undefined }
			tone={ copied ? 'success' : undefined }
			wrap={ failed }
			contents
		>
			{ children }
		</Tooltip>
	);
}















export function CopyButton( {
	value,
	label,
	children,
	variant = 'tertiary',
	size = 16,
	className,
	disabled,
	side = 'top',
	onCopied,
}: {
	value: CopyValue;
	label: string;
	children?: React.ReactNode;
	variant?: 'primary' | 'secondary' | 'tertiary' | 'link';
	size?: number;
	className?: string;
	disabled?: boolean;
	side?: Side;
	onCopied?: () => void;
} ) {
	const { copied, failed, copy } = useCopied();
	const text = children !== undefined && children !== null;
	return (
		<CopyTip
			label={ label }
			copied={ copied }
			failed={ failed }
			side={ side }
		>
			<Button
				variant={ variant }
				size={ text ? undefined : 'small' }
				className={ [
					'zz-copy-button',
					text ? 'has-text' : 'is-icon',
					copied ? 'zz-copied' : '',
					className ?? '',
				]
					.filter( Boolean )
					.join( ' ' ) }
				aria-label={ copied ? __( 'Copied', 'blubiq' ) : label }
				disabled={ disabled }
				onClick={ async ( event: React.MouseEvent ) => {
					event.stopPropagation();
					if ( await copy( value ) ) {
						onCopied?.();
					}
				} }
			>
				<Icon name={ copied ? 'check' : 'copy' } size={ size } />
				{ text && <span>{ children }</span> }
			</Button>
		</CopyTip>
	);
}
