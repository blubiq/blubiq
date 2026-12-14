







import { useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../i18n';
import {
	checkProfile,
	detectNetwork,
	mainDomain,
	type Network,
	withScheme,
} from '../seo/admin/social';
import { Icon } from '../ui/Icon';
import './profiles-field.css';
import { Select } from '../ui/Select';

 
export interface ProfileNetwork extends Network {
	image: string;
}

interface Row {
	key: number;
	network: string;
	url: string;
	 
	picked: boolean;
	 
	strict: boolean;
}

 
const MAX = 20;







export function rowsFrom(
	value: string,
	networks: Network[]
): Omit< Row, 'key' >[] {
	const urls = value
		.split( /[\r\n]+/ )
		.map( ( line ) => line.trim() )
		.filter( Boolean );
	return urls.map( ( url ) => ( {
		network: detectNetwork( url, networks ) ?? 'other',
		url,
		picked: false,
		strict: true,
	} ) );
}






export function valueFrom( rows: Pick< Row, 'url' >[] ): string {
	return rows
		.map( ( row ) => withScheme( row.url ) )
		.filter( Boolean )
		.join( '\n' );
}

export function ProfilesField( {
	value,
	onChange,
	networks,
	invalid,
}: {
	value: string;
	onChange: ( value: string ) => void;
	networks: ProfileNetwork[];
	 
	invalid?: string;
} ) {
	const next = useRef( 0 );
	const keyed = ( row: Omit< Row, 'key' > ): Row => ( {
		...row,
		key: next.current++,
	} );
	const [ rows, setRows ] = useState< Row[] >( () => {
		const start = rowsFrom( value, networks ).map( keyed );
		return start.length
			? start
			: [
					keyed( {
						network: '',
						url: '',
						picked: false,
						strict: false,
					} ),
				];
	} );
	const options = [
		{ value: '', label: __( 'Choose…', 'blubiq' ) },
		...networks.map( ( network ) => ( {
			value: network.id,
			label: network.name,
			image: network.image,
		} ) ),
	];

	const update = ( list: Row[] ) => {
		setRows( list );
		const text = valueFrom( list );
		if ( text !== value ) {
			onChange( text );
		}
	};
	const patch = ( key: number, change: Partial< Row > ) =>
		update(
			rows.map( ( row ) =>
				row.key === key ? { ...row, ...change } : row
			)
		);

	const warning = ( row: Row ): string => {
		const state = checkProfile( row.url, row.network, networks );
		const network = networks.find( ( item ) => item.id === row.network );
		if ( state === 'mismatch' && network ) {
			return sprintf(
				/* translators: 1: Social network name, 2: Its domain, e.g. facebook.com. */
				__(
					'This address doesn’t look like one from %1$s (%2$s): check the social network or the address. It is saved anyway.',
					'blubiq'
				),
				network.name,
				mainDomain( network )
			);
		}
		if ( state === 'invalid' && row.strict ) {
			return __(
				'This doesn’t look like a web address: paste it in full from the browser, e.g. https://www.instagram.com/profilename.',
				'blubiq'
			);
		}
		return '';
	};

	return (
		<div
			className="zz-seo-wizard__profiles"
			role="group"
			aria-labelledby="zz-seo-wizard-profiles-label"
			aria-describedby="zz-seo-wizard-profiles-help"
		>
			<span
				id="zz-seo-wizard-profiles-label"
				className="zz-seo-wizard__label"
			>
				{ __( 'Profiles and listings', 'blubiq' ) }
			</span>
			<div className="zz-seo-wizard__profile-list">
				{ rows.map( ( row, i ) => {
					const message = warning( row );
					const domain = mainDomain(
						networks.find( ( item ) => item.id === row.network )
					);
					return (
						<div
							key={ row.key }
							className={ `zz-seo-wizard__profile${
								message ? ' has-warning' : ''
							}` }
							role="group"
							aria-label={ sprintf(
								/* translators: %d: Profile number. */
								__( 'Profile %d', 'blubiq' ),
								i + 1
							) }
						>
							<Select
								aria-label={ __( 'Social or site', 'blubiq' ) }
								search="on"
								value={ row.network }
								options={ options }
								onChange={ ( network ) =>
									patch( row.key, {
										network,
										picked: true,
										strict: true,
									} )
								}
							/>
							<input
								type="text"
								inputMode="url"
								className="components-text-control__input zz-seo-wizard__profile-url"
								aria-label={ __( 'Profile address', 'blubiq' ) }
								placeholder={
									domain
										? `https://${ domain }/…`
										: 'https://'
								}
								autoComplete="off"
								spellCheck={ false }
								value={ row.url }
								onChange={ ( event ) => {
									const url = event.target.value;
									
									const found =
										! row.picked || ! row.network
											? detectNetwork( url, networks )
											: null;
									patch( row.key, {
										url,
										strict: false,
										...( found ? { network: found } : {} ),
									} );
								} }
								onBlur={ () =>
									patch( row.key, {
										url: withScheme( row.url ),
										strict: true,
									} )
								}
							/>
							<button
								type="button"
								className="zz-seo-wizard__profile-remove"
								aria-label={ __(
									'Remove the profile',
									'blubiq'
								) }
								onClick={ () => {
									const rest = rows.filter(
										( item ) => item.key !== row.key
									);
									update(
										rest.length
											? rest
											: [
													keyed( {
														network: '',
														url: '',
														picked: false,
														strict: false,
													} ),
												]
									);
								} }
							>
								<Icon name="trash" size={ 16 } />
							</button>
							{ message && (
								<p
									className="zz-seo-wizard__profile-warning"
									aria-live="polite"
								>
									{ message }
								</p>
							) }
						</div>
					);
				} ) }
			</div>
			<Button
				variant="secondary"
				className="zz-seo-wizard__profile-add"
				icon={ <Icon name="plus" size={ 16 } /> }
				disabled={ rows.length >= MAX }
				onClick={ () =>
					update( [
						...rows,
						keyed( {
							network: '',
							url: '',
							picked: false,
							strict: false,
						} ),
					] )
				}
			>
				{ __( 'Add profile', 'blubiq' ) }
			</Button>
			<p
				id="zz-seo-wizard-profiles-help"
				className={ `zz-seo-wizard__field-help${
					invalid ? ' is-invalid' : ''
				}` }
			>
				{ invalid ??
					__(
						'The site’s or business’s pages on social networks, listings and review sites: Google connects them to the site. Paste the address and the social network is picked automatically.',
						'blubiq'
					) }
			</p>
		</div>
	);
}
