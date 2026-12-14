
















import { setLoading } from '../ui/loading';
import { __, _n, sprintf } from '../i18n';
import { reducedMotion } from '../ui/easing';
import { placeTooltip } from '../ui/tooltipPlacement';
import { ADMIN_ICONS } from './icons';
import { COPY_MS } from '../ui/CopyButton';
import { markCopied } from './copyField';
import { flashTip } from './tips';
import { SAVED_EVENT } from './dirtySections';

 
export const VERIFY_ACTION = 'blubiq_integration_verify';

 
export const AUTO_CLOSE = 5;

 
export interface VerifyResult {
	ok: boolean;
	message: string;
	detail?: string;
	reply?: string;
	 
	hint?: string;
	 
	warning?: string;
	state?: { tone: string; label: string };
	saved?: boolean;
}







export const autoCloses = ( result: VerifyResult ): boolean =>
	result.ok && ! result.warning;








export const settingsSaved = ( result: VerifyResult ): boolean =>
	!! result.state;







export const searchable = ( text: string ): string =>
	text
		.normalize( 'NFD' )
		.replace( /[̀-ͯ]/g, '' )
		.toLowerCase()
		.replace( /[\s\-_.]+/g, '' );










export function matchesFilter(
	card: { category: string; name: string },
	category: string,
	query: string
): boolean {
	return (
		( category === '' || card.category === category ) &&
		searchable( card.name ).includes( searchable( query ) )
	);
}







export const simulatedProgress = ( elapsed: number ): number =>
	Math.max( 0, Math.min( 90, 5 + 85 * ( 1 - Math.exp( -elapsed / 1500 ) ) ) );








export function readResult( status: number, body: string ): VerifyResult {
	try {
		const data = JSON.parse( body ) as Partial< VerifyResult > | null;
		if ( data && typeof data.ok === 'boolean' && data.message ) {
			return data as VerifyResult;
		}
	} catch {}
	const text = body
		.replace( /<[^>]*>/g, ' ' )
		.replace( /\s+/g, ' ' )
		.trim()
		.slice( 0, 400 );
	return {
		ok: false,
		message: __(
			'The site didn’t respond as expected: the settings may not be saved. Reload the page and try again.',
			'blubiq'
		),
		detail: [ `HTTP ${ status || '-' }`, text ]
			.filter( Boolean )
			.join( '\n' ),
	};
}







export async function copyText( text: string ): Promise< boolean > {
	try {
		if ( window.navigator.clipboard?.writeText ) {
			await window.navigator.clipboard.writeText( text );
			return true;
		}
	} catch {}
	const area = document.createElement( 'textarea' );
	area.value = text;
	area.setAttribute( 'readonly', '' );
	area.style.position = 'fixed';
	area.style.opacity = '0';
	document.body.append( area );
	area.select();
	let done = false;
	try {
		done = document.execCommand( 'copy' );
	} catch {}
	area.remove();
	return done;
}

 
function infoTips( root: HTMLElement ): { close: () => void } {
	let open: { button: HTMLElement; tip: HTMLElement } | null = null;

	const place = () => {
		if ( ! open ) {
			return;
		}
		const { button, tip } = open;
		const target = button.getBoundingClientRect();
		const spot = placeTooltip( {
			target,
			size: { width: tip.offsetWidth, height: tip.offsetHeight },
			screen: {
				width: document.documentElement.clientWidth,
				height: window.innerHeight,
			},
			side: 'bottom',
		} );
		
		
		const probe = document.createElement( 'span' );
		probe.style.cssText =
			'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden';
		tip.after( probe );
		const corner = probe.getBoundingClientRect();
		probe.remove();
		tip.style.left = `${ spot.x - corner.left }px`;
		tip.style.top = `${ spot.y - corner.top }px`;
		tip.dataset.side = spot.side;
		tip.style.setProperty( '--zz-tip-along', `${ spot.along }px` );
		const origin: Record< string, string > = {
			bottom: `${ spot.along }px 0`,
			top: `${ spot.along }px 100%`,
			left: `100% ${ spot.along }px`,
			right: `0 ${ spot.along }px`,
		};
		tip.style.setProperty( '--zz-tip-origin', origin[ spot.side ] );
	};

	const close = ( focus = false ) => {
		if ( ! open ) {
			return;
		}
		open.tip.classList.remove( 'is-open' );
		open.button.setAttribute( 'aria-expanded', 'false' );
		if ( focus ) {
			open.button.focus();
		}
		open = null;
	};

	const show = ( button: HTMLElement, tip: HTMLElement ) => {
		close();
		open = { button, tip };
		tip.classList.add( 'is-open' );
		button.setAttribute( 'aria-expanded', 'true' );
		place();
	};

	root.querySelectorAll< HTMLElement >( '[data-zz-info]' ).forEach(
		( button ) => {
			const tip = document.getElementById( button.dataset.zzInfo ?? '' );
			if ( ! tip ) {
				return;
			}
			tip.classList.add( 'is-tip' );
			if ( ! tip.querySelector( '.zz-help__arrow' ) ) {
				const arrow = document.createElement( 'span' );
				arrow.className = 'zz-help__arrow';
				arrow.setAttribute( 'aria-hidden', 'true' );
				tip.append( arrow );
			}
			button.addEventListener( 'click', () => {
				if ( open?.button === button ) {
					close();
				} else {
					show( button, tip );
				}
			} );
		}
	);

	document.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Escape' && open ) {
			event.preventDefault();
			close( true );
		}
	} );
	document.addEventListener( 'pointerdown', ( event ) => {
		const target = event.target as Node;
		if (
			open &&
			! open.button.contains( target ) &&
			! open.tip.contains( target )
		) {
			close();
		}
	} );
	root.addEventListener( 'focusout', ( event ) => {
		const next = event.relatedTarget as Node | null;
		if (
			open &&
			next &&
			! open.button.contains( next ) &&
			! open.tip.contains( next )
		) {
			close();
		}
	} );
	window.addEventListener( 'scroll', place, true );
	window.addEventListener( 'resize', place );
	return { close: () => close() };
}

 
function integrationFilter( root: HTMLElement ): void {
	const box = root.querySelector< HTMLElement >( '[data-zz-int]' );
	if ( ! box ) {
		return;
	}
	const chips = [
		...box.querySelectorAll< HTMLButtonElement >( '[data-zz-int-filter]' ),
	];
	const search = box.querySelector< HTMLInputElement >(
		'[data-zz-int-search]'
	);
	const cards = [
		...box.querySelectorAll< HTMLElement >( '[data-zz-int-card]' ),
	];
	const empty = box.querySelector< HTMLElement >( '[data-zz-int-empty]' );
	const status = box.querySelector< HTMLElement >( '[data-zz-int-status]' );
	let category = '';
	let announce = 0;

	const apply = () => {
		const query = search?.value ?? '';
		let shown = 0;
		cards.forEach( ( card ) => {
			const visible = matchesFilter(
				{
					category: card.dataset.zzIntCategory ?? '',
					name: card.dataset.zzIntName ?? '',
				},
				category,
				query
			);
			card.hidden = ! visible;
			shown += visible ? 1 : 0;
		} );
		if ( empty ) {
			empty.hidden = shown > 0;
		}
		window.clearTimeout( announce );
		announce = window.setTimeout( () => {
			if ( status ) {
				status.textContent = sprintf(
					/* translators: %d: Number of integrations shown. */
					_n( '%d integration', '%d integrations', shown, 'blubiq' ),
					shown
				);
			}
		}, 500 );
	};

	
	const list = chips[ 0 ]?.parentElement;
	const mark = list ? document.createElement( 'span' ) : null;
	const place = ( chip: HTMLElement ) => {
		if ( mark ) {
			Object.assign( mark.style, {
				left: `${ chip.offsetLeft }px`,
				top: `${ chip.offsetTop }px`,
				width: `${ chip.offsetWidth }px`,
				height: `${ chip.offsetHeight }px`,
			} );
		}
	};
	if ( list && mark ) {
		mark.className = 'zz-slider-mark';
		mark.setAttribute( 'aria-hidden', 'true' );
		list.prepend( mark );
		const first = chips.find(
			( chip ) => chip.getAttribute( 'aria-pressed' ) === 'true'
		);
		if ( first ) {
			mark.style.transition = 'none';
			place( first );
			
			if ( typeof ResizeObserver !== 'undefined' ) {
				new ResizeObserver( () => {
					const current = chips.find(
						( chip ) =>
							chip.getAttribute( 'aria-pressed' ) === 'true'
					);
					if ( current ) {
						place( current );
					}
				} ).observe( list );
			}
			window.requestAnimationFrame( () => {
				mark.style.transition = '';
			} );
		}
	}

	chips.forEach( ( chip ) =>
		chip.addEventListener( 'click', () => {
			category = chip.dataset.zzIntFilter ?? '';
			chips.forEach( ( item ) => {
				item.setAttribute( 'aria-pressed', String( item === chip ) );
				if ( item === chip ) {
					item.dataset.active = 'true';
				} else {
					delete item.dataset.active;
				}
			} );
			place( chip );
			apply();
		} )
	);
	search?.addEventListener( 'input', apply );
}










export function stickyTop(
	sticky: HTMLElement,
	bar: HTMLElement | null,
	nav: HTMLElement | null
): number {
	const view = sticky.ownerDocument.defaultView ?? window;
	let top =
		bar && view.getComputedStyle( bar ).position === 'fixed'
			? bar.offsetHeight
			: 0;
	if ( nav && view.getComputedStyle( nav ).position === 'sticky' ) {
		const menu = nav.getBoundingClientRect();
		const box = sticky.getBoundingClientRect();
		
		if ( menu.left < box.right && menu.right > box.left ) {
			top =
				Math.max(
					top,
					parseFloat( view.getComputedStyle( nav ).top ) || 0
				) + nav.offsetHeight;
		}
	}
	return top;
}







function stickyFilter( root: HTMLElement ): void {
	const box = root.querySelector< HTMLElement >( '[data-zz-int]' );
	const tools = box?.querySelector< HTMLElement >( '.zz-int__tools' );
	const chips = box?.querySelector< HTMLElement >( '.zz-int__chips' );
	if ( ! box || ! tools || ! chips ) {
		return;
	}
	const doc = root.ownerDocument;
	const view = doc.defaultView ?? window;
	let frame = 0;
	const update = () => {
		frame = 0;
		
		const sticky =
			view.getComputedStyle( tools ).display === 'contents'
				? chips
				: tools;
		const other = sticky === tools ? chips : tools;
		other.classList.remove( 'is-stuck' );
		
		if ( sticky.getClientRects().length === 0 ) {
			return;
		}
		const top = stickyTop(
			sticky,
			doc.getElementById( 'wpadminbar' ),
			root.querySelector< HTMLElement >( '.zz-admin-nav' )
		);
		box.style.setProperty( '--zz-int-top', `${ top }px` );
		sticky.classList.toggle(
			'is-stuck',
			view.scrollY > 0 && sticky.getBoundingClientRect().top <= top + 1
		);
	};
	const schedule = () => {
		if ( ! frame ) {
			frame = view.requestAnimationFrame( update );
		}
	};
	view.addEventListener( 'scroll', schedule, { passive: true } );
	view.addEventListener( 'resize', schedule );
	update();
}








export function updateCard( card: HTMLElement, result: VerifyResult ): void {
	if ( result.state ) {
		const { tone, label } = result.state;
		card.classList.remove( 'is-ok', 'is-warning', 'is-error' );
		card.classList.add( `is-${ tone }` );
		const badge = card.querySelector< HTMLElement >( '.zz-admin-badge' );
		if ( badge ) {
			badge.className = `zz-admin-badge is-${ tone }`;
			badge.textContent = label;
		}
	}
	const error = card.querySelector< HTMLElement >( '[data-zz-int-error]' );
	if ( error ) {
		error.textContent = result.ok ? '' : ( result.reply ?? result.message );
		error.hidden = result.ok;
	}
	const disconnect = card.querySelector< HTMLElement >(
		'[data-zz-int-disconnect]'
	);
	if ( disconnect && typeof result.saved === 'boolean' ) {
		disconnect.hidden = ! result.saved;
	}
	
	const issue = card.querySelector< HTMLElement >(
		'[data-zz-int-doi-issue]'
	);
	const issueText = issue?.querySelector< HTMLElement >(
		'[data-zz-int-doi-text]'
	);
	if ( issue && issueText ) {
		issueText.textContent = result.ok ? ( result.warning ?? '' ) : '';
		issue.hidden = ! issueText.textContent;
	}
	if ( result.saved ) {
		card.querySelectorAll< HTMLInputElement >(
			'input[type="password"]'
		).forEach( ( input ) => {
			if ( input.value !== '' ) {
				input.value = '';
				input.placeholder = __(
					'Saved: leave empty to keep it unchanged',
					'blubiq'
				);
			}
		} );
	}
}

 
function verifyDialog( root: HTMLElement ): void {
	const dialog =
		root.querySelector< HTMLDialogElement >( '[data-zz-verify]' );
	const box = root.querySelector< HTMLElement >( '[data-zz-int]' );
	const ajax = box?.dataset.zzAjax ?? '';
	if (
		! dialog ||
		typeof dialog.showModal !== 'function' ||
		! ajax ||
		typeof window.fetch !== 'function'
	) {
		return;
	}
	const part = < T extends HTMLElement >( name: string ) =>
		dialog.querySelector< T >( `[data-zz-verify-${ name }]` ) as T;
	const logo = part( 'logo' );
	const title = part( 'title' );
	const bar = part( 'bar' );
	const status = part( 'status' );
	const hint = part( 'hint' );
	const warning = part( 'warning' );
	const warningText = part( 'warning-text' );
	const detail = part( 'detail' );
	const log = part( 'log' );
	const copy = part< HTMLButtonElement >( 'copy' );
	const copyLabel = part( 'copy-label' );
	const closeButton = part< HTMLButtonElement >( 'close' );
	let ticker = 0;
	let countdown = 0;
	let back: HTMLElement | null = null;

	const progress = ( value: number ) => {
		bar.style.setProperty( '--zz-progress', `${ value }%` );
		bar.setAttribute( 'aria-valuenow', String( Math.round( value ) ) );
	};
	const icon = ( name: string ) =>
		`<span class="zz-icon" style="--zz-icon-size:20px" aria-hidden="true">${
			ADMIN_ICONS[ name ] ?? ''
		}</span>`;
	const stop = () => {
		window.clearInterval( ticker );
		window.clearInterval( countdown );
	};

	const finish = ( result: VerifyResult, card: HTMLElement | null ) => {
		window.clearInterval( ticker );
		progress( 100 );
		if ( card ) {
			updateCard( card, result );
		}
		window.setTimeout(
			() => {
				dialog.classList.add( result.ok ? 'is-ok' : 'is-error' );
				dialog.classList.toggle(
					'is-warning',
					result.ok && !! result.warning
				);
				status.innerHTML = icon(
					result.ok ? 'circle-check' : 'triangle-alert'
				);
				const text = document.createElement( 'span' );
				text.textContent = result.message;
				status.append( text );
				if ( hint && ! result.ok && result.hint ) {
					hint.textContent = result.hint;
					hint.hidden = false;
				}
				if ( warning && warningText && result.ok && result.warning ) {
					warningText.textContent = result.warning;
					warning.hidden = false;
				}
				if ( ! result.ok && result.detail ) {
					log.textContent = result.detail;
					detail.hidden = false;
					copy.hidden = false;
				}
				if ( autoCloses( result ) && dialog.open ) {
					let left = AUTO_CLOSE;
					const label = () => {
						closeButton.textContent = sprintf(
							/* translators: %d: Seconds before the window closes by itself. */
							__( 'Close (%d)', 'blubiq' ),
							left
						);
					};
					label();
					countdown = window.setInterval( () => {
						left -= 1;
						if ( left <= 0 ) {
							dialog.close();
						} else {
							label();
						}
					}, 1000 );
				}
			},
			reducedMotion() ? 0 : 300
		);
	};

	const run = async ( form: HTMLFormElement ) => {
		const card = form.closest< HTMLElement >( '[data-zz-int-card]' );
		const name = card?.dataset.zzIntName ?? '';
		const submit = form.querySelector< HTMLButtonElement >(
			'[data-zz-int-submit]'
		);
		stop();
		back = submit;
		dialog.classList.remove( 'is-ok', 'is-error', 'is-warning' );
		logo.innerHTML =
			card?.querySelector( '.zz-mail__logo' )?.outerHTML ?? '';
		title.textContent = sprintf(
			/* translators: %s: Service name. */
			__( 'Check of %s', 'blubiq' ),
			name
		);
		status.textContent = sprintf(
			/* translators: %s: Service name. */
			__(
				'Saving the settings and checking the connection with %s…',
				'blubiq'
			),
			name
		);
		detail.hidden = true;
		copy.hidden = true;
		log.textContent = '';
		if ( hint ) {
			hint.hidden = true;
			hint.textContent = '';
		}
		if ( warning && warningText ) {
			warning.hidden = true;
			warningText.textContent = '';
		}
		copyLabel.textContent = __( 'Copy the details', 'blubiq' );
		closeButton.textContent = __( 'Close', 'blubiq' );
		progress( 0 );
		dialog.showModal();
		closeButton.focus();
		const started = Date.now();
		progress( simulatedProgress( 0 ) );
		ticker = window.setInterval(
			() => progress( simulatedProgress( Date.now() - started ) ),
			reducedMotion() ? 600 : 120
		);
		if ( submit ) {
			submit.disabled = true;
			setLoading( submit, true );
		}
		const data = new FormData( form );
		data.set( 'action', VERIFY_ACTION );
		let result: VerifyResult;
		try {
			const response = await window.fetch( ajax, {
				method: 'POST',
				body: data,
				credentials: 'same-origin',
			} );
			result = readResult( response.status, await response.text() );
		} catch ( error ) {
			result = {
				ok: false,
				message: __(
					'I can’t reach the site: check the connection and try again.',
					'blubiq'
				),
				detail: String( error ),
			};
		}
		if ( submit ) {
			submit.disabled = false;
			setLoading( submit, false );
		}
		finish( result, card );
		
		if ( settingsSaved( result ) ) {
			form.dispatchEvent(
				new CustomEvent( SAVED_EVENT, { bubbles: true } )
			);
		}
	};

	root.querySelectorAll< HTMLFormElement >( '[data-zz-int-form]' ).forEach(
		( form ) =>
			form.addEventListener( 'submit', ( event ) => {
				event.preventDefault();
				run( form );
			} )
	);
	closeButton.addEventListener( 'click', () => dialog.close() );
	dialog.addEventListener( 'click', ( event ) => {
		if ( event.target === dialog ) {
			dialog.close();
		}
	} );
	dialog.addEventListener( 'close', () => {
		stop();
		closeButton.textContent = __( 'Close', 'blubiq' );
		if ( back?.isConnected ) {
			back.focus();
		}
	} );
	copy.addEventListener( 'click', async () => {
		const done = await copyText( log.textContent ?? '' );
		if ( done ) {
			markCopied( copy );
			return;
		}
		
		const range = document.createRange();
		range.selectNodeContents( log );
		const selection = log.ownerDocument.defaultView?.getSelection();
		selection?.removeAllRanges();
		selection?.addRange( range );
		flashTip(
			copy,
			__( 'Not copied: select the text and press Ctrl/Cmd+C', 'blubiq' ),
			COPY_MS,
			''
		);
	} );
}








export const captchaTopic = (
	wanted: string | undefined,
	topics: string[]
): string =>
	wanted && topics.includes( wanted ) ? wanted : ( topics[ 0 ] ?? '' );









export function topicStep(
	index: number,
	count: number,
	key: string
): number | null {
	if ( count < 1 ) {
		return null;
	}
	switch ( key ) {
		case 'ArrowDown':
		case 'ArrowRight':
			return ( index + 1 ) % count;
		case 'ArrowUp':
		case 'ArrowLeft':
			return ( index - 1 + count ) % count;
		case 'Home':
			return 0;
		case 'End':
			return count - 1;
	}
	return null;
}











function captchaDialog( root: HTMLElement ): void {
	const dialog = root.querySelector< HTMLDialogElement >(
		'[data-zz-captcha-dialog]'
	);
	if ( ! dialog || typeof dialog.showModal !== 'function' ) {
		return;
	}
	const list = dialog.querySelector< HTMLElement >(
		'[data-zz-captcha-list]'
	);
	const main = dialog.querySelector< HTMLElement >(
		'[data-zz-captcha-main]'
	);
	const items = [
		...dialog.querySelectorAll< HTMLButtonElement >(
			'[data-zz-captcha-item]'
		),
	];
	const panels = [
		...dialog.querySelectorAll< HTMLElement >( '[data-zz-captcha-panel]' ),
	];
	const topics = items.map( ( item ) => item.dataset.zzCaptchaItem ?? '' );
	let flash = 0;

	
	const reveal = ( item: HTMLElement ) => {
		if ( ! list ) {
			return;
		}
		const box = list.getBoundingClientRect();
		const spot = item.getBoundingClientRect();
		if ( spot.top < box.top ) {
			list.scrollTop -= box.top - spot.top + 8;
		} else if ( spot.bottom > box.bottom ) {
			list.scrollTop += spot.bottom - box.bottom + 8;
		}
		if ( spot.left < box.left ) {
			list.scrollLeft -= box.left - spot.left + 18;
		} else if ( spot.right > box.right ) {
			list.scrollLeft += spot.right - box.right + 18;
		}
	};

	const show = ( wanted: string | undefined, focus = false ) => {
		const topic = captchaTopic( wanted, topics );
		items.forEach( ( item ) => {
			if ( item.dataset.zzCaptchaItem === topic ) {
				item.setAttribute( 'aria-current', 'true' );
			} else {
				item.removeAttribute( 'aria-current' );
			}
		} );
		panels.forEach( ( panel ) => {
			panel.hidden = panel.dataset.zzCaptchaPanel !== topic;
		} );
		if ( main ) {
			main.scrollTop = 0;
		}
		const item = items[ topics.indexOf( topic ) ];
		if ( item ) {
			reveal( item );
			if ( focus ) {
				item.focus();
			}
		}
	};

	
	root.addEventListener( 'click', ( event ) => {
		const opener = ( event.target as HTMLElement ).closest< HTMLElement >(
			'[data-zz-captcha-topic]'
		);
		if ( ! opener ) {
			return;
		}
		if ( ! dialog.open ) {
			dialog.showModal();
		}
		show( opener.dataset.zzCaptchaTopic, true );
	} );

	dialog.addEventListener( 'click', ( event ) => {
		const target = event.target as HTMLElement;
		const item = target.closest< HTMLElement >( '[data-zz-captcha-item]' );
		if ( item ) {
			show( item.dataset.zzCaptchaItem );
			return;
		}
		const jump = target.closest< HTMLElement >( '[data-zz-captcha-show]' );
		if ( jump ) {
			show( jump.dataset.zzCaptchaShow, true );
			return;
		}
		const link = target.closest< HTMLAnchorElement >(
			'a[data-zz-captcha-goto]'
		);
		const card = link
			? root.ownerDocument.getElementById(
					( link.getAttribute( 'href' ) ?? '' ).replace( /^#/, '' )
				)
			: null;
		if ( ! card ) {
			return;
		}
		event.preventDefault();
		dialog.close();
		card.focus( { preventScroll: true } );
		card.scrollIntoView?.( {
			behavior: reducedMotion() ? 'auto' : 'smooth',
			block: 'center',
		} );
		
		card.classList.remove( 'is-flash' );
		card.getBoundingClientRect();
		card.classList.add( 'is-flash' );
		window.clearTimeout( flash );
		flash = window.setTimeout(
			() => card.classList.remove( 'is-flash' ),
			2000
		);
	} );

	list?.addEventListener( 'keydown', ( event ) => {
		const index = items.indexOf( event.target as HTMLButtonElement );
		const next =
			index < 0 ? null : topicStep( index, items.length, event.key );
		if ( next === null ) {
			return;
		}
		event.preventDefault();
		show( topics[ next ], true );
	} );
}






export function initForms( wrap: HTMLElement ): void {
	const root = wrap.matches( '[data-zz-forms]' )
		? wrap
		: wrap.querySelector< HTMLElement >( '[data-zz-forms]' );
	if ( ! root ) {
		return;
	}
	root.querySelectorAll< HTMLElement >( '[data-zz-js]' ).forEach(
		( element ) => {
			element.hidden = false;
		}
	);
	root.querySelectorAll< HTMLElement >( '[data-zz-nojs]' ).forEach(
		( element ) => {
			element.hidden = true;
		}
	);
	infoTips( root );
	integrationFilter( root );
	stickyFilter( root );
	verifyDialog( root );
	captchaDialog( root );
}
