












import { oldName } from './legacy';
import {
	whenChatPart,
	type ChatPartConfig,
	type LiveHandle,
	type TalkHandle,
} from './chat-parts';

export const DAYS = [
	'mon',
	'tue',
	'wed',
	'thu',
	'fri',
	'sat',
	'sun',
] as const;

export interface DaySchedule {
	on: boolean;
	from: string;
	to: string;
}

export interface ChatConfig {
	triggers: {
		delay: number;
		scroll: number;
		exit: boolean;
		autoOpen: number;
		desktop: boolean;
		mobile: boolean;
	};
	schedule: {
		enabled: boolean;
		days: Record< ( typeof DAYS )[ number ], DaySchedule >;
		outside: 'hide' | 'offline';
		tz: string;
	};
	widget: {
		ctaMode: 'always' | 'until-click' | 'hover' | 'never';
		effect: string;
		hover: boolean;
		side: 'left' | 'right';
	};
	 
	live: ChatPartConfig | null;
	 
	talk?: ChatPartConfig | null;
}

 
const KEY_CTA = 'blubiq-chat-cta';
const KEY_SEEN = 'blubiq-chat-seen';
const KEY_AUTO = 'blubiq-chat-auto';






export function minutes( time: string ): number {
	const [ hours = '0', mins = '0' ] = time.split( ':' );
	return Math.min( 1440, Number( hours ) * 60 + Number( mins ) );
}








export function siteNow(
	tz: string,
	now: Date = new Date()
): { day: number; minutes: number } {
	const offset = /^([+-])(\d{2}):(\d{2})$/.exec( tz );
	if ( offset ) {
		const sign = offset[ 1 ] === '-' ? -1 : 1;
		const shifted = new Date(
			now.getTime() +
				sign *
					( Number( offset[ 2 ] ) * 60 + Number( offset[ 3 ] ) ) *
					60000
		);
		return {
			day: ( shifted.getUTCDay() + 6 ) % 7,
			minutes: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(),
		};
	}
	try {
		const parts = new Intl.DateTimeFormat( 'en-US', {
			timeZone: tz || 'UTC',
			weekday: 'short',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
		} ).formatToParts( now );
		const get = ( type: string ) =>
			parts.find( ( part ) => part.type === type )?.value ?? '';
		const day = [ 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun' ].indexOf(
			get( 'weekday' )
		);
		return {
			day: day < 0 ? 0 : day,
			minutes:
				( Number( get( 'hour' ) ) % 24 ) * 60 +
				Number( get( 'minute' ) ),
		};
	} catch {
		return {
			day: ( now.getDay() + 6 ) % 7,
			minutes: now.getHours() * 60 + now.getMinutes(),
		};
	}
}










export function isOpenNow(
	schedule: ChatConfig[ 'schedule' ],
	now: { day: number; minutes: number }
): boolean {
	if ( ! schedule.enabled ) {
		return true;
	}
	const today = schedule.days[ DAYS[ now.day ] ];
	const yesterday = schedule.days[ DAYS[ ( now.day + 6 ) % 7 ] ];
	if ( today?.on ) {
		const from = minutes( today.from );
		const to = minutes( today.to );
		if ( from < to && now.minutes >= from && now.minutes < to ) {
			return true;
		}
		if ( from >= to && now.minutes >= from ) {
			return true;
		}
	}
	if ( yesterday?.on ) {
		const from = minutes( yesterday.from );
		const to = minutes( yesterday.to );
		if ( from >= to && now.minutes < to ) {
			return true;
		}
	}
	return false;
}








export function withMessage(
	link: string,
	param: string,
	message: string
): string {
	const text = message.trim();
	if ( ! param || ! text ) {
		return link;
	}
	const value = encodeURIComponent( text );
	
	if ( link.startsWith( 'sms:' ) ) {
		return `${ link.split( '?' )[ 0 ] }?&body=${ value }`;
	}
	return `${ link }${ link.includes( '?' ) ? '&' : '?' }${ param }=${ value }`;
}






function store( storage: () => Storage ) {
	return {
		get( key: string ): string | null {
			try {
				return (
					storage().getItem( key ) ??
					storage().getItem( oldName( key ) )
				);
			} catch {
				return null;
			}
		},
		set( key: string, value: string ): void {
			try {
				storage().setItem( key, value );
			} catch {
				
			}
		},
	};
}






export function readConfig( doc: Document ): ChatConfig | null {
	const source = doc.getElementById( 'zz-chat-config' );
	if ( ! source ) {
		return null;
	}
	try {
		return JSON.parse( source.textContent ?? '' ) as ChatConfig;
	} catch {
		return null;
	}
}






export function initChat( view: Window ): void {
	const doc = view.document;
	const config = readConfig( doc );
	if ( ! config ) {
		return;
	}
	const root = doc.getElementById( 'zz-chat' );
	const toggle = root?.querySelector< HTMLButtonElement >(
		'[data-zz-chat-toggle]'
	);
	let live: LiveHandle | null = null;
	
	
	const busy = ( value: boolean ) => {
		root?.querySelectorAll( '[data-live]' ).forEach( ( button ) =>
			value
				? button.setAttribute( 'aria-busy', 'true' )
				: button.removeAttribute( 'aria-busy' )
		);
		if ( ! value && root?.classList.contains( 'is-open' ) ) {
			root.classList.remove( 'is-open' );
			toggle?.setAttribute( 'aria-expanded', 'false' );
		}
	};
	const liveConfig = config.live;
	if ( liveConfig ) {
		
		whenChatPart( view, 'live', ( start ) => {
			live = start( view, liveConfig, busy );
		} );
	}
	if ( ! root ) {
		return;
	}

	const mobile = view.matchMedia?.( '(max-width: 767px)' ).matches ?? false;
	if (
		( mobile && ! config.triggers.mobile ) ||
		( ! mobile && ! config.triggers.desktop )
	) {
		return;
	}

	const local = store( () => view.localStorage );
	const session = store( () => view.sessionStorage );
	const reduced = view.matchMedia?.( '(prefers-reduced-motion: reduce)' );

	
	const scrollTop = doc.querySelector< HTMLElement >(
		`.zz-scrolltop--bottom-${ config.widget.side }`
	);
	if ( scrollTop ) {
		const size = parseFloat(
			view.getComputedStyle( scrollTop ).getPropertyValue( 'height' )
		);
		root.style.setProperty(
			'--zz-chat-lift',
			`${ ( Number.isFinite( size ) && size > 0 ? size : 44 ) + 12 }px`
		);
	}

	
	if ( config.widget.ctaMode === 'until-click' && local.get( KEY_CTA ) ) {
		root.classList.add( 'is-cta-off' );
	}
	if ( session.get( KEY_SEEN ) ) {
		root.classList.add( 'is-seen' );
	}

	const windows = Array.from(
		root.querySelectorAll< HTMLElement >( '.zz-chat__window' )
	);
	let current: HTMLElement | null = null;
	
	const talkBox = windows.find( ( item ) =>
		item.hasAttribute( 'data-talk' )
	);
	let talk: TalkHandle | null = null;
	const talkConfig = config.talk;
	if ( talkBox && talkConfig ) {
		whenChatPart( view, 'talk', ( start ) => {
			talk = start( view, talkBox, talkConfig );
			
			if ( current === talkBox ) {
				talk?.open();
			}
		} );
	}

	const setOpen = ( open: boolean ) => {
		root.classList.toggle( 'is-open', open );
		toggle?.setAttribute( 'aria-expanded', open ? 'true' : 'false' );
		if ( open ) {
			root.classList.add( 'is-seen', 'is-cta-off' );
			session.set( KEY_SEEN, '1' );
			if ( config.widget.ctaMode === 'until-click' ) {
				local.set( KEY_CTA, '1' );
			}
		} else {
			closeWindow( false );
		}
	};

	






	const closeWindow = ( back: boolean, instant = false ) => {
		if ( ! current ) {
			return;
		}
		const leaving = current;
		current = null;
		talk?.close();
		const opener = root.querySelector< HTMLElement >(
			`[data-window="${ leaving.id }"]`
		);
		const done = () => {
			
			if ( leaving === current ) {
				return;
			}
			leaving.hidden = true;
			leaving.classList.remove( 'is-leaving' );
			if ( ! current ) {
				root.classList.remove( 'is-window' );
			}
		};
		if ( instant || reduced?.matches ) {
			done();
		} else {
			leaving.classList.add( 'is-leaving' );
			view.setTimeout( done, 160 );
		}
		if ( back ) {
			opener?.focus();
		}
	};

	const openWindow = ( id: string ) => {
		const target = windows.find( ( item ) => item.id === id );
		if ( ! target ) {
			return;
		}
		closeWindow( false, true );
		current = target;
		target.classList.remove( 'is-leaving' );
		target.hidden = false;
		if ( target.hasAttribute( 'data-talk' ) ) {
			talk?.open();
		}
		root.classList.add( 'is-open', 'is-window' );
		toggle?.setAttribute( 'aria-expanded', 'true' );
		target
			.querySelector< HTMLElement >(
				'textarea, .zz-chat__send, .zz-chat__wclose'
			)
			?.focus( { preventScroll: true } );
	};

	const track = ( type: string, uid: string ) => {
		doc.dispatchEvent(
			new CustomEvent( 'zz:chat', { detail: { channel: type, uid } } )
		);
		
		const layer = ( view as Window & { dataLayer?: unknown[] } ).dataLayer;
		if ( Array.isArray( layer ) ) {
			layer.push( { event: 'blubiq_chat_click', chat_channel: type } );
		}
	};

	const openLink = ( link: string ) => {
		if ( ! link ) {
			return;
		}
		if ( /^https?:/i.test( link ) ) {
			let external = true;
			try {
				external = new URL( link ).host !== view.location.host;
			} catch {
				external = true;
			}
			if ( external ) {
				view.open( link, '_blank', 'noopener' );
				return;
			}
		}
		view.location.href = link;
	};

	toggle?.addEventListener( 'click', () =>
		setOpen( ! root.classList.contains( 'is-open' ) )
	);

	
	if (
		config.widget.hover &&
		view.matchMedia?.( '(hover: hover) and (pointer: fine)' ).matches
	) {
		let leave = 0;
		root.addEventListener( 'mouseenter', () => {
			view.clearTimeout( leave );
			setOpen( true );
		} );
		root.addEventListener( 'mouseleave', () => {
			if ( current ) {
				return;
			}
			leave = view.setTimeout( () => setOpen( false ), 400 );
		} );
	}

	root.addEventListener( 'click', ( event ) => {
		const target = event.target as HTMLElement;
		const channel = target.closest< HTMLElement >(
			'[data-zz-chat-channel]'
		);
		if ( channel ) {
			const type = channel.dataset.zzChatChannel ?? '';
			track( type, channel.dataset.uid ?? '' );
			if ( channel.dataset.window ) {
				event.preventDefault();
				openWindow( channel.dataset.window );
				return;
			}
			if ( channel.hasAttribute( 'data-live' ) ) {
				event.preventDefault();
				
				if ( live?.open() && ! channel.hasAttribute( 'aria-busy' ) ) {
					setOpen( false );
				}
				return;
			}
			
			view.setTimeout( () => setOpen( false ), 150 );
			return;
		}
		if ( target.closest( '[data-zz-chat-close]' ) ) {
			closeWindow( true );
			setOpen( false );
			toggle?.focus();
			return;
		}
		const send = target.closest< HTMLAnchorElement >(
			'[data-zz-chat-send]'
		);
		if ( send && current ) {
			track( current.dataset.type ?? '', '' );
		}
	} );

	root.addEventListener( 'submit', ( event ) => {
		const form = ( event.target as HTMLElement ).closest(
			'[data-zz-chat-form]'
		);
		if ( ! form || ! current ) {
			return;
		}
		event.preventDefault();
		const message =
			form.querySelector< HTMLTextAreaElement >( 'textarea' )?.value ??
			'';
		openLink(
			withMessage(
				current.dataset.link ?? '',
				current.dataset.param ?? '',
				message
			)
		);
	} );

	
	root.addEventListener( 'keydown', ( event ) => {
		const target = event.target as HTMLElement;
		if (
			event.key === 'Enter' &&
			! event.shiftKey &&
			! event.isComposing &&
			target instanceof HTMLTextAreaElement
		) {
			event.preventDefault();
			target.form?.requestSubmit();
			return;
		}
		if ( event.key === 'Escape' && root.classList.contains( 'is-open' ) ) {
			if ( current ) {
				closeWindow( true );
				return;
			}
			setOpen( false );
			toggle?.focus();
		}
	} );

	
	doc.addEventListener( 'click', ( event ) => {
		if (
			root.classList.contains( 'is-open' ) &&
			! root.contains( event.target as Node )
		) {
			setOpen( false );
		}
	} );

	
	const offline = root.querySelector< HTMLElement >(
		'[data-zz-chat-offline]'
	);
	let allowed = true;
	const checkSchedule = () => {
		const open = isOpenNow(
			config.schedule,
			siteNow( config.schedule.tz )
		);
		if ( offline ) {
			offline.hidden = open;
		}
		allowed = open || config.schedule.outside === 'offline';
		if ( ! allowed ) {
			setOpen( false );
			root.classList.remove( 'is-in' );
			root.hidden = true;
		} else if ( shown ) {
			reveal();
		}
	};

	
	let shown = false;
	let fxTimer = 0;
	const reveal = () => {
		shown = true;
		if ( ! allowed || ! root.hidden ) {
			return;
		}
		root.hidden = false;
		const show = () => root.classList.add( 'is-in' );
		if ( reduced?.matches ) {
			show();
		} else {
			view.requestAnimationFrame( () =>
				view.requestAnimationFrame( show )
			);
		}
		startEffect();
		autoOpen();
	};

	const startEffect = () => {
		if (
			fxTimer ||
			reduced?.matches ||
			[ 'none', 'float' ].includes( config.widget.effect )
		) {
			return;
		}
		const play = () => {
			if ( root.classList.contains( 'is-open' ) ) {
				return;
			}
			root.classList.remove( 'is-fx' );
			
			view.requestAnimationFrame( () => root.classList.add( 'is-fx' ) );
		};
		view.setTimeout( play, 1200 );
		fxTimer = view.setInterval( play, 6000 );
	};

	const autoOpen = () => {
		const seconds = config.triggers.autoOpen;
		if ( ! seconds || session.get( KEY_AUTO ) ) {
			return;
		}
		view.setTimeout( () => {
			if ( root.hidden || session.get( KEY_AUTO ) ) {
				return;
			}
			session.set( KEY_AUTO, '1' );
			setOpen( true );
		}, seconds * 1000 );
	};

	checkSchedule();
	view.setInterval( checkSchedule, 60000 );

	const { delay, scroll, exit } = config.triggers;
	if ( ! delay && ! scroll && ! exit ) {
		reveal();
		return;
	}
	if ( delay ) {
		view.setTimeout( reveal, delay * 1000 );
	}
	if ( scroll ) {
		let queued = false;
		const check = () => {
			queued = false;
			const height = doc.documentElement.scrollHeight - view.innerHeight;
			const percent = height > 0 ? ( view.scrollY / height ) * 100 : 100;
			if ( percent >= scroll ) {
				view.removeEventListener( 'scroll', onScroll );
				reveal();
			}
		};
		const onScroll = () => {
			if ( ! queued ) {
				queued = true;
				view.requestAnimationFrame( check );
			}
		};
		view.addEventListener( 'scroll', onScroll, { passive: true } );
		check();
	}
	if ( exit ) {
		
		doc.addEventListener( 'mouseout', function leave( event ) {
			if ( ! event.relatedTarget && event.clientY <= 0 ) {
				doc.removeEventListener( 'mouseout', leave );
				reveal();
			}
		} );
		
		if ( mobile ) {
			let last = view.scrollY;
			const up = () => {
				const y = view.scrollY;
				if ( last - y > 120 && y > view.innerHeight / 2 ) {
					view.removeEventListener( 'scroll', up );
					reveal();
				}
				last = y;
			};
			view.addEventListener( 'scroll', up, { passive: true } );
		}
	}
}
