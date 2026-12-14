




import { useRef, type ReactNode } from 'react';
import { __ } from '../i18n';
import { VisuallyHidden } from './BaseControl';
import { Icon } from './Icon';









export function ExternalLink( {
	href,
	children,
	className,
}: {
	href: string;
	children?: ReactNode;
	className?: string;
} ) {
	const internal = href.startsWith( '#' );
	return (
		<a
			className={ [ 'components-external-link', className ]
				.filter( Boolean )
				.join( ' ' ) }
			href={ href }
			{ ...( internal
				? {}
				: { target: '_blank', rel: 'external noreferrer noopener' } ) }
		>
			<span className="components-external-link__contents">
				{ children }
			</span>
			{ ! internal && (
				<span className="components-external-link__icon">
					<Icon name="arrow-up-right" size={ 14 } />
					<VisuallyHidden as="span">
						{ __( '(opens in a new tab)', 'blubiq' ) }
					</VisuallyHidden>
				</span>
			) }
		</a>
	);
}










export function FormFileUpload( {
	accept,
	multiple = false,
	onChange,
	render,
}: {
	accept?: string;
	multiple?: boolean;
	onChange: ( event: React.ChangeEvent< HTMLInputElement > ) => void;
	render: ( args: { openFileDialog: () => void } ) => ReactNode;
} ) {
	const input = useRef< HTMLInputElement >( null );
	return (
		<div className="components-form-file-upload">
			{ render( { openFileDialog: () => input.current?.click() } ) }
			<input
				type="file"
				ref={ input }
				accept={ accept }
				multiple={ multiple }
				style={ { display: 'none' } }
				onChange={ onChange }
				
				onClick={ ( event ) => {
					event.currentTarget.value = '';
				} }
			/>
		</div>
	);
}
