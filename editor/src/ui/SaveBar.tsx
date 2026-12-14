












import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Button } from '@wordpress/components';
import { __ } from '../i18n';
import { Icon } from './Icon';
import { useLeaveGuard } from './useLeaveGuard';
import './savebar.css';

 
export interface SaveBarResult {
	status: 'success' | 'warning' | 'error' | 'info';
	messages: string[];
}

 
export const SAVED_TIME = 6000;













export function FloatingSaveBar(
	props: Omit< Parameters< typeof BarContent >[ 0 ], 'anchor' >
) {
	
	
	const anchor = useRef< HTMLSpanElement >( null );
	const bar = <BarContent { ...props } anchor={ anchor } />;
	if ( typeof document === 'undefined' ) {
		return bar;
	}
	return (
		<>
			<span ref={ anchor } className="zz-savebar-anchor" hidden />
			{ createPortal( bar, document.body ) }
		</>
	);
}














function BarContent( {
	dirty,
	busy,
	onSave,
	onReset,
	label,
	text,
	result,
	anchor,
}: {
	dirty: boolean;
	busy: boolean;
	onSave: () => void;
	onReset?: () => void;
	label?: string;
	text?: string;
	result?: SaveBarResult | null;
	anchor?: RefObject< HTMLElement | null >;
} ) {
	
	useLeaveGuard( dirty, onSave, {
		reset: onReset,
		within: () => anchor?.current ?? null,
	} );
	
	const [ closed, setClosed ] = useState< SaveBarResult | null >( null );
	useEffect( () => {
		if ( ! result || 'success' !== result.status ) {
			return undefined;
		}
		const timer = window.setTimeout(
			() => setClosed( result ),
			SAVED_TIME
		);
		return () => window.clearTimeout( timer );
	}, [ result ] );

	if ( dirty || busy ) {
		return (
			<div
				className="zz-savebar"
				role="region"
				aria-label={ __( 'Changes to save', 'blubiq' ) }
			>
				<span className="zz-savebar__text">
					{ text ?? __( 'You changed some settings.', 'blubiq' ) }
				</span>
				{ onReset && (
					<Button
						variant="tertiary"
						disabled={ busy }
						onClick={ onReset }
					>
						{ __( 'Cancel', 'blubiq' ) }
					</Button>
				) }
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ busy }
					onClick={ onSave }
					aria-live="polite"
				>
					{ busy
						? __( 'Saving…', 'blubiq' )
						: ( label ?? __( 'Save', 'blubiq' ) ) }
				</Button>
			</div>
		);
	}
	if ( ! result || result === closed || ! result.messages.length ) {
		return null;
	}
	const icon = {
		success: 'check',
		info: 'info',
		warning: 'triangle-alert',
		error: 'triangle-alert',
	}[ result.status ];
	return (
		<div
			className={ `zz-savebar zz-savebar--result is-${ result.status }` }
			role={ 'error' === result.status ? 'alert' : 'status' }
		>
			<Icon name={ icon } size={ 16 } />
			<div className="zz-savebar__messages">
				{ result.messages.map( ( message, index ) => (
					<p key={ index }>{ message }</p>
				) ) }
			</div>
			<button
				type="button"
				className="zz-savebar__close"
				aria-label={ __( 'Close', 'blubiq' ) }
				onClick={ () => setClosed( result ) }
			>
				<Icon name="x" size={ 14 } />
			</button>
		</div>
	);
}
