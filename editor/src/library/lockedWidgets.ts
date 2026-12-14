





import { __ } from '../i18n';
import {
	proLocked,
	proText,
	type EditorConfig,
	type ProFeature,
} from '../config';
import type { Widget } from './widgets';

 
const SHOP = 'shop';

export interface LockedWidgets {
	 
	widgets: Widget[];
	 
	keys: Set< string >;
	 
	names: Set< string >;
}








export function lockedWidgets(
	config:
		| Pick< EditorConfig, 'proWidgets' | 'proLocked' | 'proTexts' >
		| undefined,
	canHtml: boolean,
	shop: boolean
): LockedWidgets {
	const widgets: Widget[] = [];
	const names = new Set< string >();
	for ( const item of config?.proWidgets ?? [] ) {
		names.add( item.name );
		if ( item.category === SHOP && ! shop ) {
			continue;
		}
		const feature: ProFeature =
			item.feature ?? ( item.plan === 'plus' ? 'shop' : 'pro_widgets' );
		widgets.push( {
			key: `component:${ item.name }`,
			label: item.title,
			group: `component:${ item.category }`,
			icon: item.icon || 'box',
			keywords: [ item.description ?? '', 'pro' ],
			node: { id: 'n_locked', type: 'component', component: item.name },
			description: proText( feature, config ) || item.description,
		} );
	}
	if ( canHtml && proLocked( 'custom_code', config ) ) {
		widgets.push( {
			key: 'html',
			label: __( 'HTML code', 'blubiq' ),
			group: 'advanced',
			icon: 'code-xml',
			keywords: [ 'html', 'codice', 'embed', 'script', 'pro' ],
			node: { id: 'n_locked', type: 'html' },
			description: proText( 'custom_code', config ),
		} );
	}
	return {
		widgets,
		keys: new Set( widgets.map( ( widget ) => widget.key ) ),
		names,
	};
}
