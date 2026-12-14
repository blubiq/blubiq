






import { __ } from '../i18n';
import { ProSlot } from '../proSlots';
import { seoConfig, useSeoStore } from './store';
import { Tooltip } from '../ui/Tooltip';

 
function PlainSeoToolbar() {
	const open = useSeoStore( ( s ) => s.open );
	const togglePanel = useSeoStore( ( s ) => s.togglePanel );
	return (
		<div className="zz-topbar__group zz-topbar__seo">
			<Tooltip
				text={ __( 'Click to open the SEO panel.', 'blubiq' ) }
				wrap
			>
				<button
					type="button"
					className={ `zz-seo-toggle${ open ? ' is-active' : '' }` }
					aria-pressed={ open }
					aria-label={ __( 'SEO', 'blubiq' ) }
					onClick={ togglePanel }
				>
					{ __( 'SEO', 'blubiq' ) }
				</button>
			</Tooltip>
		</div>
	);
}

export function SeoToolbar() {
	if ( ! seoConfig() ) {
		return null;
	}
	return <ProSlot name="seo.toolbar" fallback={ <PlainSeoToolbar /> } />;
}
