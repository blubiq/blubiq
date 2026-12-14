




import { forwardRef, useId, type ReactNode } from 'react';
import { __ } from '../i18n';
import { BaseControl } from './BaseControl';
import { Button } from './Button';
import { Icon } from './Icon';

interface FieldProps {
	label?: ReactNode;
	hideLabelFromVision?: boolean;
	help?: ReactNode;
	className?: string;
	 
	__nextHasNoMarginBottom?: boolean;
	__next40pxDefaultSize?: boolean;
}

export interface TextControlProps
	extends
		FieldProps,
		Omit<
			React.InputHTMLAttributes< HTMLInputElement >,
			'onChange' | 'value' | 'className'
		> {
	value: string | number | undefined;
	onChange: ( value: string ) => void;
}

export const TextControl = forwardRef< HTMLInputElement, TextControlProps >(
	function UnforwardedTextControl(
		{
			label,
			hideLabelFromVision,
			help,
			className,
			__nextHasNoMarginBottom,
			__next40pxDefaultSize,
			id: idProp,
			type = 'text',
			value,
			onChange,
			...rest
		},
		ref
	) {
		const auto = useId();
		const id = idProp ?? `inspector-text-control-${ auto }`;
		return (
			<BaseControl
				id={ id }
				label={ label }
				hideLabelFromVision={ hideLabelFromVision }
				help={ help }
				className={ className }
			>
				<input
					className={ [
						'components-text-control__input',
						__next40pxDefaultSize && 'is-next-40px-default-size',
					]
						.filter( Boolean )
						.join( ' ' ) }
					type={ type }
					id={ id }
					value={ value }
					onChange={ ( event ) => onChange( event.target.value ) }
					aria-describedby={ help ? `${ id }__help` : undefined }
					ref={ ref }
					{ ...rest }
				/>
			</BaseControl>
		);
	}
);

export interface TextareaControlProps
	extends
		FieldProps,
		Omit<
			React.TextareaHTMLAttributes< HTMLTextAreaElement >,
			'onChange' | 'value' | 'className'
		> {
	value: string;
	onChange: ( value: string ) => void;
}

export const TextareaControl = forwardRef<
	HTMLTextAreaElement,
	TextareaControlProps
>( function UnforwardedTextareaControl(
	{
		label,
		hideLabelFromVision,
		help,
		className,
		__nextHasNoMarginBottom,
		__next40pxDefaultSize,
		id: idProp,
		rows = 4,
		value,
		onChange,
		...rest
	},
	ref
) {
	const auto = useId();
	const id = idProp ?? `inspector-textarea-control-${ auto }`;
	return (
		<BaseControl
			id={ id }
			label={ label }
			hideLabelFromVision={ hideLabelFromVision }
			help={ help }
			className={ [ 'components-textarea-control', className ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			<textarea
				className="components-textarea-control__input"
				id={ id }
				rows={ rows }
				value={ value }
				onChange={ ( event ) => onChange( event.target.value ) }
				aria-describedby={ help ? `${ id }__help` : undefined }
				ref={ ref }
				{ ...rest }
			/>
		</BaseControl>
	);
} );

export interface SearchControlProps
	extends
		FieldProps,
		Omit<
			React.InputHTMLAttributes< HTMLInputElement >,
			'onChange' | 'value' | 'className'
		> {
	value: string;
	onChange: ( value: string ) => void;
}





export const SearchControl = forwardRef< HTMLInputElement, SearchControlProps >(
	function UnforwardedSearchControl(
		{
			label,
			hideLabelFromVision = true,
			help,
			className,
			__nextHasNoMarginBottom,
			__next40pxDefaultSize,
			id: idProp,
			value,
			onChange,
			placeholder = __( 'Search', 'blubiq' ),
			onKeyDown,
			...rest
		},
		ref
	) {
		const auto = useId();
		const id = idProp ?? `components-search-control-${ auto }`;
		return (
			<BaseControl
				id={ id }
				label={ label ?? placeholder }
				hideLabelFromVision={ hideLabelFromVision }
				help={ help }
				className={ [ 'components-search-control', className ]
					.filter( Boolean )
					.join( ' ' ) }
			>
				<div className="components-search-control__input-wrapper">
					<input
						{ ...rest }
						className="components-search-control__input"
						type="search"
						id={ id }
						value={ value }
						placeholder={ placeholder }
						autoComplete="off"
						onChange={ ( event ) => onChange( event.target.value ) }
						onKeyDown={ ( event ) => {
							if ( event.key === 'Escape' && value ) {
								event.stopPropagation();
								event.preventDefault();
								onChange( '' );
							}
							onKeyDown?.( event );
						} }
						aria-describedby={ help ? `${ id }__help` : undefined }
						ref={ ref }
					/>
					<span className="components-search-control__suffix">
						{ value ? (
							<Button
								size="small"
								icon={ <Icon name="x" /> }
								label={ __( 'Clear search', 'blubiq' ) }
								onClick={ () => onChange( '' ) }
							/>
						) : (
							<Icon name="search" size={ 18 } />
						) }
					</span>
				</div>
			</BaseControl>
		);
	}
);
