














import { __, _n, sprintf } from '../i18n';
import { Check, ChevronDown, X } from 'lucide-static';

 
export interface MultiOption {
	value: string;
	label: string;
	 
	meta?: string;
}

export interface MultiSelectOptions {
	 
	label: string;
	 
	placeholder: string;
	 
	fixed?: MultiOption[];
	 
	load: ( search: string ) => Promise< MultiOption[] >;
	 
	value?: MultiOption[];
	onChange?: ( values: MultiOption[] ) => void;
	 
	native?: HTMLSelectElement;
	 
	footer?: HTMLElement;
	 
	maxChips?: number;
}

 
const DEBOUNCE = 250;
const GAP = 6;
const MARGIN = 8;

const POPOVER =
	typeof HTMLElement !== 'undefined' &&
	typeof HTMLElement.prototype.showPopover === 'function';

let uid = 0;

 
const fold = ( text: string ): string =>
	text.normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' ).toLowerCase();








function el< K extends keyof HTMLElementTagNameMap >(
	tag: K,
	className: string,
	attrs: Record< string, string > = {}
): HTMLElementTagNameMap[ K ] {
	const node = document.createElement( tag );
	node.className = className;
	for ( const [ key, value ] of Object.entries( attrs ) ) {
		node.setAttribute( key, value );
	}
	return node;
}







function icon( svg: string, size = 16 ): string {
	return svg
		.replace(
			'<svg',
			'<svg aria-hidden="true" focusable="false" class="zz-ms__icon"'
		)
		.replace( /width="24"/, `width="${ size }"` )
		.replace( /height="24"/, `height="${ size }"` );
}

export class MultiSelect {
	readonly root: HTMLElement;
	private readonly options: MultiSelectOptions;
	private readonly id: string;
	private readonly trigger: HTMLButtonElement;
	private readonly count: HTMLElement;
	private readonly chips: HTMLElement;
	private readonly panel: HTMLElement;
	private readonly search: HTMLInputElement;
	private readonly list: HTMLElement;
	private readonly empty: HTMLElement;
	private readonly total: HTMLElement;
	private readonly reset: HTMLButtonElement;
	private readonly selected = new Map< string, MultiOption >();
	private results: MultiOption[] = [];
	private shown: MultiOption[] = [];
	private active = -1;
	private open = false;
	private loading = false;
	private error = '';
	private timer = 0;
	private seq = 0;
	private readonly follow = () => this.place();
	private readonly outside = ( event: Event ) => {
		const target = event.target as Node;
		if (
			! this.root.contains( target ) &&
			! this.panel.contains( target )
		) {
			this.hide( false );
		}
	};

	



	constructor( host: HTMLElement, options: MultiSelectOptions ) {
		this.options = options;
		this.id = `zz-ms-${ ++uid }`;
		for ( const item of options.value ?? [] ) {
			this.selected.set( item.value, item );
		}

		this.root = el( 'div', 'zz-ms' );
		this.trigger = el( 'button', 'zz-ms__trigger', {
			type: 'button',
			id: `${ this.id }-trigger`,
			'aria-haspopup': 'listbox',
			'aria-expanded': 'false',
			'aria-controls': `${ this.id }-panel`,
		} );
		const text = el( 'span', 'zz-ms__text' );
		text.textContent = options.placeholder;
		this.count = el( 'span', 'zz-ms__count' );
		this.trigger.append( text, this.count );
		this.trigger.insertAdjacentHTML( 'beforeend', icon( ChevronDown ) );
		this.chips = el( 'div', 'zz-ms__chips' );

		this.panel = el( 'div', 'zz-ms__panel', {
			id: `${ this.id }-panel`,
			role: 'dialog',
			'aria-label': options.label,
		} );
		if ( POPOVER ) {
			this.panel.setAttribute( 'popover', 'manual' );
		} else {
			this.panel.hidden = true;
		}
		this.search = el( 'input', 'zz-ms__search', {
			type: 'search',
			role: 'combobox',
			'aria-autocomplete': 'list',
			'aria-expanded': 'true',
			'aria-controls': `${ this.id }-list`,
			'aria-label': __( 'Search for a page', 'blubiq' ),
			placeholder: __( 'Search…', 'blubiq' ),
			autocomplete: 'off',
			spellcheck: 'false',
		} );
		this.list = el( 'ul', 'zz-ms__list', {
			id: `${ this.id }-list`,
			role: 'listbox',
			'aria-multiselectable': 'true',
			'aria-label': options.label,
		} );
		this.empty = el( 'p', 'zz-ms__empty', { role: 'status' } );
		const footer = el( 'div', 'zz-ms__footer' );
		this.total = el( 'span', 'zz-ms__total' );
		this.reset = el( 'button', 'zz-ms__reset', { type: 'button' } );
		this.reset.textContent = __( 'Purge', 'blubiq' );
		footer.append( this.total, this.reset );
		if ( options.footer ) {
			footer.append( options.footer );
		}
		this.panel.append( this.search, this.list, this.empty, footer );
		this.root.append( this.trigger, this.chips );
		host.append( this.root );
		
		document.body.append( this.panel );

		this.trigger.addEventListener( 'click', () =>
			this.open ? this.hide( true ) : this.show()
		);
		this.trigger.addEventListener( 'keydown', ( event ) => {
			if ( [ 'ArrowDown', 'ArrowUp' ].includes( event.key ) ) {
				event.preventDefault();
				this.show();
			}
		} );
		this.search.addEventListener( 'input', () => this.queue() );
		this.search.addEventListener( 'keydown', ( event ) =>
			this.onKey( event )
		);
		this.panel.addEventListener( 'keydown', ( event ) => {
			
			if ( event.key === 'Escape' ) {
				event.preventDefault();
				event.stopPropagation();
				this.hide( true );
			}
		} );
		
		this.list.addEventListener( 'mousedown', ( event ) =>
			event.preventDefault()
		);
		this.list.addEventListener( 'click', ( event ) => {
			const item = ( event.target as Element ).closest< HTMLElement >(
				'[role="option"]'
			);
			if ( item ) {
				this.toggle( Number( item.dataset.index ) );
			}
		} );
		this.list.addEventListener( 'mousemove', ( event ) => {
			const item = ( event.target as Element ).closest< HTMLElement >(
				'[role="option"]'
			);
			if ( item && Number( item.dataset.index ) !== this.active ) {
				this.activate( Number( item.dataset.index ), false );
			}
		} );
		this.reset.addEventListener( 'click', () => {
			this.clear();
			this.search.focus();
		} );
		this.chips.addEventListener( 'click', ( event ) => {
			const button = ( event.target as Element ).closest< HTMLElement >(
				'button'
			);
			if ( ! button ) {
				return;
			}
			if ( button.dataset.remove !== undefined ) {
				this.remove( button.dataset.remove );
				this.trigger.focus();
			} else if ( button.dataset.more !== undefined ) {
				this.show();
			} else if ( button.dataset.clear !== undefined ) {
				this.clear();
				this.trigger.focus();
			}
		} );
		this.paint();
	}

	 
	values(): MultiOption[] {
		return Array.from( this.selected.values() );
	}

	 
	clear(): void {
		if ( ! this.selected.size ) {
			return;
		}
		this.selected.clear();
		this.changed();
	}

	




	remove( value: string ): void {
		if ( this.selected.delete( value ) ) {
			this.changed();
		}
	}

	 
	show(): void {
		if ( this.open ) {
			return;
		}
		this.open = true;
		this.trigger.setAttribute( 'aria-expanded', 'true' );
		this.root.classList.add( 'is-open' );
		if ( POPOVER ) {
			this.panel.showPopover();
		} else {
			this.panel.hidden = false;
		}
		this.place();
		window.addEventListener( 'resize', this.follow );
		window.addEventListener( 'scroll', this.follow, true );
		document.addEventListener( 'mousedown', this.outside, true );
		this.render();
		this.load();
		this.search.focus();
	}

	




	hide( focus: boolean ): void {
		if ( ! this.open ) {
			return;
		}
		this.open = false;
		this.trigger.setAttribute( 'aria-expanded', 'false' );
		this.root.classList.remove( 'is-open' );
		if ( POPOVER ) {
			try {
				this.panel.hidePopover();
			} catch {
				
			}
		} else {
			this.panel.hidden = true;
		}
		window.removeEventListener( 'resize', this.follow );
		window.removeEventListener( 'scroll', this.follow, true );
		document.removeEventListener( 'mousedown', this.outside, true );
		if ( focus ) {
			this.trigger.focus();
		}
	}

	 
	private queue(): void {
		window.clearTimeout( this.timer );
		this.timer = window.setTimeout( () => this.load(), DEBOUNCE );
		this.render();
	}

	 
	private load(): void {
		const query = this.search.value.trim();
		const seq = ++this.seq;
		this.loading = true;
		this.error = '';
		this.render();
		this.options
			.load( query )
			.then( ( items ) => {
				if ( seq === this.seq ) {
					this.results = items;
				}
			} )
			.catch( ( reason: unknown ) => {
				if ( seq === this.seq ) {
					this.results = [];
					this.error =
						reason instanceof Error
							? reason.message
							: __( 'I couldn’t search.', 'blubiq' );
				}
			} )
			.finally( () => {
				if ( seq === this.seq ) {
					this.loading = false;
					this.render();
				}
			} );
	}

	 
	private items(): MultiOption[] {
		const query = fold( this.search.value.trim() );
		const words = query.split( /\s+/ ).filter( Boolean );
		const match = ( item: MultiOption ) =>
			words.every( ( word ) => fold( item.label ).includes( word ) );
		const out: MultiOption[] = [];
		const seen = new Set< string >();
		const add = ( item: MultiOption ) => {
			if ( ! seen.has( item.value ) ) {
				seen.add( item.value );
				out.push( item );
			}
		};
		( this.options.fixed ?? [] ).filter( match ).forEach( add );
		this.values().filter( match ).forEach( add );
		
		this.results.filter( match ).forEach( add );
		return out;
	}

	 
	private render(): void {
		this.shown = this.items();
		this.list.textContent = '';
		const fixed = new Set(
			( this.options.fixed ?? [] ).map( ( item ) => item.value )
		);
		let grouped = false;
		this.shown.forEach( ( item, index ) => {
			if ( ! grouped && ! fixed.has( item.value ) ) {
				grouped = true;
				if ( index > 0 ) {
					this.list.append(
						el( 'li', 'zz-ms__sep', { role: 'presentation' } )
					);
				}
			}
			const chosen = this.selected.has( item.value );
			const option = el( 'li', 'zz-ms__option', {
				id: `${ this.id }-opt-${ index }`,
				role: 'option',
				'aria-selected': chosen ? 'true' : 'false',
				'data-index': String( index ),
			} );
			const box = el( 'span', 'zz-ms__box', { 'aria-hidden': 'true' } );
			if ( chosen ) {
				box.innerHTML = icon( Check, 12 );
			}
			const label = el( 'span', 'zz-ms__label' );
			label.textContent = item.label;
			label.title = item.label;
			option.append( box, label );
			if ( item.meta ) {
				const meta = el( 'span', 'zz-ms__meta' );
				meta.textContent = item.meta;
				option.append( meta );
			}
			this.list.append( option );
		} );
		const typing = this.search.value.trim() !== '';
		let message = '';
		if ( this.error ) {
			message = this.error;
		} else if ( this.loading && ! this.results.length ) {
			message = __( 'Searching…', 'blubiq' );
		} else if ( typing && ! this.shown.length ) {
			message = __( 'No pages found', 'blubiq' );
		} else if ( ! this.loading && ! this.results.length ) {
			message = __( 'No page uses media files yet.', 'blubiq' );
		}
		this.empty.textContent = message;
		this.empty.hidden = ! message;
		this.activate(
			Math.min( Math.max( this.active, 0 ), this.shown.length - 1 ),
			false
		);
		this.paint();
	}

	





	private activate( index: number, scroll: boolean ): void {
		this.active = index;
		this.list
			.querySelectorAll( '.is-active' )
			.forEach( ( node ) => node.classList.remove( 'is-active' ) );
		const item =
			index >= 0
				? this.list.querySelector< HTMLElement >(
						`[data-index="${ index }"]`
					)
				: null;
		if ( item ) {
			item.classList.add( 'is-active' );
			this.search.setAttribute( 'aria-activedescendant', item.id );
			if ( scroll ) {
				item.scrollIntoView( { block: 'nearest' } );
			}
		} else {
			this.search.removeAttribute( 'aria-activedescendant' );
		}
	}

	




	private toggle( index: number ): void {
		const item = this.shown[ index ];
		if ( ! item ) {
			return;
		}
		if ( this.selected.has( item.value ) ) {
			this.selected.delete( item.value );
		} else {
			this.selected.set( item.value, item );
		}
		this.active = index;
		this.changed();
	}

	




	private onKey( event: KeyboardEvent ): void {
		const last = this.shown.length - 1;
		const moves: Record< string, number > = {
			ArrowDown: this.active + 1,
			ArrowUp: this.active - 1,
			PageDown: this.active + 10,
			PageUp: this.active - 10,
			Home: 0,
			End: last,
		};
		if ( event.key in moves && last >= 0 ) {
			event.preventDefault();
			this.activate(
				Math.min( Math.max( moves[ event.key ], 0 ), last ),
				true
			);
		} else if ( event.key === 'Enter' ) {
			event.preventDefault();
			this.toggle( this.active );
		} else if ( event.key === 'Tab' ) {
			
			event.preventDefault();
			this.hide( true );
		} else if (
			event.key === 'Backspace' &&
			this.search.value === '' &&
			this.selected.size
		) {
			event.preventDefault();
			this.remove( this.values()[ this.selected.size - 1 ].value );
		}
	}

	 
	private changed(): void {
		const native = this.options.native;
		if ( native ) {
			const present = new Set(
				Array.from( native.options ).map( ( option ) => option.value )
			);
			for ( const [ value, item ] of this.selected ) {
				if ( ! present.has( value ) ) {
					native.add( new Option( item.label, value ) );
				}
			}
			for ( const option of Array.from( native.options ) ) {
				option.selected = this.selected.has( option.value );
			}
		}
		if ( this.open ) {
			this.render();
		} else {
			this.paint();
		}
		this.options.onChange?.( this.values() );
	}

	 
	private paint(): void {
		const values = this.values();
		const n = values.length;
		this.count.textContent = n ? String( n ) : '';
		this.count.hidden = ! n;
		this.root.classList.toggle( 'has-value', n > 0 );
		this.trigger.setAttribute(
			'aria-label',
			n
				? sprintf(
						/* translators: 1: Filter name, 2: Number of selected options. */
						_n(
							'%1$s: %2$d selected',
							'%1$s: %2$d selected',
							n,
							'blubiq'
						),
						this.options.label,
						n
					)
				: this.options.label
		);
		this.total.textContent = n
			? sprintf(
					/* translators: %d: Number of selected options. */
					_n( '%d selected', '%d selected', n, 'blubiq' ),
					n
				)
			: __( 'Nothing selected: all files', 'blubiq' );
		this.reset.hidden = ! n;

		this.chips.textContent = '';
		const max = this.options.maxChips ?? 2;
		values.slice( 0, max ).forEach( ( item ) => {
			const chip = el( 'span', 'zz-ms__chip' );
			const label = el( 'span', 'zz-ms__chip-text' );
			label.textContent = item.label;
			label.title = item.label;
			const remove = el( 'button', 'zz-ms__chip-remove', {
				type: 'button',
				'data-remove': item.value,
				'aria-label': sprintf(
					/* translators: %s: Filter option. */
					__( 'Remove %s', 'blubiq' ),
					item.label
				),
			} );
			remove.innerHTML = icon( X, 12 );
			chip.append( label, remove );
			this.chips.append( chip );
		} );
		if ( n > max ) {
			const more = el( 'button', 'zz-ms__more', {
				type: 'button',
				'data-more': '',
				title: values
					.slice( max )
					.map( ( item ) => item.label )
					.join( ', ' ),
			} );
			more.textContent = `+${ n - max }`;
			more.setAttribute(
				'aria-label',
				sprintf(
					/* translators: %d: Number of other selected options. */
					_n(
						'Show %d more selected',
						'Show the other %d selected',
						n - max,
						'blubiq'
					),
					n - max
				)
			);
			this.chips.append( more );
		}
		if ( n ) {
			const clear = el( 'button', 'zz-ms__clear', {
				type: 'button',
				'data-clear': '',
			} );
			clear.textContent = __( 'Purge', 'blubiq' );
			this.chips.append( clear );
		}
		this.chips.hidden = ! n;
		if ( this.open ) {
			this.place();
		}
	}

	 
	private place(): void {
		if ( ! this.open ) {
			return;
		}
		const rect = this.trigger.getBoundingClientRect();
		const width = Math.max( rect.width, 300 );
		const height = this.panel.offsetHeight;
		const below = window.innerHeight - rect.bottom - GAP - MARGIN;
		const top =
			below < height && rect.top - GAP - MARGIN > below
				? Math.max( MARGIN, rect.top - GAP - height )
				: rect.bottom + GAP;
		const left = Math.min(
			Math.max( MARGIN, rect.left ),
			window.innerWidth - width - MARGIN
		);
		Object.assign( this.panel.style, {
			top: `${ Math.round( top ) }px`,
			left: `${ Math.round( Math.max( MARGIN, left ) ) }px`,
			width: `${ Math.round( width ) }px`,
		} );
	}
}
