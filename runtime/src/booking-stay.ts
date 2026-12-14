











import { fromIso, siteNow, toIso } from './dates';
import { monthDays, safeLocale, shiftIso } from './picker';
import {
	fillOne as fill,
	formatRange,
	nightsBetween,
	nightsLabel,
	type Night,
	type StayRange,
} from './booking-nights';
import type { Answer, BookingConfig } from './booking';

export interface StayOptions {
	config: BookingConfig;
	id: string;
	minNights: number;
	maxNights: number;
	 
	checkIn: string;
	checkOut: string;
	load: (
		from: string,
		to: string
	) => Promise< Answer< { nights?: Night[] } > >;
	onPick: ( range: StayRange | null ) => void;
	onError: ( message: string ) => void;
}

 





export function canLeave(
	nights: Map< string, Night >,
	checkIn: string,
	day: string,
	min: number,
	max: number
): boolean {
	const count = nightsBetween( checkIn, day );
	if ( count < Math.max( 1, min ) || count > max ) {
		return false;
	}
	let common: number[] | null = null;
	for ( let date = checkIn; date < day; date = shiftIso( date, 1 ) ) {
		const night = nights.get( date );
		if ( ! night ) {
			return false;
		}
		common =
			common === null
				? [ ...night.free ]
				: common.filter( ( id ) => night.free.includes( id ) );
		if ( ! common.length ) {
			return false;
		}
	}
	return true;
}

 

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

 
export class Stay {
	readonly calendar: HTMLElement;
	readonly hint: HTMLElement;
	readonly options: StayOptions;
	month = '';
	nights = new Map< string, Night >();
	checkIn = '';
	checkOut = '';
	picked: StayRange | null = null;
	private request = 0;
	private caption!: HTMLElement;
	private prev!: HTMLButtonElement;
	private next!: HTMLButtonElement;
	private months!: HTMLElement;
	private empty!: HTMLElement;

	constructor(
		calendar: HTMLElement,
		hint: HTMLElement,
		options: StayOptions
	) {
		this.calendar = calendar;
		this.hint = hint;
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

	 
	get leaving(): boolean {
		return Boolean( this.checkIn && ! this.checkOut );
	}

	private build(): void {
		const head = el( 'div', 'zz-c-booking__head' );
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
			id: `${ this.options.id }-month`,
			'aria-live': 'polite',
		} );
		head.append( this.prev, this.caption, this.next );
		this.months = el( 'div', 'zz-c-booking__months' );
		this.empty = el( 'div', 'zz-c-booking__empty' );
		this.calendar.replaceChildren( head, this.months, this.empty );
		this.prev.addEventListener(
			'click',
			() => void this.show( shiftIso( this.month, 0, -1 ) )
		);
		this.next.addEventListener(
			'click',
			() => void this.show( shiftIso( this.month, 0, 1 ) )
		);
		this.months.addEventListener( 'click', ( event ) => {
			const button = (
				event.target as HTMLElement
			 ).closest< HTMLButtonElement >( '[data-day]' );
			if ( button && button.getAttribute( 'aria-disabled' ) !== 'true' ) {
				this.choose( button.dataset.day! );
			}
		} );
		this.months.addEventListener( 'keydown', ( event ) =>
			this.onKey( event )
		);
	}

	



	async show( month?: string, search = 0 ): Promise< void > {
		const today = this.today;
		this.month = ( month ?? today ).slice( 0, 8 ) + '01';
		const last = shiftIso( shiftIso( this.month, 0, 2 ), -1 );
		this.render( true );
		if ( last < today ) {
			return;
		}
		const from = this.month < today ? today : this.month;
		const request = ++this.request;
		let answer: Answer< { nights?: Night[] } >;
		try {
			answer = await this.options.load( from, last );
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
			this.render( false );
			return;
		}
		const list = answer.data.nights ?? [];
		this.merge( list );
		if (
			search > 0 &&
			! this.leaving &&
			! list.some( ( n ) => n.arrive )
		) {
			await this.show( shiftIso( this.month, 0, 1 ), search - 1 );
			return;
		}
		
		if (
			this.picked &&
			! canLeave(
				this.nights,
				this.picked.checkIn,
				this.picked.checkOut,
				this.options.minNights,
				this.options.maxNights
			)
		) {
			this.reset();
		}
		this.render( false );
		this.renderHint();
	}

	 
	merge( list: Night[] ): void {
		for ( const night of list ) {
			this.nights.set( night.date, night );
		}
	}

	private reset(): void {
		this.checkIn = '';
		this.checkOut = '';
		if ( this.picked ) {
			this.picked = null;
			this.options.onPick( null );
		}
	}

	 
	selectable( day: string ): boolean {
		if ( this.leaving && day > this.checkIn ) {
			return canLeave(
				this.nights,
				this.checkIn,
				day,
				this.options.minNights,
				this.options.maxNights
			);
		}
		return Boolean( this.nights.get( day )?.arrive );
	}

	private render( loading: boolean ): void {
		const { locale } = this;
		const month = new Intl.DateTimeFormat( locale, {
			month: 'long',
			year: 'numeric',
		} );
		const upper = ( value: string ) =>
			value.charAt( 0 ).toLocaleUpperCase( locale ) + value.slice( 1 );
		const second = shiftIso( this.month, 0, 1 );
		this.caption.textContent = `${ upper(
			month.format( fromIso( this.month ) )
		) } – ${ month.format( fromIso( second ) ) }`;
		const first = this.today.slice( 0, 8 ) + '01';
		this.prev.disabled = this.month <= first;
		this.next.disabled = this.month >= shiftIso( first, 0, 11 );
		const tables = [ this.month, second ].map( ( start ) =>
			this.table(
				start,
				upper( month.format( fromIso( start ) ) ),
				loading
			)
		);
		this.months.replaceChildren( ...tables );
		
		const pick =
			this.months.querySelector< HTMLElement >(
				`[data-day="${ this.checkOut || this.checkIn }"]`
			) ??
			this.months.querySelector< HTMLElement >(
				'[data-day]:not([aria-disabled="true"])'
			) ??
			this.months.querySelector< HTMLElement >( '[data-day]' );
		pick?.setAttribute( 'tabindex', '0' );
		this.calendar.classList.toggle( 'is-loading', loading );
		this.calendar.setAttribute( 'aria-busy', String( loading ) );
		this.empty.replaceChildren();
		const anyArrive = [ ...this.nights.values() ].some(
			( night ) =>
				night.arrive &&
				night.date >= this.month &&
				night.date < shiftIso( second, 0, 1 )
		);
		if ( ! loading && ! this.leaving && ! anyArrive ) {
			this.empty.append(
				el(
					'p',
					'zz-c-booking__hint',
					{},
					fill( this.text.noNights, this.caption.textContent )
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
		}
	}

	 
	private table(
		start: string,
		title: string,
		loading: boolean
	): HTMLElement {
		const { locale } = this;
		const { weekStart } = this.options.config;
		const wrap = el( 'div', 'zz-c-booking__month-block' );
		const titleId = `${ this.options.id }-m${ start.slice( 0, 7 ) }`;
		wrap.append(
			el( 'span', 'zz-c-booking__month-title', { id: titleId }, title )
		);
		const table = el( 'table', 'zz-c-booking__grid', {
			'aria-labelledby': titleId,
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
		const date = fromIso( start );
		const end = this.checkOut;
		let row = el( 'tr' );
		monthDays( date.getFullYear(), date.getMonth(), weekStart ).forEach(
			( iso, i ) => {
				const cell = el( 'td' );
				if ( iso.slice( 0, 7 ) === start.slice( 0, 7 ) ) {
					const can = ! loading && this.selectable( iso );
					const isStart = iso === this.checkIn;
					const isEnd = iso === end;
					const inRange =
						Boolean( this.checkIn && end ) &&
						iso > this.checkIn &&
						iso < end;
					const night = this.nights.get( iso );
					
					const leaveOnly =
						can && this.leaving && ! night?.free.length;
					let state = can ? this.text.free : this.text.busy;
					if ( isStart ) {
						state = this.text.arrival;
					} else if ( isEnd ) {
						state = this.text.departure;
					} else if ( leaveOnly ) {
						state = this.text.leaveOnly;
					}
					const classes = [ 'zz-c-booking__day' ];
					if ( can ) {
						classes.push( 'is-free' );
					}
					if ( isStart ) {
						classes.push( 'is-start' );
					}
					if ( isEnd ) {
						classes.push( 'is-end' );
					}
					if ( inRange ) {
						classes.push( 'is-range' );
					}
					if ( leaveOnly ) {
						classes.push( 'is-leave' );
					}
					const button = el(
						'button',
						classes.join( ' ' ),
						{
							type: 'button',
							'data-day': iso,
							tabindex: '-1',
							'aria-pressed': String( isStart || isEnd ),
							'aria-label': `${ label.format( fromIso( iso ) ) }, ${ state }`,
						},
						String( fromIso( iso ).getDate() )
					);
					if ( ! can && ! isStart ) {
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
			}
		);
		wrap.append( table );
		return wrap;
	}

	 
	choose( day: string ): void {
		if ( this.leaving && day > this.checkIn && this.selectable( day ) ) {
			this.checkOut = day;
			this.picked = {
				checkIn: this.checkIn,
				checkOut: day,
				nights: nightsBetween( this.checkIn, day ),
			};
			this.options.onPick( this.picked );
		} else if ( this.nights.get( day )?.arrive ) {
			this.reset();
			this.checkIn = day;
		} else if ( day === this.checkIn ) {
			this.reset();
		} else {
			return;
		}
		this.render( false );
		this.renderHint();
		this.focusDay( day );
	}

	 
	renderHint( message = '' ): void {
		const { text, locale } = this;
		const nodes: HTMLElement[] = [];
		if ( message ) {
			nodes.push(
				el( 'p', 'zz-c-booking__notice', { role: 'alert' }, message )
			);
		}
		const min =
			this.options.minNights > 1
				? fill( text.minNights, String( this.options.minNights ) )
				: '';
		if ( this.picked ) {
			nodes.push(
				el(
					'p',
					'zz-c-booking__times-title',
					{ role: 'status' },
					`${ formatRange( this.picked.checkIn, this.picked.checkOut, locale ) } · ${ nightsLabel( this.picked.nights, text ) }`
				),
				el(
					'p',
					'zz-c-booking__stay-facts',
					{},
					[
						fill( text.checkInAt, this.options.checkIn ),
						fill( text.checkOutAt, this.options.checkOut ),
					].join( ' · ' )
				)
			);
		} else {
			const day = this.checkIn
				? fill(
						text.pickLeave,
						new Intl.DateTimeFormat( locale, {
							weekday: 'long',
							day: 'numeric',
							month: 'long',
						} ).format( fromIso( this.checkIn ) )
					)
				: text.pickArrival;
			nodes.push(
				el(
					'p',
					'zz-c-booking__hint',
					{ role: 'status' },
					[ day, min ].filter( Boolean ).join( ' · ' )
				)
			);
		}
		this.hint.replaceChildren( ...nodes );
	}

	 
	taken( nights?: Night[] ): void {
		this.reset();
		if ( nights ) {
			this.merge( nights );
		}
		this.render( false );
		this.renderHint( this.text.datesTaken );
		this.hint.querySelector< HTMLElement >( '[role="alert"]' )?.focus?.();
		void this.show( this.month ).then( () =>
			this.renderHint( this.text.datesTaken )
		);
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
				this.months.querySelectorAll< HTMLElement >( '[data-day]' );
			target = ( event.key === 'Home' ? all[ 0 ] : all[ all.length - 1 ] )
				.dataset.day!;
		} else {
			return;
		}
		event.preventDefault();
		const last = shiftIso( shiftIso( this.month, 0, 2 ), -1 );
		if ( target < this.month || target > last ) {
			const forward = target > day;
			if (
				( forward && this.next.disabled ) ||
				( ! forward && this.prev.disabled )
			) {
				return;
			}
			void this.show( shiftIso( this.month, 0, forward ? 1 : -1 ) ).then(
				() => this.focusDay( target )
			);
			return;
		}
		this.focusDay( target );
	}

	private focusDay( day: string ): void {
		const next = this.months.querySelector< HTMLElement >(
			`[data-day="${ day }"]`
		);
		if ( ! next ) {
			return;
		}
		this.months
			.querySelectorAll( '[data-day]' )
			.forEach( ( b ) => b.setAttribute( 'tabindex', '-1' ) );
		next.setAttribute( 'tabindex', '0' );
		next.focus();
	}
}
