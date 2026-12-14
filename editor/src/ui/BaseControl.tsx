





import type { ReactNode } from 'react';
import './base-control.css';

 
export const visuallyHiddenStyle: React.CSSProperties = {
	border: 0,
	clip: 'rect(1px, 1px, 1px, 1px)',
	clipPath: 'inset( 50% )',
	height: '1px',
	margin: '-1px',
	overflow: 'hidden',
	padding: 0,
	position: 'absolute',
	width: '1px',
	wordWrap: 'normal',
	wordBreak: 'normal',
};









export function VisuallyHidden( {
	as: Tag = 'div',
	htmlFor,
	children,
}: {
	as?: 'div' | 'label' | 'span';
	htmlFor?: string;
	children?: ReactNode;
} ) {
	return (
		<Tag
			className="components-visually-hidden"
			style={ visuallyHiddenStyle }
			{ ...( Tag === 'label' ? { htmlFor } : {} ) }
		>
			{ children }
		</Tag>
	);
}

export interface BaseControlProps {
	id?: string;
	label?: ReactNode;
	hideLabelFromVision?: boolean;
	help?: ReactNode;
	className?: string;
	children?: ReactNode;
}





export function BaseControl( {
	id,
	label,
	hideLabelFromVision = false,
	help,
	className,
	children,
}: BaseControlProps ) {
	let labelNode: ReactNode = null;
	if ( label ) {
		if ( hideLabelFromVision ) {
			labelNode = (
				<VisuallyHidden as={ id ? 'label' : 'div' } htmlFor={ id }>
					{ label }
				</VisuallyHidden>
			);
		} else if ( id ) {
			labelNode = (
				<label
					className="components-base-control__label"
					htmlFor={ id }
				>
					{ label }
				</label>
			);
		} else {
			labelNode = (
				<span className="components-base-control__label">
					{ label }
				</span>
			);
		}
	}
	return (
		<div
			className={ [ 'components-base-control', className ]
				.filter( Boolean )
				.join( ' ' ) }
		>
			<div className="components-base-control__field">
				{ labelNode }
				{ children }
			</div>
			{ !! help && (
				<p
					id={ id ? `${ id }__help` : undefined }
					className="components-base-control__help"
				>
					{ help }
				</p>
			) }
		</div>
	);
}
