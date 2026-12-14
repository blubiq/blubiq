


export type Level = 'content' | 'layout' | 'design';

const ORDER: Level[] = [ 'content', 'layout', 'design' ];

 
export const atLeast = ( level: Level, required: Level ) =>
	ORDER.indexOf( level ) >= ORDER.indexOf( required );
