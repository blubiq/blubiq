





import { useId } from 'react';
import { HelpTip, useDeviceMark, useHelpTip, WarnTip } from './InfoTip';
import './switch.css';

export function Switch( {
	checked,
	onChange,
	disabled = false,
	id,
	label,
	labelledBy,
	describedBy,
	className = '',
}: {
	checked: boolean;
	onChange: ( checked: boolean ) => void;
	disabled?: boolean;
	id?: string;
	 
	label?: string;
	labelledBy?: string;
	describedBy?: string;
	className?: string;
} ) {
	return (
		<button
			type="button"
			role="switch"
			id={ id }
			aria-checked={ checked }
			aria-label={ label }
			aria-labelledby={ labelledBy }
			aria-describedby={ describedBy }
			disabled={ disabled }
			data-state={ checked ? 'checked' : 'unchecked' }
			className={ `zz-switch ${ className }`.trim() }
			onClick={ () => onChange( ! checked ) }
		>
			<span className="zz-switch__thumb" aria-hidden="true" />
		</button>
	);
}
















export function ToggleControl( {
	label,
	help,
	info,
	warning,
	checked,
	onChange,
	disabled = false,
	className = '',
}: {
	label: React.ReactNode;
	help?: React.ReactNode;
	info?: React.ReactNode;
	 
	warning?: string;
	checked: boolean;
	onChange: ( checked: boolean ) => void;
	disabled?: boolean;
	className?: string;
	__nextHasNoMarginBottom?: boolean;
} ) {
	const id = useId();
	
	const tip = useHelpTip() && !! help;
	
	const mark = useDeviceMark();
	const extra =
		info || tip || warning || mark ? (
			<>
				{ mark }
				{ warning && <WarnTip text={ warning } /> }
				{ info }
				{ tip && <HelpTip text={ help } /> }
			</>
		) : null;
	const below = tip ? undefined : help;
	return (
		<div
			className={ `zz-toggle${ disabled ? ' is-disabled' : '' } ${ className }`.trim() }
		>
			<div className="zz-toggle__text">
				{ extra ? (
					<span className="zz-toggle__title">
						<label className="zz-toggle__label" htmlFor={ id }>
							{ label }
						</label>
						{ extra }
					</span>
				) : (
					<label className="zz-toggle__label" htmlFor={ id }>
						{ label }
					</label>
				) }
				{ below && (
					<p className="zz-toggle__help" id={ `${ id }-help` }>
						{ below }
					</p>
				) }
			</div>
			<Switch
				id={ id }
				checked={ checked }
				onChange={ onChange }
				disabled={ disabled }
				describedBy={ below ? `${ id }-help` : undefined }
			/>
		</div>
	);
}
