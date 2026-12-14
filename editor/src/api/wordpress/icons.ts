



import apiFetch from '@wordpress/api-fetch';
import type {
	CustomIcon,
	FaProResponse,
	IconSetDetail,
	IconSetSummary,
	IconUsage,
	IconifyResponse,
	SvgUploadState,
} from '../../inspector/icons';

 
const SVG_PATHS = {
	sets: '/blubiq/v1/icons/sets/svg',
	fontawesomePro: '/blubiq/v1/icons/fontawesome-pro/svg',
	iconify: '/blubiq/v1/icons/iconify/svg',
};

export const wpIconsApi = {
	listCustom: () => apiFetch< CustomIcon[] >( { path: '/blubiq/v1/icons' } ),
	addCustom: ( data: {
		title: string;
		svg: string;
		currentColor: boolean;
	} ) =>
		apiFetch< CustomIcon >( {
			path: '/blubiq/v1/icons',
			method: 'POST',
			data,
		} ),
	 
	deleteCustom: ( name: string ) =>
		apiFetch( {
			path: `/blubiq/v1/icons/${ name.replace( /^custom:/, '' ) }`,
			method: 'DELETE',
		} ),
	 
	usage: ( of: { set?: string; code?: string } ) =>
		apiFetch< IconUsage >( {
			path: `/blubiq/v1/icons/usage?${
				of.set
					? `set=${ encodeURIComponent( of.set ) }`
					: `code=${ encodeURIComponent( of.code ?? '' ) }`
			}`,
		} ),
	listSets: () =>
		apiFetch< { sets: IconSetSummary[]; upload: SvgUploadState } >( {
			path: '/blubiq/v1/icons/sets',
		} ),
	getSet: ( id: string ) =>
		apiFetch< IconSetDetail >( {
			path: `/blubiq/v1/icons/sets/${ encodeURIComponent( id ) }`,
		} ),
	



	svgs: ( source: keyof typeof SVG_PATHS, codes: string[] ) =>
		apiFetch< { icons?: Record< string, string > } >( {
			path: `${ SVG_PATHS[ source ] }?codes=${ encodeURIComponent(
				codes.join( ',' )
			) }`,
		} ),
	searchFontAwesomePro: (
		search: string,
		style: string,
		signal?: AbortSignal
	) =>
		apiFetch< FaProResponse >( {
			path: `/blubiq/v1/icons/fontawesome-pro?search=${ encodeURIComponent(
				search
			) }&style=${ encodeURIComponent( style ) }`,
			signal,
		} ),
	searchIconify: (
		search: string,
		collection: string,
		signal?: AbortSignal
	) =>
		apiFetch< IconifyResponse >( {
			path: `/blubiq/v1/icons/iconify?search=${ encodeURIComponent(
				search
			) }&collection=${ encodeURIComponent( collection ) }`,
			signal,
		} ),
};

 
export type IconsApi = typeof wpIconsApi;
