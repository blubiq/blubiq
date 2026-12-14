



import { type RefObject, Fragment, useEffect, useId, useRef } from 'react';
import { __ } from '../i18n';
import { Icon } from './Icon';
import { SliderMark, useSlider } from './motion';
import { Tooltip } from './Tooltip';
import {
	FieldLabel,
	InfoTip,
	infoLabel,
	useDeviceMark,
	useHelpTip,
} from './InfoTip';













export function scrollToShow(
	list: { scrollLeft: number; clientWidth: number; scrollWidth: number },
	item: { offsetLeft: number; offsetWidth: number }
): number | null {
	if ( list.scrollWidth <= list.clientWidth ) {
		return null;
	}
	const left = item.offsetLeft - 4;
	const right = item.offsetLeft + item.offsetWidth + 4;
	if ( left < list.scrollLeft ) {
		return Math.max( 0, left );
	}
	if ( right > list.scrollLeft + list.clientWidth ) {
		return right - list.clientWidth;
	}
	return null;
}








export function useActiveInView(
	ref: RefObject< HTMLElement | null >,
	deps: unknown[]
) {
	useEffect( () => {
		const list = ref.current;
		if ( ! list ) {
			return;
		}
		const show = ( behavior: ScrollBehavior ) => {
			const active = list.querySelector< HTMLElement >(
				'[aria-selected="true"], [aria-pressed="true"]'
			);
			const left = active ? scrollToShow( list, active ) : null;
			if ( left !== null ) {
				list.scrollTo( { left, behavior } );
			}
		};
		show( 'smooth' );
		if ( typeof ResizeObserver === 'undefined' ) {
			return;
		}
		const observer = new ResizeObserver( () => show( 'auto' ) );
		observer.observe( list );
		return () => observer.disconnect();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ ref, ...deps ] );
}







export function Tabs< T extends string >( {
	tabs,
	value,
	onChange,
	label,
	compact = false,
}: {
	tabs: (
		[ T, string ] | [ T, string, string ] | [ T, string, string, string ]
	)[];
	value: T;
	onChange: ( tab: T ) => void;
	label?: string;
	



	compact?: boolean;
} ) {
	const [ ref, box ] = useSlider< HTMLDivElement >( [
		value,
		tabs.map( ( [ key, text ] ) => key + text ).join(),
	] );
	useActiveInView( ref, [ value ] );
	return (
		<div
			ref={ ref }
			className={ `zz-segmented${ compact ? ' is-compact' : '' }` }
			role="tablist"
			aria-label={ label }
		>
			<SliderMark box={ box } />
			{ tabs.map( ( [ key, text, icon, info ] ) => {
				const iconOnly = compact && !! icon && value !== key;
				const button = (
					<button
						type="button"
						role="tab"
						aria-selected={ value === key }
						aria-label={ iconOnly ? text : undefined }
						className={ `zz-segmented__item${
							value === key ? ' is-active' : ''
						}${ icon ? ' has-icon' : '' }` }
						onClick={ () => onChange( key ) }
					>
						{ icon && <Icon name={ icon } size={ 15 } /> }
						{ ! iconOnly && text }
						{ info && value === key && (
							<>
								<Tooltip text={ info }>
									<span
										className="zz-segmented__info"
										aria-hidden="true"
									>
										<Icon name="info" size={ 13 } />
									</span>
								</Tooltip>
								<span className="screen-reader-text">
									{ info }
								</span>
							</>
						) }
					</button>
				);
				
				return compact ? (
					<Tooltip key={ key } text={ iconOnly ? text : '' } contents>
						{ button }
					</Tooltip>
				) : (
					<Fragment key={ key }>{ button }</Fragment>
				);
			} ) }
		</div>
	);
}





export function radioKeyDown(
	event: React.KeyboardEvent< HTMLElement >,
	index: number,
	count: number,
	choose: ( index: number ) => void
): void {
	const delta = (
		{ ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 } as Record<
			string,
			number
		>
	 )[ event.key ];
	if ( ! delta || count < 2 ) {
		return;
	}
	event.preventDefault();
	const next = ( index + delta + count ) % count;
	choose( next );
	
	
	const radios = event.currentTarget
		.closest( '[role="radiogroup"]' )
		?.querySelectorAll< HTMLElement >( '[role="radio"]' );
	const items =
		radios && radios.length === count
			? radios
			: event.currentTarget.parentElement?.querySelectorAll< HTMLElement >(
					':scope > :not([aria-hidden="true"])'
				);
	items?.[ next ]?.focus();
}






export function Choice( {
	label,
	help,
	options,
	value,
	onChange,
	variant,
	code = false,
	allowUnset = true,
	hideLabel = false,
	info,
	warning,
	guide,
}: {
	label: string;
	 
	info?: string;
	 
	guide?: React.ReactNode;
	 
	warning?: string;
	 
	hideLabel?: boolean;
	help?: string;
	



	options: {
		value: string;
		label: string;
		icon?: string;
		info?: string;
		 
		aside?: React.ReactNode;
	}[];
	value: string;
	onChange: ( value: string ) => void;
	variant: 'segmented' | 'chips' | 'icons';
	 
	code?: boolean;
	 
	allowUnset?: boolean;
} ) {
	const id = useId();
	const [ ref, box ] = useSlider< HTMLDivElement >( [
		value,
		variant,
		options.map( ( o ) => o.value + o.label ).join(),
	] );
	
	const tip = useHelpTip();
	const mark = useDeviceMark();
	const shownInfo = info ?? ( tip ? help : undefined );
	const below = tip ? undefined : help;
	return (
		<div className="zz-field zz-choice">
			{ ( shownInfo || warning || guide || mark ) && ! hideLabel ? (
				<FieldLabel
					label={ label }
					info={ shownInfo }
					warning={ warning }
					guide={ guide }
					id={ `${ id }-label` }
				/>
			) : (
				<span
					className={
						hideLabel ? 'screen-reader-text' : 'zz-field__label'
					}
					id={ `${ id }-label` }
				>
					{ label }
				</span>
			) }
			<div
				ref={ ref }
				className={ `zz-choice__options zz-choice__options--${ variant }${
					code ? ' is-code' : ''
				}` }
				role="radiogroup"
				aria-labelledby={ `${ id }-label` }
				aria-describedby={ below ? `${ id }-help` : undefined }
			>
				{   }
				{ variant !== 'chips' && <SliderMark box={ box } /> }
				{ options.map( ( option, index ) => {
					const checked = option.value === value;
					const focusable =
						checked ||
						( index === 0 &&
							! options.some( ( o ) => o.value === value ) );
					const button = (
						<button
							key={ option.value }
							type="button"
							role="radio"
							aria-checked={ checked }
							tabIndex={ focusable ? 0 : -1 }
							className={ `zz-choice__option${
								checked ? ' is-checked' : ''
							}` }
							aria-label={
								option.icon ? option.label : undefined
							}
							onClick={ ( event ) => {
								if ( ! checked ) {
									onChange( option.value );
								} else if ( allowUnset && event.detail > 0 ) {
									
									onChange( '' );
								}
							} }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									options.length,
									( next ) =>
										onChange( options[ next ].value )
								)
							}
						>
							{ option.icon ? (
								<Icon name={ option.icon } size={ 18 } />
							) : (
								option.label
							) }
						</button>
					);
					
					if ( option.info || option.aside ) {
						return (
							<span
								key={ option.value }
								className={ `zz-choice__cell${
									option.aside
										? ' zz-choice__cell--aside'
										: ''
								}` }
								data-active={ checked ? 'true' : undefined }
							>
								{ button }
								{ option.info && (
									<InfoTip
										text={ option.info }
										label={ infoLabel( option.label ) }
										className="zz-cache-info zz-choice__info"
									/>
								) }
								{ option.aside && (
									<span className="zz-choice__aside">
										{ option.aside }
									</span>
								) }
							</span>
						);
					}
					
					return option.icon ? (
						<Tooltip
							key={ option.value }
							text={ option.label }
							contents
						>
							{ button }
						</Tooltip>
					) : (
						button
					);
				} ) }
			</div>
			{ below && (
				<p className="zz-field__help" id={ `${ id }-help` }>
					{ below }
				</p>
			) }
		</div>
	);
}





export function choiceVariant(
	options: { label: string }[]
): 'segmented' | 'chips' | null {
	const longest = Math.max( 0, ...options.map( ( o ) => o.label.length ) );
	if ( options.length >= 2 && options.length <= 4 && longest <= 10 ) {
		return 'segmented';
	}
	if ( options.length >= 5 && options.length <= 8 && longest <= 8 ) {
		return 'chips';
	}
	return null;
}

 
const isTyping = ( target: EventTarget | null ) => {
	const el = target as HTMLElement | null;
	return (
		!! el &&
		( el.isContentEditable ||
			[ 'INPUT', 'TEXTAREA', 'SELECT' ].includes( el.tagName ) )
	);
};

 
export function SearchField( {
	value,
	onChange,
	label,
	placeholder,
	className,
}: {
	value: string;
	onChange: ( value: string ) => void;
	label: string;
	placeholder: string;
	className?: string;
} ) {
	const input = useRef< HTMLInputElement >( null );
	useEffect( () => {
		const onKey = ( event: KeyboardEvent ) => {
			if (
				event.key === '/' &&
				! event.metaKey &&
				! event.ctrlKey &&
				! event.altKey &&
				! isTyping( event.target ) &&
				
				! document.querySelector( '.components-modal__screen-overlay' )
			) {
				event.preventDefault();
				input.current?.focus();
			}
		};
		window.addEventListener( 'keydown', onKey );
		return () => window.removeEventListener( 'keydown', onKey );
	}, [] );
	return (
		<div className={ `zz-search${ className ? ` ${ className }` : '' }` }>
			<Icon name="search" size={ 17 } />
			<input
				ref={ input }
				type="search"
				className="zz-search__input"
				aria-label={ label }
				placeholder={ placeholder }
				value={ value }
				onChange={ ( event ) => onChange( event.target.value ) }
				onKeyDown={ ( event ) => {
					if ( event.key === 'Escape' && value ) {
						event.stopPropagation();
						onChange( '' );
					}
				} }
			/>
			{ value ? (
				<button
					type="button"
					className="zz-search__clear"
					aria-label={ __( 'Clear the search', 'blubiq' ) }
					onClick={ () => {
						onChange( '' );
						input.current?.focus();
					} }
				>
					<Icon name="x" size={ 15 } />
				</button>
			) : (
				<Tooltip text={ __( 'Press / to search', 'blubiq' ) } contents>
					<kbd className="zz-search__key">/</kbd>
				</Tooltip>
			) }
		</div>
	);
}


export { applyDarkTheme, readDarkTheme } from './theme';
