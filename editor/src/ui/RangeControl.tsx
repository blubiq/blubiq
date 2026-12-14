






import { forwardRef, useEffect, useId, useState, type ReactNode } from 'react';
import { BaseControl } from './BaseControl';

export interface RangeControlProps {
	label?: ReactNode;
	hideLabelFromVision?: boolean;
	help?: ReactNode;
	className?: string;
	value?: number | null;
	onChange?: ( value?: number ) => void;
	min?: number;
	max?: number;
	step?: number | 'any';
	disabled?: boolean;
	 
	initialPosition?: number;
	 
	withInputField?: boolean;
	id?: string;
	 
	__nextHasNoMarginBottom?: boolean;
	__next40pxDefaultSize?: boolean;
}








export function clampRange( value: number, min: number, max: number ): number {
	return Math.min( max, Math.max( min, value ) );
}

export const RangeControl = forwardRef< HTMLInputElement, RangeControlProps >(
	function UnforwardedRangeControl(
		{
			label,
			hideLabelFromVision,
			help,
			className,
			value,
			onChange,
			min = 0,
			max = 100,
			step = 1,
			disabled,
			initialPosition,
			withInputField = true,
			id: idProp,
			__next40pxDefaultSize,
		},
		ref
	) {
		const auto = useId();
		const id = idProp ?? `inspector-range-control-${ auto }`;
		const has = typeof value === 'number' && ! Number.isNaN( value );
		const position = has
			? clampRange( value, min, max )
			: ( initialPosition ?? ( min + max ) / 2 );
		const percent =
			max > min ? ( ( position - min ) / ( max - min ) ) * 100 : 0;
		const [ text, setText ] = useState( has ? String( value ) : '' );
		useEffect(
			() => setText( has ? String( value ) : '' ),
			[ has, value ]
		);

		return (
			<BaseControl
				id={ id }
				label={ label }
				hideLabelFromVision={ hideLabelFromVision }
				help={ help }
				className={ [ 'components-range-control', className ]
					.filter( Boolean )
					.join( ' ' ) }
			>
				<div
					className={ [
						'components-range-control__root',
						__next40pxDefaultSize && 'is-next-40px-default-size',
					]
						.filter( Boolean )
						.join( ' ' ) }
				>
					<div
						className={ [
							'components-range-control__wrapper',
							disabled && 'is-disabled',
						]
							.filter( Boolean )
							.join( ' ' ) }
					>
						<input
							ref={ ref }
							id={ id }
							className="components-range-control__slider"
							type="range"
							min={ min }
							max={ max }
							step={ step }
							value={ position }
							disabled={ disabled }
							aria-describedby={
								help ? `${ id }__help` : undefined
							}
							onChange={ ( event ) =>
								onChange?.( Number( event.target.value ) )
							}
						/>
						<span
							className="components-range-control__rail"
							aria-hidden
						/>
						<span
							className="components-range-control__track"
							aria-hidden
							style={ { width: `${ percent }%` } }
						/>
						<span
							className="components-range-control__thumb-wrapper"
							aria-hidden
							style={ { left: `${ percent }%` } }
						>
							<span className="components-range-control__thumb" />
						</span>
					</div>
					{ withInputField && (
						<div className="components-range-control__number components-input-control">
							<div className="components-input-control__container">
								<input
									className="components-input-control__input"
									type="number"
									inputMode="decimal"
									min={ min }
									max={ max }
									step={ step }
									value={ text }
									disabled={ disabled }
									aria-label={
										typeof label === 'string'
											? label
											: undefined
									}
									onChange={ ( event ) => {
										setText( event.target.value );
										const next = parseFloat(
											event.target.value
										);
										if ( ! Number.isNaN( next ) ) {
											onChange?.(
												clampRange( next, min, max )
											);
										}
									} }
									onBlur={ () =>
										setText( has ? String( value ) : '' )
									}
								/>
								<span
									className="components-input-control__backdrop"
									aria-hidden
								/>
							</div>
						</div>
					) }
				</div>
			</BaseControl>
		);
	}
);
