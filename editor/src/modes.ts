





import modes from '../../schema/modes.json';

 
interface ModeWidgets {
	 
	elements?: string[];
	 
	components?: string[];
	 
	exceptComponents?: string[];
}

const COMPONENT = 'component:';








export function matchesComponent(
	name: string,
	patterns: string[] | undefined
): boolean {
	return ( patterns ?? [] ).some( ( pattern ) =>
		pattern.endsWith( '*' )
			? name.startsWith( pattern.slice( 0, -1 ) )
			: name === pattern
	);
}









export function modeAllows(
	mode: string,
	key: string,
	list: Record< string, ModeWidgets > = modes.modes
): boolean {
	const entry = Object.prototype.hasOwnProperty.call( list, mode )
		? list[ mode ]
		: undefined;
	if ( ! entry ) {
		return false;
	}
	if ( key.startsWith( COMPONENT ) ) {
		const name = key.slice( COMPONENT.length );
		return (
			matchesComponent( name, entry.components ) &&
			! matchesComponent( name, entry.exceptComponents )
		);
	}
	return ( entry.elements ?? [] ).includes( key );
}

 
interface TreeNode {
	type: string;
	children?: TreeNode[];
}

 
export function containsForm( node: TreeNode | undefined ): boolean {
	if ( ! node ) {
		return false;
	}
	return (
		node.type === 'form' ||
		( node.children ?? [] ).some( ( child ) => containsForm( child ) )
	);
}










export function formWidgetFree(
	mode: string,
	key: string,
	root: TreeNode | undefined
): boolean {
	return mode !== 'form' || key !== 'form' || ! containsForm( root );
}
