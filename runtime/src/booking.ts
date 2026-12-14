


















import { legacyGlobal, oldName } from './legacy';
import { fromIso, siteNow, toIso } from './dates';
import { monthDays, safeLocale, shiftIso } from './picker';
import {
	formatRange,
	nightsLabel,
	type Night,
	type StayRange,
} from './booking-nights';
import type { Stay } from './booking-stay';

 
let stayModule: Promise< typeof import( './booking-stay' ) > | null = null;
const loadStay = () =>
	( stayModule ??= import(
		  './booking-stay'
	) );

export interface BookingConfig {
	root: string;
	locale: string;
	weekStart: number;
	timeZone?: string;
	param: string;
	recaptcha?: string;
	text: Record< string, string >;
}

declare global {
	interface Window {
		 
		blubiqBooking?: BookingConfig;
	}
}

export interface Slot {
	start: string;
	end: string;
	resources?: number[];
}

interface Field {
	name: string;
	label: string;
	type: 'text' | 'textarea' | 'select' | 'checkbox';
	required?: boolean;
	options?: string[];
}

export interface Service {
	id: number;
	 
	kind?: 'appointment' | 'stay';
	name: string;
	description?: string;
	duration: number;
	price?: string;
	confirm?: string;
	fields?: Field[];
	minNights?: number;
	maxNights?: number;
	checkIn?: string;
	checkOut?: string;
	 
	guests?: number;
	resources?: { id: number; name: string }[];
}

interface Managed {
	booking: {
		id: number;
		status: string;
		start: string;
		end: string;
		service: {
			id: number;
			name: string;
			duration: number;
			kind?: string;
			minNights?: number;
			maxNights?: number;
			checkIn?: string;
			checkOut?: string;
		};
		resource: { id: number; name: string };
		name: string;
		email: string;
		kind?: string;
		checkIn?: string;
		checkOut?: string;
		nights?: number;
		guests?: number;
	};
	canCancel: boolean;
	canMove: boolean;
	until: string;
	message?: string;
}

export interface Answer< T = Record< string, unknown > > {
	ok: boolean;
	status: number;
	data: T & {
		code?: string;
		message?: string;
		data?: {
			errors?: Record< string, string >;
			slots?: Slot[];
			nights?: Night[];
		};
	};
}

type Fetcher = typeof fetch;

 

 
export const fill = ( template: string, value: string ): string =>
	template.replace( /%(?:1\$)?[sd]/g, value );

 
export const dayOf = ( iso: string ): string => iso.slice( 0, 10 );

 
export const clockOf = ( iso: string ): string => iso.slice( 11, 16 );

 
export function formatClock( iso: string, locale: string ): string {
	const [ h, m ] = clockOf( iso ).split( ':' ).map( Number );
	return new Intl.DateTimeFormat( locale, {
		hour: '2-digit',
		minute: '2-digit',
		timeZone: 'UTC',
	} ).format( new Date( Date.UTC( 2000, 0, 1, h, m ) ) );
}

 
export function formatDay( day: string, locale: string ): string {
	return new Intl.DateTimeFormat( locale, {
		weekday: 'long',
		day: 'numeric',
		month: 'long',
	} ).format( fromIso( day ) );
}

 
export const formatWhen = ( iso: string, locale: string ): string =>
	`${ formatDay( dayOf( iso ), locale ) }, ${ formatClock( iso, locale ) }`;





export function monthWindow(
	month: string,
	today: string
): { from: string; to: string } | null {
	const last = shiftIso( shiftIso( month, 0, 1 ), -1 );
	if ( last < today ) {
		return null;
	}
	return { from: month < today ? today : month, to: last };
}

 
export function byDay( slots: Slot[] ): Map< string, Slot[] > {
	const days = new Map< string, Slot[] >();
	for ( const slot of slots ) {
		const day = dayOf( slot.start );
		days.set( day, [ ...( days.get( day ) ?? [] ), slot ] );
	}
	return days;
}





export function serviceMeta(
	service: Service,
	minutes: string,
	text: Record< string, string > = {}
): string {
	if ( service.kind === 'stay' ) {
		return [
			service.price && text.perNight
				? fill( text.perNight, service.price )
				: '',
			( service.minNights ?? 1 ) > 1 && text.minNights
				? fill( text.minNights, String( service.minNights ) )
				: '',
		]
			.filter( Boolean )
			.join( ' · ' );
	}
	return [ fill( minutes, String( service.duration ) ), service.price ?? '' ]
		.filter( Boolean )
		.join( ' · ' );
}

 
export const stayLabel = (
	range: StayRange,
	locale: string,
	text: Record< string, string >
): string =>
	`${ formatRange( range.checkIn, range.checkOut, locale ) } · ${ nightsLabel( range.nights, text ) }`;

 
export function withoutToken( href: string, param: string ): string {
	const url = new URL( href );
	url.searchParams.delete( param );
	url.searchParams.delete( oldName( param ) );
	return url.toString();
}

 
export async function call< T >(
	config: BookingConfig,
	path: string,
	init: RequestInit = {},
	fetcher: Fetcher = ( ...args ) => window.fetch( ...args )
): Promise< Answer< T > > {
	const response = await fetcher( config.root + path, {
		credentials: 'same-origin',
		headers: {
			Accept: 'application/json',
			...( init.body ? { 'Content-Type': 'application/json' } : {} ),
		},
		...init,
	} );
	let data = {} as Answer< T >[ 'data' ];
	try {
		data = await response.json();
	} catch {}
	return { ok: response.ok, status: response.status, data };
}

 

let uid = 0;

function el< K extends keyof HTMLElementTagNameMap >(
	tag: K,
	className = '',
	attrs: Record< string, string > = {},
	text = ''
): HTMLElementTagNameMap[ K ] {
	const node = document.createElement( tag );
	if ( className ) {
		node.className = className;
	}
	for ( const [ key, value ] of Object.entries( attrs ) ) {
		node.setAttribute( key, value );
	}
	if ( text ) {
		node.textContent = text;
	}
	return node;
}

const ARROW = {
	prev: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m15 18-6-6 6-6"/></svg>',
	next: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg>',
};





export function collapse( panel: HTMLElement, open: boolean ): void {
	panel.classList.toggle( 'is-open', open );
	panel.inert = ! open;
}

 
function collapsible(): { panel: HTMLElement; inner: HTMLElement } {
	const panel = el( 'div', 'zz-c-booking__collapse' );
	const inner = el( 'div', 'zz-c-booking__collapse-inner' );
	panel.append( inner );
	collapse( panel, false );
	return { panel, inner };
}

 

interface WhenOptions {
	config: BookingConfig;
	id: string;
	 
	load: (
		from: string,
		to: string
	) => Promise< Answer< { slots?: Slot[]; days?: string[] } > >;
	onPick: ( slot: Slot | null ) => void;
	onError: ( message: string ) => void;
}






export class When {
	readonly calendar: HTMLElement;
	readonly times: HTMLElement;
	readonly options: WhenOptions;
	month = '';
	day = '';
	free = new Set< string >();
	slots = new Map< string, Slot[] >();
	picked: Slot | null = null;
	private request = 0;
	private head!: HTMLElement;
	private caption!: HTMLElement;
	private prev!: HTMLButtonElement;
	private next!: HTMLButtonElement;
	private grid!: HTMLElement;
	private empty!: HTMLElement;

	constructor(
		calendar: HTMLElement,
		times: HTMLElement,
		options: WhenOptions
	) {
		this.calendar = calendar;
		this.times = times;
		this.options = options;
		this.build();
	}

	get text(): Record< string, string > {
		return this.options.config.text;
	}

	get locale(): string {
		return safeLocale( this.options.config.locale );
	}

	get today(): string {
		return toIso( siteNow( this.options.config.timeZone ) );
	}

	private build(): void {
		const { id } = this.options;
		this.head = el( 'div', 'zz-c-booking__head' );
		this.prev = el( 'button', 'zz-c-booking__nav', {
			type: 'button',
			'aria-label': this.text.previous,
		} );
		this.prev.innerHTML = ARROW.prev;
		this.next = el( 'button', 'zz-c-booking__nav', {
			type: 'button',
			'aria-label': this.text.next,
		} );
		this.next.innerHTML = ARROW.next;
		this.caption = el( 'span', 'zz-c-booking__month', {
			id: `${ id }-month`,
			'aria-live': 'polite',
		} );
		this.head.append( this.prev, this.caption, this.next );
		this.grid = el( 'div', 'zz-c-booking__grid-wrap' );
		this.empty = el( 'div', 'zz-c-booking__empty' );
		this.calendar.replaceChildren( this.head, this.grid, this.empty );
		this.prev.addEventListener(
			'click',
			() => void this.show( shiftIso( this.month, 0, -1 ) )
		);
		this.next.addEventListener(
			'click',
			() => void this.show( shiftIso( this.month, 0, 1 ) )
		);
		this.grid.addEventListener( 'click', ( event ) => {
			const button = (
				event.target as HTMLElement
			 ).closest< HTMLButtonElement >( '[data-day]' );
			if ( button && button.getAttribute( 'aria-disabled' ) !== 'true' ) {
				this.choose( button.dataset.day! );
			}
		} );
		this.grid.addEventListener( 'keydown', ( event ) =>
			this.onKey( event )
		);
		this.times.addEventListener( 'change', ( event ) => {
			const input = event.target as HTMLInputElement;
			const slot = this.findSlot( input.value );
			this.picked = slot;
			this.options.onPick( slot );
		} );
	}

	findSlot( start: string ): Slot | null {
		for ( const list of this.slots.values() ) {
			const found = list.find( ( slot ) => slot.start === start );
			if ( found ) {
				return found;
			}
		}
		return null;
	}

	



	async show( month?: string, search = 0 ): Promise< void > {
		const today = this.today;
		this.month = ( month ?? today ).slice( 0, 8 ) + '01';
		const range = monthWindow( this.month, today );
		this.renderGrid( true );
		if ( ! range ) {
			return;
		}
		
		this.times.replaceChildren(
			el(
				'p',
				'zz-c-booking__hint',
				{ role: 'status' },
				this.text.loading
			)
		);
		const request = ++this.request;
		let answer: Answer< { slots?: Slot[]; days?: string[] } >;
		try {
			answer = await this.options.load( range.from, range.to );
		} catch {
			answer = {
				ok: false,
				status: 0,
				data: { message: this.text.network },
			};
		}
		if ( request !== this.request ) {
			return;
		}
		if ( ! answer.ok ) {
			this.options.onError(
				answer.status === 429
					? this.text.rateLimited
					: answer.data.message || this.text.generic
			);
			this.renderGrid( false );
			return;
		}
		this.slots = byDay( answer.data.slots ?? [] );
		this.free = new Set( answer.data.days ?? [ ...this.slots.keys() ] );
		if ( this.picked && ! this.findSlot( this.picked.start ) ) {
			this.picked = null;
			this.options.onPick( null );
		}
		if ( ! this.free.size && search > 0 ) {
			await this.show( shiftIso( this.month, 0, 1 ), search - 1 );
			return;
		}
		const keep = this.day && this.free.has( this.day ) ? this.day : '';
		this.renderGrid( false );
		this.choose( keep || ( [ ...this.free ].sort()[ 0 ] ?? '' ), false );
	}

	 
	private renderGrid( loading: boolean ): void {
		const { locale } = this;
		const { weekStart } = this.options.config;
		const month = fromIso( this.month );
		const caption = new Intl.DateTimeFormat( locale, {
			month: 'long',
			year: 'numeric',
		} ).format( month );
		this.caption.textContent =
			caption.charAt( 0 ).toLocaleUpperCase( locale ) +
			caption.slice( 1 );
		this.prev.disabled = this.month <= this.today.slice( 0, 8 ) + '01';
		this.next.disabled =
			this.month >= shiftIso( this.today.slice( 0, 8 ) + '01', 0, 12 );
		const table = el( 'table', 'zz-c-booking__grid', {
			'aria-labelledby': this.caption.id,
		} );
		const head = el( 'tr' );
		const short = new Intl.DateTimeFormat( locale, { weekday: 'short' } );
		const long = new Intl.DateTimeFormat( locale, { weekday: 'long' } );
		for ( let i = 0; i < 7; i++ ) {
			
			const day = new Date( 2024, 0, 7 + ( ( weekStart + i ) % 7 ), 12 );
			head.append(
				el(
					'th',
					'',
					{ scope: 'col', abbr: long.format( day ) },
					short.format( day ).replace( /\.$/, '' )
				)
			);
		}
		table.createTHead().append( head );
		const body = table.createTBody();
		const label = new Intl.DateTimeFormat( locale, {
			weekday: 'long',
			day: 'numeric',
			month: 'long',
		} );
		const days = monthDays(
			month.getFullYear(),
			month.getMonth(),
			weekStart
		);
		const focusable =
			this.day && this.day.slice( 0, 7 ) === this.month.slice( 0, 7 )
				? this.day
				: '';
		let first = '';
		let row = el( 'tr' );
		days.forEach( ( iso, i ) => {
			const cell = el( 'td' );
			if ( iso.slice( 0, 7 ) === this.month.slice( 0, 7 ) ) {
				const free = ! loading && this.free.has( iso );
				first ||= free ? iso : '';
				const button = el(
					'button',
					'zz-c-booking__day' + ( free ? ' is-free' : '' ),
					{
						type: 'button',
						'data-day': iso,
						tabindex: '-1',
						'aria-pressed': String( iso === this.day ),
						'aria-label': `${ label.format( fromIso( iso ) ) }, ${ free ? this.text.available : this.text.unavailable }`,
					},
					String( fromIso( iso ).getDate() )
				);
				if ( ! free ) {
					button.setAttribute( 'aria-disabled', 'true' );
				}
				if ( iso === this.today ) {
					button.setAttribute( 'aria-current', 'date' );
				}
				cell.append( button );
			}
			row.append( cell );
			if ( i % 7 === 6 ) {
				if ( row.querySelector( 'button' ) ) {
					body.append( row );
				}
				row = el( 'tr' );
			}
		} );
		
		const tab = table.querySelector< HTMLElement >(
			`[data-day="${ focusable || first || this.month }"]`
		);
		tab?.setAttribute( 'tabindex', '0' );
		this.grid.replaceChildren( table );
		this.calendar.classList.toggle( 'is-loading', loading );
		this.calendar.setAttribute( 'aria-busy', String( loading ) );
		this.empty.replaceChildren();
		if ( ! loading && ! this.free.size ) {
			this.empty.append(
				el(
					'p',
					'zz-c-booking__hint',
					{},
					fill( this.text.noDays, caption )
				)
			);
			if ( ! this.next.disabled ) {
				const more = el(
					'button',
					'zz-c-booking__link',
					{ type: 'button' },
					this.text.nextFree
				);
				more.addEventListener(
					'click',
					() => void this.show( shiftIso( this.month, 0, 1 ), 2 )
				);
				this.empty.append( more );
			}
			this.renderTimes( '' );
		}
	}

	 
	choose( day: string, focus = true ): void {
		const changed = day !== this.day;
		this.day = day;
		this.grid
			.querySelectorAll< HTMLElement >( '[data-day]' )
			.forEach( ( button ) => {
				const on = button.dataset.day === day;
				button.setAttribute( 'aria-pressed', String( on ) );
				if ( day ) {
					button.setAttribute( 'tabindex', on ? '0' : '-1' );
				}
			} );
		if ( changed && this.picked && dayOf( this.picked.start ) !== day ) {
			this.picked = null;
			this.options.onPick( null );
		}
		this.renderTimes( day );
		if ( focus && day ) {
			this.times
				.querySelector< HTMLElement >( 'input' )
				?.focus( { preventScroll: true } );
		}
	}

	 
	renderTimes( day: string, list?: Slot[], message = '' ): void {
		const { locale } = this;
		const slots = list ?? ( day ? ( this.slots.get( day ) ?? [] ) : [] );
		const nodes: HTMLElement[] = [];
		if ( message ) {
			nodes.push(
				el( 'p', 'zz-c-booking__notice', { role: 'alert' }, message )
			);
		}
		if ( ! slots.length ) {
			if ( ! message ) {
				nodes.push(
					el( 'p', 'zz-c-booking__hint', {}, this.text.pickDay )
				);
			}
			this.times.replaceChildren( ...nodes );
			return;
		}
		const titleId = `${ this.options.id }-times`;
		const mixed =
			new Set( slots.map( ( slot ) => dayOf( slot.start ) ) ).size > 1;
		nodes.push(
			el(
				'p',
				'zz-c-booking__times-title',
				{ id: titleId },
				mixed
					? this.text.times
					: fill(
							this.text.timesOf,
							formatDay(
								day || dayOf( slots[ 0 ].start ),
								locale
							)
						)
			)
		);
		const group = el( 'div', 'zz-c-booking__slots', {
			role: 'radiogroup',
			'aria-labelledby': titleId,
		} );
		for ( const slot of slots ) {
			const option = el( 'label', 'zz-c-booking__slot' );
			const input = el( 'input', '', {
				type: 'radio',
				name: `${ this.options.id }-start`,
				value: slot.start,
			} );
			input.checked = this.picked?.start === slot.start;
			option.append(
				input,
				el(
					'span',
					'',
					{},
					mixed
						? formatWhen( slot.start, locale )
						: formatClock( slot.start, locale )
				)
			);
			group.append( option );
		}
		nodes.push( group );
		this.times.replaceChildren( ...nodes );
	}

	 
	taken( alternatives: Slot[] ): void {
		this.picked = null;
		this.options.onPick( null );
		for ( const slot of alternatives ) {
			const day = dayOf( slot.start );
			if ( ! this.findSlot( slot.start ) ) {
				this.slots.set( day, [
					...( this.slots.get( day ) ?? [] ),
					slot,
				] );
			}
		}
		this.renderTimes(
			this.day,
			alternatives,
			alternatives.length ? this.text.taken : this.text.takenNone
		);
		this.times
			.querySelector< HTMLElement >( 'input, [role="alert"]' )
			?.focus?.();
	}

	private onKey( event: KeyboardEvent ): void {
		const button = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-day]'
		);
		if ( ! button ) {
			return;
		}
		const steps: Record< string, number > = {
			ArrowLeft: -1,
			ArrowRight: 1,
			ArrowUp: -7,
			ArrowDown: 7,
		};
		const day = button.dataset.day!;
		let target = '';
		if ( event.key in steps ) {
			target = shiftIso( day, steps[ event.key ] );
		} else if ( event.key === 'PageUp' || event.key === 'PageDown' ) {
			target = shiftIso( day, 0, event.key === 'PageUp' ? -1 : 1 );
		} else if ( event.key === 'Home' || event.key === 'End' ) {
			const all =
				this.grid.querySelectorAll< HTMLElement >( '[data-day]' );
			target = ( event.key === 'Home' ? all[ 0 ] : all[ all.length - 1 ] )
				.dataset.day!;
		} else {
			return;
		}
		event.preventDefault();
		if ( target.slice( 0, 7 ) !== this.month.slice( 0, 7 ) ) {
			const forward = target > day;
			if (
				( forward && this.next.disabled ) ||
				( ! forward && this.prev.disabled )
			) {
				return;
			}
			void this.show( target ).then( () => this.focusDay( target ) );
			return;
		}
		this.focusDay( target );
	}

	private focusDay( day: string ): void {
		const next = this.grid.querySelector< HTMLElement >(
			`[data-day="${ day }"]`
		);
		if ( ! next ) {
			return;
		}
		this.grid
			.querySelectorAll( '[data-day]' )
			.forEach( ( b ) => b.setAttribute( 'tabindex', '-1' ) );
		next.setAttribute( 'tabindex', '0' );
		next.focus();
	}
}

 

 
async function captchaToken(
	form: HTMLFormElement,
	config: BookingConfig
): Promise< string > {
	const field = form.querySelector< HTMLInputElement | HTMLTextAreaElement >(
		'[name="blubiq_captcha"], [name="g-recaptcha-response"]'
	);
	if ( field?.value ) {
		return field.value;
	}
	const grecaptcha = window.grecaptcha;
	if ( ! config.recaptcha || ! grecaptcha ) {
		return '';
	}
	await new Promise< void >( ( resolve ) => grecaptcha.ready( resolve ) );
	return grecaptcha.execute( config.recaptcha, { action: 'submit' } );
}

 
const CAPTCHA =
	'[data-zz-recaptcha], [data-zz-hcaptcha], [data-zz-altcha], .frc-captcha, .cf-turnstile';

type CaptchaModule = typeof import( './captcha' );

 
export class Booking {
	readonly root: HTMLElement;
	readonly config: BookingConfig;
	readonly fetcher: Fetcher;
	readonly settings: {
		service: number;
		resource: number;
		mode: string;
		show?: string;
	};
	readonly id: string;
	form: HTMLFormElement | null;
	result: HTMLElement | null;
	services: Service[] = [];
	service: Service | null = null;
	when: When | null = null;
	 
	stay: Stay | null = null;
	 
	stayMode = false;
	private picking = 0;
	started = 0;
	sending = false;
	captcha: Promise< CaptchaModule | null > = Promise.resolve( null );

	constructor(
		root: HTMLElement,
		config: BookingConfig,
		fetcher: Fetcher = ( ...args ) => window.fetch( ...args )
	) {
		this.root = root;
		this.config = config;
		this.fetcher = fetcher;
		this.id = `zz-booking-${ ++uid }`;
		let settings = { service: 0, resource: 0, mode: 'book' };
		try {
			settings = {
				...settings,
				...JSON.parse( root.dataset.zzBooking || '{}' ),
			};
		} catch {}
		this.settings = settings;
		this.form = root.querySelector( 'form' );
		this.result = root.querySelector( '[data-zz-result]' );
	}

	get text(): Record< string, string > {
		return this.config.text;
	}

	get locale(): string {
		return safeLocale( this.config.locale );
	}

	 
	async start( token: string ): Promise< void > {
		if ( token ) {
			await this.manage( token );
			return;
		}
		if ( this.settings.mode === 'manage' ) {
			this.showResult( [
				el( 'p', 'zz-c-booking__hint', {}, this.text.openEmail ),
			] );
			return;
		}
		await this.book();
	}

	private request< T >(
		path: string,
		init: RequestInit = {}
	): Promise< Answer< T > > {
		return call< T >( this.config, path, init, this.fetcher );
	}

	 

	async book(): Promise< void > {
		const form = this.form;
		if ( ! form ) {
			return;
		}
		form.hidden = false;
		const touch = () => {
			this.started ||= Date.now();
		};
		form.addEventListener( 'focusin', touch );
		form.addEventListener( 'pointerdown', touch );
		form.addEventListener( 'submit', ( event ) => {
			event.preventDefault();
			void this.submit();
		} );
		if ( form.querySelector( CAPTCHA ) ) {
			this.captcha = import(
				  './captcha'
			).then(
				( module ) => {
					module.initCaptcha( form );
					return module;
				},
				() => null
			);
		}
		const answer = await this.request< { services?: Service[] } >(
			'booking/services'
		).catch( () => null );
		if ( ! answer || ! answer.ok ) {
			this.status( 'error', answer?.data.message || this.text.network );
			this.clearSkeletons();
			return;
		}
		const { service, resource, show } = this.settings;
		this.services = ( answer.data.services ?? [] ).filter(
			( item ) =>
				( ! service || item.id === service ) &&
				( ! show ||
					show === 'all' ||
					( item.kind ?? 'appointment' ) === show ) &&
				( ! resource ||
					( item.resources ?? [] ).some(
						( r ) => r.id === resource
					) )
		);
		if ( ! this.services.length ) {
			form.hidden = true;
			this.showResult( [
				el( 'p', 'zz-c-booking__hint', {}, this.text.noServices ),
			] );
			return;
		}
		this.renderServices();
		this.pickService( this.services[ 0 ] );
	}

	 
	private makeWhen(): When {
		const form = this.form!;
		return new When(
			form.querySelector< HTMLElement >( '[data-zz-calendar]' )!,
			form.querySelector< HTMLElement >( '[data-zz-times]' )!,
			{
				config: this.config,
				id: this.id,
				load: ( from, to ) =>
					this.request(
						`booking/slots?${ new URLSearchParams( {
							service: String( this.service!.id ),
							resource: String( this.settings.resource ),
							from,
							to,
						} ) }`
					),
				onPick: () => this.summary(),
				onError: ( message ) => this.status( 'error', message ),
			}
		);
	}

	 
	private makeStay(
		service: Service,
		calendar: HTMLElement,
		hint: HTMLElement,
		id: string,
		onPick: ( range: StayRange | null ) => void,
		onError: ( message: string ) => void,
		token = '',
		resource = this.settings.resource
	): Promise< Stay > {
		return loadStay().then( ( { Stay: Calendar } ) =>
			this.newStay(
				Calendar,
				service,
				calendar,
				hint,
				id,
				onPick,
				onError,
				token,
				resource
			)
		);
	}

	private newStay(
		Calendar: typeof Stay,
		service: Service,
		calendar: HTMLElement,
		hint: HTMLElement,
		id: string,
		onPick: ( range: StayRange | null ) => void,
		onError: ( message: string ) => void,
		token: string,
		resource: number
	): Stay {
		return new Calendar( calendar, hint, {
			config: this.config,
			id,
			minNights: service.minNights ?? 1,
			maxNights: service.maxNights ?? 30,
			checkIn: service.checkIn ?? '',
			checkOut: service.checkOut ?? '',
			load: ( from, to ) =>
				this.request(
					`booking/nights?${ new URLSearchParams( {
						service: String( service.id ),
						resource: String( resource ),
						from,
						to,
						...( token ? { token } : {} ),
					} ) }`
				),
			onPick,
			onError,
		} );
	}

	private clearSkeletons(): void {
		this.root
			.querySelectorAll( '.zz-c-booking__skeleton' )
			.forEach( ( node ) => node.remove() );
	}

	 
	private renderServices(): void {
		const step = this.form!.querySelector< HTMLElement >(
			'[data-zz-step="service"]'
		)!;
		const list = step.querySelector< HTMLElement >( '[data-zz-services]' )!;
		if ( this.services.length === 1 ) {
			step.hidden = true;
			this.root.classList.add( 'has-one-service' );
			return;
		}
		list.replaceChildren(
			...this.services.map( ( service, index ) => {
				const option = el( 'label', 'zz-c-booking__service' );
				const input = el( 'input', '', {
					type: 'radio',
					name: `${ this.id }-service`,
					value: String( service.id ),
				} );
				input.checked = index === 0;
				input.addEventListener( 'change', () =>
					this.pickService( service )
				);
				option.append(
					input,
					el(
						'span',
						'zz-c-booking__service-name',
						{},
						service.name
					),
					el(
						'span',
						'zz-c-booking__service-meta',
						{},
						serviceMeta( service, this.text.minutes, this.text )
					)
				);
				if ( service.description ) {
					option.append(
						el(
							'span',
							'zz-c-booking__service-text',
							{},
							service.description
						)
					);
				}
				return option;
			} )
		);
	}

	private pickService( service: Service ): void {
		const form = this.form!;
		const stay = service.kind === 'stay';
		this.service = service;
		this.renderExtra(
			service.fields ?? [],
			stay ? ( service.guests ?? 0 ) : 0
		);
		const label = form.querySelector< HTMLElement >(
			'[data-zz-when-label]'
		);
		if ( label ) {
			label.textContent = stay ? this.text.dates : this.text.when;
		}
		form.querySelector( '.zz-c-booking__when' )?.classList.toggle(
			'is-stay',
			stay
		);
		const month = this.when?.month || this.stay?.month || undefined;
		const ticket = ++this.picking;
		this.stayMode = stay;
		if ( stay ) {
			
			this.when = null;
			this.stay = null;
			this.makeStay(
				service,
				form.querySelector< HTMLElement >( '[data-zz-calendar]' )!,
				form.querySelector< HTMLElement >( '[data-zz-times]' )!,
				this.id,
				() => this.summary(),
				( message ) => this.status( 'error', message )
			).then(
				( calendar ) => {
					if ( ticket === this.picking ) {
						this.stay = calendar;
						void calendar.show( month, 2 );
					}
				},
				() => this.status( 'error', this.text.network )
			);
		} else {
			this.stay = null;
			this.when ??= this.makeWhen();
			this.when.picked = null;
			void this.when.show( month, 2 );
		}
		this.summary();
	}

	 
	private renderExtra( fields: Field[], guests = 0 ): void {
		const box =
			this.form!.querySelector< HTMLElement >( '[data-zz-extra]' );
		if ( ! box ) {
			return;
		}
		const nodes: HTMLElement[] = [];
		if ( guests > 0 ) {
			const id = `${ this.id }-guests`;
			const wrap = el( 'div', 'zz-form__field zz-form__field--half', {
				'data-name': 'guests',
			} );
			const label = el(
				'label',
				'zz-form__label',
				{ for: id },
				this.text.guests
			);
			label.append(
				el(
					'span',
					'zz-form__required',
					{ 'aria-hidden': 'true' },
					'*'
				)
			);
			const select = el( 'select', 'zz-form__input', {
				id,
				name: 'guests',
			} );
			select.required = true;
			for ( let n = 1; n <= guests; n++ ) {
				select.append(
					el( 'option', '', { value: String( n ) }, String( n ) )
				);
			}
			const error = el( 'p', 'zz-form__error', { id: `${ id }-error` } );
			error.hidden = true;
			wrap.append( label, select, error );
			nodes.push( wrap );
		}
		box.replaceChildren(
			...nodes,
			...fields.map( ( field ) => {
				const id = `${ this.id }-f-${ field.name }`;
				const wrap = el( 'div', 'zz-form__field', {
					'data-name': `fields.${ field.name }`,
				} );
				const error = el( 'p', 'zz-form__error', {
					id: `${ id }-error`,
				} );
				error.hidden = true;
				let control:
					HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
				if ( field.type === 'checkbox' ) {
					const label = el( 'label', 'zz-form__choice' );
					control = el( 'input', '', {
						type: 'checkbox',
						id,
						name: `fields.${ field.name }`,
					} );
					label.append(
						control,
						document.createTextNode( ` ${ field.label }` )
					);
					wrap.append( label );
				} else {
					const label = el(
						'label',
						'zz-form__label',
						{ for: id },
						field.label
					);
					if ( field.required ) {
						label.append(
							el(
								'span',
								'zz-form__required',
								{ 'aria-hidden': 'true' },
								'*'
							)
						);
					}
					if ( field.type === 'select' ) {
						control = el( 'select', 'zz-form__input', {
							id,
							name: `fields.${ field.name }`,
						} );
						control.append(
							el( 'option', '', { value: '' }, '—' )
						);
						for ( const option of field.options ?? [] ) {
							control.append(
								el( 'option', '', { value: option }, option )
							);
						}
					} else {
						control = el(
							field.type === 'textarea' ? 'textarea' : 'input',
							'zz-form__input',
							{ id, name: `fields.${ field.name }` }
						);
						if ( field.type === 'textarea' ) {
							control.setAttribute( 'rows', '3' );
						} else {
							control.setAttribute( 'type', 'text' );
						}
					}
					wrap.append( label, control );
				}
				if ( field.required ) {
					control.required = true;
				}
				wrap.append( error );
				return wrap;
			} )
		);
	}

	 
	private summary(): void {
		const box =
			this.form?.querySelector< HTMLElement >( '[data-zz-summary]' );
		if ( ! box || ! this.service ) {
			return;
		}
		const picked = this.when?.picked;
		const range = this.stay?.picked;
		let when = picked ? formatWhen( picked.start, this.locale ) : '';
		if ( range ) {
			when = stayLabel( range, this.locale, this.text );
		}
		box.textContent = [ this.service.name, when ]
			.filter( Boolean )
			.join( ' · ' );
	}

	 
	status( kind: 'error' | 'success' | '', message = '' ): void {
		const box =
			this.form?.querySelector< HTMLElement >( '[data-zz-status]' );
		if ( ! box ) {
			return;
		}
		box.className = `zz-form__status${ kind ? ` is-${ kind }` : '' }`;
		box.textContent = message;
		box.hidden = ! message;
		box.setAttribute( 'role', kind === 'error' ? 'alert' : 'status' );
	}

	 
	showErrors( errors: Record< string, string > ): void {
		const form = this.form!;
		form.querySelectorAll< HTMLElement >(
			'.zz-form__field[data-name]'
		).forEach( ( field ) => {
			const message = errors[ field.dataset.name ?? '' ] ?? '';
			const error =
				field.querySelector< HTMLElement >( '.zz-form__error' );
			if ( error ) {
				error.textContent = message;
				error.hidden = ! message;
			}
			field
				.querySelectorAll( 'input, select, textarea' )
				.forEach( ( control ) => {
					if ( message ) {
						control.setAttribute( 'aria-invalid', 'true' );
						if ( error?.id ) {
							control.setAttribute(
								'aria-describedby',
								error.id
							);
						}
					} else {
						control.removeAttribute( 'aria-invalid' );
						control.removeAttribute( 'aria-describedby' );
					}
				} );
		} );
		if ( errors.start ) {
			this.when?.renderTimes( this.when.day, undefined, errors.start );
		}
		if ( errors.dates ) {
			this.stay?.renderHint( errors.dates );
		}
		const first = Object.keys( errors ).find(
			( key ) => key !== 'start' && key !== 'dates'
		);
		if ( first ) {
			form.querySelector< HTMLElement >(
				`[data-name="${ first }"] :is(input, select, textarea)`
			)?.focus();
		} else if ( errors.start || errors.dates ) {
			this.form!.querySelector< HTMLElement >(
				'[data-zz-step="when"]'
			)?.scrollIntoView( { block: 'nearest' } );
		}
	}

	 
	check(): Record< string, string > {
		const form = this.form!;
		const errors: Record< string, string > = {};
		if ( this.stayMode ) {
			if ( ! this.stay?.picked ) {
				errors.dates = this.text.chooseDates;
			}
		} else if ( ! this.when?.picked ) {
			errors.start = this.text.chooseTime;
		}
		form.querySelectorAll<
			HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
		>( '[required]' ).forEach( ( control ) => {
			const name =
				control.closest< HTMLElement >( '[data-name]' )?.dataset.name ??
				control.name;
			const empty =
				control instanceof HTMLInputElement &&
				control.type === 'checkbox'
					? ! control.checked
					: ! control.value.trim();
			if ( empty ) {
				errors[ name ] = this.text.required;
			}
		} );
		const email =
			form.querySelector< HTMLInputElement >( '[name="email"]' );
		if (
			email?.value.trim() &&
			! /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( email.value.trim() )
		) {
			errors.email = this.text.email;
		}
		return errors;
	}

	 
	payload( captcha: string ): Record< string, unknown > {
		const form = this.form!;
		const value = ( name: string ) =>
			form
				.querySelector< HTMLInputElement >( `[name="${ name }"]` )
				?.value.trim() ?? '';
		const fields: Record< string, string | boolean > = {};
		for ( const field of this.service?.fields ?? [] ) {
			const control = form.querySelector< HTMLInputElement >(
				`[name="fields.${ field.name }"]`
			);
			if ( control ) {
				fields[ field.name ] =
					field.type === 'checkbox'
						? control.checked
						: control.value.trim();
			}
		}
		const range = this.stay?.picked;
		const when = range
			? {
					checkIn: range.checkIn,
					checkOut: range.checkOut,
					guests:
						Number(
							form.querySelector< HTMLSelectElement >(
								'[name="guests"]'
							)?.value
						) || 0,
				}
			: { start: this.when!.picked!.start };
		return {
			service: this.service!.id,
			resource: this.settings.resource,
			...when,
			name: value( 'name' ),
			email: value( 'email' ),
			phone: value( 'phone' ),
			notes:
				form
					.querySelector< HTMLTextAreaElement >( '[name="notes"]' )
					?.value.trim() ?? '',
			fields,
			meta: {
				hp: value( '_blubiq_hp' ),
				started: this.started,
				captcha,
				page: withoutToken(
					window.location.href,
					this.config.param
				).split( /[?#]/ )[ 0 ],
			},
		};
	}

	async submit(): Promise< void > {
		const form = this.form!;
		if ( this.sending ) {
			return;
		}
		this.status( '' );
		const errors = this.check();
		this.showErrors( errors );
		if ( Object.keys( errors ).length ) {
			return;
		}
		const module = await this.captcha;
		if ( module?.missingCaptcha( form ) ) {
			this.status( 'error', this.text.captcha );
			return;
		}
		const button =
			form.querySelector< HTMLButtonElement >( '[type="submit"]' );
		const label = button?.textContent ?? '';
		this.sending = true;
		form.classList.add( 'is-sending' );
		form.setAttribute( 'aria-busy', 'true' );
		if ( button ) {
			button.disabled = true;
			button.textContent = this.text.sending;
		}
		let answer: Answer< Record< string, unknown > > | null = null;
		try {
			await module?.captchaReady( form );
			const token = await captchaToken( form, this.config );
			answer = await this.request( 'booking', {
				method: 'POST',
				body: JSON.stringify( this.payload( token ) ),
			} );
		} catch {
			answer = null;
		}
		this.sending = false;
		form.classList.remove( 'is-sending' );
		form.removeAttribute( 'aria-busy' );
		if ( button ) {
			button.disabled = false;
			button.textContent = label;
		}
		module?.resetCaptcha( form );
		this.handle( answer );
	}

	 
	handle( answer: Answer< Record< string, unknown > > | null ): void {
		if ( ! answer ) {
			this.status( 'error', this.text.network );
			return;
		}
		const { data } = answer;
		if ( answer.ok ) {
			this.done(
				data as unknown as Record< string, string > & {
					service?: { name: string };
					resource?: { name: string };
				}
			);
			return;
		}
		if ( answer.status === 409 ) {
			if ( this.stay ) {
				this.stay.taken( data.data?.nights );
			} else {
				this.when?.taken( data.data?.slots ?? [] );
			}
			return;
		}
		if ( data.code === 'blubiq_invalid_booking' && data.data?.errors ) {
			this.showErrors( data.data.errors );
			this.status( 'error', data.message ?? this.text.generic );
			return;
		}
		this.status(
			'error',
			answer.status === 429
				? this.text.rateLimited
				: data.message || this.text.generic
		);
	}

	 
	private done(
		data: Record< string, string > & {
			service?: { name: string };
			resource?: { name: string };
		}
	): void {
		const form = this.form!;
		form.hidden = true;
		const status = data.status === 'confirmed' ? 'confirmed' : 'pending';
		const nodes: HTMLElement[] = [
			el(
				'p',
				`zz-c-booking__badge is-${ status }`,
				{},
				this.text[ status ]
			),
			el( 'p', 'zz-c-booking__message', {}, data.message ?? '' ),
		];
		if ( data.checkIn && data.checkOut ) {
			nodes.push(
				this.facts( [
					[
						this.text.summary,
						data.service?.name ?? this.service?.name ?? '',
					],
					[
						this.text.stayDates,
						stayLabel(
							{
								checkIn: data.checkIn,
								checkOut: data.checkOut,
								nights: Number( data.nights ) || 1,
							},
							this.locale,
							this.text
						),
					],
					[ this.text.lodging, data.resource?.name ?? '' ],
					[
						this.text.guests,
						Number( data.guests ) ? String( data.guests ) : '',
					],
				] )
			);
		} else if ( data.start ) {
			nodes.push(
				this.facts( [
					[
						this.text.summary,
						data.service?.name ?? this.service?.name ?? '',
					],
					[ this.text.date, formatWhen( data.start, this.locale ) ],
					[ this.text.with, data.resource?.name ?? '' ],
				] )
			);
		}
		const actions = el( 'div', 'zz-c-booking__actions' );
		if ( data.manageUrl ) {
			nodes.push(
				el( 'p', 'zz-c-booking__hint', {}, this.text.manageHint )
			);
			actions.append(
				el(
					'a',
					'zz-button',
					{ href: data.manageUrl },
					this.text.manage
				)
			);
		}
		const again = el(
			'button',
			'zz-button zz-c-booking__secondary',
			{ type: 'button' },
			this.stayMode ? this.text.againStay : this.text.again
		);
		again.addEventListener( 'click', () => this.again() );
		actions.append( again );
		nodes.push( actions );
		this.showResult( nodes );
	}

	 
	private again(): void {
		this.result!.hidden = true;
		this.form!.hidden = false;
		this.status( '' );
		if ( this.stayMode && this.service ) {
			this.pickService( this.service );
		} else if ( this.when ) {
			this.when.picked = null;
			void this.when.show( this.when.month );
		}
		this.summary();
		this.form!.querySelector< HTMLElement >( 'input, button' )?.focus();
	}

	private showResult( nodes: HTMLElement[] ): void {
		const result = this.result;
		if ( ! result ) {
			return;
		}
		result.replaceChildren( ...nodes );
		result.hidden = false;
		result.classList.add( 'is-shown' );
		result.focus( { preventScroll: false } );
	}

	private facts( rows: [ string, string ][] ): HTMLElement {
		const list = el( 'dl', 'zz-c-booking__facts' );
		for ( const [ term, value ] of rows ) {
			if ( value ) {
				const row = el( 'div' );
				row.append(
					el( 'dt', '', {}, term ),
					el( 'dd', '', {}, value )
				);
				list.append( row );
			}
		}
		return list;
	}

	 

	async manage( token: string ): Promise< void > {
		if ( this.form ) {
			this.form.hidden = true;
		}
		this.root.classList.add( 'is-managing' );
		let answer: Answer< Managed > | null = null;
		try {
			answer = await this.request< Managed >(
				`booking/manage?${ new URLSearchParams( { token } ) }`
			);
		} catch {}
		if ( ! answer || ! answer.ok ) {
			let message = this.text.network;
			if ( answer?.status === 404 ) {
				message =
					answer.data.code === 'blubiq_booking_off'
						? ( answer.data.message ?? '' )
						: this.text.notFound;
			} else if ( answer?.status === 429 ) {
				message = this.text.rateLimited;
			}
			this.showResult( [
				el( 'p', 'zz-c-booking__notice', { role: 'alert' }, message ),
				...this.againLink(),
			] );
			return;
		}
		this.renderManaged( token, answer.data );
	}

	private againLink(): HTMLElement[] {
		if ( this.settings.mode === 'manage' ) {
			return [];
		}
		return [
			el(
				'a',
				'zz-c-booking__link',
				{
					href: withoutToken(
						window.location.href,
						this.config.param
					),
				},
				this.text.again
			),
		];
	}

	renderManaged(
		token: string,
		state: Managed,
		message = '',
		focus = false
	): void {
		const { booking } = state;
		const locale = this.locale;
		const nodes: HTMLElement[] = [
			el(
				'p',
				`zz-c-booking__badge is-${ booking.status }`,
				{},
				this.text[ booking.status ] ?? booking.status
			),
		];
		const live = el(
			'p',
			'zz-c-booking__message',
			{ role: 'status' },
			message
		);
		nodes.push( live );
		const stay =
			booking.kind === 'stay' && booking.checkIn && booking.checkOut;
		nodes.push(
			this.facts(
				stay
					? [
							[
								this.text.summary,
								`${ booking.service.name } · ${ nightsLabel( booking.nights ?? 1, this.text ) }`,
							],
							[
								this.text.stayDates,
								`${ formatRange( booking.checkIn!, booking.checkOut!, locale ) } · ${ [
									fill(
										this.text.checkInAt,
										booking.service.checkIn ?? ''
									),
									fill(
										this.text.checkOutAt,
										booking.service.checkOut ?? ''
									),
								].join( ' · ' ) }`,
							],
							[ this.text.lodging, booking.resource.name ],
							[
								this.text.guests,
								booking.guests ? String( booking.guests ) : '',
							],
							[ this.text.name, booking.name ],
						]
					: [
							[
								this.text.summary,
								`${ booking.service.name } · ${ fill( this.text.minutes, String( booking.service.duration ) ) }`,
							],
							[
								this.text.date,
								formatWhen( booking.start, locale ),
							],
							[ this.text.with, booking.resource.name ],
							[ this.text.name, booking.name ],
						]
			)
		);
		const active =
			booking.status === 'pending' || booking.status === 'confirmed';
		if ( state.canCancel || state.canMove ) {
			nodes.push(
				el(
					'p',
					'zz-c-booking__hint',
					{},
					fill(
						stay ? this.text.untilStay : this.text.until,
						formatWhen( state.until, locale )
					)
				)
			);
		} else if ( active ) {
			nodes.push( el( 'p', 'zz-c-booking__hint', {}, this.text.locked ) );
		}
		const actions = el( 'div', 'zz-c-booking__actions' );
		nodes.push( actions );

		if ( state.canMove && stay ) {
			nodes.push( this.moveStay( token, state, actions, live ) );
		} else if ( state.canMove ) {
			const toggle = el(
				'button',
				'zz-button',
				{
					type: 'button',
					'aria-expanded': 'false',
					'aria-controls': `${ this.id }-move`,
				},
				this.text.move
			);
			actions.append( toggle );
			const { panel, inner } = collapsible();
			panel.id = `${ this.id }-move`;
			const when = el( 'div', 'zz-c-booking__when' );
			const calendar = el( 'div', 'zz-c-booking__calendar' );
			const times = el( 'div', 'zz-c-booking__times' );
			when.append( calendar, times );
			const footer = el( 'div', 'zz-c-booking__actions' );
			const confirm = el(
				'button',
				'zz-button',
				{ type: 'button' },
				this.text.moveConfirm
			);
			confirm.disabled = true;
			const close = el(
				'button',
				'zz-button zz-c-booking__secondary',
				{ type: 'button' },
				this.text.moveClose
			);
			footer.append( confirm, close );
			inner.append( when, footer );
			nodes.push( panel );
			let picker: When | null = null;
			const open = ( on: boolean ) => {
				collapse( panel, on );
				toggle.setAttribute( 'aria-expanded', String( on ) );
				if ( on && ! picker ) {
					picker = new When( calendar, times, {
						config: this.config,
						id: `${ this.id }-m`,
						load: ( from, to ) =>
							this.request(
								`booking/slots?${ new URLSearchParams( {
									service: String( booking.service.id ),
									resource: String( booking.resource.id ),
									from,
									to,
									token,
								} ) }`
							),
						onPick: ( slot ) => {
							confirm.disabled =
								! slot || slot.start === booking.start;
						},
						onError: ( text ) => {
							live.textContent = text;
						},
					} );
					void picker.show(
						dayOf( booking.start ) < picker.today
							? undefined
							: dayOf( booking.start ),
						2
					);
				}
				if ( ! on ) {
					toggle.focus();
				}
			};
			toggle.addEventListener( 'click', () =>
				open( toggle.getAttribute( 'aria-expanded' ) !== 'true' )
			);
			close.addEventListener( 'click', () => open( false ) );
			confirm.addEventListener( 'click', () => {
				if ( picker?.picked ) {
					const days = picker;
					void this.act(
						token,
						{ action: 'move', start: picker.picked.start },
						confirm,
						( data ) => days.taken( data?.slots ?? [] )
					);
				}
			} );
		}

		if ( state.canCancel ) {
			const cancel = el(
				'button',
				'zz-button zz-c-booking__secondary',
				{
					type: 'button',
					'aria-expanded': 'false',
					'aria-controls': `${ this.id }-cancel`,
				},
				this.text.cancel
			);
			actions.append( cancel );
			const { panel, inner } = collapsible();
			panel.id = `${ this.id }-cancel`;
			const yes = el(
				'button',
				'zz-button zz-c-booking__danger',
				{ type: 'button' },
				this.text.cancelYes
			);
			const no = el(
				'button',
				'zz-button zz-c-booking__secondary',
				{ type: 'button' },
				this.text.cancelNo
			);
			const row = el( 'div', 'zz-c-booking__actions' );
			row.append( yes, no );
			inner.append(
				el( 'p', 'zz-c-booking__ask', {}, this.text.cancelAsk ),
				row
			);
			nodes.push( panel );
			cancel.addEventListener( 'click', () => {
				collapse( panel, true );
				cancel.setAttribute( 'aria-expanded', 'true' );
				yes.focus();
			} );
			no.addEventListener( 'click', () => {
				collapse( panel, false );
				cancel.setAttribute( 'aria-expanded', 'false' );
				cancel.focus();
			} );
			yes.addEventListener(
				'click',
				() => void this.act( token, { action: 'cancel' }, yes )
			);
		}
		nodes.push( ...this.againLink() );
		this.showResult( nodes );
		if ( ! focus ) {
			this.result?.blur();
			this.result?.focus( { preventScroll: true } );
		}
	}

	 
	private moveStay(
		token: string,
		state: Managed,
		actions: HTMLElement,
		live: HTMLElement
	): HTMLElement {
		const { booking } = state;
		const toggle = el(
			'button',
			'zz-button',
			{
				type: 'button',
				'aria-expanded': 'false',
				'aria-controls': `${ this.id }-move`,
			},
			this.text.moveDates
		);
		actions.append( toggle );
		const { panel, inner } = collapsible();
		panel.id = `${ this.id }-move`;
		const when = el( 'div', 'zz-c-booking__when is-stay' );
		const calendar = el( 'div', 'zz-c-booking__calendar' );
		const hint = el( 'div', 'zz-c-booking__times' );
		when.append( calendar, hint );
		const footer = el( 'div', 'zz-c-booking__actions' );
		const confirm = el(
			'button',
			'zz-button',
			{ type: 'button' },
			this.text.moveDatesOk
		);
		confirm.disabled = true;
		const close = el(
			'button',
			'zz-button zz-c-booking__secondary',
			{ type: 'button' },
			this.text.moveDatesNo
		);
		footer.append( confirm, close );
		inner.append( when, footer );
		let picker: Stay | null = null;
		let loading = false;
		const open = ( on: boolean ) => {
			collapse( panel, on );
			toggle.setAttribute( 'aria-expanded', String( on ) );
			if ( on && ! picker && ! loading ) {
				loading = true;
				void this.makeStay(
					{
						id: booking.service.id,
						name: booking.service.name,
						duration: 0,
						kind: 'stay',
						minNights: booking.service.minNights,
						maxNights: booking.service.maxNights,
						checkIn: booking.service.checkIn,
						checkOut: booking.service.checkOut,
					},
					calendar,
					hint,
					`${ this.id }-m`,
					( range ) => {
						confirm.disabled =
							! range ||
							( range.checkIn === booking.checkIn &&
								range.checkOut === booking.checkOut );
					},
					( text ) => {
						live.textContent = text;
					},
					token,
					booking.resource.id
				).then(
					( loaded ) => {
						picker = loaded;
						void loaded.show(
							( booking.checkIn ?? '' ) < loaded.today
								? undefined
								: booking.checkIn,
							2
						);
					},
					() => {
						loading = false;
						live.textContent = this.text.network;
					}
				);
			}
			if ( ! on ) {
				toggle.focus();
			}
		};
		toggle.addEventListener( 'click', () =>
			open( toggle.getAttribute( 'aria-expanded' ) !== 'true' )
		);
		close.addEventListener( 'click', () => open( false ) );
		confirm.addEventListener( 'click', () => {
			const range = picker?.picked;
			if ( picker && range ) {
				const stay = picker;
				void this.act(
					token,
					{
						action: 'move',
						checkIn: range.checkIn,
						checkOut: range.checkOut,
					},
					confirm,
					( data ) => stay.taken( data?.nights )
				);
			}
		} );
		return panel;
	}

	 
	private async act(
		token: string,
		body: Record< string, string >,
		button: HTMLButtonElement,
		onTaken?: ( data: Answer[ 'data' ][ 'data' ] ) => void
	): Promise< void > {
		button.disabled = true;
		const live = this.result?.querySelector< HTMLElement >(
			'.zz-c-booking__message'
		);
		if ( live ) {
			live.textContent = this.text.sending;
		}
		let answer: Answer< Managed > | null = null;
		try {
			answer = await this.request< Managed >( 'booking/manage', {
				method: 'POST',
				body: JSON.stringify( { token, ...body } ),
			} );
		} catch {}
		button.disabled = false;
		if ( answer?.ok ) {
			this.renderManaged( token, answer.data, answer.data.message ?? '' );
			return;
		}
		if ( answer?.status === 409 && onTaken ) {
			if ( live ) {
				live.textContent = '';
			}
			onTaken( answer.data.data );
			return;
		}
		let message = this.text.network;
		if ( answer ) {
			message =
				answer.status === 429
					? this.text.rateLimited
					: answer.data.message || this.text.generic;
		}
		if ( live ) {
			live.textContent = message;
			live.setAttribute( 'role', 'alert' );
		}
	}
}





export function initBookings(
	root: ParentNode = document,
	config = legacyGlobal< typeof window.blubiqBooking >(
		window,
		'blubiqBooking'
	)
): Booking[] {
	if ( ! config ) {
		return [];
	}
	const query = new URLSearchParams( window.location.search );
	const token =
		query.get( config.param ) ?? query.get( oldName( config.param ) ) ?? '';
	return Array.from(
		root.querySelectorAll< HTMLElement >( '[data-zz-booking]' )
	).map( ( node, index ) => {
		const booking = new Booking( node, config );
		void booking.start( index === 0 ? token : '' );
		return booking;
	} );
}
