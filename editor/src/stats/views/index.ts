







import type { ComponentType } from 'react';
import { __, _x } from '../../i18n';
import type { ProFeature } from '../../config';
import type { StatsCtx, View } from '../context';
import type { Realtime as RealtimeData } from '../types';
import { Overview } from './Overview';
import { Pages } from './Pages';

 
export type StatsView = ComponentType< {
	ctx: StatsCtx;
	realtime: RealtimeData | null;
} >;

export const VIEWS: Partial< Record< View, StatsView > > = {
	overview: Overview,
	pages: Pages,
};







export function featureOf( view: View ): ProFeature {
	switch ( view ) {
		case 'returning':
			return 'stats_returning';
		case 'sections':
			return 'stats_heatmap';
		case 'ab':
			return 'ab_tests';
		default:
			return 'stats_pro';
	}
}






export function lockedView( view: View ): { title: string; text: string } {
	switch ( view ) {
		case 'realtime':
			return {
				title: __( 'Real time', 'blubiq' ),
				text: __(
					'Who is on the site right now, the pages they are viewing and what they are doing, minute by minute.',
					'blubiq'
				),
			};
		case 'sources':
			return {
				title: __( 'Sources', 'blubiq' ),
				text: __(
					'Where visitors come from: search engines, social, AI assistants, email, ads and other sites.',
					'blubiq'
				),
			};
		case 'campaigns':
			return {
				title: __( 'Campaigns', 'blubiq' ),
				text: __(
					'Visits and results of links with utm_ parameters: newsletters, sponsored posts, QR codes.',
					'blubiq'
				),
			};
		case 'devices':
			return {
				title: __( 'Devices', 'blubiq' ),
				text: __(
					'Smartphones, tablets and computers, with browsers and systems: to know which ones to focus on.',
					'blubiq'
				),
			};
		case 'places':
			return {
				title: __( 'Locations', 'blubiq' ),
				text: __(
					'The country map, with visitors’ regions, cities and languages.',
					'blubiq'
				),
			};
		case 'hours':
			return {
				title: __( 'Days and hours', 'blubiq' ),
				text: __(
					'Which days of the week and what time get the most visits.',
					'blubiq'
				),
			};
		case 'visits':
			return {
				title: __( 'Visits', 'blubiq' ),
				text: __(
					'Visits one by one: where they come from, which pages they view and what they do, in order.',
					'blubiq'
				),
			};
		case 'returning':
			return {
				title: __( 'Returning visitor', 'blubiq' ),
				text: __(
					'How many visitors come back after a few days and how often, without cookies.',
					'blubiq'
				),
			};
		case 'journeys':
			return {
				title: __( 'Paths', 'blubiq' ),
				text: __(
					'The most traveled paths from one page to another, from where people enter to where they leave.',
					'blubiq'
				),
			};
		case 'sections':
			return {
				title: __( 'Page sections', 'blubiq' ),
				text: __(
					'How far visitors get in each section of your pages, where they drop off and where they click.',
					'blubiq'
				),
			};
		case 'events':
			return {
				title: __( 'Actions', 'blubiq' ),
				text: __(
					'Forms submitted, purchases, button clicks, calls and WhatsApp, with the pages they start from.',
					'blubiq'
				),
			};
		case 'vitals':
			return {
				title: __( 'Real speed', 'blubiq' ),
				text: __(
					'How fast your pages are for real visitors, with tips to improve them.',
					'blubiq'
				),
			};
		case 'goals':
			return {
				title: __( 'Goals', 'blubiq' ),
				text: __(
					'The actions that matter for your site, with conversions and the conversion rate.',
					'blubiq'
				),
			};
		case 'funnels':
			return {
				title: __( 'Funnels', 'blubiq' ),
				text: __(
					'The steps toward a purchase or a contact, and at which step visitors drop off.',
					'blubiq'
				),
			};
		case 'revenue':
			return {
				title: _x( 'Revenue', 'plural, stats app', 'blubiq' ),
				text: __(
					'How much the site earns and which pages, channels and campaigns the purchases come from.',
					'blubiq'
				),
			};
		case 'attribution':
			return {
				title: __( 'Attribution', 'blubiq' ),
				text: __(
					'Which channel gets the credit for a conversion: the first, the last or all together.',
					'blubiq'
				),
			};
		case 'ab':
			return {
				title: __( 'A/B test', 'blubiq' ),
				text: __(
					'Two versions of the same page compared, to keep the one that converts more.',
					'blubiq'
				),
			};
		default:
			return {
				title: __( 'Explore', 'blubiq' ),
				text: __(
					'Cross two dimensions of your choice, for example channel and device, in a table.',
					'blubiq'
				),
			};
	}
}
