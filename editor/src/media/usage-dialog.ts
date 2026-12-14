





import { __, _n, sprintf } from '../i18n';
import { Images, X } from 'lucide-static';
import {
	getUsage,
	type MediaUsageConfig,
	type UsageData,
	type UsageItem,
} from './usage-api';

 
let current: HTMLDialogElement | null = null;








function el< K extends keyof HTMLElementTagNameMap >(
	tag: K,
	className: string,
	text = ''
): HTMLElementTagNameMap[ K ] {
	const node = document.createElement( tag );
	node.className = className;
	if ( text ) {
		node.textContent = text;
	}
	return node;
}











export function usageLink(
	config: MediaUsageConfig,
	href: string,
	text: string,
	className: string,
	newTab = false
): HTMLAnchorElement {
	const link = el( 'a', className, text );
	link.href = href;
	if ( newTab || ! config.library ) {
		link.target = '_blank';
		link.rel = 'noopener';
	}
	return link;
}







function row( config: MediaUsageConfig, item: UsageItem ): HTMLLIElement {
	const li = el( 'li', 'zz-media-usage__row' );
	const main = el( 'div', 'zz-media-usage__main' );
	const link = item.editUrl || item.viewUrl;
	main.append(
		link
			? usageLink( config, link, item.title, 'zz-media-usage__title' )
			: el( 'span', 'zz-media-usage__title', item.title )
	);
	const meta = el( 'div', 'zz-media-usage__meta' );
	meta.append( el( 'span', 'zz-media-usage__pill', item.typeLabel ) );
	if ( item.statusLabel && item.status !== 'publish' ) {
		meta.append(
			el(
				'span',
				`zz-media-usage__pill is-status is-${ item.status }`,
				item.statusLabel
			)
		);
	}
	if ( item.id && item.where ) {
		meta.append( el( 'span', 'zz-media-usage__where', item.where ) );
	}
	main.append( meta );
	li.append( main );

	const actions = el( 'div', 'zz-media-usage__links' );
	if ( item.editUrl ) {
		actions.append(
			usageLink(
				config,
				item.editUrl,
				__( 'Edit', 'blubiq' ),
				'zz-media-usage__link'
			)
		);
	}
	if ( item.viewUrl ) {
		actions.append(
			usageLink(
				config,
				item.viewUrl,
				__( 'View', 'blubiq' ),
				'zz-media-usage__link',
				true
			)
		);
	}
	if ( actions.childElementCount ) {
		li.append( actions );
	}
	return li;
}












function fill(
	config: MediaUsageConfig,
	data: UsageData,
	parts: {
		file: HTMLElement;
		intro: HTMLElement;
		list: HTMLElement;
		note: HTMLElement;
	}
): void {
	parts.file.textContent = data.filename;
	parts.intro.textContent = data.items.length
		? sprintf(
				/* translators: %d: Number of places where the file is used. */
				_n(
					'It is used in %d place.',
					'It is used in %d places.',
					data.items.length,
					'blubiq'
				),
				data.items.length
			)
		: __(
				'It is not used in any page, post, product, template or site setting.',
				'blubiq'
			);
	parts.list.textContent = '';
	data.items.forEach( ( item ) => parts.list.append( row( config, item ) ) );
	parts.list.hidden = ! data.items.length;
	const notes: string[] = [];
	if ( data.index.status !== 'done' ) {
		notes.push(
			sprintf(
				/* translators: %d: Calculation percentage. */
				__(
					'blubiq is still searching for files across the whole site (%d%%): the list may not be complete.',
					'blubiq'
				),
				data.index.percent
			)
		);
	}
	if ( data.more ) {
		notes.push(
			__(
				'The file is used in a great many places: here are the first ones.',
				'blubiq'
			)
		);
	}
	parts.note.textContent = notes.join( ' ' );
	parts.note.hidden = ! notes.length;
}








export function openUsageDialog(
	config: MediaUsageConfig,
	id: number,
	opener?: HTMLElement | null
): void {
	if ( current || ! id ) {
		return;
	}
	const dialog = el( 'dialog', 'zz-media-usage' );
	dialog.setAttribute( 'aria-labelledby', 'zz-media-usage-title' );
	dialog.setAttribute( 'aria-describedby', 'zz-media-usage-intro' );

	const head = el( 'div', 'zz-media-usage__head' );
	const badge = el( 'div', 'zz-media-usage__icon' );
	badge.setAttribute( 'aria-hidden', 'true' );
	badge.innerHTML = Images;
	const heading = el( 'div', 'zz-media-usage__heading' );
	const title = el( 'h2', '', __( 'Where the file is used', 'blubiq' ) );
	title.id = 'zz-media-usage-title';
	const file = el( 'p', 'zz-media-usage__file' );
	heading.append( title, file );
	const close = el( 'button', 'zz-media-usage__close' );
	close.type = 'button';
	close.setAttribute( 'aria-label', __( 'Close', 'blubiq' ) );
	close.innerHTML = X;
	close.querySelector( 'svg' )?.setAttribute( 'aria-hidden', 'true' );
	head.append( badge, heading, close );

	const intro = el(
		'p',
		'zz-media-usage__intro',
		__( 'Searching…', 'blubiq' )
	);
	intro.id = 'zz-media-usage-intro';
	intro.setAttribute( 'role', 'status' );
	const list = el( 'ul', 'zz-media-usage__list' );
	list.hidden = true;
	const note = el( 'p', 'zz-media-usage__note' );
	note.hidden = true;
	const actions = el( 'div', 'zz-media-usage__actions' );
	const done = el(
		'button',
		'zz-media-usage__button is-primary',
		__( 'Close', 'blubiq' )
	);
	done.type = 'button';
	actions.append( done );

	dialog.append( head, intro, list, note, actions );
	
	document.body.append( dialog );
	current = dialog;

	close.addEventListener( 'click', () => dialog.close() );
	done.addEventListener( 'click', () => dialog.close() );
	dialog.addEventListener( 'click', ( event ) => {
		if ( event.target === dialog ) {
			dialog.close();
		}
	} );
	
	dialog.addEventListener( 'keydown', ( event ) => event.stopPropagation() );
	dialog.addEventListener( 'close', () => {
		dialog.remove();
		current = null;
		opener?.focus();
	} );
	dialog.showModal();
	done.focus();

	getUsage( config, id )
		.then( ( data ) => {
			if ( dialog.isConnected ) {
				fill( config, data, { file, intro, list, note } );
			}
		} )
		.catch( ( reason: unknown ) => {
			intro.textContent =
				reason instanceof Error
					? reason.message
					: __( 'I couldn’t read the data: try again.', 'blubiq' );
		} );
}
