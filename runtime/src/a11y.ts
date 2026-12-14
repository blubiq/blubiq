













import { oldName } from './legacy';

export type Feature =
	| 'profiles'
	| 'textSize'
	| 'lineHeight'
	| 'letterSpacing'
	| 'readableFont'
	| 'textAlign'
	| 'contrast'
	| 'brightness'
	| 'saturation'
	| 'hue'
	| 'grayscale'
	| 'links'
	| 'headings'
	| 'focus'
	| 'cursor'
	| 'animations'
	| 'images'
	| 'guide'
	| 'mask'
	| 'speak';

export type Contrast = '' | 'dark' | 'light' | 'invert';

export interface A11yState {
	 
	profile: string;
	 
	textSize: number;
	 
	lineHeight: number;
	 
	letterSpacing: number;
	readableFont: boolean;
	textAlign: boolean;
	contrast: Contrast;
	 
	brightness: number;
	saturation: number;
	hue: number;
	grayscale: boolean;
	links: boolean;
	headings: boolean;
	focus: boolean;
	cursor: boolean;
	animations: boolean;
	images: boolean;
	guide: boolean;
	mask: boolean;
}

export type NumberKey =
	| 'textSize'
	| 'lineHeight'
	| 'letterSpacing'
	| 'brightness'
	| 'saturation'
	| 'hue';

export type ToggleKey = {
	[ K in keyof A11yState ]: A11yState[ K ] extends boolean ? K : never;
}[ keyof A11yState ];

 
export interface A11yConfig {
	 
	f: string[];
	 
	k: 0 | 1;
	 
	t: Partial< Record< 'lineHeight' | 'letterSpacing', string[] > >;
}

export interface Stored {
	s: Partial< A11yState >;
	c: string;
	p: string;
}

export const STORAGE_KEY = 'blubiq-a11y';

export const DEFAULTS: A11yState = {
	profile: '',
	textSize: 100,
	lineHeight: 0,
	letterSpacing: 0,
	readableFont: false,
	textAlign: false,
	contrast: '',
	brightness: 100,
	saturation: 100,
	hue: 0,
	grayscale: false,
	links: false,
	headings: false,
	focus: false,
	cursor: false,
	animations: false,
	images: false,
	guide: false,
	mask: false,
};

 
export const RANGES: Record< NumberKey, [ number, number, number ] > = {
	textSize: [ 100, 200, 10 ],
	lineHeight: [ 0, 3, 1 ],
	letterSpacing: [ 0, 2, 1 ],
	brightness: [ 50, 150, 10 ],
	saturation: [ 0, 200, 10 ],
	hue: [ 0, 330, 30 ],
};

const CONTRASTS: Contrast[] = [ '', 'dark', 'light', 'invert' ];

 
const LINE_HEIGHTS = [ 0, 1.5, 1.75, 2 ];

 
const SPACINGS = [
	[ 0, 0 ],
	[ 0.06, 0.08 ],
	[ 0.12, 0.16 ],
];





export const PROFILES: Record< string, Partial< A11yState > > = {
	
	vision: {
		textSize: 150,
		readableFont: true,
		links: true,
		focus: true,
		cursor: true,
	},
	
	dyslexia: {
		readableFont: true,
		letterSpacing: 2,
		lineHeight: 2,
		textAlign: true,
		guide: true,
	},
	
	motion: { animations: true, saturation: 50 },
	
	adhd: { mask: true, animations: true },
	
	keyboard: { focus: true, links: true, headings: true },
};

 
const VARS = [
	'--zz-a11y-text',
	'--zz-a11y-base',
	'--zz-a11y-line',
	'--zz-a11y-letter',
	'--zz-a11y-word',
	'--zz-a11y-filter',
];

const settingKeys = () =>
	( Object.keys( DEFAULTS ) as Array< keyof A11yState > ).filter(
		( key ) => key !== 'profile'
	);





export function normalize(
	raw: unknown,
	features: readonly string[]
): A11yState {
	const input = ( raw && typeof raw === 'object' ? raw : {} ) as Partial<
		Record< keyof A11yState, unknown >
	>;
	const state: A11yState = { ...DEFAULTS };
	const out = state as unknown as Record< string, unknown >;
	for ( const key of settingKeys() ) {
		const value = input[ key ];
		if ( ! features.includes( key ) || value === undefined ) {
			continue;
		}
		if ( key in RANGES ) {
			const [ min, max, size ] = RANGES[ key as NumberKey ];
			const number = Number( value );
			out[ key ] = Number.isFinite( number )
				? Math.min(
						max,
						Math.max(
							min,
							min + Math.round( ( number - min ) / size ) * size
						)
					)
				: DEFAULTS[ key ];
		} else if ( key === 'contrast' ) {
			state.contrast = CONTRASTS.includes( value as Contrast )
				? ( value as Contrast )
				: '';
		} else {
			out[ key ] = value === true;
		}
	}
	const profile = String( input.profile ?? '' );
	state.profile =
		features.includes( 'profiles' ) && PROFILES[ profile ] ? profile : '';
	return state;
}

 
export function changes( state: A11yState ): Partial< A11yState > {
	const out: Record< string, unknown > = {};
	for ( const key of Object.keys( DEFAULTS ) as Array< keyof A11yState > ) {
		if ( state[ key ] !== DEFAULTS[ key ] ) {
			out[ key ] = state[ key ];
		}
	}
	return out as Partial< A11yState >;
}

 
export function filterValue( state: A11yState ): string {
	const parts: string[] = [];
	if ( state.brightness !== 100 ) {
		parts.push( `brightness(${ state.brightness / 100 })` );
	}
	if ( state.saturation !== 100 ) {
		parts.push( `saturate(${ state.saturation / 100 })` );
	}
	if ( state.hue ) {
		parts.push( `hue-rotate(${ state.hue }deg)` );
	}
	if ( state.grayscale ) {
		parts.push( 'grayscale(1)' );
	}
	
	if ( state.contrast === 'invert' ) {
		parts.push( 'invert(1) hue-rotate(180deg)' );
	}
	return parts.join( ' ' );
}

 
export function classes( state: A11yState ): string[] {
	const flags: Array< [ boolean, string ] > = [
		[ state.textSize !== 100, 'text' ],
		[ state.lineHeight > 0, 'line' ],
		[ state.letterSpacing > 0, 'spacing' ],
		[ state.readableFont, 'font' ],
		[ state.textAlign, 'align' ],
		[ state.contrast === 'dark', 'dark' ],
		[ state.contrast === 'light', 'light' ],
		[ state.contrast === 'invert', 'invert' ],
		[ filterValue( state ) !== '', 'filter' ],
		[ state.links, 'links' ],
		[ state.headings, 'headings' ],
		[ state.focus, 'focus' ],
		[ state.cursor, 'cursor' ],
		[ state.animations, 'motion' ],
		[ state.images, 'noimg' ],
		[ state.guide, 'guide' ],
		[ state.mask, 'mask' ],
	];
	return flags
		.filter( ( [ on ] ) => on )
		.map( ( [ , name ] ) => `zz-a11y-${ name }` );
}





export function variables(
	state: A11yState,
	base = ''
): Array< [ string, string ] > {
	const vars: Array< [ string, string ] > = [];
	if ( state.textSize !== 100 ) {
		vars.push( [ '--zz-a11y-text', String( state.textSize / 100 ) ] );
		if ( base ) {
			vars.push( [ '--zz-a11y-base', base ] );
		}
	}
	if ( state.lineHeight > 0 ) {
		vars.push( [
			'--zz-a11y-line',
			String( LINE_HEIGHTS[ state.lineHeight ] ),
		] );
	}
	if ( state.letterSpacing > 0 ) {
		const [ letter, word ] = SPACINGS[ state.letterSpacing ];
		vars.push( [ '--zz-a11y-letter', `${ letter }em` ] );
		vars.push( [ '--zz-a11y-word', `${ word }em` ] );
	}
	const filter = filterValue( state );
	if ( filter ) {
		vars.push( [ '--zz-a11y-filter', filter ] );
	}
	return vars;
}

 
export function serialize( state: A11yState, base = '' ): Stored | null {
	const s = changes( state );
	if ( ! Object.keys( s ).length ) {
		return null;
	}
	return {
		s,
		c: classes( state ).join( ' ' ),
		p: variables( state, base )
			.map( ( [ name, value ] ) => `${ name }:${ value }` )
			.join( ';' ),
	};
}

 
export function parseStored( value: string | null ): Partial< A11yState > {
	try {
		const data = JSON.parse( value ?? 'null' ) as Partial< Stored > | null;
		return data && typeof data.s === 'object' && data.s ? data.s : {};
	} catch {
		return {};
	}
}

 
export function step(
	state: A11yState,
	key: NumberKey,
	direction: number
): A11yState {
	const [ min, max, size ] = RANGES[ key ];
	const value = Math.min(
		max,
		Math.max( min, state[ key ] + Math.sign( direction ) * size )
	);
	return { ...state, [ key ]: value };
}






export function applyProfile(
	state: A11yState,
	id: string,
	features: readonly string[]
): A11yState {
	const previous = PROFILES[ state.profile ] ?? {};
	const next: Record< string, unknown > = { ...state, profile: '' };
	for ( const key of Object.keys( previous ) ) {
		next[ key ] = DEFAULTS[ key as keyof A11yState ];
	}
	if ( id !== state.profile && PROFILES[ id ] ) {
		Object.assign( next, PROFILES[ id ], { profile: id } );
	}
	return normalize( next, features );
}

 
export function valueText(
	key: NumberKey,
	value: number,
	labels: A11yConfig[ 't' ] = {}
): string {
	if ( key === 'lineHeight' || key === 'letterSpacing' ) {
		return labels[ key ]?.[ value ] ?? String( value );
	}
	return key === 'hue' ? `${ value }°` : `${ value }%`;
}






export function speechChunks( text: string, max = 220 ): string[] {
	const chunks: string[] = [];
	let current = '';
	for ( const word of text.replace( /\s+/g, ' ' ).trim().split( ' ' ) ) {
		if ( ! word ) {
			continue;
		}
		if ( current && current.length + word.length + 1 > max ) {
			chunks.push( current );
			current = '';
		}
		current = current ? `${ current } ${ word }` : word;
		if ( current.length > max * 0.5 && /[.!?;:]$/.test( word ) ) {
			chunks.push( current );
			current = '';
		}
	}
	if ( current ) {
		chunks.push( current );
	}
	return chunks;
}

 
export function pickVoice(
	voices: SpeechSynthesisVoice[],
	lang: string
): SpeechSynthesisVoice | undefined {
	const wanted = lang.toLowerCase().replace( '_', '-' );
	const short = wanted.split( '-' )[ 0 ];
	return (
		voices.find( ( voice ) => voice.lang.toLowerCase() === wanted ) ??
		voices.find(
			( voice ) =>
				voice.lang
					.toLowerCase()
					.replace( '_', '-' )
					.split( '-' )[ 0 ] === short
		)
	);
}









export function isShortcut( event: KeyboardEvent ): boolean {
	const target = event.target as HTMLElement | null;
	const typing =
		!! target?.isContentEditable ||
		!! target?.closest?.(
			'textarea, select, input:not([type="checkbox"], [type="radio"], [type="range"], [type="button"], [type="submit"], [type="reset"])'
		);
	return (
		event.altKey &&
		event.shiftKey &&
		! event.ctrlKey &&
		! event.metaKey &&
		( event.code === 'KeyA' || event.key.toLowerCase() === 'a' ) &&
		! typing
	);
}

 
export function mainText( doc: Document, root: Element ): string {
	const read = ( element: Element ) =>
		( element as HTMLElement ).innerText ?? element.textContent ?? '';
	const main = doc.querySelector( 'main, [role="main"], article' );
	if ( main ) {
		return read( main );
	}
	return Array.from( doc.body.children )
		.filter(
			( element ) =>
				element !== root &&
				! element.matches( 'script, style, noscript, template' )
		)
		.map( read )
		.join( '\n' );
}





function rootSize( view: Window ): string {
	const html = view.document.documentElement;
	const had = html.classList.contains( 'zz-a11y-text' );
	html.classList.remove( 'zz-a11y-text' );
	const size = view.getComputedStyle?.( html ).fontSize ?? '';
	if ( had ) {
		html.classList.add( 'zz-a11y-text' );
	}
	return /^\d+(\.\d+)?px$/.test( size ) ? size : '';
}

 
export function applyToRoot( html: HTMLElement, state: A11yState, base = '' ) {
	const next = classes( state );
	for ( const name of Array.from( html.classList ) ) {
		if ( name.startsWith( 'zz-a11y-' ) && ! next.includes( name ) ) {
			html.classList.remove( name );
		}
	}
	html.classList.add( ...next );
	for ( const name of VARS ) {
		html.style.removeProperty( name );
	}
	for ( const [ name, value ] of variables( state, base ) ) {
		html.style.setProperty( name, value );
	}
}






function freezeGif( img: HTMLImageElement, freeze: boolean ): void {
	const data = img.dataset;
	if ( ! freeze ) {
		if ( data.zzA11ySrc !== undefined ) {
			img.src = data.zzA11ySrc;
			if ( data.zzA11ySrcset ) {
				img.srcset = data.zzA11ySrcset;
			}
			delete data.zzA11ySrc;
			delete data.zzA11ySrcset;
		}
		return;
	}
	if (
		data.zzA11ySrc !== undefined ||
		! img.naturalWidth ||
		! /\.gif(?:$|[?#])/i.test( img.currentSrc || img.src )
	) {
		return;
	}
	try {
		const canvas = img.ownerDocument.createElement( 'canvas' );
		canvas.width = img.naturalWidth;
		canvas.height = img.naturalHeight;
		canvas.getContext( '2d' )?.drawImage( img, 0, 0 );
		const still = canvas.toDataURL();
		data.zzA11ySrc = img.getAttribute( 'src' ) ?? '';
		data.zzA11ySrcset = img.getAttribute( 'srcset' ) ?? '';
		img.removeAttribute( 'srcset' );
		img.src = still;
	} catch {
		
	}
}

 
function pauseVideos( doc: Document, root: Element, pause: boolean ): void {
	doc.querySelectorAll( 'video' ).forEach( ( video ) => {
		if ( root.contains( video ) ) {
			return;
		}
		
		if ( pause && video.autoplay ) {
			video.autoplay = false;
			video.pause();
			video.dataset.zzA11yPaused = '1';
		} else if ( ! pause && video.dataset.zzA11yPaused ) {
			delete video.dataset.zzA11yPaused;
			video.autoplay = true;
			video.play()?.catch( () => {} );
		}
	} );
}





function altTexts( doc: Document, root: Element ): void {
	doc.querySelectorAll< HTMLImageElement >( 'img[alt]' ).forEach( ( img ) => {
		if (
			! img.alt.trim() ||
			img.dataset.zzA11yAlt ||
			root.contains( img )
		) {
			return;
		}
		const label = doc.createElement( 'span' );
		label.className = 'zz-a11y-alt';
		label.textContent = img.alt;
		( img.parentElement?.tagName === 'PICTURE'
			? img.parentElement
			: img
		).after( label );
		img.dataset.zzA11yAlt = '1';
	} );
}

export interface A11yApi {
	get: () => A11yState;
	set: ( state: Partial< A11yState > ) => void;
	open: () => void;
	close: () => void;
	reset: () => void;
}

interface A11yWindow extends Window {
	
	SpeechSynthesisUtterance?: typeof SpeechSynthesisUtterance;
	blubiqA11y?: A11yApi;
}

 
export function initA11y( view: A11yWindow ): A11yApi | null {
	const doc = view.document;
	const html = doc.documentElement;
	const root = doc.getElementById( 'zz-a11y' );
	const panel = doc.getElementById( 'zz-a11y-panel' );
	const toggle =
		root?.querySelector< HTMLButtonElement >( '.zz-a11y__toggle' );
	if ( ! root || ! panel || ! toggle ) {
		return null;
	}
	let config: A11yConfig = { f: [], k: 0, t: {} };
	try {
		config = {
			...config,
			...JSON.parse(
				doc.getElementById( 'zz-a11y-config' )?.textContent ?? '{}'
			),
		};
	} catch {}
	const features = config.f;

	
	if ( root.parentElement !== doc.body ) {
		doc.body.append( root );
	}

	const storage = ( () => {
		try {
			return view.localStorage;
		} catch {
			return null;
		}
	} )();
	let stored: string | null = null;
	try {
		stored =
			storage?.getItem( STORAGE_KEY ) ??
			storage?.getItem( oldName( STORAGE_KEY ) ) ??
			null;
	} catch {}
	let state = normalize( parseStored( stored ), features );
	const base = rootSize( view );

	const save = () => {
		try {
			const value = serialize( state, base );
			if ( value ) {
				storage?.setItem( STORAGE_KEY, JSON.stringify( value ) );
			} else {
				storage?.removeItem( STORAGE_KEY );
				storage?.removeItem( oldName( STORAGE_KEY ) );
			}
		} catch {
			
		}
	};

	 
	const sync = () => {
		root.querySelectorAll< HTMLElement >( '[data-zz-a11y-toggle]' ).forEach(
			( button ) => {
				const key = button.dataset.zzA11yToggle as ToggleKey;
				button.setAttribute(
					'aria-pressed',
					String( !! state[ key ] )
				);
			}
		);
		root.querySelectorAll< HTMLElement >(
			'[data-zz-a11y-profile]'
		).forEach( ( button ) =>
			button.setAttribute(
				'aria-pressed',
				String( state.profile === button.dataset.zzA11yProfile )
			)
		);
		root.querySelectorAll< HTMLElement >( '[data-zz-a11y-value]' ).forEach(
			( output ) => {
				const key = output.dataset.zzA11yValue as NumberKey;
				output.textContent = valueText( key, state[ key ], config.t );
			}
		);
		root.querySelectorAll< HTMLElement >( '[data-zz-a11y-step]' ).forEach(
			( button ) => {
				const key = button.dataset.zzA11yStep as NumberKey;
				const [ min, max ] = RANGES[ key ];
				const limit =
					Number( button.dataset.zzA11yDir ) > 0 ? max : min;
				
				button.setAttribute(
					'aria-disabled',
					String( state[ key ] === limit )
				);
			}
		);
		root.querySelectorAll< HTMLInputElement >(
			'[data-zz-a11y-range]'
		).forEach( ( input ) => {
			const key = input.dataset.zzA11yRange as NumberKey;
			input.value = String( state[ key ] );
			input.setAttribute(
				'aria-valuetext',
				valueText( key, state[ key ], config.t )
			);
		} );
		root.querySelectorAll< HTMLInputElement >(
			'input[name="blubiq-a11y-contrast"]'
		).forEach(
			( input ) => ( input.checked = input.value === state.contrast )
		);
	};

	 
	const effects = () => {
		pauseVideos( doc, root, state.animations );
		doc.querySelectorAll( 'img' ).forEach( ( img ) =>
			freezeGif( img, state.animations && ! root.contains( img ) )
		);
		if ( state.images ) {
			altTexts( doc, root );
		}
	};
	
	doc.addEventListener(
		'load',
		( event ) => {
			const target = event.target as HTMLImageElement;
			if ( state.animations && target.tagName === 'IMG' ) {
				freezeGif( target, ! root.contains( target ) );
			}
		},
		true
	);

	const update = ( next: A11yState, persist = true ) => {
		state = next;
		applyToRoot( html, state, base );
		sync();
		effects();
		if ( persist ) {
			save();
		}
	};

	
	let frame = 0;
	let y = view.innerHeight / 2;
	const place = () => {
		frame = 0;
		root.style.setProperty( '--zz-a11y-y', `${ Math.round( y ) }px` );
	};
	const follow = ( value: number ) => {
		y = value;
		if ( ( state.guide || state.mask ) && ! frame ) {
			frame = view.requestAnimationFrame( place );
		}
	};
	doc.addEventListener(
		'pointermove',
		( event ) => event.pointerType !== 'touch' && follow( event.clientY ),
		{ passive: true }
	);
	doc.addEventListener( 'focusin', ( event ) => {
		const target = event.target as Element;
		if ( target.getBoundingClientRect && ! root.contains( target ) ) {
			const rect = target.getBoundingClientRect();
			follow( rect.top + rect.height / 2 );
		}
	} );

	
	const speakButton = root.querySelector< HTMLElement >(
		'[data-zz-a11y-action="speak"]'
	);
	const Utterance = view.SpeechSynthesisUtterance;
	const synth =
		Utterance && view.speechSynthesis ? view.speechSynthesis : null;
	let selected = '';
	const speaking = ( on: boolean ) =>
		speakButton?.setAttribute( 'aria-pressed', String( on ) );
	const stop = () => {
		synth?.cancel();
		speaking( false );
	};
	const speak = () => {
		if ( ! synth || ! Utterance ) {
			return;
		}
		if ( speakButton?.getAttribute( 'aria-pressed' ) === 'true' ) {
			stop();
			return;
		}
		const text =
			selected ||
			view.getSelection()?.toString().trim() ||
			mainText( doc, root );
		selected = '';
		const chunks = speechChunks( text );
		if ( ! chunks.length ) {
			return;
		}
		synth.cancel();
		const lang = html.lang;
		const voice = lang ? pickVoice( synth.getVoices(), lang ) : undefined;
		chunks.forEach( ( chunk, index ) => {
			const utterance = new Utterance( chunk );
			if ( lang ) {
				utterance.lang = lang;
			}
			if ( voice ) {
				utterance.voice = voice;
			}
			if ( index === chunks.length - 1 ) {
				utterance.onend = utterance.onerror = () => speaking( false );
			}
			synth.speak( utterance );
		} );
		speaking( true );
	};
	if ( speakButton && synth ) {
		speakButton.hidden = false;
		
		speakButton.addEventListener( 'pointerdown', () => {
			selected = view.getSelection()?.toString().trim() ?? '';
		} );
		view.addEventListener( 'pagehide', stop );
	}

	const open = () => {
		panel.hidden = false;
		toggle.setAttribute( 'aria-expanded', 'true' );
		panel.focus();
	};
	const close = ( restore = true ) => {
		if ( panel.hidden ) {
			return;
		}
		panel.hidden = true;
		toggle.setAttribute( 'aria-expanded', 'false' );
		if ( restore ) {
			toggle.focus();
		}
	};
	const reset = () => {
		stop();
		update( normalize( {}, features ) );
	};

	toggle.addEventListener( 'click', () =>
		panel.hidden ? open() : close()
	);

	root.addEventListener( 'click', ( event ) => {
		const control = ( event.target as Element ).closest< HTMLElement >(
			'[data-zz-a11y-toggle], [data-zz-a11y-profile], [data-zz-a11y-step], [data-zz-a11y-action]'
		);
		if ( ! control ) {
			return;
		}
		const data = control.dataset;
		if ( data.zzA11yToggle ) {
			const key = data.zzA11yToggle as ToggleKey;
			update( { ...state, [ key ]: ! state[ key ] } );
		} else if ( data.zzA11yProfile ) {
			update( applyProfile( state, data.zzA11yProfile, features ) );
		} else if ( data.zzA11yStep ) {
			update(
				step(
					state,
					data.zzA11yStep as NumberKey,
					Number( data.zzA11yDir )
				)
			);
		} else if ( data.zzA11yAction === 'reset' ) {
			reset();
		} else if ( data.zzA11yAction === 'speak' ) {
			speak();
		} else if ( data.zzA11yAction === 'close' ) {
			close();
		}
	} );

	root.addEventListener( 'input', ( event ) => {
		const input = event.target as HTMLInputElement;
		if ( input.dataset.zzA11yRange ) {
			update(
				normalize(
					{
						...state,
						[ input.dataset.zzA11yRange ]: Number( input.value ),
					},
					features
				)
			);
		} else if ( input.name === 'blubiq-a11y-contrast' ) {
			update(
				normalize( { ...state, contrast: input.value }, features )
			);
		}
	} );

	
	root.addEventListener( 'focusout', ( event ) => {
		const next = event.relatedTarget;
		if ( next instanceof Node && ! root.contains( next ) ) {
			close( false );
		}
	} );
	doc.addEventListener( 'pointerdown', ( event ) => {
		if ( ! root.contains( event.target as Node ) ) {
			close( false );
		}
	} );

	doc.addEventListener( 'keydown', ( event ) => {
		const target = event.target as Node;
		if (
			event.key === 'Escape' &&
			! panel.hidden &&
			( root.contains( target ) || target === doc.body )
		) {
			event.preventDefault();
			close();
		} else if ( config.k && isShortcut( event ) ) {
			event.preventDefault();
			if ( panel.hidden ) {
				open();
			} else {
				close();
			}
		}
	} );

	
	
	update( state, stored !== null );

	const api: A11yApi = {
		get: () => state,
		set: ( values ) =>
			update( normalize( { ...state, ...values }, features ) ),
		open,
		close: () => close(),
		reset,
	};
	view.blubiqA11y = api;
	return api;
}
