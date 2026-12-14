




import type { Interaction, Target } from '../../../runtime/src/interactions';

const swap = (
	target: Target | undefined,
	ids: Record< string, string >
): Target | undefined =>
	target?.nodes
		? { ...target, nodes: target.nodes.map( ( id ) => ids[ id ] ?? id ) }
		: target;







export function remapInteractions< T extends { interactions?: unknown } >(
	style: T,
	ids: Record< string, string >
): T {
	if ( ! Array.isArray( style.interactions ) ) {
		return style;
	}
	return {
		...style,
		interactions: ( style.interactions as Interaction[] ).map( ( ix ) => ( {
			...ix,
			...( ix.target ? { target: swap( ix.target, ids ) } : {} ),
			actions: ix.actions.map( ( action ) =>
				action.target
					? { ...action, target: swap( action.target, ids ) }
					: action
			),
		} ) ),
	};
}
