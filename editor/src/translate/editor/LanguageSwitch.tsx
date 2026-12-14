









import { useEffect, useRef, useState } from 'react';
import { __ } from '../../i18n';
import { getConfig } from '../../config';
import { browser } from '../../document/actions';
import { getEditorStore } from '../../store';
import { zzConfirm } from '../../ui/confirm';
import { flagUrl } from '../../ui/flags';
import { Icon } from '../../ui/Icon';
import { cellState } from '../admin/overview';
import { errorText } from './api';
import { applyProFilter, useProSlots } from '../../proSlots';
import { matchesLanguage } from './search';
import type {
	EditorLanguage,
	TranslateEditorConfig,
	TranslateActions,
} from './types';
import './translate-editor.css';

 
function translateConfig(): TranslateEditorConfig | null {
	try {
		return getConfig().translate ?? null;
	} catch {
		return null;
	}
}







function Flag( {
	language,
}: {
	language: Pick< EditorLanguage, 'flag' | 'code' >;
} ) {
	const url = flagUrl( language.flag );
	return url ? (
		<img className="zz-lang-switch__flag" src={ url } alt="" />
	) : (
		<span className="zz-lang-switch__flag is-code">
			{ language.code.slice( 0, 2 ) }
		</span>
	);
}







function stateLabel(
	language: EditorLanguage,
	config: TranslateEditorConfig
): string {
	if ( language.postId === config.sourceId ) {
		return __( 'Original', 'blubiq' );
	}
	return cellState(
		language.postId
			? {
					postId: language.postId,
					status: language.status,
					progress: language.progress,
					editUrl: language.editUrl,
				}
			: undefined
	).label;
}






async function openUrl( url: string ): Promise< void > {
	await getEditorStore().getState().saveNow();
	browser.open( url );
}

 
const SEARCH_FROM = 7;

 
const SIDE_MS = 160;

 
const HOVER_OPEN_MS = 120;
const HOVER_CLOSE_MS = 220;

export function LanguageMenuItems( { onDone }: { onDone: () => void } ) {
	const config = translateConfig();
	
	useProSlots();
	const [ busy, setBusy ] = useState( '' );
	const [ query, setQuery ] = useState( '' );
	const [ phase, setPhase ] = useState<
		'closed' | 'enter' | 'open' | 'leave'
	>( 'closed' );
	const opener = useRef< HTMLButtonElement >( null );
	const side = useRef< HTMLDivElement >( null );
	
	const byHover = useRef( false );
	const hoverTimer = useRef< number >( 0 );
	const [ maxHeight, setMaxHeight ] = useState( 0 );
	const isOpen = phase === 'enter' || phase === 'open';

	useEffect( () => () => window.clearTimeout( hoverTimer.current ), [] );

	useEffect( () => {
		if ( phase === 'enter' ) {
			const frame = requestAnimationFrame( () => setPhase( 'open' ) );
			return () => cancelAnimationFrame( frame );
		}
		if ( phase === 'leave' ) {
			const done = setTimeout( () => {
				setPhase( 'closed' );
				setQuery( '' );
			}, SIDE_MS );
			return () => clearTimeout( done );
		}
		return undefined;
	}, [ phase ] );

	
	useEffect( () => {
		if ( phase !== 'open' || byHover.current ) {
			return;
		}
		side.current
			?.querySelector< HTMLElement >(
				'.zz-search__input, [aria-checked="true"]'
			)
			?.focus();
	}, [ phase ] );

	if ( ! config || config.languages.length < 2 ) {
		return null;
	}
	const actions = applyProFilter< TranslateActions | null >(
		'translate.actions',
		null
	);
	const here =
		config.languages.find( ( l ) => l.code === config.language ) ??
		config.languages[ 0 ];
	const notify = ( message: string ) =>
		getEditorStore().getState().showNotice( message, 4000 );
	const openSide = ( hover = false ) => {
		window.clearTimeout( hoverTimer.current );
		byHover.current = hover;
		
		const top = opener.current?.getBoundingClientRect().top ?? 0;
		setMaxHeight( Math.max( 240, window.innerHeight - top - 16 ) );
		setPhase( ( current ) =>
			current === 'enter' || current === 'open' ? current : 'enter'
		);
	};
	const closeSide = ( refocus = false ) => {
		window.clearTimeout( hoverTimer.current );
		setPhase( ( current ) =>
			current === 'closed' || current === 'leave' ? current : 'leave'
		);
		if ( refocus ) {
			opener.current?.focus();
		}
	};
	
	const onEnter = () => {
		window.clearTimeout( hoverTimer.current );
		if ( ! isOpen ) {
			hoverTimer.current = window.setTimeout(
				() => openSide( true ),
				HOVER_OPEN_MS
			);
		}
	};
	const onLeave = () => {
		window.clearTimeout( hoverTimer.current );
		
		const typing =
			!! query &&
			side.current?.contains( side.current.ownerDocument.activeElement );
		if ( isOpen && ! typing ) {
			hoverTimer.current = window.setTimeout(
				() => closeSide(),
				HOVER_CLOSE_MS
			);
		}
	};
	const shown = config.languages.filter( ( language ) =>
		matchesLanguage( language, query )
	);

	
	const onSideKey = ( event: React.KeyboardEvent ) => {
		const items = Array.from(
			side.current?.querySelectorAll< HTMLElement >(
				'[role="menuitemradio"]:not(:disabled)'
			) ?? []
		);
		const index = items.indexOf(
			side.current?.ownerDocument.activeElement as HTMLElement
		);
		let next = -1;
		if ( event.key === 'ArrowDown' ) {
			next = ( index + 1 ) % items.length;
		} else if ( event.key === 'ArrowUp' ) {
			next = index <= 0 ? items.length - 1 : index - 1;
		} else if ( event.key === 'ArrowRight' && index >= 0 ) {
			event.preventDefault();
			event.stopPropagation();
			closeSide( true );
			return;
		}
		
		event.stopPropagation();
		if ( next >= 0 && items.length ) {
			event.preventDefault();
			items[ next ].focus();
		}
	};

	const create = async ( language: EditorLanguage ) => {
		if ( ! actions ) {
			return;
		}
		setBusy( language.code );
		try {
			await getEditorStore().getState().saveNow();
			const created = await actions.create(
				config.sourceId,
				language.code
			);
			browser.open( created.editUrl );
		} catch ( error ) {
			notify(
				errorText(
					error,
					__(
						'The translation was not created: try again.',
						'blubiq'
					)
				)
			);
			setBusy( '' );
		}
	};

	const relink = async () => {
		onDone();
		if ( ! actions ) {
			return;
		}
		const detach = config.attached;
		const ok = await zzConfirm( {
			title: detach
				? __( 'Detach the translation from the original?', 'blubiq' )
				: __( 'Reattach the translation to the original?', 'blubiq' ),
			text: detach
				? __(
						'From here it is a page of its own: you can change its layout, but it no longer follows changes to the original. It can be reattached.',
						'blubiq'
					)
				: __(
						'Translated texts stay; the layout goes back to that of the original and the structure changes made here are lost.',
						'blubiq'
					),
			confirmLabel: detach
				? __( 'Detach', 'blubiq' )
				: __( 'Reattach', 'blubiq' ),
			tone: 'warning',
		} );
		if ( ! ok ) {
			return;
		}
		try {
			await getEditorStore().getState().saveNow();
			await actions.link( config.postId, detach ? 'detach' : 'attach' );
			
			browser.open( window.location.href );
		} catch ( error ) {
			notify(
				errorText( error, __( 'It didn’t work: try again.', 'blubiq' ) )
			);
		}
	};

	return (
		<>
			<span className="zz-topbar__menu-sep" role="separator" />
			{   }
			<div
				className="zz-lang-menu"
				onMouseEnter={ onEnter }
				onMouseLeave={ onLeave }
			>
				<button
					ref={ opener }
					type="button"
					role="menuitem"
					aria-haspopup="menu"
					aria-expanded={ isOpen }
					className={ `zz-publish__item zz-lang-menu__open${
						isOpen ? ' is-open' : ''
					}` }
					onClick={ () =>
						isOpen && ! byHover.current ? closeSide() : openSide()
					}
					onKeyDown={ ( event ) => {
						if ( event.key === 'ArrowLeft' ) {
							event.preventDefault();
							openSide();
						}
					} }
				>
					<Icon name="chevron-left" size={ 16 } />
					<span className="zz-lang-menu__name">
						{ __( 'Language', 'blubiq' ) }
					</span>
					<span className="zz-lang-menu__here">
						<Flag language={ here } />
						{ here.name }
					</span>
				</button>
				{ phase !== 'closed' && (
					
					// eslint-disable-next-line jsx-a11y/interactive-supports-focus
					<div
						ref={ side }
						className="zz-lang-side"
						role="menu"
						aria-label={ __( 'Page language', 'blubiq' ) }
						data-phase={ phase }
						style={ maxHeight ? { maxHeight } : undefined }
						onKeyDown={ onSideKey }
					>
						{ config.languages.length >= SEARCH_FROM && (
							<div className="zz-search zz-lang-side__search">
								<Icon name="search" size={ 17 } />
								<input
									type="search"
									className="zz-search__input"
									placeholder={ __(
										'Search a language…',
										'blubiq'
									) }
									aria-label={ __(
										'Search a language',
										'blubiq'
									) }
									value={ query }
									onChange={ ( event ) =>
										setQuery( event.target.value )
									}
								/>
							</div>
						) }
						<div className="zz-lang-side__list">
							{ shown.map( ( language ) => {
								const current = language.code === here.code;
								const missing = ! language.postId;
								
								const closed =
									missing &&
									( ! actions || ! language.canCreate );
								return (
									<button
										key={ language.code }
										type="button"
										role="menuitemradio"
										aria-checked={ current }
										className={ `zz-publish__item zz-lang-menu__item${
											current ? ' is-current' : ''
										}${ missing ? ' is-missing' : '' }` }
										disabled={
											'' !== busy ||
											closed ||
											( ! current &&
												! missing &&
												! language.canEdit )
										}
										onClick={ () => {
											if ( current ) {
												onDone();
												return;
											}
											void ( missing
												? create( language )
												: openUrl( language.editUrl ) );
										} }
									>
										<Flag language={ language } />
										<span className="zz-lang-menu__name">
											{ language.name }
										</span>
										<span className="zz-lang-menu__state">
											{ busy === language.code
												? __( 'Creating…', 'blubiq' )
												: stateLabel(
														language,
														config
													) }
										</span>
										{ missing && (
											<Icon
												name={
													closed ? 'lock' : 'plus'
												}
												size={ 14 }
											/>
										) }
										{ current && (
											<Icon name="check" size={ 14 } />
										) }
									</button>
								);
							} ) }
							{ ! shown.length && (
								<p className="zz-lang-side__empty">
									{ __(
										'No language with this name.',
										'blubiq'
									) }
								</p>
							) }
						</div>
					</div>
				) }
			</div>
			{ config.postId !== config.sourceId &&
				actions &&
				! config.locked && (
					<button
						type="button"
						role="menuitem"
						className="zz-publish__item"
						onClick={ () => void relink() }
					>
						<Icon
							name={ config.attached ? 'unlink' : 'link' }
							size={ 16 }
						/>
						{ config.attached
							? __( 'Detach from the original', 'blubiq' )
							: __( 'Reattach to the original', 'blubiq' ) }
					</button>
				) }
			<a
				role="menuitem"
				className="zz-publish__item zz-lang-menu__link"
				href={ config.pageUrl }
			>
				<Icon name="languages" size={ 16 } />
				{ __( 'Site languages', 'blubiq' ) }
			</a>
		</>
	);
}
