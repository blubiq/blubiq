










 
export type Plugin< C > = ( context: C ) => void | ( () => void );

export interface PluginHost< C > {
	 
	use: ( plugin: Plugin< C > ) => void;
	 
	attach: ( context: C ) => void;
	 
	detach: ( context: C ) => void;
	 
	size: () => number;
}

 
const report = ( error: unknown ) => {
	// eslint-disable-next-line no-console
	console.error( 'bqVideo:', error );
};

export function createPluginHost< C >(): PluginHost< C > {
	const plugins: Plugin< C >[] = [];
	const live = new Map< C, ( () => void )[] >();

	const run = ( plugin: Plugin< C >, context: C ) => {
		const cleanups = live.get( context );
		if ( ! cleanups ) {
			return;
		}
		try {
			const cleanup = plugin( context );
			if ( typeof cleanup === 'function' ) {
				cleanups.push( cleanup );
			}
		} catch ( error ) {
			report( error );
		}
	};

	return {
		use( plugin ) {
			if ( typeof plugin !== 'function' || plugins.includes( plugin ) ) {
				return;
			}
			plugins.push( plugin );
			Array.from( live.keys() ).forEach( ( context ) =>
				run( plugin, context )
			);
		},
		attach( context ) {
			if ( live.has( context ) ) {
				return;
			}
			live.set( context, [] );
			plugins.forEach( ( plugin ) => run( plugin, context ) );
		},
		detach( context ) {
			const cleanups = live.get( context );
			live.delete( context );
			
			( cleanups ?? [] ).reverse().forEach( ( cleanup ) => {
				try {
					cleanup();
				} catch ( error ) {
					report( error );
				}
			} );
		},
		size: () => live.size,
	};
}
