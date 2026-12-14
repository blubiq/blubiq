





import { useMemo } from 'react';
import { __, sprintf } from '../i18n';
import { flagImage, flagSvg } from '../stats/ValueIcon';
import { countryOptions } from './countries';
import { Icon } from './Icon';
import { Select } from './Select';
import './tags.css';
import './countries-field.css';











export function CountriesField( {
	label,
	help,
	locale,
	value,
	onChange,
}: {
	label: string;
	help?: string;
	locale: string;
	value: string[];
	onChange: ( value: string[] ) => void;
} ) {
	const all = useMemo( () => countryOptions( locale ), [ locale ] );
	const names = useMemo(
		() => new Map( all.map( ( item ) => [ item.code, item.name ] ) ),
		[ all ]
	);
	return (
		<div className="zz-field zz-countries">
			<span className="zz-field__label">{ label }</span>
			{ value.length > 0 && (
				<div className="zz-countries__badges">
					{ value.map( ( code ) => {
						const name = names.get( code ) ?? code;
						return (
							<span key={ code } className="zz-tag">
								<span
									className="zz-countries__flag"
									aria-hidden="true"
									
									dangerouslySetInnerHTML={ {
										__html: flagSvg( code ),
									} }
								/>
								<span className="zz-tag__text">{ name }</span>
								<button
									type="button"
									className="zz-tag__remove"
									aria-label={ sprintf(
										/* translators: %s: Country. */
										__( 'Remove %s', 'blubiq' ),
										name
									) }
									onClick={ () =>
										onChange(
											value.filter(
												( item ) => item !== code
											)
										)
									}
								>
									<Icon name="x" size={ 12 } />
								</button>
							</span>
						);
					} ) }
				</div>
			) }
			<Select
				aria-label={ label }
				hideLabelFromVision
				help={ help }
				search="on"
				value=""
				options={ [
					{ value: '', label: __( 'Add a country…', 'blubiq' ) },
					...all
						.filter( ( item ) => ! value.includes( item.code ) )
						.map( ( item ) => ( {
							value: item.code,
							label: item.name,
							image: flagImage( item.code ),
						} ) ),
				] }
				onChange={ ( code ) => {
					if ( code ) {
						onChange( [ ...value, code ] );
					}
				} }
			/>
		</div>
	);
}
