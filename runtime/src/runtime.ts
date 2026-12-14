








export type Cleanup = () => void;

export type ComponentInit = (
	el: HTMLElement,
	props: Record< string, unknown >
) => void | Cleanup;

export interface Manifest {
	components?: Record< string, { js?: string } >;
}

 
export type Observe = ( el: Element, onVisible: () => void ) => () => void;

export interface RuntimeOptions {
	doc?: Document;
	observe?: Observe;
	manifest?: () => Manifest;
}

export interface Runtime {
	register: ( name: string, init: ComponentInit ) => void;
	mount: ( root?: ParentNode ) => void;
	unmount: ( root?: ParentNode ) => void;
}

const SELECTOR = '[data-zz-component]';
export const MANIFEST_ID = 'zz-runtime-manifest';





export const MANIFEST_SELECTOR = `script[id="${ MANIFEST_ID }"][type="application/json"]`;

export function readManifest( doc: Document ): Manifest {
	try {
		return JSON.parse(
			doc.querySelector( MANIFEST_SELECTOR )?.textContent || '{}'
		);
	} catch {
		return {};
	}
}

export function viewportObserver( rootMargin = '200px' ): Observe {
	if ( typeof IntersectionObserver === 'undefined' ) {
		return ( _el, onVisible ) => {
			onVisible();
			return () => {};
		};
	}
	const callbacks = new WeakMap< Element, () => void >();
	const observer = new IntersectionObserver(
		( entries ) => {
			for ( const entry of entries ) {
				const callback = callbacks.get( entry.target );
				if ( entry.isIntersecting && callback ) {
					observer.unobserve( entry.target );
					callbacks.delete( entry.target );
					callback();
				}
			}
		},
		{ rootMargin }
	);
	return ( el, onVisible ) => {
		callbacks.set( el, onVisible );
		observer.observe( el );
		return () => {
			callbacks.delete( el );
			observer.unobserve( el );
		};
	};
}

function readProps( el: HTMLElement ): Record< string, unknown > {
	try {
		return JSON.parse( el.dataset.zzProps || '{}' );
	} catch {
		return {};
	}
}

function componentsIn( root: ParentNode ): HTMLElement[] {
	const found = Array.from(
		root.querySelectorAll< HTMLElement >( SELECTOR )
	);
	if ( root instanceof HTMLElement && root.matches( SELECTOR ) ) {
		found.unshift( root );
	}
	return found;
}

export function createRuntime( options: RuntimeOptions = {} ): Runtime {
	const doc = options.doc ?? document;
	const observe = options.observe ?? viewportObserver();
	const getManifest = options.manifest ?? ( () => readManifest( doc ) );

	const registry = new Map< string, ComponentInit >();
	const waiting = new Map< string, Set< HTMLElement > >();
	const watching = new Map< HTMLElement, () => void >();
	const instances = new Map< HTMLElement, Cleanup | null >();
	const loading = new Set< string >();

	function start( el: HTMLElement, fn: ComponentInit ): void {
		if ( instances.has( el ) ) {
			return;
		}
		try {
			const cleanup = fn( el, readProps( el ) );
			instances.set( el, typeof cleanup === 'function' ? cleanup : null );
		} catch ( error ) {
			instances.set( el, null );
			// eslint-disable-next-line no-console
			console.error(
				`blubiq: errore nel componente ${ el.dataset.zzComponent }`,
				error
			);
		}
	}

	function load( name: string ): void {
		const src = getManifest().components?.[ name ]?.js;
		if ( ! src || loading.has( name ) ) {
			return;
		}
		loading.add( name );
		const script = doc.createElement( 'script' );
		script.src = src;
		script.async = true;
		script.onerror = () => {
			loading.delete( name );
			// eslint-disable-next-line no-console
			console.warn( `blubiq: impossibile caricare ${ src }` );
		};
		doc.head.appendChild( script );
	}

	function activate( el: HTMLElement ): void {
		watching.delete( el );
		const name = el.dataset.zzComponent ?? '';
		const fn = registry.get( name );
		if ( fn ) {
			start( el, fn );
			return;
		}
		if ( ! waiting.has( name ) ) {
			waiting.set( name, new Set() );
		}
		waiting.get( name )!.add( el );
		load( name );
	}

	function mount( root: ParentNode = doc ): void {
		for ( const el of componentsIn( root ) ) {
			if ( ! instances.has( el ) && ! watching.has( el ) ) {
				watching.set(
					el,
					observe( el, () => activate( el ) )
				);
			}
		}
	}

	function unmount( root: ParentNode = doc ): void {
		for ( const el of componentsIn( root ) ) {
			watching.get( el )?.();
			watching.delete( el );
			waiting.forEach( ( set ) => set.delete( el ) );
			const cleanup = instances.get( el );
			instances.delete( el );
			try {
				cleanup?.();
			} catch ( error ) {
				// eslint-disable-next-line no-console
				console.error(
					'blubiq: errore nella pulizia del componente',
					error
				);
			}
		}
	}

	function register( name: string, fn: ComponentInit ): void {
		registry.set( name, fn );
		const pending = waiting.get( name );
		waiting.delete( name );
		pending?.forEach( ( el ) => el.isConnected && start( el, fn ) );
	}

	return { register, mount, unmount };
}
