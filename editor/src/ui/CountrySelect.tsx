




import { useMemo } from 'react';
import { __ } from '../i18n';
import { flagImage } from '../stats/ValueIcon';
import { countryOptions } from './countries';
import { Select } from './Select';














export function CountrySelect( {
	label,
	value,
	onChange,
	locale,
	info,
	help,
	empty,
	id,
}: {
	label: string;
	value: string;
	onChange: ( code: string ) => void;
	locale: string;
	info?: string;
	help?: string;
	empty?: string;
	id?: string;
} ) {
	const all = useMemo( () => countryOptions( locale ), [ locale ] );
	const code = value.toUpperCase();
	const known = all.some( ( item ) => item.code === code );
	return (
		<Select
			label={ label }
			info={ info }
			help={ help }
			id={ id }
			search="on"
			value={ code }
			options={ [
				...( empty !== undefined || ! code
					? [
							{
								value: '',
								label:
									empty ?? __( 'Choose a country', 'blubiq' ),
							},
						]
					: [] ),
				
				...( code && ! known ? [ { value: code, label: code } ] : [] ),
				...all.map( ( item ) => ( {
					value: item.code,
					label: item.name,
					image: flagImage( item.code ),
				} ) ),
			] }
			onChange={ onChange }
		/>
	);
}
