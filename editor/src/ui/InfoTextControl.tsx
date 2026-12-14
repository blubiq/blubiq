




import { TextControl } from './TextControl';
import { useId } from 'react';
import { FieldLabel } from './InfoTip';

type Props = Omit<
	React.ComponentProps< typeof TextControl >,
	'label' | 'help'
> & {
	label: string;
	 
	info?: string;
	 
	className?: string;
};










export function InfoTextControl( {
	label,
	info,
	className = '',
	id: givenId,
	...rest
}: Props ) {
	const autoId = useId();
	const id = givenId || `zz-text-${ autoId }`;
	return (
		<div className={ `zz-field zz-info-text ${ className }`.trim() }>
			<FieldLabel label={ label } info={ info } htmlFor={ id } />
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				{ ...rest }
				id={ id }
				label={ label }
				hideLabelFromVision
			/>
		</div>
	);
}
