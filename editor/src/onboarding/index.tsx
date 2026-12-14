





import '../api/wordpressPage';
import { createRoot } from 'react-dom/client';
import { createApi } from '../api/client';
import { Onboarding, type OnboardingConfig } from './Onboarding';
import { StyleCard } from './StyleCard';

import '../ui/fonts.css';
import '../ui/theme.css';
import '../ui/controls.css';
import '../ui/loading.css';
import './onboarding.css';

declare global {
	interface Window {
		blubiqOnboarding?: OnboardingConfig;
	}
}

const config = window.blubiqOnboarding;
const wizard = document.getElementById( 'zz-onboarding-root' );
const style = document.getElementById( 'zz-style-root' );

if ( config && wizard ) {
	createRoot( wizard ).render(
		<Onboarding
			config={ config }
			api={ createApi( config.restRoot, config.nonce ) }
		/>
	);
}

if ( config && style ) {
	createRoot( style ).render(
		<StyleCard
			tokens={ config.tokens }
			fonts={ config.fonts }
			kits={ config.kits }
			api={ createApi( config.restRoot, config.nonce ) }
		/>
	);
}
