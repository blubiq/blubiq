





import { __ } from '../i18n';
import { area } from '../api/current';
import type { UploadedImage } from '../api/types';
import { currentHost } from '../host/current';

export type PickedImage = UploadedImage;






export function uploadImage( file: File ): Promise< PickedImage > {
	return area( 'media' ).upload( file );
}






export async function pickImage(
	title: string = __( 'Image in the text', 'blubiq' )
): Promise< PickedImage | null > {
	
	const [ picked ] =
		( await currentHost().pickMedia( {
			title,
			types: [ 'image' ],
			buttonLabel: __( 'Insert', 'blubiq' ),
			multiple: false,
		} ) ) ?? [];
	if ( ! picked ) {
		return null;
	}
	const size = picked.sizes?.large ?? picked.sizes?.full;
	return {
		url: size?.url ?? picked.url,
		alt: picked.alt,
		width: size?.width ?? picked.width,
		height: size?.height ?? picked.height,
	};
}







export function imageHtml( doc: Document, image: PickedImage ): string {
	const img = doc.createElement( 'img' );
	img.src = image.url;
	img.alt = image.alt;
	if ( image.width && image.height ) {
		img.width = image.width;
		img.height = image.height;
	}
	return img.outerHTML;
}
