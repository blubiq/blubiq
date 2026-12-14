




import { useId } from 'react';
import { __ } from '../i18n';
import { radioKeyDown } from '../ui/controls';
import { bannerShape, PLACEMENT_GRID, placementLabel } from './format';
import type { Placement } from './types';

export function PlacementPicker( {
	value,
	onChange,
}: {
	value: Placement;
	onChange: ( placement: Placement ) => void;
} ) {
	const id = useId();
	const options = PLACEMENT_GRID.filter( Boolean ) as Placement[];
	return (
		<div className="zz-field zz-pv-placement">
			<span className="zz-field__label" id={ `${ id }-label` }>
				{ __( 'Position', 'blubiq' ) }
			</span>
			<div
				className="zz-pv-placement__grid"
				role="radiogroup"
				aria-labelledby={ `${ id }-label` }
			>
				{ options.map( ( placement, index ) => {
					const checked = placement === value;
					return (
						<button
							key={ placement }
							type="button"
							role="radio"
							aria-checked={ checked }
							aria-label={ placementLabel( placement ) }
							title={ placementLabel( placement ) }
							tabIndex={ checked ? 0 : -1 }
							className={ `zz-pv-placement__option${
								checked ? ' is-checked' : ''
							}` }
							onClick={ () => onChange( placement ) }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									options.length,
									( next ) => onChange( options[ next ] )
								)
							}
						>
							<span
								className={ `zz-pv-placement__screen is-${ placement } is-${ bannerShape(
									placement
								) }` }
								aria-hidden="true"
							>
								<span className="zz-pv-placement__banner" />
							</span>
						</button>
					);
				} ) }
			</div>
			<p className="zz-field__help">{ placementLabel( value ) }</p>
		</div>
	);
}
