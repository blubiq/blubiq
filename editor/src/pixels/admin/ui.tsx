


import { __ } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { FloatingSaveBar } from '../../ui/SaveBar';
import type { SaveResult } from './types';

 
export type DotTone = 'off' | 'ok' | 'error';










export function StatusDot( {
	tone,
	label,
}: {
	tone: DotTone;
	label?: string;
} ) {
	const text =
		label ??
		{
			off: __( 'To configure', 'blubiq' ),
			ok: __( 'Configured', 'blubiq' ),
			error: __( 'There is an error', 'blubiq' ),
		}[ tone ];
	return (
		<span
			className={ `zz-px-dot is-${ tone }` }
			role="img"
			aria-label={ text }
			title={ text }
		>
			{ tone === 'ok' && <Icon name="check" size={ 12 } /> }
			{ tone === 'error' && <Icon name="x" size={ 12 } /> }
		</span>
	);
}

 
export function Card( {
	title,
	sub,
	actions,
	status,
	info,
	className,
	id,
	children,
}: {
	title?: React.ReactNode;
	sub?: React.ReactNode;
	actions?: React.ReactNode;
	 
	status?: DotTone;
	 
	info?: React.ReactNode;
	className?: string;
	 
	id?: string;
	children?: React.ReactNode;
} ) {
	return (
		<section
			id={ id }
			className={ `zz-px-card${ className ? ` ${ className }` : '' }` }
		>
			{ ( title || actions ) && (
				<header className="zz-px-card__head">
					<div>
						{ title && (
							<h2
								className={
									status || info ? 'zz-px-card__title' : ''
								}
							>
								{ status && <StatusDot tone={ status } /> }
								{ title }
								{ info }
							</h2>
						) }
						{ sub && <p className="zz-px-card__sub">{ sub }</p> }
					</div>
					{ actions && (
						<div className="zz-px-card__actions">{ actions }</div>
					) }
				</header>
			) }
			{ children }
		</section>
	);
}

 
export function Pill( {
	tone,
	children,
}: {
	tone: 'ok' | 'warn' | 'error' | 'off';
	children: React.ReactNode;
} ) {
	return <span className={ `zz-px-pill is-${ tone }` }>{ children }</span>;
}

 
export const errorText = ( error: unknown ): string =>
	( error as { message?: string } )?.message ??
	__( 'Could not save: try again.', 'blubiq' );















export function SaveBar( {
	label,
	busy,
	dirty,
	result,
	onSave,
	onReset,
}: {
	label: string;
	busy: boolean;
	dirty: boolean;
	result: SaveResult | null;
	onSave: () => void;
	onReset?: () => void;
} ) {
	return (
		<FloatingSaveBar
			label={ label }
			busy={ busy }
			dirty={ dirty }
			result={ result }
			onSave={ onSave }
			onReset={ onReset }
		/>
	);
}
