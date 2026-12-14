


























import { legacyGlobal } from './legacy';

export interface SelectText {
	 
	search: string;
	 
	empty: string;
	 
	none: string;
	 
	clear: string;
	 
	expand: string;
	 
	collapse: string;
}

declare global {
	interface Window {
		blubiqSelect?: Partial< SelectText >;
	}
}

const DEFAULTS: SelectText = {
	search: 'Cerca…',
	empty: 'Nessun risultato',
	none: 'Scegli…',
	clear: 'Cancella la ricerca',
	expand: 'Espandi tutto',
	collapse: 'Comprimi tutto',
};

 
const SEARCH_FROM = 8;
const GAP = 6;
const MARGIN = 8;
const CLOSE_MS = 120;
 
const LIST_MIN = 96;

const POPOVER =
	typeof HTMLElement !== 'undefined' &&
	typeof HTMLElement.prototype.showPopover === 'function';

 
const SEARCH_ICON =
	'<svg class="zz-select__find-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
const CLEAR_ICON =
	'<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 6 6 18M6 6l12 12"/></svg>';

const CHEVRON =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>';
const CHECK =
	'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 6 9 17l-5-5"/></svg>';

let uid = 0;

 
export const fold = ( text: string ): string =>
	text.normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' ).toLowerCase();

 
export function matches( label: string, query: string ): boolean {
	const text = fold( label );
	return fold( query )
		.split( /\s+/ )
		.filter( Boolean )
		.every( ( word ) => text.includes( word ) );
}





export function nextEnabled(
	disabled: boolean[],
	from: number,
	step: number
): number {
	for (
		let i = from + step;
		i >= 0 && i < disabled.length;
		i += Math.sign( step ) || 1
	) {
		if ( ! disabled[ i ] ) {
			return i;
		}
	}
	return disabled[ from ] === false ? from : -1;
}














export function panelPlacement(
	field: { top: number; bottom: number },
	height: number,
	view: number
): { above: boolean; room: number } {
	const below = view - MARGIN - ( field.bottom + GAP );
	const above = field.top - GAP - MARGIN;
	if ( height <= below ) {
		return { above: false, room: below };
	}
	if ( height <= above ) {
		return { above: true, room: above };
	}
	return above > below
		? { above: true, room: Math.max( 0, above ) }
		: { above: false, room: Math.max( 0, below ) };
}

const reducedMotion = () =>
	typeof matchMedia === 'function' &&
	matchMedia( '(prefers-reduced-motion: reduce)' ).matches;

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

const labelOf = ( option: HTMLOptionElement ) =>
	option.label || option.textContent || '';

export class ZzSelect {
	readonly select: HTMLSelectElement;
	readonly root: HTMLElement;
	readonly trigger: HTMLButtonElement;
	readonly panel: HTMLElement;
	readonly list: HTMLElement;
	readonly search: HTMLInputElement;
	 
	readonly find: HTMLElement;
	private readonly clear: HTMLButtonElement;
	readonly text: SelectText;
	open = false;
	 
	active = -1;
	 
	shown: HTMLOptionElement[] = [];
	private readonly empty: HTMLElement;
	private readonly value: HTMLElement;
	private readonly id: string;
	private closing = 0;
	 
	private shownValue = '';
	private typed = '';
	private typedAt = 0;
	 
	private collapsed = new Set< HTMLOptGroupElement >();
	private readonly observer: MutationObserver;
	
	private readonly follow = ( event?: Event ) => {
		if (
			! ( event?.target instanceof Node ) ||
			! this.panel.contains( event.target )
		) {
			this.place();
		}
	};
	private readonly outside = ( event: Event ) => {
		if ( ! this.root.contains( event.target as Node ) ) {
			this.hide();
		}
	};

	




	constructor(
		select: HTMLSelectElement,
		text: Partial< SelectText > = {},
		id?: string
	) {
		this.select = select;
		this.text = {
			...DEFAULTS,
			...legacyGlobal< typeof window.blubiqSelect >(
				window,
				'blubiqSelect'
			),
			...text,
		};
		this.id = id ?? `${ select.id || 'zz-select' }-${ ++uid }`;
		this.root = el( 'div', 'zz-select' );
		select.before( this.root );

		this.trigger = el(
			'button',
			`zz-select__trigger ${ select.className }`.trim(),
			{
				type: 'button',
				id: `${ this.id }-trigger`,
				role: 'combobox',
				'aria-haspopup': 'listbox',
				'aria-expanded': 'false',
				'aria-controls': `${ this.id }-list`,
			}
		);
		this.value = el( 'span', 'zz-select__value', {
			id: `${ this.id }-value`,
		} );
		this.trigger.append( this.value );
		this.trigger.insertAdjacentHTML(
			'beforeend',
			CHEVRON.replace( '<svg', '<svg class="zz-select__chevron"' )
		);

		this.panel = el( 'div', 'zz-select__panel', {
			id: `${ this.id }-panel`,
		} );
		if ( POPOVER ) {
			this.panel.setAttribute( 'popover', 'manual' );
		} else {
			this.panel.hidden = true;
		}
		this.search = el( 'input', 'zz-search__input zz-select__search', {
			type: 'search',
			role: 'combobox',
			'aria-autocomplete': 'list',
			'aria-expanded': 'true',
			'aria-controls': `${ this.id }-list`,
			'aria-label': this.text.search,
			placeholder: this.text.search,
			autocomplete: 'off',
			spellcheck: 'false',
		} );
		
		this.find = el( 'div', 'zz-search zz-search--inline zz-select__find' );
		this.find.insertAdjacentHTML( 'afterbegin', SEARCH_ICON );
		this.clear = el( 'button', 'zz-search__clear', {
			type: 'button',
			'aria-label': this.text.clear,
		} );
		this.clear.insertAdjacentHTML( 'afterbegin', CLEAR_ICON );
		this.clear.hidden = true;
		this.find.append( this.search, this.clear );
		this.find.hidden = true;
		this.list = el( 'ul', 'zz-select__list', {
			id: `${ this.id }-list`,
			role: 'listbox',
		} );
		this.empty = el( 'p', 'zz-select__empty' );
		this.empty.textContent = this.text.empty;
		this.empty.hidden = true;
		this.panel.append( this.find, this.list, this.empty );
		this.root.append( select, this.trigger, this.panel );

		
		select.classList.add( 'zz-select__native' );
		select.tabIndex = -1;
		select.setAttribute( 'aria-hidden', 'true' );
		select.dataset.zzSelectReady = '1';
		this.label();

		this.trigger.addEventListener( 'click', () =>
			this.open ? this.hide() : this.show()
		);
		this.trigger.addEventListener( 'keydown', ( event ) =>
			this.onKey( event, false )
		);
		this.search.addEventListener( 'keydown', ( event ) =>
			this.onKey( event, true )
		);
		this.search.addEventListener( 'input', () => {
			this.clear.hidden = ! this.search.value;
			this.render();
		} );
		this.clear.addEventListener( 'click', () => {
			this.search.value = '';
			this.clear.hidden = true;
			this.render();
			this.search.focus();
		} );
		
		this.panel.addEventListener( 'mousedown', ( event ) => {
			if ( ! this.find.contains( event.target as Node ) ) {
				event.preventDefault();
			}
		} );
		this.list.addEventListener( 'click', ( event ) => {
			const toggle = ( event.target as Element ).closest< HTMLElement >(
				'[data-zz-group], [data-zz-groups]'
			);
			if ( toggle ) {
				this.toggleGroup( toggle );
				return;
			}
			const item = ( event.target as Element ).closest< HTMLElement >(
				'[role="option"]'
			);
			if ( item && item.getAttribute( 'aria-disabled' ) !== 'true' ) {
				this.choose( Number( item.dataset.index ) );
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
		this.root.addEventListener( 'focusout', () =>
			setTimeout( () => {
				if (
					! this.root.contains(
						this.root.ownerDocument.activeElement
					)
				) {
					this.hide();
				}
			} )
		);
		
		for ( const prop of [ 'value', 'selectedIndex' ] as const ) {
			const native = Object.getOwnPropertyDescriptor(
				HTMLSelectElement.prototype,
				prop
			) as PropertyDescriptor;
			Object.defineProperty( select, prop, {
				configurable: true,
				get: () => native.get?.call( select ),
				set: ( next ) => {
					native.set?.call( select, next );
					this.sync();
				},
			} );
		}
		
		select.addEventListener( 'focus', () => this.trigger.focus() );
		select.addEventListener( 'change', () => this.sync() );
		select.form?.addEventListener( 'reset', () =>
			setTimeout( () => this.sync() )
		);
		this.observer = new MutationObserver( () => {
			this.sync();
			if ( this.open ) {
				this.render();
			}
		} );
		this.observer.observe( select, {
			childList: true,
			subtree: true,
			characterData: true,
			attributes: true,
			attributeFilter: [
				'disabled',
				'label',
				'data-dot',
				'data-image',
				'data-badge',
				'data-badge-tone',
				'selected',
				'class',
			],
		} );
		this.sync();
	}

	 
	get searching(): boolean {
		const wanted = this.select.dataset.zzSearch;
		return (
			wanted === 'on' ||
			( wanted !== 'off' && this.select.options.length >= SEARCH_FROM )
		);
	}

	 
	get collapsible(): boolean {
		return (
			!! this.select.dataset.zzCollapse &&
			this.select.querySelector( 'optgroup' ) !== null
		);
	}

	




	private toggleGroup( toggle: HTMLElement ): void {
		const groups = Array.from( this.select.querySelectorAll( 'optgroup' ) );
		if ( toggle.dataset.zzGroups ) {
			this.collapsed = new Set(
				toggle.dataset.zzGroups === 'collapse' ? groups : []
			);
		} else {
			const group = groups[ Number( toggle.dataset.zzGroup ) ];
			if ( ! group ) {
				return;
			}
			if ( this.collapsed.has( group ) ) {
				this.collapsed.delete( group );
			} else {
				this.collapsed.add( group );
			}
		}
		this.render();
		this.place();
	}

	 
	private label(): void {
		const ids: string[] = [];
		for ( const label of Array.from( this.select.labels ?? [] ) ) {
			label.id ||= `${ this.id }-label-${ ids.length }`;
			ids.push( label.id );
			label.htmlFor = this.trigger.id;
		}
		const named =
			this.select.getAttribute( 'aria-labelledby' ) ??
			( ids.length ? ids.join( ' ' ) : null );
		if ( named ) {
			this.trigger.setAttribute(
				'aria-labelledby',
				`${ named } ${ this.value.id }`
			);
			this.list.setAttribute( 'aria-labelledby', named );
		} else if ( this.select.getAttribute( 'aria-label' ) ) {
			const name = this.select.getAttribute( 'aria-label' ) as string;
			this.trigger.setAttribute( 'aria-label', name );
			this.list.setAttribute( 'aria-label', name );
		}
		for ( const attr of [
			'aria-describedby',
			'aria-invalid',
			'aria-required',
		] ) {
			const value = this.select.getAttribute( attr );
			if ( value !== null ) {
				this.trigger.setAttribute( attr, value );
			}
		}
		if ( this.select.required ) {
			this.trigger.setAttribute( 'aria-required', 'true' );
		}
	}

	 
	sync(): void {
		
		const chosen = Array.from( this.select.options ).filter(
			( option ) =>
				option.selected &&
				( option.value !== '' || ! this.select.multiple )
		);
		const first = chosen[ 0 ];
		const label = first ? labelOf( first ) : this.text.none;
		
		
		const shown = JSON.stringify( [
			first?.dataset.dot ?? '',
			first?.dataset.image ?? '',
			first?.dataset.badge ?? '',
			label,
			chosen.length,
		] );
		if ( shown !== this.shownValue ) {
			this.shownValue = shown;
			this.value.textContent = '';
			this.value.append( ...this.marks( first ) );
			const text = el( 'span', 'zz-select__text' );
			text.textContent = label;
			this.value.append( text );
			
			if ( ! first?.dataset.badgeTone ) {
				this.badge( first, this.value );
			}
			if ( chosen.length > 1 ) {
				const count = el( 'span', 'zz-select__count' );
				count.textContent = String( chosen.length );
				this.value.append( count );
			}
		}
		this.root.classList.toggle(
			'is-placeholder',
			! first || first.value === ''
		);
		this.trigger.disabled = this.select.disabled;
		const invalid = this.select.getAttribute( 'aria-invalid' );
		if ( invalid === null ) {
			this.trigger.removeAttribute( 'aria-invalid' );
		} else {
			this.trigger.setAttribute( 'aria-invalid', invalid );
		}
	}

	 
	private marks( option?: HTMLOptionElement ): HTMLElement[] {
		const marks: HTMLElement[] = [];
		const { dot, image } = option?.dataset ?? {};
		if ( dot ) {
			const mark = el( 'span', 'zz-select__dot', {
				'aria-hidden': 'true',
			} );
			mark.style.setProperty( '--zz-select-dot', dot );
			marks.push( mark );
		}
		if ( image ) {
			marks.push(
				el( 'img', 'zz-select__image', {
					src: image,
					alt: '',
					'aria-hidden': 'true',
					width: '20',
					height: '20',
				} )
			);
		}
		return marks;
	}

	 
	private badge(
		option: HTMLOptionElement | undefined,
		into: HTMLElement
	): void {
		const text = option?.dataset.badge;
		if ( text ) {
			const tone = option?.dataset.badgeTone;
			const badge = el(
				'span',
				`zz-select__badge${ tone ? ` is-${ tone }` : '' }`
			);
			badge.textContent = text;
			into.append( badge );
		}
	}

	 
	render(): void {
		const query = this.searching ? this.search.value : '';
		const previous = this.shown[ this.active ];
		this.shown = [];
		this.list.textContent = '';
		this.list.toggleAttribute(
			'aria-multiselectable',
			this.select.multiple
		);
		let group: HTMLOptGroupElement | null = null;
		
		const folding = this.collapsible && ! query.trim();
		if ( folding ) {
			const all = this.list.appendChild(
				el( 'li', 'zz-select__groups', { role: 'presentation' } )
			);
			const open = this.collapsed.size === 0;
			const button = el( 'button', 'zz-select__groups-toggle', {
				type: 'button',
				tabindex: '-1',
				'data-zz-groups': open ? 'collapse' : 'expand',
			} );
			button.textContent = open ? this.text.collapse : this.text.expand;
			all.append( button );
		}
		for ( const option of Array.from( this.select.options ) ) {
			if ( option.hidden || ! matches( labelOf( option ), query ) ) {
				continue;
			}
			const parent =
				option.parentElement instanceof HTMLOptGroupElement
					? option.parentElement
					: null;
			if ( parent && parent !== group ) {
				const title = el( 'li', 'zz-select__group', {
					role: 'presentation',
				} );
				if ( folding ) {
					const shut = this.collapsed.has( parent );
					const button = el( 'button', 'zz-select__group-toggle', {
						type: 'button',
						tabindex: '-1',
						'aria-expanded': String( ! shut ),
						'data-zz-group': String(
							Array.from(
								this.select.querySelectorAll( 'optgroup' )
							).indexOf( parent )
						),
					} );
					button.insertAdjacentHTML(
						'afterbegin',
						CHEVRON.replace(
							'<svg',
							'<svg class="zz-select__group-chevron"'
						)
					);
					const name = el( 'span', 'zz-select__group-name' );
					name.textContent = parent.label;
					const count = el( 'span', 'zz-select__group-count' );
					count.textContent = String(
						parent.querySelectorAll( 'option:not([hidden])' ).length
					);
					button.append( name, count );
					title.append( button );
				} else {
					title.textContent = parent.label;
				}
				this.list.append( title );
			}
			group = parent;
			if ( folding && parent && this.collapsed.has( parent ) ) {
				continue;
			}
			const index = this.shown.length;
			const disabled = option.disabled || !! parent?.disabled;
			const item = el( 'li', 'zz-select__option', {
				id: `${ this.id }-option-${ index }`,
				role: 'option',
				'aria-selected': String( option.selected ),
				'data-index': String( index ),
			} );
			if ( disabled ) {
				item.setAttribute( 'aria-disabled', 'true' );
			}
			
			item.classList.toggle(
				'is-unavailable',
				option.classList.contains( 'is-unavailable' )
			);
			if ( option.selected ) {
				item.insertAdjacentHTML( 'beforeend', CHECK );
			}
			item.append( ...this.marks( option ) );
			const label = el( 'span', 'zz-select__text' );
			label.textContent = labelOf( option );
			item.append( label );
			this.badge( option, item );
			this.list.append( item );
			this.shown.push( option );
		}
		this.empty.hidden = this.shown.length > 0;
		const keep = previous ? this.shown.indexOf( previous ) : -1;
		const selected = this.shown.findIndex( ( option ) => option.selected );
		this.activate(
			keep >= 0
				? keep
				: nextEnabled(
						this.disabled(),
						selected >= 0 ? selected - 1 : -1,
						1
					),
			true
		);
	}

	private disabled(): boolean[] {
		return Array.from(
			this.list.querySelectorAll( '[role="option"]' ),
			( item ) => item.getAttribute( 'aria-disabled' ) === 'true'
		);
	}

	 
	activate( index: number, scroll = true ): void {
		this.active = index;
		const items =
			this.list.querySelectorAll< HTMLElement >( '[role="option"]' );
		items.forEach( ( item, i ) =>
			item.classList.toggle( 'is-active', i === index )
		);
		const owner = this.searching ? this.search : this.trigger;
		const current = items[ index ];
		if ( current && this.open ) {
			owner.setAttribute( 'aria-activedescendant', current.id );
			if ( scroll ) {
				current.scrollIntoView?.( { block: 'nearest' } );
			}
		} else {
			owner.removeAttribute( 'aria-activedescendant' );
		}
	}

	show(): void {
		if ( this.open || this.select.disabled ) {
			return;
		}
		clearTimeout( this.closing );
		this.open = true;
		
		this.search.value = '';
		this.clear.hidden = true;
		this.find.hidden = ! this.searching;
		this.panel.classList.remove( 'is-closing' );
		if ( this.collapsible ) {
			
			const groups = Array.from(
				this.select.querySelectorAll( 'optgroup' )
			);
			const chosen = this.select.selectedOptions?.[ 0 ]?.parentElement;
			const keep =
				groups.find( ( item ) => item === chosen ) ?? groups[ 0 ];
			this.collapsed = new Set(
				groups.filter( ( item ) => item !== keep )
			);
		}
		if ( POPOVER ) {
			if ( ! this.panel.matches( ':popover-open' ) ) {
				this.panel.showPopover();
			}
			window.addEventListener( 'scroll', this.follow, true );
			window.addEventListener( 'resize', this.follow );
		} else {
			this.panel.hidden = false;
		}
		this.render();
		this.root.classList.add( 'is-open' );
		this.trigger.setAttribute( 'aria-expanded', 'true' );
		document.addEventListener( 'pointerdown', this.outside, true );
		this.place();
		this.activate( this.active );
		if ( this.searching ) {
			this.search.focus( { preventScroll: true } );
		}
	}

	 
	hide( focusTrigger = false ): void {
		if ( ! this.open ) {
			return;
		}
		this.open = false;
		this.root.classList.remove( 'is-open' );
		this.trigger.setAttribute( 'aria-expanded', 'false' );
		this.trigger.removeAttribute( 'aria-activedescendant' );
		document.removeEventListener( 'pointerdown', this.outside, true );
		window.removeEventListener( 'scroll', this.follow, true );
		window.removeEventListener( 'resize', this.follow );
		if ( focusTrigger ) {
			this.trigger.focus( { preventScroll: true } );
		}
		const done = () => {
			this.panel.classList.remove( 'is-closing' );
			if ( POPOVER ) {
				if ( this.panel.matches( ':popover-open' ) ) {
					this.panel.hidePopover();
				}
			} else {
				this.panel.hidden = true;
			}
			this.root.classList.remove( 'is-above' );
		};
		if ( reducedMotion() ) {
			done();
			return;
		}
		this.panel.classList.add( 'is-closing' );
		this.closing = window.setTimeout( done, CLOSE_MS );
	}

	




	place(): void {
		const field = this.trigger.getBoundingClientRect();
		this.panel.style.minWidth = `${ field.width }px`;
		
		const scrolled = this.list.scrollTop;
		this.list.style.maxHeight = '';
		const height = this.panel.offsetHeight;
		const width = this.panel.offsetWidth;
		const { above, room } = panelPlacement(
			field,
			height,
			window.innerHeight
		);
		let shown = height;
		if ( height > room ) {
			
			this.list.style.maxHeight = `${ Math.max(
				LIST_MIN,
				this.list.offsetHeight - ( height - room )
			) }px`;
			shown = this.panel.offsetHeight;
		}
		this.list.scrollTop = scrolled;
		this.root.classList.toggle( 'is-above', above );
		if ( POPOVER ) {
			this.panel.style.left = `${ Math.max(
				MARGIN,
				Math.min( field.left, window.innerWidth - width - MARGIN )
			) }px`;
			this.panel.style.top = `${
				above ? field.top - shown - GAP : field.bottom + GAP
			}px`;
		}
	}

	 
	choose( index: number ): void {
		const option = this.shown[ index ];
		if ( ! option || option.disabled ) {
			return;
		}
		if ( this.select.multiple ) {
			option.selected = ! option.selected;
		} else {
			if ( option.selected ) {
				this.hide( true );
				return;
			}
			option.selected = true;
		}
		this.select.dispatchEvent( new Event( 'input', { bubbles: true } ) );
		this.select.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		if ( this.select.multiple ) {
			this.render();
			this.activate( index );
		} else {
			this.hide( true );
		}
	}

	 
	onKey( event: KeyboardEvent, inSearch: boolean ): void {
		const { key } = event;
		if ( ! this.open ) {
			if ( [ 'ArrowDown', 'ArrowUp', 'Enter', ' ' ].includes( key ) ) {
				event.preventDefault();
				this.show();
			} else if (
				key.length === 1 &&
				! event.ctrlKey &&
				! event.metaKey
			) {
				this.typeahead( key, true );
			}
			return;
		}
		const disabled = this.disabled();
		const moves: Record< string, () => number > = {
			ArrowDown: () => nextEnabled( disabled, this.active, 1 ),
			ArrowUp: () => nextEnabled( disabled, this.active, -1 ),
			Home: () => nextEnabled( disabled, -1, 1 ),
			End: () => nextEnabled( disabled, disabled.length, -1 ),
			PageDown: () =>
				nextEnabled(
					disabled,
					Math.min( this.active + 9, disabled.length - 1 ),
					1
				),
			PageUp: () =>
				nextEnabled( disabled, Math.max( this.active - 9, 0 ), -1 ),
		};
		if ( key === 'ArrowUp' && event.altKey ) {
			event.preventDefault();
			this.choose( this.active );
		} else if (
			moves[ key ] &&
			! ( inSearch && [ 'Home', 'End' ].includes( key ) )
		) {
			event.preventDefault();
			const next = moves[ key ]();
			if ( next >= 0 ) {
				this.activate( next );
			}
		} else if ( key === 'Enter' || ( key === ' ' && ! inSearch ) ) {
			event.preventDefault();
			this.choose( this.active );
		} else if ( key === 'Escape' ) {
			event.preventDefault();
			event.stopPropagation();
			this.hide( true );
		} else if ( key === 'Tab' ) {
			this.hide();
		} else if (
			! inSearch &&
			key.length === 1 &&
			! event.ctrlKey &&
			! event.metaKey
		) {
			this.typeahead( key, false );
		}
	}

	 
	private typeahead( key: string, closed: boolean ): void {
		const now = Date.now();
		this.typed = now - this.typedAt > 600 ? key : this.typed + key;
		this.typedAt = now;
		const options = closed ? Array.from( this.select.options ) : this.shown;
		const start = closed ? this.select.selectedIndex : this.active;
		const order = [
			...options.slice( start + 1 ),
			...options.slice( 0, start + 1 ),
		];
		const found = order.find(
			( option ) =>
				! option.disabled &&
				fold( labelOf( option ) ).startsWith( fold( this.typed ) )
		);
		if ( ! found ) {
			return;
		}
		if ( closed ) {
			if ( ! this.select.multiple && ! found.selected ) {
				found.selected = true;
				this.select.dispatchEvent(
					new Event( 'input', { bubbles: true } )
				);
				this.select.dispatchEvent(
					new Event( 'change', { bubbles: true } )
				);
			}
		} else {
			this.activate( this.shown.indexOf( found ) );
		}
	}

	 
	destroy(): void {
		this.hide();
		this.observer.disconnect();
		delete ( this.select as Partial< HTMLSelectElement > ).value;
		delete ( this.select as Partial< HTMLSelectElement > ).selectedIndex;
		this.root.before( this.select );
		this.select.classList.remove( 'zz-select__native' );
		this.select.removeAttribute( 'aria-hidden' );
		this.select.removeAttribute( 'tabindex' );
		delete this.select.dataset.zzSelectReady;
		this.root.remove();
	}
}

 
export function initSelects(
	root: ParentNode = document,
	selector = 'select[data-zz-select]'
): ZzSelect[] {
	return Array.from(
		root.querySelectorAll< HTMLSelectElement >(
			`${ selector }:not([data-zz-select-ready])`
		),
		( select ) => new ZzSelect( select )
	);
}
