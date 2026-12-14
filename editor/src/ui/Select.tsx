








import { createPortal } from 'react-dom';
import { useId, useLayoutEffect, useRef, useState } from 'react';
import { __ } from '../i18n';
import { ZzSelect } from '../../../runtime/src/select';
import '../../../runtime/src/styles/select.css';
import './select.css';
import { installTruncateTips } from './truncateTip';
import { FieldLabel, useDeviceMark, useHelpTip } from './InfoTip';

export interface SelectOption {
	value: string;
	label: string;
	disabled?: boolean;
	 
	dot?: string;
	 
	group?: string;
	 
	image?: string;
	 
	badge?: string;
	 
	badgeTone?: 'new';
	 
	hidden?: boolean;
}

export interface SelectProps {
	label?: string;
	hideLabelFromVision?: boolean;
	help?: React.ReactNode;
	 
	info?: string;
	 
	warning?: string;
	 
	guide?: React.ReactNode;
	value?: string | string[];
	options?: SelectOption[];
	 
	onChange?: ( value: string ) => void;
	multiple?: boolean;
	onChangeValues?: ( values: string[] ) => void;
	disabled?: boolean;
	 
	search?: 'auto' | 'on' | 'off';
	 
	compact?: boolean;
	



	collapseGroups?: boolean;
	



	icon?: React.ReactNode;
	className?: string;
	id?: string;
	'aria-label'?: string;
	 
	__next40pxDefaultSize?: boolean;
	__nextHasNoMarginBottom?: boolean;
	size?: string;
}

 
function fill(
	select: HTMLSelectElement,
	options: SelectOption[],
	value: string | string[] | undefined,
	multiple: boolean
): void {
	const key = JSON.stringify( options );
	if ( select.dataset.zzOptions !== key ) {
		select.dataset.zzOptions = key;
		const nodes: HTMLElement[] = [];
		let group: HTMLOptGroupElement | null = null;
		for ( const option of options ) {
			const node = new Option( option.label, option.value );
			node.disabled = !! option.disabled;
			node.hidden = !! option.hidden;
			if ( option.dot ) {
				node.dataset.dot = option.dot;
			}
			if ( option.image ) {
				node.dataset.image = option.image;
			}
			if ( option.badge ) {
				node.dataset.badge = option.badge;
			}
			if ( option.badgeTone ) {
				node.dataset.badgeTone = option.badgeTone;
			}
			if ( option.group ) {
				if ( group?.label !== option.group ) {
					group = document.createElement( 'optgroup' );
					group.label = option.group;
					nodes.push( group );
				}
				group.append( node );
			} else {
				group = null;
				nodes.push( node );
			}
		}
		select.replaceChildren( ...nodes );
	}
	select.multiple = multiple;
	const chosen = Array.isArray( value ) ? value : [ value ?? '' ];
	for ( const option of Array.from( select.options ) ) {
		option.selected = chosen.includes( option.value );
	}
}

export function Select( {
	label,
	hideLabelFromVision,
	help: helpText,
	info: infoText,
	warning,
	guide,
	value,
	options = [],
	onChange,
	multiple = false,
	onChangeValues,
	disabled = false,
	search = 'auto',
	compact = false,
	collapseGroups = false,
	icon,
	className,
	id,
	'aria-label': ariaLabel,
}: SelectProps ) {
	
	const [ trigger, setTrigger ] = useState< HTMLButtonElement | null >(
		null
	);
	const uid = useId();
	
	const tip = useHelpTip() && typeof helpText === 'string';
	
	const mark = useDeviceMark();
	const info = infoText ?? ( tip ? ( helpText as string ) : undefined );
	const help = tip ? undefined : helpText;
	
	installTruncateTips();
	const host = useRef< HTMLDivElement >( null );
	const widget = useRef< ZzSelect | null >( null );
	const handlers = useRef( { onChange, onChangeValues } );
	handlers.current = { onChange, onChangeValues };
	const labelId = `${ uid }-label`;
	
	const baseId = `${ uid }-select`;
	const helpId = `${ uid }-help`;

	
	useLayoutEffect( () => {
		const select = document.createElement( 'select' );
		select.id = id ?? `${ uid }-native`;
		if ( label ) {
			select.setAttribute( 'aria-labelledby', labelId );
		} else if ( ariaLabel ) {
			select.setAttribute( 'aria-label', ariaLabel );
		}
		if ( help ) {
			select.setAttribute( 'aria-describedby', helpId );
		}
		host.current?.append( select );
		fill( select, options, value, multiple );
		select.disabled = disabled;
		select.dataset.zzSearch = search;
		if ( collapseGroups ) {
			select.dataset.zzCollapse = 'first';
		}
		const instance = new ZzSelect(
			select,
			{
				search: __( 'Search…', 'blubiq' ),
				empty: __( 'No results', 'blubiq' ),
				none: __( 'Choose…', 'blubiq' ),
				clear: __( 'Clear the search', 'blubiq' ),
				expand: __( 'Expand all', 'blubiq' ),
				collapse: __( 'Collapse all', 'blubiq' ),
			},
			baseId
		);
		widget.current = instance;
		setTrigger( instance.trigger );
		select.addEventListener( 'change', () => {
			if ( select.multiple ) {
				handlers.current.onChangeValues?.(
					Array.from( select.options )
						.filter( ( o ) => o.selected )
						.map( ( o ) => o.value )
				);
			} else {
				handlers.current.onChange?.( select.value );
			}
		} );
		return () => {
			instance.destroy();
			select.remove();
			widget.current = null;
		};
		
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	
	useLayoutEffect( () => {
		const instance = widget.current;
		if ( ! instance ) {
			return;
		}
		fill( instance.select, options, value, multiple );
		instance.select.disabled = disabled;
		instance.select.dataset.zzSearch = search;
		instance.sync();
	} );

	return (
		<div
			className={ `zz-field zz-select-field${
				compact ? ' is-compact' : ''
			}${ icon ? ' is-icon' : '' }${
				className ? ` ${ className }` : ''
			}` }
		>
			{ label &&
				( info || warning || guide || mark ) &&
				! hideLabelFromVision && (
					<FieldLabel
						label={ label }
						info={ info }
						warning={ warning }
						guide={ guide }
						id={ labelId }
						htmlFor={ `${ baseId }-trigger` }
					/>
				) }
			{ label &&
				! (
					( info || warning || guide || mark ) &&
					! hideLabelFromVision
				) && (
					<label
						id={ labelId }
						htmlFor={ `${ baseId }-trigger` }
						className={
							hideLabelFromVision
								? 'screen-reader-text'
								: 'zz-field__label'
						}
					>
						{ label }
					</label>
				) }
			<div ref={ host } className="zz-select-field__host" />
			{ icon &&
				trigger &&
				createPortal(
					<span className="zz-select-field__icon">{ icon }</span>,
					trigger
				) }
			{ help && (
				<p id={ helpId } className="zz-field__help">
					{ help }
				</p>
			) }
		</div>
	);
}
