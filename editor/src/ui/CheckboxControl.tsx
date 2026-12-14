





import { useEffect, useId, useRef, type ReactNode } from 'react';
import { BaseControl } from './BaseControl';

export interface CheckboxControlProps extends Omit<
	React.InputHTMLAttributes< HTMLInputElement >,
	'onChange' | 'checked' | 'className' | 'type'
> {
	label?: ReactNode;
	heading?: ReactNode;
	help?: ReactNode;
	checked?: boolean;
	indeterminate?: boolean;
	className?: string;
	onChange: ( checked: boolean ) => void;
	 
	__nextHasNoMarginBottom?: boolean;
}

function Mark( { path, className }: { path: string; className: string } ) {
	return (
		<svg
			className={ className }
			role="presentation"
			width={ 16 }
			height={ 16 }
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth={ 3 }
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d={ path } />
		</svg>
	);
}

export function CheckboxControl( {
	label,
	heading,
	help,
	checked,
	indeterminate,
	className,
	onChange,
	__nextHasNoMarginBottom,
	id: idProp,
	onClick,
	...rest
}: CheckboxControlProps ) {
	const auto = useId();
	const id = idProp ?? `inspector-checkbox-control-${ auto }`;
	const input = useRef< HTMLInputElement >( null );
	useEffect( () => {
		if ( input.current ) {
			input.current.indeterminate = !! indeterminate;
		}
	}, [ indeterminate ] );
	return (
		<BaseControl
			label={ heading }
			id={ id }
			help={
				help && (
					<span className="components-checkbox-control__help">
						{ help }
					</span>
				)
			}
			className={ [ 'components-checkbox-control', className ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			<div className="components-flex components-h-stack zz-hstack-top">
				<span className="components-checkbox-control__input-container">
					<input
						ref={ input }
						id={ id }
						className="components-checkbox-control__input"
						type="checkbox"
						value="1"
						checked={ !! checked }
						onChange={ ( event ) =>
							onChange( event.target.checked )
						}
						aria-describedby={ help ? `${ id }__help` : undefined }
						onClick={ ( event ) => {
							event.currentTarget.focus();
							onClick?.( event );
						} }
						{ ...rest }
					/>
					{ indeterminate && (
						<Mark
							className="components-checkbox-control__indeterminate"
							path="M5 12h14"
						/>
					) }
					{ ! indeterminate && checked && (
						<Mark
							className="components-checkbox-control__checked"
							path="M20 6 9 17l-5-5"
						/>
					) }
				</span>
				{ label && (
					<label
						className="components-checkbox-control__label"
						htmlFor={ id }
					>
						{ label }
					</label>
				) }
			</div>
		</BaseControl>
	);
}
