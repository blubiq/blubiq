import { useEffect, useState } from 'react';
import { area } from '../api/current';
import { Button } from '../ui/Button';
import { SearchControl } from '../ui/TextControl';
import { __ } from '../i18n';
import type { PropDef } from '../api/types';
import {
	productFieldStep,
	productMode,
	productName,
	productRef,
	productSearchPath,
	productUnknown,
	SEARCH_DELAY,
	searchStatus,
	type FoundProduct,
	type ProductFieldEvent,
	type ProductRef,
} from './product';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';

 
const names = new Map< number, string >();





export function ProductPicker( {
	label,
	value,
	onChange,
}: {
	label: string;
	value: number;
	onChange: ( id: number ) => void;
} ) {
	const [ name, setName ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	
	const [ found, setFound ] = useState< FoundProduct[] | null >( null );

	
	useEffect( () => {
		if ( ! value ) {
			setName( '' );
			return;
		}
		const known = names.get( value );
		if ( known ) {
			setName( known );
			return;
		}
		let active = true;
		setName( '' );
		Promise.resolve()
			.then( () => area( 'commerce' ).product( value ) )
			.then(
				( items ) => active && setName( productName( items, value ) )
			)
			.catch( () => active && setName( productUnknown( value ) ) );
		return () => {
			active = false;
		};
	}, [ value ] );

	
	useEffect( () => {
		const path = productSearchPath( search );
		if ( ! path ) {
			setFound( null );
			return;
		}
		let active = true;
		const timer = setTimeout( () => {
			Promise.resolve()
				.then( () => area( 'commerce' ).searchProducts( search ) )
				.then( ( items ) => active && setFound( items ) )
				.catch( () => active && setFound( [] ) );
		}, SEARCH_DELAY );
		return () => {
			active = false;
			clearTimeout( timer );
		};
	}, [ search ] );

	const shown = found?.filter( ( product ) => product.id !== value ) ?? null;

	return (
		<div className="zz-query__terms">
			{ value > 0 && (
				<ul className="zz-query__chips">
					<li>
						<span>{ name || '…' }</span>
						<Button
							size="small"
							icon={ <Icon name="x" /> }
							label={ __( 'Remove the product', 'blubiq' ) }
							onClick={ () => onChange( 0 ) }
						/>
					</li>
				</ul>
			) }
			<SearchControl
				__nextHasNoMarginBottom
				label={ label }
				placeholder={ __( 'Name or code (SKU)', 'blubiq' ) }
				value={ search }
				onChange={ setSearch }
			/>
			{   }
			<p className="zz-query__status" aria-live="polite">
				{ searchStatus( shown ? shown.length : null ) }
			</p>
			{ shown && shown.length > 0 && (
				<div className="zz-query__found">
					{ shown.map( ( product ) => (
						<Button
							key={ product.id }
							variant="secondary"
							size="small"
							onClick={ () => {
								names.set( product.id, product.name );
								onChange( product.id );
							} }
						>
							{ product.name }
							{ product.sku && (
								<span className="zz-query__sku">
									{ product.sku }
								</span>
							) }
							{ product.listed === false && (
								<span className="zz-query__sku">
									{ __( 'not in grids', 'blubiq' ) }
								</span>
							) }
						</Button>
					) ) }
				</div>
			) }
		</div>
	);
}





export function ProductField( {
	def,
	value,
	onChange,
}: {
	def: PropDef;
	value: unknown;
	onChange: ( value: unknown ) => void;
} ) {
	const ref: ProductRef = productRef( value ?? def.default );
	const id = 'id' in ref ? ref.id : 0;
	
	const [ choosing, setChoosing ] = useState( false );
	
	useEffect( () => {
		setChoosing(
			( was ) =>
				productFieldStep( was, {
					type: 'saved',
					ref: id ? { id } : { source: 'current' },
				} ).choosing
		);
	}, [ id ] );
	const send = ( event: ProductFieldEvent ) => {
		const step = productFieldStep( choosing, event );
		setChoosing( step.choosing );
		if ( step.save ) {
			onChange( step.save );
		}
	};
	const current = productMode( ref, choosing ) === 'current';
	return (
		<fieldset className="zz-query">
			<legend className="zz-query__legend">{ def.label }</legend>
			<Select
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Which product', 'blubiq' ) }
				value={ current ? 'current' : 'chosen' }
				options={ [
					{
						value: 'current',
						label: __( 'The page’s product', 'blubiq' ),
					},
					{
						value: 'chosen',
						label: __( 'A chosen product', 'blubiq' ),
					},
				] }
				help={
					current
						? __(
								'In the product page template and on product pages. In a template’s editor you see the latest published product.',
								'blubiq'
							)
						: undefined
				}
				onChange={ ( next ) =>
					send( {
						type: 'mode',
						mode: next === 'current' ? 'current' : 'chosen',
					} )
				}
			/>
			{ ! current && (
				<ProductPicker
					label={ __( 'Search for a product', 'blubiq' ) }
					value={ id }
					onChange={ ( picked ) =>
						send( { type: 'pick', id: picked } )
					}
				/>
			) }
		</fieldset>
	);
}
