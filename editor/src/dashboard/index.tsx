














import '../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { createRoot } from 'react-dom/client';
import type { ComponentType } from 'react';
import { readDarkTheme } from '../ui/theme';
import {
	countUpNumbers,
	enhanceCommentsChart,
	fluidDetails,
	periodTabs,
} from './comments';
import { BulletinsCard } from './BulletinsCard';
import { ProSlot } from '../proSlots';
import { OverviewCard } from './OverviewCard';
import { SecurityCard } from './SecurityCard';
import { StatsCard } from './StatsCard';
import type { DashboardConfig } from './types';

import '../ui/fonts.css';
import '../ui/motion.css';
import '../ui/loading.css';

import '../ui/collapse.css';
import './dashboard.css';

declare global {
	interface Window {
		blubiqDashboard?: DashboardConfig;
	}
}

const THEME_KEY = 'blubiq:theme';
const DARK = 'zz-dash-dark';









function ConsentCard( { config }: { config: DashboardConfig } ) {
	return (
		<ProSlot< { config: DashboardConfig } >
			name="privacy.dashboard"
			config={ config }
			fallback={ null }
		/>
	);
}

const CARDS: Record<
	string,
	{
		Card: ComponentType< { config: DashboardConfig } >;
		ready: ( config: DashboardConfig ) => boolean;
	}
> = {
	stats: { Card: StatsCard, ready: ( config ) => !! config.stats },
	consent: { Card: ConsentCard, ready: ( config ) => !! config.consent },
	overview: { Card: OverviewCard, ready: ( config ) => !! config.overview },
	security: { Card: SecurityCard, ready: ( config ) => !! config.security },
	bulletins: {
		Card: BulletinsCard,
		ready: ( config ) => !! config.bulletins,
	},
};

const config = window.blubiqDashboard;

if ( config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );

	document.documentElement.classList.toggle( DARK, readDarkTheme() );
	
	window.addEventListener( 'storage', ( event ) => {
		if ( event.key === THEME_KEY ) {
			document.documentElement.classList.toggle(
				DARK,
				event.newValue === 'dark'
			);
		}
	} );

	document
		.querySelectorAll< HTMLElement >( '[data-zz-dash]' )
		.forEach( ( host ) => {
			const card = CARDS[ host.dataset.zzDash ?? '' ];
			if ( card && card.ready( config ) ) {
				createRoot( host ).render( <card.Card config={ config } /> );
			}
		} );

	enhanceCommentsChart( document );
	countUpNumbers( document );
	periodTabs( document );
	fluidDetails( document );
}
