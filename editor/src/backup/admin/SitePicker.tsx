





import { SelectControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { radioKeyDown } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import type { NetworkSite } from './types';

 
export const SITE_PARTS = [ 'database', 'uploads' ] as const;






export const siteLabel = ( site: NetworkSite ): string => {
	const where = site.currentUrl || site.url;
	if ( ! site.exists ) {
		return sprintf(
			/* translators: %s: Site address in the backup. */
			__( '%s (no longer in the network)', 'blubiq' ),
			site.url.replace( /^https?:\/\//, '' )
		);
	}
	return `${ site.name } — ${ where.replace( /^https?:\/\//, '' ) }`;
};









export function SitePicker( {
	sites,
	value,
	onChange,
}: {
	sites: NetworkSite[];
	value: number;
	onChange: ( site: number ) => void;
} ) {
	const available = sites.filter( ( site ) => site.exists );
	const one = value > 0;
	const options = [
		{
			one: false,
			icon: 'layers',
			label: __( 'Whole network', 'blubiq' ),
			help: __(
				'All sites together, with users, plugins and themes.',
				'blubiq'
			),
		},
		{
			one: true,
			icon: 'globe',
			label: __( 'A single site', 'blubiq' ),
			help: __(
				'Its pages, settings and media: the other sites don’t change.',
				'blubiq'
			),
		},
	];
	const choose = ( wantOne: boolean ) =>
		onChange( wantOne ? value || available[ 0 ]?.id || 0 : 0 );
	return (
		<div className="zz-bk-site-scope">
			<div
				className="zz-bk-sources"
				role="radiogroup"
				aria-label={ __(
					'What to restore from the network',
					'blubiq'
				) }
			>
				{ options.map( ( option, index ) => {
					const checked = option.one === one;
					const disabled = option.one && ! available.length;
					return (
						<button
							key={ option.label }
							type="button"
							role="radio"
							aria-checked={ checked }
							aria-disabled={ disabled }
							tabIndex={ checked ? 0 : -1 }
							className={ `zz-bk-source${
								checked ? ' is-checked' : ''
							}` }
							onClick={ () => {
								if ( ! disabled ) {
									choose( option.one );
								}
							} }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									options.length,
									( next ) => {
										if (
											! options[ next ].one ||
											available.length
										) {
											choose( options[ next ].one );
										}
									}
								)
							}
						>
							<span
								className="zz-bk-source__icon"
								aria-hidden="true"
							>
								<Icon name={ option.icon } size={ 20 } />
							</span>
							<strong>{ option.label }</strong>
							<small>
								{ disabled
									? __(
											'None of the backup’s sites is still in the network.',
											'blubiq'
										)
									: option.help }
							</small>
						</button>
					);
				} ) }
			</div>
			<Collapse open={ one }>
				<SelectControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Site to restore', 'blubiq' ) }
					value={ String( value ) }
					options={ sites.map( ( site ) => ( {
						value: String( site.id ),
						label: siteLabel( site ),
						disabled: ! site.exists,
					} ) ) }
					onChange={ ( next ) => onChange( Number( next ) ) }
				/>
				<p className="zz-px-muted zz-bk-note-line">
					<Icon name="info" size={ 15 } />
					{ __(
						'Only the site’s database and media are restored. Users and roles, plugins, themes and the other sites stay as they are now; the site’s domain and folder stay as they are now.',
						'blubiq'
					) }
				</p>
			</Collapse>
		</div>
	);
}
