





import '../../api/wordpressPage';
import { createRoot } from 'react-dom/client';
import { setupApi, type ProfileConfig } from './api';
import { TwoFactorSection } from './TwoFactorSection';

declare global {
	interface Window {
		blubiqSecurityProfile?: ProfileConfig;
	}
}

const root = document.getElementById( 'blubiq-2fa-root' );
const profileConfig = window.blubiqSecurityProfile;

if ( root && profileConfig ) {
	setupApi( profileConfig );
	
	root.replaceChildren();
	createRoot( root ).render( <TwoFactorSection config={ profileConfig } /> );
}
