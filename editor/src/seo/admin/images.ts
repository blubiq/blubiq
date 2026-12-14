






import { __, sprintf } from '../../i18n';
import { ImagePlus } from 'lucide-static';
import { chooseMedia } from '../../inspector/media';
import { notify } from './popup';

 
const fileName = ( url: string ): string => {
	try {
		return decodeURIComponent(
			new URL( url, window.location.href ).pathname.split( '/' ).pop() ??
				''
		);
	} catch {
		return '';
	}
};






function setup( box: HTMLElement ): void {
	const input = box.querySelector< HTMLInputElement >( 'input[name]' );
	const preview = box.querySelector< HTMLElement >(
		'.zz-seo-image__preview'
	);
	const status = box.querySelector< HTMLElement >( '.zz-seo-image__status' );
	const choose = box.querySelector< HTMLButtonElement >(
		'[data-zz-seo-image-choose]'
	);
	const remove = box.querySelector< HTMLButtonElement >(
		'[data-zz-seo-image-remove]'
	);
	if ( ! input || ! preview || ! status || ! choose || ! remove ) {
		return;
	}
	
	const known = new Map< string, { url: string; name: string } >();
	if ( input.value ) {
		known.set( input.value, {
			url: box.dataset.url ?? '',
			name: box.dataset.name ?? '',
		} );
	}

	const render = () => {
		const id = input.value.trim();
		const image = known.get( id );
		box.classList.toggle( 'has-image', !! id );
		preview.textContent = '';
		if ( id && image?.url ) {
			const img = document.createElement( 'img' );
			img.src = image.url;
			img.alt = '';
			preview.append( img );
		} else {
			preview.innerHTML = ImagePlus;
		}
		status.textContent = id
			? image?.name ||
				sprintf(
					/* translators: %s: Image ID in the media library. */
					__( 'Library image no. %s', 'blubiq' ),
					id
				)
			: ( status.dataset.empty ?? '' );
		choose.textContent = id
			? ( choose.dataset.change ?? '' )
			: ( choose.dataset.choose ?? '' );
		remove.hidden = ! id;
	};

	const set = ( id: string ) => {
		input.value = id;
		notify( input );
		render();
	};

	choose.addEventListener( 'click', async () => {
		const picked = await chooseMedia( box.dataset.title ?? '', 'image' );
		if ( ! picked ) {
			return;
		}
		known.set( String( picked.id ), {
			url: picked.url,
			name: fileName( picked.url ),
		} );
		set( String( picked.id ) );
		choose.focus();
	} );
	remove.addEventListener( 'click', () => {
		set( '' );
		
		choose.focus();
	} );
	input.addEventListener( 'input', render );
	input.addEventListener( 'change', render );
	render();
}






export function initImageFields( root: HTMLElement ): void {
	root.querySelectorAll< HTMLElement >( '[data-zz-seo-image]' ).forEach(
		setup
	);
}
