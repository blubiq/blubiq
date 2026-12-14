




import { useEffect, useState } from 'react';
import { area } from '../api/current';

 
export interface UsageNode {
	id: string;
	 
	label: string;
}

export interface UsageEntry {
	 
	count: number;
	 
	posts: { id: number; title: string; nodes?: UsageNode[] }[];
}

export interface DesignUsage {
	classes: Record< string, UsageEntry >;
	variables: Record< string, UsageEntry >;
	 
	tokens: Record< string, number >;
	 
	byClass?: Record< string, string[] >;
}






export function useDesignUsage( seq = 0 ): DesignUsage | null {
	const [ usage, setUsage ] = useState< DesignUsage | null >( null );
	useEffect( () => {
		let active = true;
		Promise.resolve()
			.then( () => area( 'site' ).designUsage() )
			.then( ( result ) => active && setUsage( result ) )
			.catch( () => active && setUsage( null ) );
		return () => {
			active = false;
		};
	}, [ seq ] );
	return usage;
}







export function usedIn( entry: UsageEntry | undefined, max = 5 ): string {
	if ( ! entry ) {
		return '';
	}
	const titles = entry.posts.map( ( post ) => {
		const title = post.title || `#${ post.id }`;
		
		const nodes = ( post.nodes ?? [] ).map( ( node ) => node.label );
		if ( ! nodes.length ) {
			return title;
		}
		const shown = nodes.slice( 0, 2 ).join( ', ' );
		return `${ title } (${ shown }${
			nodes.length > 2 ? ` +${ nodes.length - 2 }` : ''
		})`;
	} );
	return (
		titles.slice( 0, max ).join( ', ' ) +
		( titles.length > max ? ` (+${ titles.length - max })` : '' )
	);
}








export function nodesIn(
	entry: UsageEntry | undefined,
	postId: number
): UsageNode[] {
	return entry?.posts.find( ( post ) => post.id === postId )?.nodes ?? [];
}
