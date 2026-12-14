









import { __, sprintf } from '../../i18n';
import { Trash2 } from 'lucide-static';
import { newId, notify } from './popup';
import {
	checkProfile,
	detectNetwork,
	mainDomain,
	type Network,
	withScheme,
} from './social';






function setup( box: HTMLElement ): void {
	const textarea = box.querySelector< HTMLTextAreaElement >( 'textarea' );
	const template = box.querySelector< HTMLTemplateElement >(
		'template[data-zz-seo-profile-row]'
	);
	const list = box.querySelector< HTMLElement >( '.zz-seo-profiles__list' );
	const add = box.querySelector< HTMLButtonElement >(
		'[data-zz-seo-profile-add]'
	);
	if ( ! textarea || ! template || ! list || ! add ) {
		return;
	}
	const max = Number( box.dataset.max ) || 20;
	const networks: Network[] = Array.from(
		template.content.querySelectorAll< HTMLOptionElement >( 'option' )
	)
		.filter( ( option ) => option.value )
		.map( ( option ) => ( {
			id: option.value,
			name: option.textContent?.trim() ?? option.value,
			domains: ( option.dataset.domains ?? '' )
				.split( ' ' )
				.filter( Boolean ),
			open: option.dataset.open === '1',
		} ) );
	const networkOf = ( id: string ) =>
		networks.find( ( network ) => network.id === id );

	
	let silent = false;
	
	let synced = textarea.value;

	const rows = () =>
		Array.from( list.querySelectorAll< HTMLElement >( '.zz-seo-profile' ) );
	const partsOf = ( row: HTMLElement ) => ( {
		select: row.querySelector( 'select' ) as HTMLSelectElement,
		input: row.querySelector( '.zz-seo-profile__url' ) as HTMLInputElement,
		warning: row.querySelector( '.zz-seo-profile__warning' ) as HTMLElement,
	} );

	 
	const check = ( row: HTMLElement, strict: boolean ) => {
		const { select, input, warning } = partsOf( row );
		const network = networkOf( select.value );
		const domain = mainDomain( network );
		input.placeholder = domain ? `https://${ domain }/…` : 'https://';
		const state = checkProfile( input.value, select.value, networks );
		let message = '';
		if ( state === 'mismatch' && network ) {
			message = sprintf(
				/* translators: 1: Social network name, 2: Its domain, e.g. facebook.com. */
				__(
					'This address doesn’t look like one from %1$s (%2$s): check the social network or the address. It is saved anyway.',
					'blubiq'
				),
				network.name,
				domain
			);
		} else if ( state === 'invalid' && strict ) {
			message = __(
				'This doesn’t look like a web address: paste it in full from the browser, e.g. https://www.instagram.com/profilename.',
				'blubiq'
			);
		}
		warning.textContent = message;
		warning.hidden = ! message;
		row.classList.toggle( 'has-warning', !! message );
	};

	 
	const sync = () => {
		const urls = rows()
			.map( ( row ) => withScheme( partsOf( row ).input.value ) )
			.filter( Boolean );
		const value = urls.join( '\n' );
		if ( value !== textarea.value ) {
			textarea.value = value;
			synced = value;
			notify( textarea );
		}
	};

	const renumber = () => {
		rows().forEach( ( row, i ) =>
			row.setAttribute(
				'aria-label',
				sprintf(
					/* translators: %d: Profile number. */
					__( 'Profile %d', 'blubiq' ),
					i + 1
				)
			)
		);
		add.disabled = rows().length >= max;
		add.title = add.disabled
			? sprintf(
					/* translators: %d: Maximum number of profiles. */
					__( 'At most %d profiles.', 'blubiq' ),
					max
				)
			: '';
	};

	const addRow = ( url: string, network: string ) => {
		const row = template.content.firstElementChild?.cloneNode(
			true
		) as HTMLElement | null;
		if ( ! row ) {
			return null;
		}
		const { select, input, warning } = partsOf( row );
		row.querySelector( '.zz-seo-profile__remove' )?.insertAdjacentHTML(
			'afterbegin',
			Trash2
		);
		select.value = network;
		input.value = url;
		warning.id = newId( 'zz-seo-profile-warning' );
		warning.setAttribute( 'aria-live', 'polite' );
		input.setAttribute( 'aria-describedby', warning.id );
		list.append( row );
		check( row, true );
		return row;
	};

	 
	const build = () => {
		list.textContent = '';
		const urls = textarea.value
			.split( /[\r\n]+/ )
			.map( ( line ) => line.trim() )
			.filter( Boolean );
		urls.forEach( ( url ) =>
			addRow( url, detectNetwork( url, networks ) ?? 'other' )
		);
		if ( ! urls.length ) {
			addRow( '', '' );
		}
		synced = textarea.value;
		renumber();
	};

	list.addEventListener( 'input', ( event ) => {
		const input = event.target as HTMLElement;
		const row = input.closest< HTMLElement >( '.zz-seo-profile' );
		if ( ! row || ! input.matches( '.zz-seo-profile__url' ) ) {
			return;
		}
		const { select } = partsOf( row );
		
		if ( row.dataset.picked !== '1' || ! select.value ) {
			const found = detectNetwork(
				( input as HTMLInputElement ).value,
				networks
			);
			if ( found && found !== select.value ) {
				silent = true;
				select.value = found;
				select.dispatchEvent(
					new Event( 'change', { bubbles: true } )
				);
				silent = false;
			}
		}
		check( row, false );
		sync();
	} );
	list.addEventListener( 'change', ( event ) => {
		const target = event.target as HTMLElement;
		const row = target.closest< HTMLElement >( '.zz-seo-profile' );
		if ( ! row || ! ( target instanceof HTMLSelectElement ) ) {
			return;
		}
		
		if ( ! silent ) {
			row.dataset.picked = '1';
		}
		check( row, true );
	} );
	list.addEventListener( 'focusout', ( event ) => {
		const input = event.target as HTMLElement;
		const row = input.closest< HTMLElement >( '.zz-seo-profile' );
		if (
			! row ||
			! ( input instanceof HTMLInputElement ) ||
			! input.matches( '.zz-seo-profile__url' )
		) {
			return;
		}
		input.value = withScheme( input.value );
		check( row, true );
		sync();
	} );
	list.addEventListener( 'click', ( event ) => {
		const button = ( event.target as HTMLElement ).closest(
			'.zz-seo-profile__remove'
		);
		const row = button?.closest< HTMLElement >( '.zz-seo-profile' );
		if ( ! row ) {
			return;
		}
		const next = row.nextElementSibling ?? row.previousElementSibling;
		row.remove();
		if ( ! rows().length ) {
			addRow( '', '' );
		}
		renumber();
		sync();
		const focus =
			( next?.isConnected
				? next
				: rows()[ 0 ]
			)?.querySelector< HTMLElement >( '.zz-seo-profile__url' ) ?? add;
		focus.focus();
	} );
	add.addEventListener( 'click', () => {
		if ( rows().length >= max ) {
			return;
		}
		const row = addRow( '', '' );
		renumber();
		
		requestAnimationFrame( () =>
			(
				row?.querySelector< HTMLElement >( '.zz-select__trigger' ) ??
				row?.querySelector< HTMLElement >( '.zz-seo-profile__url' )
			)?.focus()
		);
	} );
	
	textarea.addEventListener( 'change', () => {
		if ( textarea.value !== synced ) {
			build();
		}
	} );
	
	textarea.form?.addEventListener( 'reset', () => setTimeout( build ) );
	build();
}






export function initProfiles( root: HTMLElement ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-seo-profiles]' ).forEach(
		setup
	);
}
