






import { __ } from '../i18n';
import { ProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';

 
export type PageTransitionPart = 'transition' | 'progressBar' | 'preload';

export interface PageTransitionProps {
	 
	values: Partial< Record< PageTransitionPart, object > >;
	 
	onChange: ( part: PageTransitionPart, next: object ) => void;
}

export function PageTransitionSettings( props: PageTransitionProps ) {
	return (
		<ProSlot< PageTransitionProps >
			name="site.pageTransition"
			{ ...props }
			fallback={
				<ProLock
					feature="advanced_effects"
					title={ __( 'Page transitions', 'blubiq' ) }
					text={ __(
						'The transition from one page to another, the progress bar and preloading.',
						'blubiq'
					) }
				/>
			}
		/>
	);
}
