import { useEffect, useState } from 'react';
import { area } from '../api/current';
import { Button } from '../ui/Button';
import { RangeControl } from '../ui/RangeControl';
import { SearchControl } from '../ui/TextControl';
import { LabelWithHelp } from '../ui/InfoTip';
import { ToggleControl } from '../ui/Switch';
import { __, sprintf, _x } from '../i18n';
import type { PropDef } from '../api/types';
import { ProductPicker } from './ProductField';
import {
	filterTaxonomies,
	orderKey,
	orderOptions,
	ORDERED_SHOWS,
	queryOrder,
	queryUpdate,
	RELATED_SHOWS,
	type QueryType,
	type QueryValue,
} from './query';
import { Icon } from '../ui/Icon';
import { Select } from '../ui/Select';
import { editorConfig } from '../config';

export interface Term {
	id: number;
	name: string;
}








export function canCreateTerm( search: string, found: Term[] ): boolean {
	const name = search.trim().toLocaleLowerCase();
	return (
		name !== '' &&
		! found.some(
			( term ) => term.name.trim().toLocaleLowerCase() === name
		)
	);
}

 
export function TermsPicker( {
	restBase,
	label,
	value,
	onChange,
	onCreate,
	disabled = false,
}: {
	restBase: string;
	label: string;
	value: number[];
	 
	onChange: ( terms: number[], added?: Term ) => void;
	




	onCreate?: ( name: string ) => Promise< Term | null >;
	disabled?: boolean;
} ) {
	const [ chosen, setChosen ] = useState< Term[] >( [] );
	const [ search, setSearch ] = useState( '' );
	const [ found, setFound ] = useState< Term[] >( [] );
	const [ creating, setCreating ] = useState( false );
	const create = async () => {
		if ( ! onCreate ) {
			return;
		}
		setCreating( true );
		try {
			const term = await onCreate( search.trim() );
			if ( term ) {
				setSearch( '' );
				if ( ! value.includes( term.id ) ) {
					onChange( [ ...value, term.id ], term );
				}
			}
		} finally {
			setCreating( false );
		}
	};

	
	useEffect( () => {
		if ( ! value.length ) {
			setChosen( [] );
			return;
		}
		Promise.resolve()
			.then( () => area( 'content' ).terms( restBase, { ids: value } ) )
			.then( setChosen )
			.catch( () => {} );
	}, [ restBase, value ] );

	useEffect( () => {
		let active = true;
		Promise.resolve()
			.then( () => area( 'content' ).terms( restBase, { search } ) )
			.then( ( terms ) => active && setFound( terms ) )
			.catch( () => active && setFound( [] ) );
		return () => {
			active = false;
		};
	}, [ restBase, search ] );

	return (
		<div className="zz-query__terms">
			{ chosen.length > 0 && (
				<ul className="zz-query__chips">
					{ chosen.map( ( term ) => (
						<li key={ term.id }>
							<span>{ term.name }</span>
							<Button
								size="small"
								icon={ <Icon name="x" /> }
								label={ sprintf(
									/* translators: %s: Term name, e.g. a category. */
									__( 'Remove %s', 'blubiq' ),
									term.name
								) }
								disabled={ disabled }
								onClick={ () =>
									onChange(
										value.filter( ( id ) => id !== term.id )
									)
								}
							/>
						</li>
					) ) }
				</ul>
			) }
			<SearchControl
				__nextHasNoMarginBottom
				label={ label }
				placeholder={ label }
				value={ search }
				onChange={ setSearch }
			/>
			<div className="zz-query__found">
				{ found
					.filter( ( term ) => ! value.includes( term.id ) )
					.map( ( term ) => (
						<Button
							key={ term.id }
							variant="secondary"
							size="small"
							disabled={ disabled }
							onClick={ () => {
								onChange( [ ...value, term.id ], term );
								
								setSearch( '' );
							} }
						>
							{ term.name }
						</Button>
					) ) }
				{ onCreate && canCreateTerm( search, found ) && (
					<Button
						variant="secondary"
						size="small"
						icon={ <Icon name="plus" /> }
						disabled={ disabled || creating }
						aria-busy={ creating }
						onClick={ () => void create().catch( () => {} ) }
					>
						{ sprintf(
							/* translators: %s: New term name, e.g. a tag. */
							__( 'Add “%s”', 'blubiq' ),
							search.trim()
						) }
					</Button>
				) }
			</div>
		</div>
	);
}




export function QueryField( {
	def,
	value,
	onChange,
}: {
	def: PropDef;
	value: unknown;
	onChange: ( value: unknown ) => void;
} ) {
	const query = ( value ?? {} ) as QueryValue;
	const types: QueryType[] = editorConfig()?.queryTypes ?? [];
	const type =
		types.find( ( t ) => t.name === ( query.postType ?? 'post' ) ) ??
		types[ 0 ];
	
	const taxonomies = type ? filterTaxonomies( type ) : [];
	const taxonomy = taxonomies.find( ( t ) => t.name === query.taxonomy );
	const set = ( key: keyof QueryValue, next: unknown ) =>
		onChange( queryUpdate( query, key, next ) );
	const current = query.source === 'current';
	const products = ( type?.name ?? 'post' ) === 'product';
	
	const ordered = products && ORDERED_SHOWS.includes( query.show ?? '' );
	return (
		<fieldset className="zz-query">
			<legend className="zz-query__legend">{ def.label }</legend>
			<Select
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Source', 'blubiq' ) }
				value={ current ? 'current' : 'custom' }
				options={ [
					{
						value: 'custom',
						label: _x(
							'Chosen here',
							'masculine plural, query field',
							'blubiq'
						),
					},
					{
						value: 'current',
						label: __( 'Those of the open archive', 'blubiq' ),
					},
				] }
				help={
					current
						? __(
								'For archive and category templates: shows their list, with WordPress pagination. In the editor you see the latest content.',
								'blubiq'
							)
						: undefined
				}
				onChange={ ( next ) =>
					set( 'source', next === 'current' ? 'current' : undefined )
				}
			/>
			<Select
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Content type', 'blubiq' ) }
				value={ type?.name ?? 'post' }
				options={ types.map( ( t ) => ( {
					value: t.name,
					label: t.label,
				} ) ) }
				onChange={ ( next ) => set( 'postType', next ) }
			/>
			{ ! current && products && (
				<Select
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Which products', 'blubiq' ) }
					value={ query.show ?? 'all' }
					options={
						[
							{
								value: 'all',
								label: __( 'All', 'blubiq' ),
							},
							{
								value: 'featured',
								label: __( 'Featured', 'blubiq' ),
							},
							{
								value: 'onSale',
								label: _x(
									'On sale',
									'query filter, discounted',
									'blubiq'
								),
							},
							{
								value: 'bestSelling',
								label: __( 'Best sellers', 'blubiq' ),
							},
							{
								value: 'topRated',
								label: __( 'Most voted', 'blubiq' ),
							},
							{
								value: 'related',
								label: __( 'Related', 'blubiq' ),
							},
							{
								value: 'upsells',
								label: __( 'Recommended (upsell)', 'blubiq' ),
							},
							{
								value: 'crossSells',
								label: __( 'To pair (cross-sell)', 'blubiq' ),
							},
						] as { value: string; label: string }[]
					}
					help={
						{
							bestSelling: __(
								'In order of sales, best seller first.',
								'blubiq'
							),
							topRated: __(
								'In order of rating, highest rated first.',
								'blubiq'
							),
						}[ query.show ?? '' ]
					}
					onChange={ ( next: string ) => set( 'show', next ) }
				/>
			) }
			{ ! current &&
				products &&
				RELATED_SHOWS.includes( query.show ?? '' ) && (
					<>
						<p className="zz-query__help">
							{ __(
								'With no product chosen, those of the page’s product apply (product page template).',
								'blubiq'
							) }
						</p>
						<ProductPicker
							label={ __( 'Starting product', 'blubiq' ) }
							value={ query.of ?? 0 }
							onChange={ ( id ) => set( 'of', id || undefined ) }
						/>
					</>
				) }
			{ ! current && taxonomies.length > 0 && (
				<Select
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Filter by', 'blubiq' ) }
					value={ taxonomy?.name ?? '' }
					options={ [
						{
							value: '',
							label: __( 'No filter', 'blubiq' ),
						},
						...taxonomies.map( ( t ) => ( {
							value: t.name,
							label: t.label,
						} ) ),
					] }
					onChange={ ( next ) => set( 'taxonomy', next ) }
				/>
			) }
			{ ! current && taxonomy && (
				<TermsPicker
					restBase={ taxonomy.restBase }
					label={ sprintf(
						/* translators: %s: Taxonomy name, e.g. Categories. */
						__( 'Search in %s', 'blubiq' ),
						taxonomy.label.toLowerCase()
					) }
					value={ query.terms ?? [] }
					onChange={ ( terms ) => set( 'terms', terms ) }
				/>
			) }
			{ ! current && (
				<>
					{ ! ordered && (
						<Select
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Sort by', 'blubiq' ) }
							value={ orderKey( query ) }
							options={ orderOptions( products ) }
							onChange={ ( next ) =>
								onChange( queryOrder( query, next ) )
							}
						/>
					) }
					<RangeControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'How many', 'blubiq' ) }
						min={ 1 }
						max={ 24 }
						value={ query.count ?? 6 }
						onChange={ ( next ) => set( 'count', next ) }
					/>
					{ ! products && (
						<RangeControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={
								(
									<LabelWithHelp
										label={ __(
											'Skip the first',
											'blubiq'
										) }
										help={ __(
											'Useful with two grids: the first shows the latest, the second the following ones.',
											'blubiq'
										) }
									/>
								 ) as unknown as string
							}
							min={ 0 }
							max={ 20 }
							value={ query.offset ?? 0 }
							onChange={ ( next ) =>
								set( 'offset', next || undefined )
							}
						/>
					) }
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Exclude the open content', 'blubiq' ) }
						help={
							products
								? __(
										'On a product page, the grid doesn’t show the product itself.',
										'blubiq'
									)
								: __(
										'In a post, the grid doesn’t show the post itself.',
										'blubiq'
									)
						}
						checked={ !! query.excludeCurrent }
						onChange={ ( next ) => set( 'excludeCurrent', next ) }
					/>
				</>
			) }
			{ products && (
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __( 'Hide out-of-stock items', 'blubiq' ) }
					checked={ !! query.hideOutOfStock }
					onChange={ ( next ) => set( 'hideOutOfStock', next ) }
				/>
			) }
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Pagination', 'blubiq' ) }
				checked={ !! query.pagination }
				onChange={ ( next ) => set( 'pagination', next ) }
			/>
		</fieldset>
	);
}
