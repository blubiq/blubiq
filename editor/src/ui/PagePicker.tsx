





import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { request } from '../api/client';
import { Icon } from './Icon';
import { Skeleton } from './Loader';
import './tags.css';

 
export interface SitePage {
	id: number;
	title: string;
	url: string;
	type: string;
	 
	thumb?: string;
}

 
const seen = new Map< string, SitePage >();

 
const answers = new Map< string, SitePage[] >();







export function filterPages( pages: SitePage[], search: string ): SitePage[] {
	const plain = ( text: string ) =>
		text
			.toLowerCase()
			.normalize( 'NFD' )
			.replace( /[\u0300-\u036f]/g, '' );
	const query = plain( search.trim() );
	return query
		? pages.filter( ( page ) => plain( page.title ).includes( query ) )
		: pages;
}












export function usePageSearch(
	open: boolean,
	search: string,
	local?: SitePage[]
) {
	const key = search.trim().toLowerCase();
	const [ results, setResults ] = useState< SitePage[] >( () =>
		local
			? filterPages( local, search )
			: ( answers.get( key ) ??
				filterPages( Array.from( seen.values() ), search ) )
	);
	const [ loading, setLoading ] = useState( false );
	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		if ( local ) {
			setResults( filterPages( local, search ) );
			setLoading( false );
			return undefined;
		}
		const cached = answers.get( key );
		setResults(
			cached ?? filterPages( Array.from( seen.values() ), search )
		);
		if ( cached ) {
			setLoading( false );
			return undefined;
		}
		let alive = true;
		setLoading( true );
		const timer = window.setTimeout( () => {
			request< SitePage[] >(
				`/cache/pages?${ new URLSearchParams( { search } ) }`
			)
				.then( ( pages ) => {
					answers.set( key, pages );
					pages.forEach( ( page ) => seen.set( page.url, page ) );
					if ( alive ) {
						setResults( pages );
					}
				} )
				.catch( () => alive && setResults( [] ) )
				.finally( () => alive && setLoading( false ) );
		}, 120 );
		return () => {
			alive = false;
			window.clearTimeout( timer );
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [ key, open, local ] );
	return { results, loading };
}









export function useOutside(
	open: boolean,
	box: { current: HTMLElement | null },
	onClose: () => void
) {
	useEffect( () => {
		if ( ! open ) {
			return undefined;
		}
		const onDown = ( event: MouseEvent ) => {
			if ( ! box.current?.contains( event.target as Node ) ) {
				onClose();
			}
		};
		document.addEventListener( 'mousedown', onDown );
		return () => document.removeEventListener( 'mousedown', onDown );
	}, [ open, box, onClose ] );
}







function PageThumb( { page }: { page: SitePage } ) {
	return page.thumb ? (
		<img
			className="zz-pages__thumb"
			src={ page.thumb }
			alt=""
			loading="lazy"
		/>
	) : (
		<span className="zz-pages__thumb is-empty" aria-hidden="true">
			<Icon name="file-text" size={ 14 } />
		</span>
	);
}















export function PageList( {
	id,
	results,
	loading,
	active,
	chosen,
	onPick,
	onActive,
	hint,
}: {
	id: string;
	results: SitePage[];
	loading: boolean;
	active: number;
	chosen: ( page: SitePage ) => boolean;
	onPick: ( page: SitePage ) => void;
	onActive: ( index: number ) => void;
	hint?: string;
} ) {
	return (
		<ul className="zz-pages__list" id={ id } role="listbox">
			{ loading && ! results.length && (
				<li className="zz-pages__empty">
					<Skeleton
						shape="lines"
						count={ 2 }
						label={ __( 'Looking for pages…', 'blubiq' ) }
					/>
				</li>
			) }
			{ ! loading && ! results.length && (
				<li className="zz-pages__empty">
					{ __( 'No pages found.', 'blubiq' ) }
				</li>
			) }
			{ results.map( ( page, index ) => (
				<li
					key={ page.url }
					role="option"
					aria-selected={ chosen( page ) }
					className={ index === active ? 'is-active' : '' }
					onMouseDown={ ( event ) => {
						event.preventDefault();
						onPick( page );
					} }
					onMouseEnter={ () => onActive( index ) }
				>
					<span className="zz-pages__check">
						{ chosen( page ) && <Icon name="check" size={ 14 } /> }
					</span>
					<PageThumb page={ page } />
					<span className="zz-pages__title">{ page.title }</span>
					<span className="zz-pages__type">{ page.type }</span>
				</li>
			) ) }
			{ hint && <li className="zz-pages__hint">{ hint }</li> }
		</ul>
	);
}

















export function PagePicker( {
	label,
	value,
	onChange,
	id: fixedId,
	hideLabel = false,
	accept,
	placeholder,
	max,
	pages,
}: {
	label: string;
	value: SitePage[];
	onChange: ( pages: SitePage[] ) => void;
	id?: string;
	hideLabel?: boolean;
	accept?: ( page: SitePage ) => boolean;
	placeholder?: string;
	max?: number;
	pages?: SitePage[];
} ) {
	const autoId = useId();
	const id = fixedId ?? autoId;
	const [ search, setSearch ] = useState( '' );
	const [ open, setOpen ] = useState( false );
	const [ active, setActive ] = useState( 0 );
	const box = useRef< HTMLDivElement >( null );
	const input = useRef< HTMLInputElement >( null );
	const found = usePageSearch( open, search, pages );
	const loading = found.loading;
	const results = accept ? found.results.filter( accept ) : found.results;
	const full = max !== undefined && value.length >= max;
	const close = useCallback( () => setOpen( false ), [] );
	useOutside( open, box, close );
	useEffect( () => setActive( 0 ), [ results ] );

	const chosen = ( page: SitePage ) =>
		value.some( ( item ) => item.url === page.url );
	const pick = ( page: SitePage ) => {
		if ( ! chosen( page ) && full ) {
			return;
		}
		onChange(
			chosen( page )
				? value.filter( ( item ) => item.url !== page.url )
				: [ ...value, page ]
		);
		setSearch( '' );
		input.current?.focus();
	};
	const remove = ( page: SitePage ) => {
		onChange( value.filter( ( item ) => item.url !== page.url ) );
		input.current?.focus();
	};

	return (
		<div className="zz-field zz-pages" ref={ box }>
			<label
				className={
					hideLabel ? 'screen-reader-text' : 'zz-field__label'
				}
				htmlFor={ id }
			>
				{ label }
			</label>
			{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */ }
			<div
				className="zz-tags__box"
				onClick={ ( event ) => {
					if ( event.target === event.currentTarget ) {
						input.current?.focus();
					}
				} }
			>
				{ value.map( ( page ) => (
					<span key={ page.url } className="zz-tag">
						<span className="zz-tag__text">{ page.title }</span>
						<button
							type="button"
							className="zz-tag__remove"
							aria-label={ sprintf(
								/* translators: %s: Page title. */
								__( 'Remove %s', 'blubiq' ),
								page.title
							) }
							onClick={ () => remove( page ) }
							onKeyDown={ ( event ) => {
								if (
									event.key === 'Delete' ||
									event.key === 'Backspace'
								) {
									event.preventDefault();
									remove( page );
								}
							} }
						>
							<Icon name="x" size={ 12 } />
						</button>
					</span>
				) ) }
				<input
					ref={ input }
					id={ id }
					className="zz-tags__input"
					role="combobox"
					aria-expanded={ open }
					aria-controls={ `${ id }-list` }
					aria-autocomplete="list"
					value={ search }
					placeholder={
						value.length
							? ''
							: ( placeholder ??
								__( 'Search a page by title…', 'blubiq' ) )
					}
					onFocus={ () => setOpen( true ) }
					onChange={ ( event ) => {
						setSearch( event.target.value );
						setOpen( true );
					} }
					onKeyDown={ ( event ) => {
						if ( event.key === 'ArrowDown' ) {
							event.preventDefault();
							setOpen( true );
							setActive(
								Math.min( active + 1, results.length - 1 )
							);
						} else if ( event.key === 'ArrowUp' ) {
							event.preventDefault();
							setActive( Math.max( active - 1, 0 ) );
						} else if (
							event.key === 'Enter' &&
							results[ active ]
						) {
							event.preventDefault();
							pick( results[ active ] );
						} else if ( event.key === 'Escape' ) {
							setOpen( false );
						} else if (
							( event.key === 'Backspace' ||
								event.key === 'Delete' ) &&
							'' === search &&
							value.length
						) {
							event.preventDefault();
							remove( value[ value.length - 1 ] );
						}
					} }
				/>
			</div>
			{ open && (
				<PageList
					id={ `${ id }-list` }
					results={ results }
					loading={ loading }
					active={ active }
					chosen={ chosen }
					onPick={ pick }
					onActive={ setActive }
				/>
			) }
		</div>
	);
}
