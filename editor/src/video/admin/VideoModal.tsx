


















import { useEffect, useRef, useState } from 'react';
import {
	Button,
	Modal,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { CopyField } from '../../ui/CopyBlock';
import { Tabs } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { ToggleControl } from '../../ui/Switch';
import type { PlayerConfig } from '../player/types';
import { errorText, videoApi } from './api';
import { keptProtections } from './kept';
import { KeptProtections } from './KeptProtections';
import { adminKit } from './kit';
import { Notice } from './Notice';
import { useSections } from './sections';
import { SubtitlesSection } from './SubtitlesSection';
import type { Video, VideoSectionGroup } from './types';







function PlayerPreview( { video }: { video: Video } ) {
	const host = useRef< HTMLDivElement >( null );
	const chapters = JSON.stringify( video.chapters );
	useEffect( () => {
		const playback = video.playback;
		const api = window.bqVideoPlayer;
		const el = host.current;
		if ( ! playback || ! api || ! el ) {
			return undefined;
		}
		const ratio =
			playback.width > 0 && playback.height > 0
				? `${ playback.width } / ${ playback.height }`
				: '16 / 9';
		const figure = document.createElement( 'figure' );
		figure.className = 'bqvideo-player is-theme-scuro';
		figure.setAttribute( 'data-bqvideo-player', '' );
		figure.style.setProperty( '--bqvideo-ratio', ratio );
		figure.style.aspectRatio = ratio;
		const media = document.createElement( 'video' );
		media.className = 'bqvideo-player__video';
		media.setAttribute( 'playsinline', '' );
		media.setAttribute( 'crossorigin', 'anonymous' );
		media.preload = 'none';
		media.setAttribute( 'aria-label', video.title );
		if ( playback.poster ) {
			media.poster = playback.poster;
		}
		figure.appendChild( media );
		el.appendChild( figure );
		const config: PlayerConfig = {
			id: video.id,
			title: video.title,
			hls: playback.hls,
			poster: playback.poster,
			thumbnails: playback.thumbnails,
			subtitles: playback.subtitles,
			qualities: playback.qualities,
			width: playback.width,
			height: playback.height,
			duration: playback.duration,
			chapters: JSON.parse( chapters ),
			autoplay: false,
			muted: false,
			loop: false,
			start: 0,
			end: 0,
			theme: 'scuro',
			controls: true,
		};
		const handle = api.mount( figure, config );
		return () => {
			handle.destroy();
			figure.remove();
		};
	}, [ video.id, video.title, video.playback, chapters ] );

	if ( ! video.playback ) {
		return <Notice tone="info">{ previewNote( video ) }</Notice>;
	}
	return <div ref={ host } className="bqvideo-modal__player" />;
}






function previewNote( video: Video ): string {
	if ( video.live ) {
		return __(
			'The preview is available when the live stream is recorded.',
			'blubiq'
		);
	}
	if ( 'domain' === video.previewMissing ) {
		return __(
			'No preview: the videos domain is missing in the connection.',
			'blubiq'
		);
	}
	return __(
		'No preview: the video’s playlist is not in storage (a test video or a transcoding that ended halfway). Retry the transcoding or upload it again.',
		'blubiq'
	);
}












function DownloadToggle( {
	video,
	checked,
	onChange,
}: {
	video: Video;
	checked: boolean;
	onChange: ( value: boolean ) => void;
} ) {
	const supported = video.download?.supported !== false;
	let help: string = __(
		'“Download” shows in the player where you turn it on (download option of the shortcode, block and blubiq Video widget). Only for those who can see the video.',
		'blubiq'
	);
	if ( ! supported ) {
		
		help =
			video.download?.reason ||
			__(
				'With this connection, download will arrive in an upcoming update.',
				'blubiq'
			);
	} else if ( 'bunny' === video.provider && checked ) {
		help = __(
			'The MP4 of the highest quality Bunny provides is downloaded (MP4 fallback).',
			'blubiq'
		);
	} else if ( 'cloudflare-stream' === video.provider && checked ) {
		help = __(
			'The MP4 that Cloudflare Stream prepares is downloaded: the first time it takes a few minutes. Turning off the download removes the MP4 from Stream.',
			'blubiq'
		);
	} else if ( checked && video.download?.original ) {
		help = __( 'The original is downloaded, in full quality.', 'blubiq' );
	} else if ( checked ) {
		help = __(
			'The original no longer exists: an MP4 of the best quality is downloaded, prepared at the first download in a few minutes. For the full quality of upcoming videos turn on “Keep the original” in the Connection tab.',
			'blubiq'
		);
	}
	return (
		<ToggleControl
			label={ __( 'Allow download', 'blubiq' ) }
			help={ help }
			checked={ checked }
			disabled={ ! supported }
			onChange={ onChange }
		/>
	);
}

 
const GROUPS: [ VideoSectionGroup, string, string ][] = [
	[ 'video', __( 'Video', 'blubiq' ), 'play' ],
	[ 'subtitles', __( 'Subheadings', 'blubiq' ), 'languages' ],
	[ 'access', __( 'Login', 'blubiq' ), 'lock' ],
	[ 'stats', __( 'Statistics', 'blubiq' ), 'chart' ],
];

export function VideoModal( {
	video,
	onClose,
	onSaved,
	notify,
	onRetry,
}: {
	video: Video;
	onClose: () => void;
	 
	onSaved: ( video: Video ) => void;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	 
	onRetry?: () => void;
} ) {
	const [ current, setCurrent ] = useState( video );
	const [ title, setTitle ] = useState( video.title );
	const [ chapters, setChapters ] = useState( video.chaptersText );
	const [ error, setError ] = useState( '' );
	const [ saving, setSaving ] = useState( false );
	
	const [ allowDownload, setAllowDownload ] = useState(
		!! video.download?.allowed
	);
	
	const [ extra, setExtra ] = useState< Record< string, unknown > >( {} );
	const sections = useSections( 'video' );
	const ready = 'ready' === video.status;
	
	const kept = sections.some( ( section ) => 'access' === section.group )
		? null
		: keptProtections( current );
	
	const groups = GROUPS.filter(
		( [ key ] ) =>
			'video' === key ||
			( ready &&
				( 'subtitles' === key ||
					( 'access' === key && null !== kept ) ||
					sections.some(
						( section ) => ( section.group ?? 'video' ) === key
					) ) )
	);
	const [ tab, setTab ] = useState< VideoSectionGroup >( 'video' );
	
	const tabGone = ! groups.some( ( [ key ] ) => key === tab );
	useEffect( () => {
		if ( tabGone ) {
			setTab( 'video' );
		}
	}, [ tabGone ] );
	const changed =
		title.trim() !== current.title ||
		chapters.trim() !== current.chaptersText.trim() ||
		allowDownload !== !! current.download?.allowed ||
		Object.keys( extra ).length > 0;

	





	const setExtraKey = ( name: string, value: unknown ) =>
		setExtra( ( draft ) => {
			const next = { ...draft };
			if ( undefined === value ) {
				delete next[ name ];
			} else {
				next[ name ] = value;
			}
			return next;
		} );

	const replace = ( next: Video ) => {
		setCurrent( next );
		onSaved( next );
	};

	const save = async () => {
		setSaving( true );
		setError( '' );
		try {
			const next = await videoApi.update( current.id, {
				...extra,
				title: title.trim(),
				chapters,
				download: allowDownload,
			} );
			setCurrent( next );
			setTitle( next.title );
			setChapters( next.chaptersText );
			setAllowDownload( !! next.download?.allowed );
			setExtra( {} );
			onSaved( next );
			notify( __( 'Video saved.', 'blubiq' ) );
		} catch ( reason ) {
			setError(
				errorText( reason, __( 'The video was not saved.', 'blubiq' ) )
			);
		} finally {
			setSaving( false );
		}
	};

	




	const extraSections = ( group: VideoSectionGroup ) =>
		ready
			? sections
					.filter(
						( section ) => ( section.group ?? 'video' ) === group
					)
					.map( ( { key, Component } ) => (
						<Component
							key={ key }
							video={ current }
							draft={ extra }
							onChange={ ( name, value ) =>
								setExtra( ( draft ) => ( {
									...draft,
									[ name ]: value,
								} ) )
							}
							onVideo={ replace }
							notify={ notify }
							ui={ adminKit }
						/>
					) )
			: null;

	






	const panel = ( group: VideoSectionGroup, children: React.ReactNode ) =>
		groups.some( ( [ key ] ) => key === group ) && (
			<div
				className="bqvideo-modal__panel zz-view-in"
				role={ groups.length > 1 ? 'tabpanel' : undefined }
				hidden={ tab !== group }
			>
				{ children }
			</div>
		);

	return (
		<Modal
			className="bqvideo-modal"
			title={ current.title || __( 'Untitled video', 'blubiq' ) }
			onRequestClose={ onClose }
			size="large"
		>
			{ groups.length > 1 && (
				<div className="bqvideo-modal__tabs">
					<Tabs< VideoSectionGroup >
						label={ __( 'Video details', 'blubiq' ) }
						tabs={ groups }
						value={ tab }
						onChange={ setTab }
					/>
				</div>
			) }
			{ panel(
				'video',
				<>
					{ 'error' === current.status && (
						<Notice
							tone="error"
							action={
								onRetry && (
									<Button
										variant="secondary"
										onClick={ onRetry }
										icon={ <Icon name="refresh" /> }
									>
										{ __( 'Try again', 'blubiq' ) }
									</Button>
								)
							}
						>
							{ current.error ||
								__( 'Transcoding failed.', 'blubiq' ) }
						</Notice>
					) }
					{ ready && <PlayerPreview video={ current } /> }
					<div className="bqvideo-modal__fields">
						<TextControl
							__nextHasNoMarginBottom
							__next40pxDefaultSize
							label={ __( 'Title', 'blubiq' ) }
							value={ title }
							onChange={ setTitle }
						/>
						<TextareaControl
							__nextHasNoMarginBottom
							label={ __( 'Chapters', 'blubiq' ) }
							help={ __(
								'One per line, as on YouTube: “0:00 Introduction”, “2:15 The second chapter”. The first starts at 0:00; empty for no chapters.',
								'blubiq'
							) }
							rows={ 6 }
							value={ chapters }
							onChange={ setChapters }
						/>
						{ ready && (
							<DownloadToggle
								video={ current }
								checked={ allowDownload }
								onChange={ setAllowDownload }
							/>
						) }
						{ error && <Notice tone="error">{ error }</Notice> }
						<CopyField
							label={ __( 'Shortcode', 'blubiq' ) }
							text={ `[bqvideo id="${ current.id }"]` }
							what={ sprintf(
								/* translators: %s: Video title. */
								__( 'the shortcode of “%s”', 'blubiq' ),
								current.title
							) }
						/>
					</div>
					{ extraSections( 'video' ) }
				</>
			) }
			{ panel(
				'subtitles',
				<>
					{   }
					<SubtitlesSection
						video={ current }
						onVideo={ replace }
						notify={ notify }
					/>
					{ extraSections( 'subtitles' ) }
				</>
			) }
			{ panel(
				'access',
				kept ? (
					<KeptProtections
						video={ current }
						kept={ kept }
						draft={ extra }
						onChange={ setExtraKey }
						onVideo={ replace }
						notify={ notify }
					/>
				) : (
					extraSections( 'access' )
				)
			) }
			{ panel( 'stats', extraSections( 'stats' ) ) }
			<div className="bqvideo-modal__actions">
				<Button variant="secondary" onClick={ onClose }>
					{ __( 'Close', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ saving }
					disabled={ saving || ! changed || '' === title.trim() }
					onClick={ () => void save() }
				>
					{ __( 'Save', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}
