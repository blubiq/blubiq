





















import { legacyGlobal } from './legacy';
import {
	fromIso,
	isRealDate,
	pad2,
	resolveDateLimit,
	siteNow,
	toIso,
} from './dates';

export type Order = 'dmy' | 'mdy' | 'ymd';

 
export interface PickerText {
	locale: string;
	 
	weekStart: number;
	openDate: string;
	openTime: string;
	dialogDate: string;
	dialogTime: string;
	previous: string;
	next: string;
	chooseMonth: string;
	chooseYear: string;
	hours: string;
	minutes: string;
	today: string;
	unavailable: string;
	 
	invalidDate: string;
	 
	dateRange: string;
	dateFrom: string;
	dateUntil: string;
	 
	timeRange: string;
	 
	timeZone?: string;
}

declare global {
	interface Window {
		blubiqPicker?: Partial< PickerText >;
	}
}






const DEFAULTS: Partial< PickerText > = {
	
	locale: document.documentElement.lang || 'it-IT',
	weekStart: 1,
};

 
export const fill = ( template: string, ...values: string[] ): string =>
	template.replace( /%(\d)\$s/g, ( _, n ) => values[ n - 1 ] ?? '' );






const POPOVER =
	typeof HTMLElement !== 'undefined' &&
	'showPopover' in HTMLElement.prototype;

 
const GAP = 4;
const MARGIN = 8;

 

export const digitsOf = ( text: string ): string => text.replace( /\D/g, '' );

 
export function formatDateDigits( digits: string, order: Order ): string {
	const d = digits.slice( 0, 8 );
	const [ a, b ] = order === 'ymd' ? [ 4, 6 ] : [ 2, 4 ];
	const sep = order === 'ymd' ? '-' : '/';
	if ( d.length <= a ) {
		return d;
	}
	if ( d.length <= b ) {
		return d.slice( 0, a ) + sep + d.slice( a );
	}
	return d.slice( 0, a ) + sep + d.slice( a, b ) + sep + d.slice( b );
}

 
export function isoFromDigits( digits: string, order: Order ): string | null {
	if ( digits.length !== 8 ) {
		return null;
	}
	const parts =
		order === 'ymd'
			? [ digits.slice( 0, 4 ), digits.slice( 4, 6 ), digits.slice( 6 ) ]
			: [ digits.slice( 0, 2 ), digits.slice( 2, 4 ), digits.slice( 4 ) ];
	const by: Record< string, number > = {};
	order
		.split( '' )
		.forEach( ( key, i ) => ( by[ key ] = Number( parts[ i ] ) ) );
	return isRealDate( by.y, by.m, by.d )
		? `${ by.y }-${ pad2( by.m ) }-${ pad2( by.d ) }`
		: null;
}

 
export function textFromIso( iso: string, order: Order ): string {
	const [ y, m, d ] = iso.split( '-' );
	const by: Record< string, string > = { y, m, d };
	return order
		.split( '' )
		.map( ( key ) => by[ key ] )
		.join( order === 'ymd' ? '-' : '/' );
}

 
export const digitsBefore = ( text: string, position: number ): number =>
	digitsOf( text.slice( 0, position ) ).length;

 
export function positionAfterDigits( text: string, count: number ): number {
	let seen = 0;
	for ( let i = 0; i < text.length && count > 0; i++ ) {
		if ( /\d/.test( text[ i ] ) && ++seen === count ) {
			return i + 1;
		}
	}
	return count > 0 ? text.length : 0;
}





export function timeDigits( raw: string ): string {
	let d = digitsOf( raw );
	if (
		d &&
		( d[ 0 ] > '2' || ( d[ 0 ] === '2' && d.length > 1 && d[ 1 ] > '3' ) )
	) {
		d = '0' + d;
	}
	return d.slice( 0, 4 );
}

 
export function parseTime( digits: string ): {
	hour: number | null;
	minute: number | null;
} {
	if ( ! digits ) {
		return { hour: null, minute: null };
	}
	const hour = Math.min( Number( digits.slice( 0, 2 ) ), 23 );
	let minute: number | null = null;
	if ( digits.length === 3 ) {
		minute = Math.min( Number( digits[ 2 ] ) * 10, 59 );
	} else if ( digits.length === 4 ) {
		minute = Math.min( Number( digits.slice( 2 ) ), 59 );
	}
	return { hour, minute };
}

export const formatTimeDigits = ( d: string ): string =>
	d.length <= 2 ? d : `${ d.slice( 0, 2 ) }:${ d.slice( 2 ) }`;

const minutesOf = ( time: string ): number => {
	const [ h, m ] = time.split( ':' ).map( Number );
	return h * 60 + m;
};

 

 
export function monthDays(
	year: number,
	month: number,
	weekStart: number
): string[] {
	const first = new Date( year, month, 1, 12 );
	const offset = ( first.getDay() - weekStart + 7 ) % 7;
	return Array.from( { length: 42 }, ( _, i ) =>
		toIso( new Date( year, month, 1 - offset + i, 12 ) )
	);
}

 
export function shiftIso( iso: string, days: number, months = 0 ): string {
	const date = fromIso( iso );
	if ( months ) {
		const target = new Date(
			date.getFullYear(),
			date.getMonth() + months,
			1,
			12
		);
		const last = new Date(
			target.getFullYear(),
			target.getMonth() + 1,
			0,
			12
		).getDate();
		target.setDate( Math.min( date.getDate(), last ) );
		return toIso( target );
	}
	date.setDate( date.getDate() + days );
	return toIso( date );
}

 

const ICONS = {
	calendar:
		'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
	clock: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
	prev: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg>',
	next: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg>',
};

let uid = 0;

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





export function safeLocale( locale: string ): string {
	for ( const candidate of [
		locale,
		locale.split( '-' ).slice( 0, 2 ).join( '-' ),
	] ) {
		try {
			new Intl.DateTimeFormat( candidate );
			return candidate;
		} catch {}
	}
	return 'it-IT';
}

const capitalize = ( text: string, locale: string ): string =>
	text.charAt( 0 ).toLocaleUpperCase( locale ) + text.slice( 1 );

const reducedMotion = (): boolean =>
	window.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches ?? false;







abstract class Picker {
	readonly input: HTMLInputElement;
	readonly wrapper: HTMLElement;
	readonly panel: HTMLElement;
	readonly text: PickerText;
	readonly toggle: HTMLButtonElement;
	 
	committed: string;
	open = false;
	 
	readonly error: HTMLElement | null;
	 
	private returning = false;
	 
	private readonly follow = () => this.place();

	constructor(
		input: HTMLInputElement,
		text: PickerText,
		kind: 'date' | 'time'
	) {
		this.input = input;
		this.text = { ...text, locale: safeLocale( text.locale ) };
		this.wrapper =
			input.closest< HTMLElement >( '.zz-picker' ) ??
			input.parentElement!;
		this.committed = input.value;
		const id = `${ input.id || 'zz-picker' }-panel-${ ++uid }`;
		this.panel = el(
			'div',
			`zz-picker__panel zz-picker__panel--${ kind }`,
			{
				id,
				role: 'dialog',
				'aria-modal': 'false',
				'aria-label':
					kind === 'date' ? text.dialogDate : text.dialogTime,
			}
		);
		if ( POPOVER ) {
			this.panel.setAttribute( 'popover', 'manual' );
		} else {
			this.panel.hidden = true;
		}
		this.error =
			input
				.closest( '.zz-form__field' )
				?.querySelector< HTMLElement >( '.zz-form__error' ) ?? null;
		this.toggle = el( 'button', 'zz-picker__toggle', {
			type: 'button',
			
			tabindex: '-1',
			'aria-label': kind === 'date' ? text.openDate : text.openTime,
		} );
		this.toggle.innerHTML = kind === 'date' ? ICONS.calendar : ICONS.clock;
		this.wrapper.append( this.toggle, this.panel );

		input.setAttribute( 'role', 'combobox' );
		input.setAttribute( 'aria-haspopup', 'dialog' );
		input.setAttribute( 'aria-expanded', 'false' );
		input.setAttribute( 'aria-controls', id );
		input.setAttribute( 'aria-autocomplete', 'none' );
		input.dataset.zzPickerReady = '1';

		input.addEventListener(
			'focus',
			() => ! this.returning && this.show()
		);
		input.addEventListener( 'click', () => this.show() );
		input.addEventListener( 'input', ( event ) =>
			this.onInput( event as InputEvent )
		);
		input.addEventListener( 'blur', () => this.onBlur() );
		input.addEventListener( 'keydown', ( event ) =>
			this.onInputKey( event )
		);
		this.toggle.addEventListener( 'mousedown', ( event ) =>
			event.preventDefault()
		);
		this.toggle.addEventListener( 'click', () => {
			if ( this.open ) {
				this.hide();
			} else {
				this.input.focus();
				this.show();
			}
		} );
		
		this.panel.addEventListener( 'mousedown', ( event ) =>
			event.preventDefault()
		);
		this.panel.addEventListener( 'keydown', ( event ) =>
			this.onPanelKey( event )
		);
		
		
		
		this.wrapper.addEventListener( 'focusout', () =>
			setTimeout( () => {
				if (
					! this.wrapper.contains(
						this.wrapper.ownerDocument.activeElement
					)
				) {
					this.hide();
				}
			} )
		);
	}

	show(): void {
		if ( this.open || this.input.disabled || this.input.readOnly ) {
			return;
		}
		this.open = true;
		this.opening();
		this.render();
		if ( POPOVER ) {
			this.panel.showPopover();
			
			window.addEventListener( 'scroll', this.follow, true );
			window.addEventListener( 'resize', this.follow );
		} else {
			this.panel.hidden = false;
		}
		this.input.setAttribute( 'aria-expanded', 'true' );
		this.wrapper.classList.add( 'is-open' );
		this.place();
		this.afterShow();
	}

	hide( focusInput = false ): void {
		if ( ! this.open ) {
			return;
		}
		this.open = false;
		if ( POPOVER ) {
			this.panel.hidePopover();
			window.removeEventListener( 'scroll', this.follow, true );
			window.removeEventListener( 'resize', this.follow );
		} else {
			this.panel.hidden = true;
		}
		this.input.setAttribute( 'aria-expanded', 'false' );
		this.wrapper.classList.remove( 'is-open', 'is-above' );
		if ( focusInput ) {
			this.returning = true;
			this.input.focus( { preventScroll: true } );
			this.returning = false;
		}
	}

	 
	opening(): void {}

	 
	place(): void {
		const field = this.wrapper.getBoundingClientRect();
		const panel = this.panel.getBoundingClientRect();
		const below = field.bottom + GAP;
		const above =
			below + panel.height > window.innerHeight - MARGIN &&
			field.top - panel.height - GAP > MARGIN;
		this.wrapper.classList.toggle( 'is-above', above );
		if ( POPOVER ) {
			
			this.panel.style.left = `${ Math.max(
				MARGIN,
				Math.min( field.left, window.innerWidth - panel.width - MARGIN )
			) }px`;
			this.panel.style.top = `${
				above ? field.top - panel.height - GAP : below
			}px`;
		}
	}

	



	notice( message: string ): void {
		if ( this.error ) {
			this.error.textContent = message;
			this.error.hidden = ! message;
		}
		if ( message ) {
			this.input.setAttribute( 'aria-invalid', 'true' );
		} else {
			this.input.removeAttribute( 'aria-invalid' );
		}
	}

	 
	commit( value: string ): void {
		this.notice( '' );
		this.input.value = value;
		this.committed = value;
		this.input.dispatchEvent( new Event( 'input', { bubbles: true } ) );
		this.input.dispatchEvent( new Event( 'change', { bubbles: true } ) );
	}

	



	onPanelKey( event: KeyboardEvent ): void {
		if ( event.key === 'Escape' ) {
			event.preventDefault();
			this.hide( true );
		}
	}

	onInputKey( event: KeyboardEvent ): void {
		if ( event.key === 'Enter' && this.open ) {
			event.preventDefault();
			this.hide();
			this.onBlur();
		} else if ( event.key === 'Escape' && this.open ) {
			event.preventDefault();
			this.hide();
		} else if ( event.key === 'Tab' && ! event.shiftKey && this.open ) {
			
			this.hide();
		} else if ( event.key === 'ArrowDown' ) {
			event.preventDefault();
			this.show();
			this.focusPanel();
		}
	}

	abstract render(): void;
	abstract afterShow(): void;
	abstract focusPanel(): void;
	abstract onInput( event: InputEvent ): void;
	abstract onBlur(): void;
}

 

type View = 'days' | 'months' | 'years';

export class DatePicker extends Picker {
	readonly order: Order;
	view: View = 'days';
	 
	month = '';
	 
	active = '';
	private caption!: HTMLButtonElement;
	private body!: HTMLElement;
	private prev!: HTMLButtonElement;
	private next!: HTMLButtonElement;

	constructor( input: HTMLInputElement, text: PickerText ) {
		super( input, text, 'date' );
		this.order = (
			[ 'dmy', 'mdy', 'ymd' ].includes( input.dataset.zzOrder ?? '' )
				? input.dataset.zzOrder
				: 'dmy'
		) as Order;
		this.build();
	}

	 
	get now(): Date {
		return siteNow( this.text.timeZone );
	}

	get min(): string | null {
		return resolveDateLimit( this.input.dataset.zzMin, this.now );
	}

	get max(): string | null {
		return resolveDateLimit( this.input.dataset.zzMax, this.now );
	}

	 
	problem( iso: string | null ): string {
		const { min, max, text } = this;
		if ( ! iso ) {
			return text.invalidDate;
		}
		const limits = [ min, max ]
			.filter( ( date ): date is string => !! date )
			.map( ( date ) => textFromIso( date, this.order ) );
		return fill(
			// eslint-disable-next-line no-nested-ternary -- tre casi brevi.
			min && max ? text.dateRange : min ? text.dateFrom : text.dateUntil,
			...limits
		);
	}

	 
	get value(): string | null {
		return isoFromDigits( digitsOf( this.input.value ), this.order );
	}

	outside( iso: string ): boolean {
		const { min, max } = this;
		return ( !! min && iso < min ) || ( !! max && iso > max );
	}

	private build(): void {
		const head = el( 'div', 'zz-picker__head' );
		this.prev = el( 'button', 'zz-picker__nav', {
			type: 'button',
			'aria-label': this.text.previous,
		} );
		this.prev.innerHTML = ICONS.prev;
		this.next = el( 'button', 'zz-picker__nav', {
			type: 'button',
			'aria-label': this.text.next,
		} );
		this.next.innerHTML = ICONS.next;
		this.caption = el( 'button', 'zz-picker__caption', {
			type: 'button',
			id: `${ this.panel.id }-caption`,
			'aria-live': 'polite',
		} );
		head.append( this.prev, this.caption, this.next );
		this.body = el( 'div', 'zz-picker__body' );
		this.panel.append( head, this.body );

		this.prev.addEventListener( 'click', () => this.page( -1 ) );
		this.next.addEventListener( 'click', () => this.page( 1 ) );
		this.caption.addEventListener( 'click', () => {
			this.view = this.view === 'days' ? 'months' : 'years';
			this.render();
			this.focusPanel();
		} );
		this.body.addEventListener( 'click', ( event ) =>
			this.onBodyClick( event )
		);
		this.body.addEventListener( 'keydown', ( event ) =>
			this.onGridKey( event )
		);
	}

	 
	private page( direction: number ): void {
		const months = this.view === 'months' ? 12 * direction : direction;
		this.month = shiftIso( this.month, 0, months );
		this.active = shiftIso( this.active, 0, months );
		this.render();
	}

	opening(): void {
		this.reset();
	}

	render(): void {
		const { locale } = this.text;
		const month = fromIso( this.month );
		this.prev.hidden = this.next.hidden = this.view === 'years';
		if ( this.view === 'days' ) {
			this.caption.textContent = capitalize(
				new Intl.DateTimeFormat( locale, {
					month: 'long',
					year: 'numeric',
				} ).format( month ),
				locale
			);
			this.caption.setAttribute(
				'aria-label',
				`${ this.caption.textContent }, ${ this.text.chooseMonth }`
			);
			this.renderDays( month );
		} else if ( this.view === 'months' ) {
			this.caption.textContent = String( month.getFullYear() );
			this.caption.setAttribute(
				'aria-label',
				`${ month.getFullYear() }, ${ this.text.chooseYear }`
			);
			this.renderMonths( month );
		} else {
			this.caption.textContent = this.text.chooseYear;
			this.caption.removeAttribute( 'aria-label' );
			this.renderYears( month );
		}
	}

	 
	private reset(): void {
		const today = toIso( this.now );
		let start = this.value ?? today;
		if ( ! this.value && this.min && today < this.min ) {
			start = this.min;
		} else if ( ! this.value && this.max && today > this.max ) {
			start = this.max;
		}
		this.active = start;
		this.month = start.slice( 0, 8 ) + '01';
		this.view = 'days';
	}

	private renderDays( month: Date ): void {
		const { locale, weekStart } = this.text;
		const today = toIso( this.now );
		const selected = this.value;
		const table = el( 'table', 'zz-picker__grid', {
			role: 'grid',
			'aria-labelledby': this.caption.id,
		} );
		const head = el( 'tr', '' );
		const short = new Intl.DateTimeFormat( locale, { weekday: 'short' } );
		const long = new Intl.DateTimeFormat( locale, { weekday: 'long' } );
		for ( let i = 0; i < 7; i++ ) {
			
			const day = new Date( 2024, 0, 7 + ( ( weekStart + i ) % 7 ), 12 );
			const th = el( 'th', '', {
				scope: 'col',
				abbr: long.format( day ),
			} );
			th.textContent = short.format( day ).replace( /\.$/, '' );
			head.append( th );
		}
		table.createTHead().append( head );
		const body = table.createTBody();
		const label = new Intl.DateTimeFormat( locale, {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
			year: 'numeric',
		} );
		const days = monthDays(
			month.getFullYear(),
			month.getMonth(),
			weekStart
		);
		if ( this.active.slice( 0, 7 ) !== this.month.slice( 0, 7 ) ) {
			this.active = this.month;
		}
		let row = el( 'tr', '' );
		days.forEach( ( iso, i ) => {
			const date = fromIso( iso );
			const off = this.outside( iso );
			const cell = el( 'td', 'zz-picker__day', {
				'data-date': iso,
				tabindex: iso === this.active ? '0' : '-1',
				'aria-selected': String( iso === selected ),
				'aria-label':
					label.format( date ) +
					( off ? `, ${ this.text.unavailable }` : '' ),
			} );
			cell.textContent = String( date.getDate() );
			if ( iso.slice( 0, 7 ) !== this.month.slice( 0, 7 ) ) {
				cell.classList.add( 'is-outside' );
			}
			if ( off ) {
				cell.setAttribute( 'aria-disabled', 'true' );
			}
			if ( iso === today ) {
				cell.setAttribute( 'aria-current', 'date' );
			}
			row.append( cell );
			if ( i % 7 === 6 ) {
				body.append( row );
				row = el( 'tr', '' );
			}
		} );
		this.body.replaceChildren( table );
	}

	private renderMonths( month: Date ): void {
		const { locale } = this.text;
		const year = month.getFullYear();
		const format = new Intl.DateTimeFormat( locale, { month: 'short' } );
		const grid = el(
			'div',
			'zz-picker__choices zz-picker__choices--months'
		);
		const current = this.value?.slice( 0, 7 );
		for ( let m = 0; m < 12; m++ ) {
			const first = `${ year }-${ pad2( m + 1 ) }-01`;
			const last = toIso( new Date( year, m + 1, 0, 12 ) );
			const button = el( 'button', 'zz-picker__choice', {
				type: 'button',
				'data-month': first,
				tabindex:
					first.slice( 0, 7 ) === this.month.slice( 0, 7 )
						? '0'
						: '-1',
				'aria-pressed': String( current === first.slice( 0, 7 ) ),
			} );
			button.textContent = capitalize(
				format.format( fromIso( first ) ).replace( /\.$/, '' ),
				locale
			);
			
			button.disabled =
				( !! this.max && first > this.max ) ||
				( !! this.min && last < this.min );
			grid.append( button );
		}
		
		const focused =
			grid.querySelector< HTMLButtonElement >( '[tabindex="0"]' );
		const enabled = grid.querySelector< HTMLButtonElement >(
			'button:not(:disabled)'
		);
		if ( focused?.disabled && enabled ) {
			focused.setAttribute( 'tabindex', '-1' );
			enabled.setAttribute( 'tabindex', '0' );
		}
		this.body.replaceChildren( grid );
	}

	private renderYears( month: Date ): void {
		const now = this.now.getFullYear();
		const from = this.min ? +this.min.slice( 0, 4 ) : Math.min( 1900, now );
		const to = this.max ? +this.max.slice( 0, 4 ) : now + 50;
		const grid = el(
			'div',
			'zz-picker__choices zz-picker__choices--years'
		);
		const shown = month.getFullYear();
		for ( let y = from; y <= to; y++ ) {
			const button = el( 'button', 'zz-picker__choice', {
				type: 'button',
				'data-year': String( y ),
				tabindex: y === shown ? '0' : '-1',
				'aria-pressed': String(
					this.value?.slice( 0, 4 ) === String( y )
				),
			} );
			button.textContent = String( y );
			grid.append( button );
		}
		this.body.replaceChildren( grid );
	}

	afterShow(): void {
		const years = this.body.querySelector< HTMLElement >(
			'[data-year][tabindex="0"]'
		);
		years?.scrollIntoView?.( { block: 'center' } );
	}

	focusPanel(): void {
		(
			this.body.querySelector< HTMLElement >(
				'[tabindex="0"]:not(:disabled)'
			) ??
			this.body.querySelector< HTMLElement >(
				'button:not(:disabled), [tabindex="0"]'
			)
		)?.focus();
	}

	private onBodyClick( event: MouseEvent ): void {
		const target = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-date], [data-month], [data-year]'
		);
		if (
			! target ||
			target.getAttribute( 'aria-disabled' ) === 'true' ||
			( target as HTMLButtonElement ).disabled
		) {
			return;
		}
		this.choose( target );
	}

	private choose( target: HTMLElement ): void {
		const { date, month, year } = target.dataset;
		if ( date ) {
			this.commit( textFromIso( date, this.order ) );
			this.month = date.slice( 0, 8 ) + '01';
			this.hide( true );
		} else if ( month ) {
			this.month = month;
			this.active = month;
			this.view = 'days';
			this.render();
			this.focusPanel();
		} else if ( year ) {
			this.month = `${ year }-${ this.month.slice( 5, 7 ) }-01`;
			this.active = this.month;
			this.view = 'months';
			this.render();
			this.focusPanel();
		}
	}

	 
	private onGridKey( event: KeyboardEvent ): void {
		const target = event.target as HTMLElement;
		if ( event.key === 'Enter' || event.key === ' ' ) {
			event.preventDefault();
			if ( target.getAttribute( 'aria-disabled' ) !== 'true' ) {
				this.choose( target );
			}
			return;
		}
		if ( this.view !== 'days' ) {
			const columns = this.view === 'months' ? 3 : 4;
			const moves: Record< string, number > = {
				ArrowLeft: -1,
				ArrowRight: 1,
				ArrowUp: -columns,
				ArrowDown: columns,
			};
			if ( ! ( event.key in moves ) ) {
				return;
			}
			event.preventDefault();
			const items = Array.from(
				this.body.querySelectorAll< HTMLButtonElement >( 'button' )
			);
			const index = items.indexOf( target as HTMLButtonElement );
			
			let to = index + moves[ event.key ];
			while ( items[ to ]?.disabled ) {
				to += moves[ event.key ];
			}
			const next = items[ to ] ?? items[ index ];
			items.forEach( ( item ) =>
				item.setAttribute( 'tabindex', item === next ? '0' : '-1' )
			);
			next.focus();
			return;
		}
		const week =
			( fromIso( this.active ).getDay() - this.text.weekStart + 7 ) % 7;
		const moves: Record< string, () => string > = {
			ArrowLeft: () => shiftIso( this.active, -1 ),
			ArrowRight: () => shiftIso( this.active, 1 ),
			ArrowUp: () => shiftIso( this.active, -7 ),
			ArrowDown: () => shiftIso( this.active, 7 ),
			Home: () => shiftIso( this.active, -week ),
			End: () => shiftIso( this.active, 6 - week ),
			PageUp: () => shiftIso( this.active, 0, event.shiftKey ? -12 : -1 ),
			PageDown: () => shiftIso( this.active, 0, event.shiftKey ? 12 : 1 ),
		};
		if ( ! moves[ event.key ] ) {
			return;
		}
		event.preventDefault();
		this.active = moves[ event.key ]();
		this.month = this.active.slice( 0, 8 ) + '01';
		this.render();
		this.focusPanel();
	}

	




	onInput( event: InputEvent ): void {
		const before = this.input.dataset.zzText ?? '';
		let raw = this.input.value;
		let caret = this.input.selectionStart ?? raw.length;
		const type = event.inputType ?? '';
		if (
			type.startsWith( 'delete' ) &&
			digitsOf( raw ).length === digitsOf( before ).length &&
			raw.length < before.length
		) {
			if ( type === 'deleteContentForward' ) {
				const at = raw.slice( caret ).search( /\d/ );
				if ( at >= 0 ) {
					raw =
						raw.slice( 0, caret + at ) +
						raw.slice( caret + at + 1 );
				}
			} else {
				const at = raw.slice( 0, caret ).search( /\d[^\d]*$/ );
				if ( at >= 0 ) {
					raw = raw.slice( 0, at ) + raw.slice( at + 1 );
					caret = at;
				}
			}
		}
		const formatted = formatDateDigits( digitsOf( raw ), this.order );
		this.input.value = formatted;
		this.input.dataset.zzText = formatted;
		if ( this.input.ownerDocument.activeElement === this.input ) {
			const position = positionAfterDigits(
				formatted,
				digitsBefore( raw, caret )
			);
			this.input.setSelectionRange( position, position );
		}
		const iso = this.value;
		if ( iso ) {
			this.month = iso.slice( 0, 8 ) + '01';
			this.active = iso;
			if ( ! this.open ) {
				this.show();
			} else {
				this.view = 'days';
				this.render();
			}
		}
	}

	 
	onBlur(): void {
		const digits = digitsOf( this.input.value );
		const iso = this.value;
		this.notice( '' );
		if ( ! digits ) {
			this.input.value = this.committed = '';
		} else if ( iso && ! this.outside( iso ) ) {
			this.input.value = this.committed = textFromIso( iso, this.order );
		} else if ( this.input.value !== this.committed ) {
			
			this.notice( this.problem( iso ) );
			this.input.value = this.committed;
		}
		this.input.dataset.zzText = this.input.value;
	}
}

 

export class TimePicker extends Picker {
	readonly step: number;
	private hours!: HTMLElement;
	private minutes!: HTMLElement;

	constructor( input: HTMLInputElement, text: PickerText ) {
		super( input, text, 'time' );
		const step = Number( input.dataset.zzStep ?? 1 );
		this.step = [ 1, 5, 10, 15, 30, 60 ].includes( step ) ? step : 1;
		this.build();
	}

	get min(): number {
		const value = this.input.dataset.zzMin ?? '';
		return /^\d{2}:\d{2}$/.test( value ) ? minutesOf( value ) : 0;
	}

	get max(): number {
		const value = this.input.dataset.zzMax ?? '';
		return /^\d{2}:\d{2}$/.test( value )
			? minutesOf( value )
			: 23 * 60 + 59;
	}

	 
	allowed( total: number ): boolean {
		return (
			total >= this.min &&
			total <= this.max &&
			( total - this.min ) % this.step === 0
		);
	}

	private build(): void {
		const head = el( 'div', 'zz-picker__time-head', {
			'aria-hidden': 'true',
		} );
		head.append(
			Object.assign( el( 'span', '' ), { textContent: this.text.hours } )
		);
		head.append(
			Object.assign( el( 'span', '' ), {
				textContent: this.text.minutes,
			} )
		);
		const columns = el( 'div', 'zz-picker__columns' );
		this.hours = this.column( this.text.hours, 'h' );
		this.minutes = this.column( this.text.minutes, 'm' );
		columns.append(
			el( 'div', 'zz-picker__band', { 'aria-hidden': 'true' } ),
			this.hours,
			this.minutes
		);
		this.panel.append( head, columns );
	}

	private column( label: string, kind: 'h' | 'm' ): HTMLElement {
		const column = el( 'div', 'zz-picker__column', {
			role: 'listbox',
			tabindex: '0',
			'aria-label': label,
			'data-kind': kind,
		} );
		column.addEventListener( 'click', ( event ) => {
			const option = (
				event.target as HTMLElement
			 ).closest< HTMLElement >( '[role="option"]' );
			if ( option && option.getAttribute( 'aria-disabled' ) !== 'true' ) {
				this.pick( kind, Number( option.dataset.value ), true );
			}
		} );
		column.addEventListener( 'keydown', ( event ) =>
			this.onColumnKey( event, kind )
		);
		return column;
	}

	 
	get parts(): { hour: number | null; minute: number | null } {
		return parseTime( timeDigits( this.input.value ) );
	}

	render(): void {
		const { hour, minute } = this.parts;
		const options = (
			column: HTMLElement,
			values: number[],
			selected: number | null,
			enabled: ( v: number ) => boolean
		) => {
			const spacer = () =>
				el( 'div', 'zz-picker__spacer', { role: 'none' } );
			const items = values.map( ( value ) => {
				const option = el( 'div', 'zz-picker__option', {
					role: 'option',
					id: `${ column.closest( '.zz-picker__panel' )?.id }-${ column.dataset.kind }${ value }`,
					'data-value': String( value ),
					'aria-selected': String( value === selected ),
				} );
				option.textContent = pad2( value );
				if ( ! enabled( value ) ) {
					option.setAttribute( 'aria-disabled', 'true' );
				}
				return option;
			} );
			column.replaceChildren( spacer(), ...items, spacer() );
			const active = items.find(
				( item ) => item.getAttribute( 'aria-selected' ) === 'true'
			);
			if ( active ) {
				column.setAttribute( 'aria-activedescendant', active.id );
			} else {
				column.removeAttribute( 'aria-activedescendant' );
			}
		};
		const hours = Array.from( { length: 24 }, ( _, h ) => h );
		options(
			this.hours,
			hours,
			hour,
			( h ) => this.minutesFor( h ).length > 0
		);
		options(
			this.minutes,
			this.minutesFor( hour ?? 0, true ),
			minute,
			( m ) => hour === null || this.allowed( hour * 60 + m )
		);
	}

	 
	private minutesFor( hour: number, all = false ): number[] {
		const offset = this.min % this.step;
		const list = Array.from(
			{ length: Math.ceil( ( 60 - offset ) / this.step ) },
			( _, i ) => offset + i * this.step
		);
		return all
			? list
			: list.filter( ( m ) => this.allowed( hour * 60 + m ) );
	}

	afterShow(): void {
		this.center( false );
	}

	 
	private center( smooth: boolean ): void {
		for ( const column of [ this.hours, this.minutes ] ) {
			
			const option =
				column.querySelector< HTMLElement >(
					'[aria-selected="true"]'
				) ??
				column.querySelector< HTMLElement >(
					'[role="option"]:not([aria-disabled="true"])'
				);
			if ( ! option ) {
				continue;
			}
			const top = Math.max(
				0,
				option.offsetTop -
					( column.clientHeight - option.offsetHeight ) / 2
			);
			if ( typeof column.scrollTo === 'function' ) {
				column.scrollTo( {
					top,
					behavior: smooth && ! reducedMotion() ? 'smooth' : 'auto',
				} );
			} else {
				column.scrollTop = top;
			}
		}
	}

	focusPanel(): void {
		this.hours.focus();
	}

	private pick( kind: 'h' | 'm', value: number, fromClick: boolean ): void {
		const { hour, minute } = this.parts;
		let h = kind === 'h' ? value : ( hour ?? Math.floor( this.min / 60 ) );
		let m = kind === 'm' ? value : ( minute ?? 0 );
		if ( ! this.allowed( h * 60 + m ) ) {
			
			m = this.minutesFor( h )[ 0 ] ?? m;
			h = Math.min( Math.max( h, 0 ), 23 );
		}
		this.commit( `${ pad2( h ) }:${ pad2( m ) }` );
		this.input.dataset.zzText = this.input.value;
		this.render();
		this.center( true );
		if ( kind === 'm' && fromClick ) {
			
			this.hide( true );
		}
	}

	 
	private onColumnKey( event: KeyboardEvent, kind: 'h' | 'm' ): void {
		const column = kind === 'h' ? this.hours : this.minutes;
		const options = Array.from(
			column.querySelectorAll< HTMLElement >(
				'[role="option"]:not([aria-disabled="true"])'
			)
		);
		const current = options.findIndex(
			( option ) => option.getAttribute( 'aria-selected' ) === 'true'
		);
		const go = ( index: number ) => {
			const option =
				options[ Math.max( 0, Math.min( options.length - 1, index ) ) ];
			if ( option ) {
				this.pick( kind, Number( option.dataset.value ), false );
			}
		};
		switch ( event.key ) {
			case 'ArrowDown':
				go( current + 1 );
				break;
			case 'ArrowUp':
				go( current < 0 ? 0 : current - 1 );
				break;
			case 'Home':
				go( 0 );
				break;
			case 'End':
				go( options.length - 1 );
				break;
			case 'ArrowRight':
			case 'ArrowLeft':
				( kind === 'h' ? this.minutes : this.hours ).focus();
				break;
			case 'Enter':
			case ' ':
				if ( kind === 'h' ) {
					this.minutes.focus();
				} else {
					this.hide( true );
				}
				break;
			default:
				return;
		}
		event.preventDefault();
	}

	onInput(): void {
		const digits = timeDigits( this.input.value );
		this.input.value = formatTimeDigits( digits );
		this.input.dataset.zzText = this.input.value;
		if ( this.open ) {
			this.render();
			this.center( true );
		}
	}

	 
	onBlur(): void {
		const digits = timeDigits( this.input.value );
		this.notice( '' );
		if ( ! digits ) {
			this.input.value = this.committed = '';
			return;
		}
		const { hour, minute } = parseTime( digits );
		let total = ( hour ?? 0 ) * 60 + ( minute ?? 0 );
		total =
			this.min +
			Math.round( ( total - this.min ) / this.step ) * this.step;
		const clock = ( minutes: number ) =>
			`${ pad2( Math.floor( minutes / 60 ) ) }:${ pad2( minutes % 60 ) }`;
		if ( total >= this.min && total <= this.max && total < 24 * 60 ) {
			this.input.value = this.committed = clock( total );
		} else {
			if ( this.input.value !== this.committed ) {
				this.notice(
					fill(
						this.text.timeRange,
						clock( this.min ),
						clock( this.max )
					)
				);
			}
			this.input.value = this.committed;
		}
		this.input.dataset.zzText = this.input.value;
	}
}

 
export function initPickers( root: ParentNode = document ): void {
	const text = {
		...DEFAULTS,
		...legacyGlobal< typeof window.blubiqPicker >( window, 'blubiqPicker' ),
	} as PickerText;
	root.querySelectorAll< HTMLInputElement >(
		'input[data-zz-picker]:not([data-zz-picker-ready])'
	).forEach( ( input ) => {
		input.dataset.zzText = input.value;
		if ( input.dataset.zzPicker === 'time' ) {
			new TimePicker( input, text );
		} else {
			new DatePicker( input, text );
		}
	} );
}
