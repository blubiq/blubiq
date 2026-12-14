






import {
	Children,
	Fragment,
	cloneElement,
	forwardRef,
	isValidElement,
	useEffect,
	type ReactElement,
	type ReactNode,
} from 'react';
import { initTips } from '../admin/tips';
import { Icon } from './Icon';

export interface ButtonProps extends Omit<
	React.ButtonHTMLAttributes< HTMLButtonElement >,
	'type' | 'children'
> {
	variant?: 'primary' | 'secondary' | 'tertiary' | 'link';
	size?: 'default' | 'compact' | 'small';
	isBusy?: boolean;
	isDestructive?: boolean;
	isPressed?: boolean;
	 
	icon?: ReactNode;
	iconPosition?: 'left' | 'right';
	 
	iconSize?: number;
	 
	label?: string;
	showTooltip?: boolean;
	href?: string;
	target?: string;
	rel?: string;
	download?: string | boolean;
	 
	accessibleWhenDisabled?: boolean;
	type?: 'button' | 'submit' | 'reset';
	text?: string;
	children?: ReactNode;
	 
	__next40pxDefaultSize?: boolean;
}

 
function hasContent( children: ReactNode ): boolean {
	return Children.toArray( children ).some( ( child ) => {
		if ( ! isValidElement( child ) ) {
			return child !== '';
		}
		if ( child.type === Fragment ) {
			return hasContent(
				( child.props as { children?: ReactNode } ).children
			);
		}
		return true;
	} );
}







export function buttonIcon( icon: ReactNode, size = 24 ): ReactNode {
	if ( typeof icon === 'string' ) {
		return <Icon name={ icon } size={ size } />;
	}
	if ( isValidElement( icon ) ) {
		const element = icon as ReactElement< Record< string, unknown > >;
		return element.type === 'svg'
			? cloneElement( element, { width: size, height: size } )
			: cloneElement( element, { size, width: size, height: size } );
	}
	return icon;
}

export const Button = forwardRef<
	HTMLButtonElement & HTMLAnchorElement,
	ButtonProps
>( function UnforwardedButton(
	{
		variant,
		size = 'default',
		isBusy,
		isDestructive,
		isPressed,
		icon,
		iconPosition = 'left',
		iconSize,
		label,
		showTooltip,
		href,
		target,
		rel,
		download,
		disabled,
		accessibleWhenDisabled,
		type = 'button',
		text,
		children,
		className,
		__next40pxDefaultSize,
		onClick,
		onMouseDown,
		...rest
	},
	ref
) {
	const content = !! text || hasContent( children );
	const classes = [
		'components-button',
		className,
		__next40pxDefaultSize && 'is-next-40px-default-size',
		variant && `is-${ variant }`,
		size === 'small' && 'is-small',
		size === 'compact' && 'is-compact',
		isPressed && 'is-pressed',
		isBusy && 'is-busy',
		isDestructive && 'is-destructive',
		!! icon && content && 'has-text',
		!! icon && 'has-icon',
		iconPosition === 'right' && 'has-icon-right',
	]
		.filter( Boolean )
		.join( ' ' );

	const trulyDisabled = !! disabled && ! accessibleWhenDisabled;
	const tip =
		! trulyDisabled &&
		!! label &&
		( showTooltip || ( ! content && showTooltip !== false ) )
			? label
			: undefined;
	useEffect( () => {
		if ( tip ) {
			initTips();
		}
	}, [ tip ] );

	const blocked = !! disabled && !! accessibleWhenDisabled;
	const stop = ( event: React.MouseEvent ) => {
		event.preventDefault();
		event.stopPropagation();
	};
	const common = {
		...rest,
		className: classes,
		'aria-label': rest[ 'aria-label' ] || label,
		'aria-disabled': blocked ? true : rest[ 'aria-disabled' ],
		'data-zz-tip': tip,
		onClick: blocked ? stop : onClick,
		onMouseDown: blocked ? stop : onMouseDown,
	};
	const inner = (
		<>
			{ icon && iconPosition === 'left' && buttonIcon( icon, iconSize ) }
			{ text }
			{ children }
			{ icon && iconPosition === 'right' && buttonIcon( icon, iconSize ) }
		</>
	);

	if ( href !== undefined && ! disabled ) {
		return (
			<a
				{ ...( common as React.AnchorHTMLAttributes< HTMLAnchorElement > ) }
				ref={ ref }
				href={ href }
				target={ target }
				rel={ rel }
				download={ download }
			>
				{ inner }
			</a>
		);
	}
	return (
		<button
			{ ...common }
			ref={ ref }

			type={ type }
			disabled={ trulyDisabled }
			aria-pressed={ isPressed ?? rest[ 'aria-pressed' ] }
		>
			{ inner }
		</button>
	);
} );
