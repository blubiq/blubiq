




import { useId, useMemo, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { number } from './format';
import type { TableInfo } from './types';

export function TablePicker( {
	legend,
	tables,
	value,
	onChange,
	disabled = false,
}: {
	legend: string;
	tables: TableInfo[];
	value: string[];
	onChange: ( tables: string[] ) => void;
	disabled?: boolean;
} ) {
	const id = useId();
	const [ filter, setFilter ] = useState( '' );
	const shown = useMemo( () => {
		const needle = filter.trim().toLowerCase();
		return needle
			? tables.filter( ( table ) =>
					table.name.toLowerCase().includes( needle )
				)
			: tables;
	}, [ tables, filter ] );
	const names = tables.map( ( table ) => table.name );
	const toggle = ( name: string, checked: boolean ) =>
		onChange(
			checked
				? names.filter(
						( item ) => item === name || value.includes( item )
					)
				: value.filter( ( item ) => item !== name )
		);

	return (
		<fieldset className="zz-bk-tables" disabled={ disabled }>
			<legend className="zz-field__label">{ legend }</legend>
			<div className="zz-bk-tables__bar">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Filter by name', 'blubiq' ) }
					hideLabelFromVision
					placeholder={ __( 'Filter by name…', 'blubiq' ) }
					value={ filter }
					autoComplete="off"
					onChange={ setFilter }
				/>
				<Button
					variant="tertiary"
					onClick={ () =>
						onChange(
							names.filter(
								( name ) =>
									value.includes( name ) ||
									shown.some(
										( table ) => table.name === name
									)
							)
						)
					}
				>
					{ _x( 'All', 'feminine plural', 'blubiq' ) }
				</Button>
				<Button
					variant="tertiary"
					onClick={ () =>
						onChange(
							value.filter(
								( name ) =>
									! shown.some(
										( table ) => table.name === name
									)
							)
						)
					}
				>
					{ _x( 'None', 'feminine', 'blubiq' ) }
				</Button>
				<span className="zz-px-muted" aria-live="polite">
					{ sprintf(
						/* translators: 1: Selected tables, 2: Total tables. */
						_n(
							'%1$s of %2$s table',
							'%1$s of %2$s tables',
							tables.length,
							'blubiq'
						),
						number( value.length ),
						number( tables.length )
					) }
				</span>
			</div>
			<ul className="zz-bk-tables__list">
				{ shown.map( ( table ) => (
					<li key={ table.name }>
						<label htmlFor={ `${ id }-${ table.name }` }>
							<input
								type="checkbox"
								id={ `${ id }-${ table.name }` }
								checked={ value.includes( table.name ) }
								onChange={ ( event ) =>
									toggle( table.name, event.target.checked )
								}
							/>
							<code>{ table.name }</code>
							{ typeof table.rows === 'number' && (
								<span className="zz-px-muted">
									{ sprintf(
										/* translators: %s: Table rows. */
										_n(
											'%s row',
											'%s rows',
											table.rows,
											'blubiq'
										),
										number( table.rows )
									) }
								</span>
							) }
						</label>
					</li>
				) ) }
			</ul>
		</fieldset>
	);
}
