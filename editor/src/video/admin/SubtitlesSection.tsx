










import { Button, TextControl, TextareaControl } from '@wordpress/components';
import { useRef, useState } from 'react';
import { __, _n, sprintf, _x } from '../../i18n';
import { Card, Pill } from '../../pixels/admin/ui';
import { Collapse } from '../../ui/Collapse';
import { Choice } from '../../ui/controls';
import { Select } from '../../ui/Select';
import { ToggleControl } from '../../ui/Switch';
import { zzConfirm } from '../../ui/confirm';
import { errorText, videoApi } from './api';
import {
	formatTime,
	languageFromName,
	languageLabel,
	languageOptions,
	parseTime,
	rowAt,
	rowsFromCues,
	rowsToVtt,
	type SubtitleRow,
} from './subtitles';
import { Notice } from './Notice';
import type { SubtitleProblem, SubtitleTrack, Video } from './types';

 
const PAGE = 25;

 
const MAX_BYTES = 2 * 1024 * 1024;

 
const ENGINES: Record< string, { name: string; logo: string } > = {
	whisper: { name: 'Whisper (servizio bqVideo)', logo: 'fly' },
	openai: { name: 'OpenAI', logo: 'openai' },
	bunny: { name: 'Bunny Stream', logo: 'bunny' },
	cloudflare: { name: 'Cloudflare Stream', logo: 'cloudflare' },
};

 
interface Draft {
	 
	track: string;
	language: string;
	label: string;
	isDefault: boolean;
	source: 'upload' | 'edited';
	mode: 'rows' | 'text';
	rows: SubtitleRow[];
	text: string;
}

 
interface Problems {
	errors: string[];
	 
	rows: Record< number, string >;
}

const NO_PROBLEMS: Problems = { errors: [], rows: {} };






const problemsOf = (
	reason: unknown
): { errors: string[]; problems: SubtitleProblem[] } => {
	const data = ( reason as { data?: Record< string, unknown > } )?.data;
	return {
		errors: Array.isArray( data?.errors )
			? ( data?.errors as string[] )
			: [],
		problems: Array.isArray( data?.problems )
			? ( data?.problems as SubtitleProblem[] )
			: [],
	};
};






const trackName = ( track: SubtitleTrack ): string =>
	track.label || languageLabel( track.language );

export function SubtitlesSection( {
	video,
	onVideo,
	notify,
}: {
	video: Video;
	onVideo: ( video: Video ) => void;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
} ) {
	const tracks = video.subtitles ?? [];
	const logos = window.bqVideoAdmin?.logos ?? {};
	const [ draft, setDraft ] = useState< Draft | null >( null );
	const [ problems, setProblems ] = useState< Problems >( NO_PROBLEMS );
	const [ busy, setBusy ] = useState( '' );
	const [ page, setPage ] = useState( 0 );
	const file = useRef< HTMLInputElement >( null );

	const open = ( next: Draft ) => {
		setDraft( next );
		setProblems( NO_PROBLEMS );
		setPage( 0 );
	};

	const freeLanguage = (): string => {
		const used = new Set( tracks.map( ( t ) => t.language.toLowerCase() ) );
		const page_ = ( document.documentElement.lang || 'it' )
			.slice( 0, 2 )
			.toLowerCase();
		return used.has( page_ ) ? '' : page_;
	};

	const startNew = () =>
		open( {
			track: '',
			language: freeLanguage(),
			label: '',
			isDefault: tracks.length === 0,
			source: 'edited',
			mode: 'rows',
			rows: [
				{ start: formatTime( 0 ), end: formatTime( 4 ), text: '' },
			],
			text: '',
		} );

	const pick = async ( picked: File | undefined ) => {
		if ( ! picked ) {
			return;
		}
		if ( picked.size > MAX_BYTES ) {
			notify( __( 'The file is larger than 2 MB.', 'blubiq' ), 'error' );
			return;
		}
		const text = await picked.text();
		open( {
			track: '',
			language: languageFromName( picked.name ),
			label: '',
			isDefault: tracks.length === 0,
			source: 'upload',
			mode: 'text',
			rows: [],
			text,
		} );
	};

	const edit = async ( track: SubtitleTrack ) => {
		setBusy( `edit:${ track.id }` );
		try {
			const result = await videoApi.subtitle( video.id, track.id );
			open( {
				track: track.id,
				language: track.language,
				label: track.label,
				isDefault: track.default,
				source: 'edited',
				mode: 'rows',
				rows: rowsFromCues( result.cues ),
				text: result.text,
			} );
		} catch ( reason ) {
			notify(
				errorText( reason, __( 'The track did not open.', 'blubiq' ) ),
				'error'
			);
		} finally {
			setBusy( '' );
		}
	};

	const change = ( patch: Partial< Draft > ) =>
		setDraft( ( current ) =>
			current ? { ...current, ...patch } : current
		);

	const setRow = ( index: number, patch: Partial< SubtitleRow > ) =>
		setDraft( ( current ) =>
			current
				? {
						...current,
						rows: current.rows.map( ( row, i ) =>
							i === index ? { ...row, ...patch } : row
						),
					}
				: current
		);

	const addRow = () => {
		if ( ! draft ) {
			return;
		}
		const last = draft.rows[ draft.rows.length - 1 ];
		const from = last ? ( parseTime( last.end ) ?? 0 ) : 0;
		const rows = [
			...draft.rows,
			{
				start: formatTime( from ),
				end: formatTime( from + 3 ),
				text: '',
			},
		];
		change( { rows } );
		setPage( Math.floor( ( rows.length - 1 ) / PAGE ) );
	};

	const removeRow = ( index: number ) => {
		if ( ! draft ) {
			return;
		}
		change( { rows: draft.rows.filter( ( _, i ) => i !== index ) } );
	};

	const switchMode = async ( mode: 'rows' | 'text' ) => {
		if ( ! draft || mode === draft.mode ) {
			return;
		}
		if ( 'text' === mode ) {
			change( { mode, text: rowsToVtt( draft.rows ).text } );
			setProblems( NO_PROBLEMS );
			return;
		}
		
		setBusy( 'check' );
		try {
			const checked = await videoApi.checkSubtitle(
				video.id,
				draft.text
			);
			if ( checked.errors.length ) {
				setProblems( { errors: checked.errors, rows: {} } );
				return;
			}
			change( { mode, rows: rowsFromCues( checked.cues ) } );
			setProblems( NO_PROBLEMS );
			setPage( 0 );
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'The text was not checked.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setBusy( '' );
		}
	};

	const save = async () => {
		if ( ! draft ) {
			return;
		}
		const other = tracks.find(
			( t ) =>
				t.id !== draft.track &&
				t.language.toLowerCase() === draft.language.toLowerCase()
		);
		if ( other ) {
			const yes = await zzConfirm( {
				title: __( 'Replace the track?', 'blubiq' ),
				text: sprintf(
					/* translators: %s: Track name. */
					__(
						'The track “%s” already exists in this language: the new one takes its place.',
						'blubiq'
					),
					trackName( other )
				),
				confirmLabel: __( 'Replace', 'blubiq' ),
				cancelLabel: __( 'Back', 'blubiq' ),
				tone: 'danger',
			} );
			if ( ! yes ) {
				return;
			}
		}
		const built =
			'rows' === draft.mode
				? rowsToVtt( draft.rows )
				: { text: draft.text, starts: [] };
		setBusy( 'save' );
		setProblems( NO_PROBLEMS );
		try {
			const next = await videoApi.saveSubtitle( video.id, {
				language: draft.language,
				label: draft.label.trim(),
				text: built.text,
				track: draft.track,
				source: draft.source,
				default: draft.isDefault,
			} );
			onVideo( next );
			setDraft( null );
			notify(
				__(
					'Subtitles saved: the player already shows them.',
					'blubiq'
				)
			);
		} catch ( reason ) {
			const found = problemsOf( reason );
			const rows: Record< number, string > = {};
			if ( 'rows' === draft.mode ) {
				for ( const problem of found.problems ) {
					const row = rowAt( built.starts, problem.line );
					if ( row >= 0 && ! rows[ row ] ) {
						rows[ row ] = problem.message;
					}
				}
				const first = Object.keys( rows )
					.map( Number )
					.sort( ( a, b ) => a - b )[ 0 ];
				if ( first !== undefined ) {
					setPage( Math.floor( first / PAGE ) );
				}
			}
			setProblems( {
				errors: found.errors.length
					? found.errors
					: [
							errorText(
								reason,
								__( 'The subtitles were not saved.', 'blubiq' )
							),
						],
				rows,
			} );
		} finally {
			setBusy( '' );
		}
	};

	const remove = async ( track: SubtitleTrack ) => {
		const yes = await zzConfirm( {
			title: __( 'Delete the track?', 'blubiq' ),
			text: sprintf(
				/* translators: %s: Track name. */
				__(
					'“%s” disappears from the player and from storage. This cannot be undone.',
					'blubiq'
				),
				trackName( track )
			),
			confirmLabel: __( 'Delete the track', 'blubiq' ),
			cancelLabel: __( 'Back', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! yes ) {
			return;
		}
		setBusy( `remove:${ track.id }` );
		try {
			onVideo( await videoApi.removeSubtitle( video.id, track.id ) );
			if ( draft?.track === track.id ) {
				setDraft( null );
			}
			notify( __( 'Track deleted.', 'blubiq' ) );
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'The track was not deleted.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setBusy( '' );
		}
	};

	const makeDefault = async ( track: SubtitleTrack ) => {
		setBusy( `default:${ track.id }` );
		try {
			onVideo(
				await videoApi.defaultSubtitle(
					video.id,
					track.default ? '' : track.id
				)
			);
		} catch ( reason ) {
			notify(
				errorText(
					reason,
					__( 'The default track did not change.', 'blubiq' )
				),
				'error'
			);
		} finally {
			setBusy( '' );
		}
	};

	const pages = draft
		? Math.max( 1, Math.ceil( draft.rows.length / PAGE ) )
		: 1;
	const shown = draft
		? draft.rows.slice( page * PAGE, ( page + 1 ) * PAGE )
		: [];

	return (
		<Card
			className="bqvideo-subs"
			title={ __( 'Subheadings', 'blubiq' ) }
			sub={ __(
				'The player’s tracks, one per language. Upload a WebVTT or SRT file, write them by hand or fix the existing ones: they are saved right away and the player shows them without transcoding the video.',
				'blubiq'
			) }
		>
			{ tracks.length > 0 ? (
				<ul className="bqvideo-subs__list">
					{ tracks.map( ( track ) => {
						const engine = ENGINES[ track.engine ];
						return (
							<li
								key={ track.id }
								className="bqvideo-subs__track"
							>
								<div className="bqvideo-subs__name">
									<strong>{ trackName( track ) }</strong>
									<span className="bqvideo-subs__code">
										{ track.language }
									</span>
								</div>
								<div className="bqvideo-subs__meta">
									<Pill
										tone={
											'generated' === track.source ||
											'translated' === track.source
												? 'warn'
												: 'off'
										}
									>
										{ track.sourceLabel }
									</Pill>
									{ engine && (
										<span className="bqvideo-subs__engine">
											{ logos[ engine.logo ] && (
												<img
													src={ logos[ engine.logo ] }
													alt=""
													width={ 16 }
													height={ 16 }
												/>
											) }
											{ engine.name }
										</span>
									) }
									{ track.default && (
										<Pill tone="ok">
											{ _x(
												'Default',
												'feminine, language or icon',
												'blubiq'
											) }
										</Pill>
									) }
								</div>
								<div className="bqvideo-subs__actions">
									<Button
										variant="tertiary"
										size="compact"
										isBusy={
											busy === `default:${ track.id }`
										}
										disabled={ !! busy }
										onClick={ () =>
											void makeDefault( track )
										}
									>
										{ track.default
											? __( 'Not default', 'blubiq' )
											: __( 'Make default', 'blubiq' ) }
									</Button>
									<Button
										variant="secondary"
										size="compact"
										isBusy={ busy === `edit:${ track.id }` }
										disabled={ !! busy }
										onClick={ () => void edit( track ) }
									>
										{ __( 'Edit', 'blubiq' ) }
									</Button>
									<Button
										variant="primary"
										size="compact"
										isDestructive
										isBusy={
											busy === `remove:${ track.id }`
										}
										disabled={ !! busy }
										onClick={ () => void remove( track ) }
									>
										{ __( 'Delete', 'blubiq' ) }
									</Button>
								</div>
							</li>
						);
					} ) }
				</ul>
			) : (
				<p className="zz-px-muted">
					{ __( 'This video has no subtitles yet.', 'blubiq' ) }
				</p>
			) }
			<div className="bqvideo-subs__add">
				<Button
					variant="secondary"
					disabled={ !! busy }
					onClick={ () => file.current?.click() }
				>
					{ __( 'Upload a file (WebVTT or SRT)', 'blubiq' ) }
				</Button>
				<Button
					variant="secondary"
					disabled={ !! busy }
					onClick={ startNew }
				>
					{ __( 'Write by hand', 'blubiq' ) }
				</Button>
				<input
					ref={ file }
					type="file"
					accept=".vtt,.srt,text/vtt"
					className="screen-reader-text"
					tabIndex={ -1 }
					aria-hidden="true"
					onChange={ ( event ) => {
						void pick( event.target.files?.[ 0 ] );
						event.target.value = '';
					} }
				/>
			</div>
			<Collapse open={ !! draft }>
				{ draft && (
					<div className="bqvideo-subs__editor">
						<div className="bqvideo-subs__fields">
							<Select
								label={ __( 'Language', 'blubiq' ) }
								search="on"
								value={ draft.language }
								options={ languageOptions( [
									draft.language,
									...tracks.map( ( t ) => t.language ),
								] ) }
								onChange={ ( language ) =>
									change( { language } )
								}
							/>
							<TextControl
								__nextHasNoMarginBottom
								__next40pxDefaultSize
								label={ __( 'Name in the player', 'blubiq' ) }
								help={ __(
									'Empty: the language name.',
									'blubiq'
								) }
								placeholder={
									draft.language
										? languageLabel( draft.language )
										: ''
								}
								value={ draft.label }
								onChange={ ( label ) => change( { label } ) }
							/>
						</div>
						<ToggleControl
							label={ __( 'Default track', 'blubiq' ) }
							help={ __(
								'The one that turns on with the player’s subtitles button; without it, the one in the page’s language.',
								'blubiq'
							) }
							checked={ draft.isDefault }
							onChange={ ( isDefault ) =>
								change( { isDefault } )
							}
						/>
						<Choice
							label={ __( 'How to write them', 'blubiq' ) }
							variant="segmented"
							allowUnset={ false }
							options={ [
								{
									value: 'rows',
									label: __( 'Rows', 'blubiq' ),
								},
								{
									value: 'text',
									label: __( 'WebVTT text', 'blubiq' ),
								},
							] }
							value={ draft.mode }
							onChange={ ( mode ) =>
								void switchMode(
									'text' === mode ? 'text' : 'rows'
								)
							}
						/>
						{ problems.errors.length > 0 && (
							<Notice tone="error">
								<ul className="bqvideo-subs__errors">
									{ problems.errors.map( ( error, i ) => (
										<li key={ i }>{ error }</li>
									) ) }
								</ul>
							</Notice>
						) }
						{ 'rows' === draft.mode ? (
							<>
								<ol
									className="bqvideo-subs__rows"
									start={ page * PAGE + 1 }
								>
									{ shown.map( ( row, i ) => {
										const index = page * PAGE + i;
										const wrong = problems.rows[ index ];
										return (
											<li
												key={ index }
												className={ `bqvideo-subs__row${
													wrong ? ' is-error' : ''
												}` }
											>
												<span
													className="bqvideo-subs__num"
													aria-hidden="true"
												>
													{ index + 1 }
												</span>
												<TextControl
													__nextHasNoMarginBottom
													__next40pxDefaultSize
													className="bqvideo-subs__time"
													label={ __(
														'Start',
														'blubiq'
													) }
													value={ row.start }
													onChange={ ( start ) =>
														setRow( index, {
															start,
														} )
													}
												/>
												<TextControl
													__nextHasNoMarginBottom
													__next40pxDefaultSize
													className="bqvideo-subs__time"
													label={ __(
														'Finish',
														'blubiq'
													) }
													value={ row.end }
													onChange={ ( end ) =>
														setRow( index, { end } )
													}
												/>
												<TextareaControl
													__nextHasNoMarginBottom
													className="bqvideo-subs__text"
													label={ __(
														'Text',
														'blubiq'
													) }
													rows={ 2 }
													value={ row.text }
													onChange={ ( text ) =>
														setRow( index, {
															text,
														} )
													}
												/>
												<Button
													variant="primary"
													size="compact"
													isDestructive
													className="bqvideo-subs__drop"
													label={ sprintf(
														/* translators: %d: Row number. */
														__(
															'Remove row %d',
															'blubiq'
														),
														index + 1
													) }
													onClick={ () =>
														removeRow( index )
													}
												>
													{ __( 'Remove', 'blubiq' ) }
												</Button>
												{ wrong && (
													<p
														className="bqvideo-subs__wrong"
														role="alert"
													>
														{ wrong }
													</p>
												) }
											</li>
										);
									} ) }
								</ol>
								<div className="bqvideo-subs__pages">
									<Button
										variant="secondary"
										size="compact"
										onClick={ addRow }
									>
										{ __( 'Add a row', 'blubiq' ) }
									</Button>
									{ pages > 1 && (
										<span className="bqvideo-subs__pager">
											<Button
												variant="tertiary"
												size="compact"
												disabled={ page === 0 }
												onClick={ () =>
													setPage( page - 1 )
												}
											>
												{ __( 'Back', 'blubiq' ) }
											</Button>
											<span>
												{ sprintf(
													/* translators: 1: Page, 2: Pages. */
													__(
														'Page %1$d of %2$d',
														'blubiq'
													),
													page + 1,
													pages
												) }
											</span>
											<Button
												variant="tertiary"
												size="compact"
												disabled={ page >= pages - 1 }
												onClick={ () =>
													setPage( page + 1 )
												}
											>
												{ __( 'Next', 'blubiq' ) }
											</Button>
										</span>
									) }
									<span className="bqvideo-subs__count">
										{ sprintf(
											/* translators: %d: Number of rows. */
											_n(
												'%d line',
												'%d lines',
												draft.rows.length,
												'blubiq'
											),
											draft.rows.length
										) }
									</span>
								</div>
							</>
						) : (
							<TextareaControl
								__nextHasNoMarginBottom
								className="bqvideo-subs__vtt"
								label={ __( 'WebVTT or SRT text', 'blubiq' ) }
								help={ __(
									'It starts with WEBVTT; each subtitle is the timing line (“00:00:01.000 --> 00:00:04.000”) and the text, with a blank line between one and the next. An SRT becomes WebVTT when saved.',
									'blubiq'
								) }
								rows={ 14 }
								value={ draft.text }
								onChange={ ( text ) => change( { text } ) }
							/>
						) }
						<div className="bqvideo-subs__save">
							<Button
								variant="tertiary"
								disabled={ 'save' === busy }
								onClick={ () => setDraft( null ) }
							>
								{ __( 'Cancel', 'blubiq' ) }
							</Button>
							<Button
								variant="primary"
								isBusy={ 'save' === busy }
								disabled={ !! busy || '' === draft.language }
								onClick={ () => void save() }
							>
								{ __( 'Save subtitles', 'blubiq' ) }
							</Button>
						</div>
					</div>
				) }
			</Collapse>
		</Card>
	);
}
