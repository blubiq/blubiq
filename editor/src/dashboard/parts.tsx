





import { type ReactNode, useEffect, useState } from 'react';
import { __ } from '../i18n';
import { Icon } from '../ui/Icon';
import { CountUp } from '../ui/motion';
import type { Tone } from './types';

 
export function errorMessage( error: unknown ): string {
	const message = ( error as { message?: unknown } | null )?.message;
	return typeof message === 'string' && message
		? message
		: __( 'I can’t read the data. Try again shortly.', 'blubiq' );
}

 
export function Badge( {
	tone,
	children,
}: {
	tone: Tone;
	children: ReactNode;
} ) {
	return <span className={ `zz-dash-badge is-${ tone }` }>{ children }</span>;
}






export function ButtonLink( {
	href,
	primary = false,
	icon,
	children,
}: {
	href: string;
	primary?: boolean;
	icon?: string;
	children: ReactNode;
} ) {
	const [ busy, setBusy ] = useState( false );
	useEffect( () => {
		const reset = () => setBusy( false );
		window.addEventListener( 'pageshow', reset );
		return () => window.removeEventListener( 'pageshow', reset );
	}, [] );
	return (
		<a
			className={ `zz-dash-button${ primary ? ' is-primary' : '' }${
				busy ? ' zz-is-loading' : ''
			}` }
			href={ href }
			aria-busy={ busy || undefined }
			onClick={ ( event ) => {
				if (
					! event.defaultPrevented &&
					event.button === 0 &&
					! event.metaKey &&
					! event.ctrlKey &&
					! event.shiftKey &&
					! event.altKey
				) {
					setBusy( true );
				}
			} }
		>
			{ icon && ! busy && <Icon name={ icon } size={ 16 } /> }
			{ children }
		</a>
	);
}





export function ActionButton( {
	primary = false,
	busy = false,
	onClick,
	children,
}: {
	primary?: boolean;
	busy?: boolean;
	onClick: () => void;
	children: ReactNode;
} ) {
	return (
		<button
			type="button"
			className={ `zz-dash-button${ primary ? ' is-primary' : '' }${
				busy ? ' zz-is-loading' : ''
			}` }
			aria-busy={ busy || undefined }
			disabled={ busy }
			onClick={ onClick }
		>
			{ children }
		</button>
	);
}

 
export function Tile( {
	label,
	value,
	format,
	note,
	live = false,
	index = 0,
}: {
	label: string;
	value: number;
	format: ( value: number ) => string;
	note?: ReactNode;
	 
	live?: boolean;
	index?: number;
} ) {
	return (
		<div
			className="zz-dash-tile zz-rise"
			style={ { '--zz-i': index } as React.CSSProperties }
		>
			<CountUp
				className="zz-dash-tile__value"
				value={ value }
				format={ format }
			/>
			<span className="zz-dash-tile__label">
				{ live && (
					<span className="zz-dash-pulse" aria-hidden="true" />
				) }
				{ label }
			</span>
			{ note }
		</div>
	);
}

 
export function DeltaText( {
	text,
	direction,
	label,
}: {
	text: string;
	direction: 'up' | 'down' | 'flat';
	 
	label: string;
} ) {
	return (
		<span className={ `zz-dash-delta is-${ direction }` }>
			{ text }
			<span className="screen-reader-text"> { label }</span>
		</span>
	);
}

 
export function ErrorState( {
	message,
	onRetry,
}: {
	message: string;
	onRetry: () => Promise< unknown >;
} ) {
	const [ busy, setBusy ] = useState( false );
	return (
		<div className="zz-dash-state is-error zz-view-in" role="alert">
			<span className="zz-dash-state__icon" aria-hidden="true">
				<Icon name="triangle-alert" size={ 20 } />
			</span>
			<p className="zz-dash-state__text">{ message }</p>
			<div className="zz-dash__actions">
				<button
					type="button"
					className={ `zz-dash-button${
						busy ? ' zz-is-loading' : ''
					}` }
					aria-busy={ busy || undefined }
					onClick={ () => {
						setBusy( true );
						onRetry().finally( () => setBusy( false ) );
					} }
				>
					{ ! busy && <Icon name="refresh" size={ 16 } /> }
					{ __( 'Try again', 'blubiq' ) }
				</button>
			</div>
		</div>
	);
}

 
export function EmptyState( {
	icon,
	title,
	text,
	note,
	children,
}: {
	icon: string;
	title: string;
	text: string;
	note?: ReactNode;
	children?: ReactNode;
} ) {
	return (
		<div className="zz-dash-state zz-view-in">
			<span className="zz-dash-state__icon" aria-hidden="true">
				<Icon name={ icon } size={ 20 } />
			</span>
			<strong className="zz-dash-state__title">{ title }</strong>
			<p className="zz-dash-state__text">{ text }</p>
			{ note }
			{ children && <div className="zz-dash__actions">{ children }</div> }
		</div>
	);
}
