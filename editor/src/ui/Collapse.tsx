










import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './Icon';
import './collapse.css';

 
const EXIT_MS = 320;

const reducedMotion = () =>
	typeof matchMedia === 'function' &&
	matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

export function Collapse( {
	open,
	children,
	className,
	id,
	onExited,
}: {
	open: boolean;
	children: React.ReactNode;
	className?: string;
	id?: string;
	 
	onExited?: () => void;
} ) {
	
	const [ mounted, setMounted ] = useState( open );
	const [ state, setState ] = useState< 'open' | 'closed' | 'done' >(
		open ? 'done' : 'closed'
	);
	const exited = useRef( onExited );
	exited.current = onExited;
	const first = useRef( true );

	useEffect( () => {
		
		if ( first.current ) {
			first.current = false;
			return;
		}
		if ( open ) {
			setMounted( true );
			
			const frame = requestAnimationFrame( () =>
				requestAnimationFrame( () => setState( 'open' ) )
			);
			return () => cancelAnimationFrame( frame );
		}
		setState( 'closed' );
		const finish = () => {
			setMounted( false );
			exited.current?.();
		};
		if ( reducedMotion() ) {
			finish();
			return;
		}
		const timer = setTimeout( finish, EXIT_MS );
		return () => clearTimeout( timer );
	}, [ open ] );

	if ( ! mounted ) {
		return null;
	}
	return (
		<div
			id={ id }
			className={ `zz-collapse is-${ state }${
				className ? ` ${ className }` : ''
			}` }
			onTransitionEnd={ ( event ) => {
				if (
					event.target === event.currentTarget &&
					event.propertyName === 'grid-template-rows' &&
					open
				) {
					
					setState( 'done' );
				}
			} }
		>
			<div className="zz-collapse__inner">{ children }</div>
		</div>
	);
}









export function headClickToggles( event: {
	target: EventTarget | null;
	currentTarget: Element;
} ): boolean {
	const head = event.currentTarget;
	const target = event.target as Node | null;
	const child = Array.from( head.children ).find(
		( item ) => !! target && item.contains( target )
	);
	return (
		! child ||
		child.classList.contains( 'zz-details__toggle' ) ||
		child.classList.contains( 'zz-details__chevron' )
	);
}










export function Details( {
	defaultOpen,
	summary,
	className,
	summaryClassName,
	chevron = false,
	aside,
	children,
}: {
	defaultOpen: boolean;
	summary: React.ReactNode;
	className?: string;
	summaryClassName?: string;
	 
	chevron?: boolean;
	 
	aside?: React.ReactNode;
	children: React.ReactNode;
} ) {
	const [ open, setOpen ] = useState( defaultOpen );
	const [ shown, setShown ] = useState( defaultOpen );
	const id = useId();
	const chevronIcon = (
		<Icon
			name="chevron-down"
			size={ 16 }
			className="zz-chevron zz-details__chevron"
		/>
	);
	if ( aside !== undefined ) {
		return (
			<div
				className={ [ className, 'zz-details' ]
					.filter( Boolean )
					.join( ' ' ) }
				data-open={ open ? '' : undefined }
			>
				{   }
				{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */ }
				<div
					className={ [
						summaryClassName,
						'zz-details__head',
						chevron ? 'zz-details__summary' : '',
					]
						.filter( Boolean )
						.join( ' ' ) }
					
					

					onClick={ ( event ) => {
						if ( headClickToggles( event ) ) {
							setOpen( ! open );
						}
					} }
				>
					<button
						type="button"
						className="zz-details__toggle"
						aria-expanded={ open }
						aria-controls={ id }
					>
						{ summary }
					</button>
					{ aside }
					{ chevron && chevronIcon }
				</div>
				<Collapse open={ open } id={ id }>
					{ children }
				</Collapse>
			</div>
		);
	}
	return (
		<details
			className={ className }
			open={ shown }
			
			data-open={ open ? '' : undefined }
		>
			<summary
				className={
					[ summaryClassName, chevron ? 'zz-details__summary' : '' ]
						.filter( Boolean )
						.join( ' ' ) || undefined
				}
				onClick={ ( event ) => {
					event.preventDefault();
					if ( open ) {
						setOpen( false );
					} else {
						setShown( true );
						setOpen( true );
					}
				} }
			>
				{ chevron ? (
					<>
						<span className="zz-details__label">{ summary }</span>
						{ chevronIcon }
					</>
				) : (
					summary
				) }
			</summary>
			<Collapse open={ open } onExited={ () => setShown( false ) }>
				{ children }
			</Collapse>
		</details>
	);
}
