






import { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { Choice } from '../ui/controls';
import { SeoIcon } from './icons';
import {
	canvasMeasure,
	GOOGLE_FONTS,
	GOOGLE_LIMITS,
	truncateToWidth,
} from './truncate';
import type { SeoPreviewImage } from './types';

type GoogleDevice = 'desktop' | 'mobile';

 
const WIDTHS: Record< GoogleDevice, number > = { desktop: 600, mobile: 360 };

 
function useFit( width: number ) {
	const box = useRef< HTMLDivElement >( null );
	const [ zoom, setZoom ] = useState( 1 );
	useEffect( () => {
		const el = box.current;
		if ( ! el ) {
			return;
		}
		const measure = () =>
			setZoom( Math.min( 1, ( el.clientWidth || width ) / width ) );
		measure();
		const observer = new ResizeObserver( measure );
		observer.observe( el );
		return () => observer.disconnect();
	}, [ width ] );
	return { box, zoom };
}

const hostOf = ( url: string ) => {
	try {
		return new URL( url ).hostname.replace( /^www\./, '' );
	} catch {
		return url;
	}
};

 
function PreviewImage( {
	src,
	className,
	fallback = null,
}: {
	src: string;
	className?: string;
	fallback?: React.ReactNode;
} ) {
	const [ failed, setFailed ] = useState( false );
	useEffect( () => setFailed( false ), [ src ] );
	if ( failed ) {
		return <>{ fallback }</>;
	}
	return (
		<img
			className={ className }
			src={ src }
			alt=""
			onError={ () => setFailed( true ) }
		/>
	);
}

const realSrc = ( image?: SeoPreviewImage | null ) =>
	image?.url && ! image.url.startsWith( 'placeholder:' ) ? image.url : null;

export function GooglePreview( {
	title,
	description,
	siteName,
	displayUrl,
	url,
	favicon,
	thumbnail,
}: {
	title: string;
	description: string;
	siteName: string;
	displayUrl: string;
	url: string;
	favicon?: string | null;
	 
	thumbnail?: string | null;
} ) {
	const [ device, setDevice ] = useState< GoogleDevice >( 'desktop' );
	const measureTitle = useMemo(
		() => canvasMeasure( GOOGLE_FONTS.title ),
		[]
	);
	const measureText = useMemo(
		() => canvasMeasure( GOOGLE_FONTS.description ),
		[]
	);
	const shownTitle = truncateToWidth(
		title,
		GOOGLE_LIMITS.title,
		measureTitle
	);
	const shownText = truncateToWidth(
		description,
		GOOGLE_LIMITS.description[ device ],
		measureText
	);
	const { box, zoom } = useFit( WIDTHS[ device ] );
	const cut =
		shownTitle !== title.replace( /\s+/g, ' ' ).trim() ||
		shownText !== description.replace( /\s+/g, ' ' ).trim();
	const text =
		shownText ||
		__( 'Google will take a piece of text from the page.', 'blubiq' );
	const thumb = thumbnail ? (
		<PreviewImage className="zz-serp__thumb" src={ thumbnail } />
	) : null;

	return (
		<div className="zz-seo-preview">
			{   }
			<div className="zz-seo-preview__devices">
				<Choice
					variant="segmented"
					hideLabel
					allowUnset={ false }
					label={ __( 'Google preview', 'blubiq' ) }
					options={ [
						{ value: 'desktop', label: __( 'Desktop', 'blubiq' ) },
						{
							value: 'mobile',
							label: __( 'Smartphone', 'blubiq' ),
						},
					] }
					value={ device }
					onChange={ ( next ) => setDevice( next as GoogleDevice ) }
				/>
			</div>
			<div className="zz-seo-preview__box" ref={ box }>
				<div
					className={ `zz-serp zz-serp--${ device }` }
					style={ { width: WIDTHS[ device ], zoom } }
				>
					{   }
					<div className="zz-serp__main">
						<div className="zz-serp__site">
							<span className="zz-serp__favicon">
								{ favicon && <img src={ favicon } alt="" /> }
							</span>
							<span className="zz-serp__names">
								<span className="zz-serp__name">
									{ siteName || hostOf( url ) }
								</span>
								<span className="zz-serp__url">
									{ displayUrl || url }
								</span>
							</span>
						</div>
						<p className="zz-serp__title">{ shownTitle }</p>
						<div className="zz-serp__body">
							<p className="zz-serp__text">{ text }</p>
							{ thumb && device === 'mobile' && thumb }
						</div>
					</div>
					{ thumb && device === 'desktop' && thumb }
				</div>
			</div>
			{ cut && (
				<p className="zz-seo-preview__note">
					{ __(
						'Google cuts the text with dots: shorten it or put the important words first.',
						'blubiq'
					) }
				</p>
			) }
		</div>
	);
}





export function SocialPreview( {
	title,
	description,
	url,
	image,
}: {
	title: string;
	description: string;
	url: string;
	image?: SeoPreviewImage | null;
} ) {
	const src = realSrc( image );
	const empty =
		image === undefined ? null : (
			<span>
				{ __(
					'No image: choose one below (1200 × 630 px).',
					'blubiq'
				) }
			</span>
		);
	return (
		<div className="zz-social">
			<div className="zz-social__image">
				{ src ? (
					<PreviewImage src={ src } fallback={ empty } />
				) : (
					empty
				) }
			</div>
			<div className="zz-social__text">
				<span className="zz-social__domain">{ hostOf( url ) }</span>
				<strong className="zz-social__title">{ title }</strong>
				{ description && (
					<span className="zz-social__description">
						{ description }
					</span>
				) }
			</div>
		</div>
	);
}







export function XPreview( {
	title,
	description,
	url,
	image,
}: {
	title: string;
	description: string;
	url: string;
	image?: SeoPreviewImage | null;
} ) {
	const src = realSrc( image );
	const host = hostOf( url );
	const from = (
		<p className="zz-xcard__from">
			{ sprintf(
				/* translators: %s: Site domain, e.g. example.com. */
				__( 'From %s', 'blubiq' ),
				host
			) }
		</p>
	);
	if ( src || image === undefined ) {
		return (
			<div className="zz-xcard zz-xcard--large">
				<div className="zz-xcard__media">
					{ src && <PreviewImage src={ src } /> }
					{ title && (
						<span className="zz-xcard__overlay">{ title }</span>
					) }
				</div>
				{ from }
			</div>
		);
	}
	return (
		<div className="zz-xcard zz-xcard--summary">
			<div className="zz-xcard__box">
				<span className="zz-xcard__thumb">
					<SeoIcon name="seo-image" size={ 22 } />
				</span>
				<span className="zz-xcard__text">
					<span className="zz-xcard__domain">{ host }</span>
					<strong className="zz-xcard__title">{ title }</strong>
					{ description && (
						<span className="zz-xcard__description">
							{ description }
						</span>
					) }
				</span>
			</div>
		</div>
	);
}
