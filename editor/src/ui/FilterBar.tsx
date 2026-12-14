







import { forwardRef } from 'react';
import { _n, sprintf } from '../i18n';
import { SearchField } from './controls';
import { EdgeScroll } from './EdgeScroll';
import { SliderMark, useSlider } from './motion';
import './filter-bar.css';

export interface FilterItem {
	key: string;
	label: string;
	 
	count?: number;
}

export const FilterBar = forwardRef<
	HTMLDivElement,
	{
		 
		label: string;
		items: FilterItem[];
		value: string;
		onChange: ( key: string ) => void;
		search?: {
			label: string;
			placeholder?: string;
			value: string;
			onChange: ( value: string ) => void;
		};
	}
>( function FilterBarInner( { label, items, value, onChange, search }, ref ) {
	const [ listRef, box ] = useSlider< HTMLDivElement >( [
		value,
		items.map( ( item ) => `${ item.key }${ item.count ?? '' }` ).join(),
	] );
	return (
		<div ref={ ref } className="zz-toolbar">
			{   }
			<EdgeScroll
				frame="zz-edge-scroll--pill"
				className="zz-px-switch zz-toolbar__center"
				role="group"
				aria-label={ label }
			>
				<div ref={ listRef } className="zz-px-switch__list">
					<SliderMark box={ box } />
					{ items.map( ( item ) => (
						<button
							key={ item.key }
							type="button"
							className="zz-px-switch__item"
							aria-pressed={ value === item.key }
							data-active={
								value === item.key ? 'true' : undefined
							}
							onClick={ () => onChange( item.key ) }
						>
							{ item.label }
							{ item.count !== undefined && (
								<>
									<span
										className="zz-filter__count"
										aria-hidden="true"
									>
										{ item.count }
									</span>
									<span className="screen-reader-text">
										{ sprintf(
											/* translators: %d: Number of elements. */
											_n(
												'%d element',
												'%d elements',
												item.count,
												'blubiq'
											),
											item.count
										) }
									</span>
								</>
							) }
						</button>
					) ) }
				</div>
			</EdgeScroll>
			{ search && (
				<div className="zz-toolbar__end">
					<SearchField
						className="zz-search--float"
						label={ search.label }
						placeholder={ search.placeholder ?? search.label }
						value={ search.value }
						onChange={ search.onChange }
					/>
				</div>
			) }
		</div>
	);
} );
