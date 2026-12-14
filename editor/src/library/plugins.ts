




import type { ComponentSummary } from '../api/types';

 
const PLUGIN_WIDGETS: Record< string, string > = {
	'zz/give-': 'givewp',
};







export function pluginComponents< T extends ComponentSummary >(
	components: T[],
	plugins: Record< string, boolean > | undefined
): T[] {
	return components.filter( ( component ) =>
		Object.entries( PLUGIN_WIDGETS ).every(
			( [ prefix, plugin ] ) =>
				! component.name.startsWith( prefix ) || !! plugins?.[ plugin ]
		)
	);
}
