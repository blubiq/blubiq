





import {
	Children,
	cloneElement,
	forwardRef,
	isValidElement,
	useId,
	type ReactElement,
	type ReactNode,
} from 'react';
import { Button, buttonIcon, type ButtonProps } from './Button';

const ARROWS = [ 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight' ];

 
const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex], [contenteditable]:not([contenteditable="false"])';

export interface NavigableMenuProps extends React.HTMLAttributes< HTMLDivElement > {
	orientation?: 'vertical' | 'horizontal' | 'both';
	 
	cycle?: boolean;
	children?: ReactNode;
}

export const NavigableMenu = forwardRef< HTMLDivElement, NavigableMenuProps >(
	function UnforwardedNavigableMenu(
		{
			role = 'menu',
			orientation = 'vertical',
			cycle = true,
			onKeyDown,
			children,
			...rest
		},
		ref
	) {
		const offset = ( key: string ): number | undefined => {
			let next = [ 'ArrowDown' ];
			let previous = [ 'ArrowUp' ];
			if ( orientation === 'horizontal' ) {
				next = [ 'ArrowRight' ];
				previous = [ 'ArrowLeft' ];
			} else if ( orientation === 'both' ) {
				next = [ 'ArrowRight', 'ArrowDown' ];
				previous = [ 'ArrowLeft', 'ArrowUp' ];
			}
			if ( next.includes( key ) ) {
				return 1;
			}
			if ( previous.includes( key ) ) {
				return -1;
			}
			return ARROWS.includes( key ) ? 0 : undefined;
		};
		return (
			<div
				ref={ ref }
				role={ role }
				aria-orientation={
					role !== 'presentation' && orientation !== 'both'
						? orientation
						: undefined
				}
				onKeyDown={ ( event ) => {
					onKeyDown?.( event );
					const step = offset( event.key );
					if ( step === undefined ) {
						return;
					}
					event.stopPropagation();
					event.preventDefault();
					if ( ! step ) {
						return;
					}
					const items = Array.from(
						event.currentTarget.querySelectorAll< HTMLElement >(
							FOCUSABLE
						)
					).filter( ( el ) => el.getClientRects().length > 0 );
					const index = items.indexOf(
						event.currentTarget.ownerDocument
							.activeElement as HTMLElement
					);
					if ( index < 0 ) {
						return;
					}
					let next = index + step;
					if ( cycle ) {
						next = ( next + items.length ) % items.length;
					}
					items[ next ]?.focus();
				} }
				{ ...rest }
			>
				{ children }
			</div>
		);
	}
);

export function MenuGroup( {
	children,
	className = '',
	label,
	hideSeparator,
}: {
	children?: ReactNode;
	className?: string;
	label?: string;
	hideSeparator?: boolean;
} ) {
	const labelId = `components-menu-group-label-${ useId() }`;
	if ( ! Children.count( children ) ) {
		return null;
	}
	return (
		<div
			className={ [
				className,
				'components-menu-group',
				hideSeparator && 'has-hidden-separator',
			]
				.filter( Boolean )
				.join( ' ' ) }
		>
			{ label && (
				<div
					className="components-menu-group__label"
					id={ labelId }
					aria-hidden="true"
				>
					{ label }
				</div>
			) }
			<div role="group" aria-labelledby={ label ? labelId : undefined }>
				{ children }
			</div>
		</div>
	);
}

export interface MenuItemProps extends Omit< ButtonProps, 'role' > {
	info?: ReactNode;
	shortcut?: string | { display: ReactNode; ariaLabel?: string };
	isSelected?: boolean;
	role?: 'menuitem' | 'menuitemcheckbox' | 'menuitemradio';
	suffix?: ReactNode;
}

export const MenuItem = forwardRef<
	HTMLButtonElement & HTMLAnchorElement,
	MenuItemProps
>( function UnforwardedMenuItem(
	{
		children,
		info,
		className,
		icon,
		iconPosition = 'right',
		shortcut,
		isSelected,
		role = 'menuitem',
		suffix,
		...rest
	},
	ref
) {
	let content = children;
	if ( info ) {
		content = (
			<span className="components-menu-item__info-wrapper">
				<span className="components-menu-item__item">{ children }</span>
				<span className="components-menu-item__info">{ info }</span>
			</span>
		);
	}
	let shownIcon = icon;
	if ( isValidElement( icon ) ) {
		shownIcon = cloneElement(
			icon as ReactElement< { className?: string } >,
			{
				className: [
					'components-menu-items__item-icon',
					iconPosition === 'right' && 'has-icon-right',
				]
					.filter( Boolean )
					.join( ' ' ),
			}
		);
	}
	const shortcutText =
		typeof shortcut === 'object' ? shortcut.display : shortcut;
	return (
		<Button
			size="compact"
			ref={ ref }
			aria-checked={
				role === 'menuitemcheckbox' || role === 'menuitemradio'
					? isSelected
					: undefined
			}
			role={ role }
			icon={ iconPosition === 'left' ? shownIcon : undefined }
			className={ [ 'components-menu-item__button', className ]
				.filter( Boolean )
				.join( ' ' ) }
			accessibleWhenDisabled
			{ ...rest }
		>
			<span className="components-menu-item__item">{ content }</span>
			{ ! suffix && shortcutText && (
				<span
					className="components-menu-item__shortcut"
					aria-label={
						typeof shortcut === 'object'
							? shortcut.ariaLabel
							: undefined
					}
				>
					{ shortcutText }
				</span>
			) }
			{ ! suffix &&
				shownIcon &&
				iconPosition === 'right' &&
				buttonIcon( shownIcon ) }
			{ suffix }
		</Button>
	);
} );
