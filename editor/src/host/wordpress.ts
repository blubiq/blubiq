













import apiFetch from '@wordpress/api-fetch';
import {
	PRESENCE_KEY,
	checkpointUrl,
	parsePresence,
	releaseUrl,
	type Presence,
} from '../presence';
import { promptPath, type AiPrompt } from '../ui/askAiChat';
import type { DocumentId } from '../api/types';
import { __ } from '../i18n';
import { zzConfirm } from '../ui/confirm';
import type {
	EditorHost,
	LinkResult,
	MediaItem,
	MediaSize,
	PickMediaOptions,
} from './types';

 
interface WpAttachment {
	id: number;
	url: string;
	alt?: string;
	width?: number;
	height?: number;
	sizes?: Record< string, MediaSize >;
}

 
interface WpMediaFrame {
	on: ( event: string, callback: () => void ) => void;
	open: () => void;
	state: () => {
		get: ( key: string ) => {
			toJSON: () => WpAttachment[];
			first: () => { toJSON: () => WpAttachment };
		};
	};
}

interface Hooks {
	addAction: (
		hook: string,
		namespace: string,
		callback: ( ...args: any[] ) => void
	) => void;
	removeAction: ( hook: string, namespace: string ) => void;
}

 
export interface WpGlobal {
	media?: ( options: Record< string, unknown > ) => WpMediaFrame;
	hooks?: Hooks;
	heartbeat?: {
		interval: ( speed: number | string ) => void;
		connectNow: () => void;
	};
}

declare global {
	interface Window {
		wp?: WpGlobal;
	}
}

const NAMESPACE = 'blubiq/presence';

 
const INTERVAL = 15;









export function watchPresence(
	postId: DocumentId,
	onTick: ( presence: Presence ) => void,
	wp: WpGlobal | undefined = window.wp
): () => void {
	const hooks = wp?.hooks;
	if ( ! hooks ) {
		return () => {};
	}
	hooks.addAction(
		'heartbeat.send',
		NAMESPACE,
		( data: Record< string, unknown > ) => {
			data[ PRESENCE_KEY ] = { postId };
		}
	);
	hooks.addAction(
		'heartbeat.tick',
		NAMESPACE,
		( response: Record< string, unknown > ) => {
			const presence = parsePresence( response?.[ PRESENCE_KEY ] );
			if ( presence ) {
				onTick( presence );
			}
		}
	);
	wp?.heartbeat?.interval( INTERVAL );
	
	wp?.heartbeat?.connectNow();
	return () => {
		hooks.removeAction( 'heartbeat.send', NAMESPACE );
		hooks.removeAction( 'heartbeat.tick', NAMESPACE );
	};
}









function uploadFromComputer(
	types: string[] | undefined,
	multiple: boolean
): Promise< MediaItem[] | null > {
	return new Promise( ( resolve ) => {
		const input = document.createElement( 'input' );
		input.type = 'file';
		input.multiple = multiple;
		if ( types?.length ) {
			input.accept = types.map( ( type ) => `${ type }/*` ).join( ',' );
		}
		input.addEventListener( 'change', async () => {
			const files = Array.from( input.files ?? [] );
			if ( ! files.length ) {
				resolve( null );
				return;
			}
			try {
				resolve(
					await Promise.all(
						files.map( async ( file ) => {
							const body = new FormData();
							body.append( 'file', file );
							const saved = await apiFetch< {
								id: number;
								source_url: string;
								alt_text?: string;
								media_details?: {
									width?: number;
									height?: number;
									sizes?: Record<
										string,
										{
											source_url: string;
											width: number;
											height: number;
										}
									>;
								};
							} >( {
								path: '/wp/v2/media',
								method: 'POST',
								body,
							} );
							const sizes = saved.media_details?.sizes;
							return {
								id: saved.id,
								url: saved.source_url,
								alt: saved.alt_text ?? '',
								width: saved.media_details?.width,
								height: saved.media_details?.height,
								sizes: sizes
									? Object.fromEntries(
											Object.entries( sizes ).map(
												( [ name, size ] ) => [
													name,
													{
														url: size.source_url,
														width: size.width,
														height: size.height,
													},
												]
											)
										)
									: undefined,
							};
						} )
					)
				);
			} catch {
				const images = types?.length === 1 && types[ 0 ] === 'image';
				await zzConfirm( {
					title: images
						? __( 'The image did not load', 'blubiq' )
						: __( 'The file did not upload', 'blubiq' ),
					text: images
						? __(
								'Check that it is an image (JPG, PNG, WebP or GIF) and try again.',
								'blubiq'
							)
						: __(
								'Check that the file type is allowed and try again.',
								'blubiq'
							),
					tone: 'warning',
					confirmLabel: __( 'Got it', 'blubiq' ),
				} );
				resolve( null );
			}
		} );
		input.click();
	} );
}













export function pickWordpressMedia(
	{ multiple, types, title, buttonLabel }: PickMediaOptions,
	wp: WpGlobal | undefined = window.wp
): Promise< MediaItem[] | null > {
	const media = wp?.media;
	if ( ! media ) {
		return uploadFromComputer( types, multiple );
	}
	return new Promise( ( resolve ) => {
		let type: string | string[] | undefined = types;
		if ( types?.length === 1 ) {
			type = types[ 0 ];
		}
		const frame = media( {
			title,
			...( type ? { library: { type } } : {} ),
			...( buttonLabel ? { button: { text: buttonLabel } } : {} ),
			multiple: multiple ? 'add' : false,
		} );
		frame.on( 'select', () => {
			resolve(
				frame
					.state()
					.get( 'selection' )
					.toJSON()
					.map( ( item ) => ( {
						id: item.id,
						url: item.url,
						alt: item.alt ?? '',
						width: item.width,
						height: item.height,
						sizes: item.sizes,
					} ) )
			);
		} );
		
		
		frame.on( 'close', () => setTimeout( () => resolve( null ) ) );
		frame.open();
	} );
}






export async function searchWordpressLinks(
	query: string
): Promise< LinkResult[] > {
	const found = await apiFetch<
		{ id: number; title: string; url: string; subtype: string }[]
	>( {
		path: `/wp/v2/search?${ new URLSearchParams( {
			search: query,
			per_page: '20',
			type: 'post',
			_fields: 'id,title,url,subtype',
		} ) }`,
	} );
	return found.map( ( { id, title, url, subtype } ) => ( {
		id,
		title,
		url,
		type: subtype,
	} ) );
}

 
export interface WordpressHostOptions {
	 
	restRoot?: string;
	 
	nonce?: string;
	 
	exitUrl?: string;
	 
	previewUrl?: string;
}











export function wordpressHost(
	{
		restRoot,
		nonce = '',
		exitUrl,
		previewUrl = '',
	}: WordpressHostOptions = {},
	win: Window = window
): EditorHost {
	return {
		pickMedia: ( options ) => pickWordpressMedia( options, win.wp ),
		searchLinks: searchWordpressLinks,
		ai: ( request ) =>
			apiFetch< AiPrompt >( { path: promptPath( request ) } ),
		exit: () => {
			if ( exitUrl ) {
				win.location.assign( exitUrl );
			}
		},
		
		canvasUrl: () => previewUrl,
		...( restRoot
			? {
					presence: {
						watch: ( id, onChange ) =>
							watchPresence( id, onChange, win.wp ),
						release: ( id, { checkpoint } ) => {
							
							if ( checkpoint ) {
								win.navigator.sendBeacon?.(
									checkpointUrl( id, restRoot, nonce )
								);
							}
							win.navigator.sendBeacon?.(
								releaseUrl( id, restRoot, nonce )
							);
						},
						refresh: () => win.wp?.heartbeat?.connectNow(),
					},
				}
			: {} ),
	};
}
