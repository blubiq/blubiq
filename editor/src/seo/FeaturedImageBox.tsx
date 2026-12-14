




import { __, _x } from '../i18n';
import { useEditorStore } from '../store';
import { SeoIcon } from './icons';
import { useSeoStore } from './store';
import { editorConfig } from '../config';

export function FeaturedImageBox() {
	const featured = useSeoStore( ( s ) => s.featured );
	const rootId = useEditorStore( ( s ) => s.document?.root.id );
	const select = useEditorStore( ( s ) => s.select );
	
	if ( ! editorConfig()?.pageLayout ) {
		return null;
	}
	return (
		<div className="zz-seo-featured">
			<span className="zz-seo-featured__thumb">
				{ featured?.url ? (
					<img src={ featured.url } alt="" />
				) : (
					<SeoIcon name="seo-image" size={ 20 } />
				) }
			</span>
			<span className="zz-seo-featured__text">
				<span className="zz-seo-featured__label">
					{ __( 'Featured image', 'blubiq' ) }
				</span>
				<span className="zz-seo-featured__note">
					{ featured
						? __( 'Change it from Page settings.', 'blubiq' )
						: __(
								'No image. Choose one from Page settings.',
								'blubiq'
							) }
				</span>
				<button
					type="button"
					className="zz-seo-link"
					disabled={ ! rootId }
					onClick={ () => rootId && select( rootId ) }
				>
					{ _x(
						'Page settings',
						'featured image box title',
						'blubiq'
					) }
				</button>
			</span>
		</div>
	);
}
