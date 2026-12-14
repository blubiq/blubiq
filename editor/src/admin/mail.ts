












import { __, _n, sprintf } from '../i18n';






function join( parts: string[] ): string {
	if ( parts.length < 2 ) {
		return parts[ 0 ] ?? '';
	}
	return sprintf(
		/* translators: 1: Comma-separated list, 2: Last item. */
		__( '%1$s and %2$s', 'blubiq' ),
		parts.slice( 0, -1 ).join( ', ' ),
		parts[ parts.length - 1 ]
	);
}









export function durationWords( value: number ): string {
	const days = Math.max(
		0,
		Math.floor( Number.isFinite( value ) ? value : 0 )
	);
	const parts: string[] = [];
	let rest = days;
	if ( rest >= 365 ) {
		const years = Math.floor( rest / 365 );
		rest %= 365;
		parts.push(
			/* translators: %d: Number of years. */
			sprintf( _n( '%d year', '%d years', years, 'blubiq' ), years )
		);
	}
	if ( days >= 30 && rest >= 30 ) {
		const months = Math.floor( rest / 30 );
		rest %= 30;
		parts.push(
			/* translators: %d: Number of months. */
			sprintf( _n( '%d month', '%d months', months, 'blubiq' ), months )
		);
	}
	if ( days < 30 && rest >= 7 ) {
		const weeks = Math.floor( rest / 7 );
		rest %= 7;
		parts.push(
			sprintf(
				/* translators: %d: Number of weeks. */
				_n( '%d week', '%d weeks', weeks, 'blubiq' ),
				weeks
			)
		);
	}
	if ( rest > 0 || ! parts.length ) {
		parts.push(
			/* translators: %d: Number of days. */
			sprintf( _n( '%d day', '%d days', rest, 'blubiq' ), rest )
		);
	}
	return join( parts );
}






export function detectPlatform( text: string ): string {
	let url: URL;
	try {
		url = new URL( text.trim() );
	} catch {
		return '';
	}
	const host = url.hostname.toLowerCase();
	const path = url.pathname;
	const ends = ( suffix: string ) =>
		host === suffix || host.endsWith( `.${ suffix }` );
	if ( host === 'hooks.slack.com' ) {
		return 'slack';
	}
	if (
		( ends( 'discord.com' ) || ends( 'discordapp.com' ) ) &&
		path.startsWith( '/api/webhooks/' )
	) {
		return 'discord';
	}
	if (
		[
			'webhook.office.com',
			'logic.azure.com',
			'powerautomate.com',
			'api.powerplatform.com',
		].some( ends )
	) {
		return 'teams';
	}
	const exact: Record< string, string > = {
		'chat.googleapis.com': 'googlechat',
		'api.telegram.org': 'telegram',
		'ntfy.sh': 'ntfy',
		'hooks.zapier.com': 'zapier',
	};
	if ( exact[ host ] ) {
		return exact[ host ];
	}
	if ( /^hook\.([a-z0-9-]+\.)?(make|integromat)\.com$/.test( host ) ) {
		return 'make';
	}
	if ( ends( 'n8n.cloud' ) || /^\/webhook(-test)?\//.test( path ) ) {
		return 'n8n';
	}
	if (
		ends( 'rocket.chat' ) ||
		/^\/hooks\/[A-Za-z0-9]+\/[A-Za-z0-9]+\/?$/.test( path )
	) {
		return 'rocketchat';
	}
	if (
		ends( 'cloud.mattermost.com' ) ||
		/^\/hooks\/[a-z0-9]{26}\/?$/.test( path )
	) {
		return 'mattermost';
	}
	return '';
}







export function ruleMatches( form: HTMLFormElement, rule: string ): boolean {
	const [ name, values = '' ] = rule.split( ':' );
	const field = form.elements.namedItem( name ) as HTMLSelectElement | null;
	return !! field && values.split( ',' ).includes( field.value );
}

function conditions( form: HTMLFormElement ): void {
	const apply = () => {
		form.querySelectorAll< HTMLElement >(
			'[data-zz-when], [data-zz-unless]'
		).forEach( ( element ) => {
			const when = element.dataset.zzWhen;
			const unless = element.dataset.zzUnless;
			element.hidden =
				( when !== undefined && ! ruleMatches( form, when ) ) ||
				( unless !== undefined && ruleMatches( form, unless ) );
		} );
	};
	form.addEventListener( 'change', apply );
	apply();
}

function webhookForm( form: HTMLFormElement ): void {
	const platform = form.elements.namedItem(
		'platform'
	) as HTMLSelectElement | null;
	if ( ! platform ) {
		return;
	}
	const url = form.elements.namedItem( 'url' ) as HTMLInputElement | null;
	const help = form.querySelector< HTMLElement >( '[data-zz-help]' );
	const describe = () => {
		if ( help ) {
			help.textContent =
				platform.selectedOptions[ 0 ]?.dataset.help ?? '';
		}
	};
	platform.addEventListener( 'change', describe );
	url?.addEventListener( 'input', () => {
		const found = detectPlatform( url.value );
		if ( found && found !== platform.value ) {
			platform.value = found;
			platform.dispatchEvent( new Event( 'change', { bubbles: true } ) );
		}
	} );
	describe();
}

function recipients( list: HTMLElement ): void {
	const add = list.querySelector< HTMLButtonElement >( '[data-zz-list-add]' );
	const max = Number( add?.dataset.zzListMax ?? 10 );
	const items = () =>
		list.querySelectorAll< HTMLElement >( '[data-zz-list-item]' );
	const refresh = () => {
		if ( add ) {
			add.disabled = items().length >= max;
		}
	};
	add?.addEventListener( 'click', () => {
		const all = items();
		const last = all[ all.length - 1 ];
		if ( ! last || all.length >= max ) {
			return;
		}
		const copy = last.cloneNode( true ) as HTMLElement;
		const input = copy.querySelector( 'input' );
		const label = copy.querySelector( 'label' );
		if ( input ) {
			input.value = '';
			input.id = `${ input.id.replace( /-\d+$/, '' ) }-${ Date.now() }`;
			label?.setAttribute( 'for', input.id );
		}
		last.after( copy );
		input?.focus();
		refresh();
	} );
	list.addEventListener( 'click', ( event ) => {
		const button = ( event.target as HTMLElement ).closest(
			'[data-zz-list-remove]'
		);
		const item = button?.closest< HTMLElement >( '[data-zz-list-item]' );
		if ( ! item ) {
			return;
		}
		
		if ( items().length > 1 ) {
			item.remove();
		} else {
			const input = item.querySelector( 'input' );
			if ( input ) {
				input.value = '';
			}
		}
		refresh();
		add?.focus();
	} );
	refresh();
}

function durations( root: HTMLElement ): void {
	root.querySelectorAll< HTMLInputElement >(
		'[data-zz-duration-input]'
	).forEach( ( input ) => {
		const output =
			input.parentElement?.querySelector< HTMLElement >(
				'[data-zz-duration]'
			);
		const update = () => {
			if ( output ) {
				output.textContent =
					input.value.trim() === ''
						? ''
						: durationWords( Number( input.value ) );
			}
		};
		input.addEventListener( 'input', update );
		update();
	} );
}







function mailerSearch( root: HTMLElement ): void {
	const input = root.querySelector< HTMLInputElement >(
		'[data-zz-mail-search]'
	);
	const grid = root.querySelector< HTMLElement >( '[data-zz-mail-grid]' );
	if ( ! input || ! grid ) {
		return;
	}
	const empty = root.querySelector< HTMLElement >( '[data-zz-mail-empty]' );
	const cards = [
		...grid.querySelectorAll< HTMLElement >( '[data-zz-mail-name]' ),
	];
	input.addEventListener( 'input', () => {
		const needle = input.value.trim().toLowerCase();
		let shown = 0;
		cards.forEach( ( card ) => {
			const match =
				! needle ||
				( card.dataset.zzMailName ?? '' )
					.toLowerCase()
					.includes( needle );
			card.hidden = ! match;
			if ( match ) {
				shown++;
			}
		} );
		if ( empty ) {
			empty.hidden = shown > 0;
		}
	} );
}

export function initMail( root: HTMLElement ): void {
	mailerSearch( root );
	const forms = new Set< HTMLFormElement >();
	root.querySelectorAll< HTMLElement >(
		'[data-zz-when], [data-zz-unless]'
	).forEach( ( element ) => {
		const form = element.closest( 'form' );
		if ( form ) {
			forms.add( form );
		}
	} );
	forms.forEach( conditions );
	root.querySelectorAll< HTMLFormElement >(
		'form[data-zz-webhook-form]'
	).forEach( webhookForm );
	root.querySelectorAll< HTMLElement >( '[data-zz-list]' ).forEach(
		recipients
	);
	durations( root );
}
