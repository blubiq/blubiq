





import { createPortal } from 'react-dom';
import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { __, _n, sprintf, _x } from '../i18n';
import { Icon } from './Icon';
import { Select } from './Select';
import { Tooltip } from './Tooltip';
import { anchorBulkBar } from './bulkPlace';
import './bulk.css';

 
export const PER_PAGE_OPTIONS = [ 25, 50, 100, 0 ] as const;

const STORE = 'blubiq:per-page:';






export function usePerPage( table: string ): [ number, ( n: number ) => void ] {
	const [ value, setValue ] = useState< number >( () => {
		try {
			const saved = Number(
				window.localStorage.getItem( STORE + table )
			);
			return ( PER_PAGE_OPTIONS as readonly number[] ).includes(
				saved
			) && window.localStorage.getItem( STORE + table ) !== null
				? saved
				: 25;
		} catch {
			return 25;
		}
	} );
	const set = useCallback(
		( next: number ) => {
			setValue( next );
			try {
				window.localStorage.setItem( STORE + table, String( next ) );
			} catch {
				
			}
		},
		[ table ]
	);
	return [ value, set ];
}








export function pageRows< T >( rows: T[], page: number, perPage: number ): T[] {
	return perPage > 0
		? rows.slice( ( page - 1 ) * perPage, page * perPage )
		: rows;
}







export const pageCount = ( total: number, perPage: number ): number =>
	perPage > 0 ? Math.max( 1, Math.ceil( total / perPage ) ) : 1;












export function Pager( {
	page,
	total,
	perPage,
	onPage,
	onPerPage,
	disabled = false,
}: {
	page: number;
	total: number;
	perPage: number;
	onPage: ( page: number ) => void;
	onPerPage: ( perPage: number ) => void;
	disabled?: boolean;
} ) {
	if ( total <= 0 ) {
		return null;
	}
	const pages = pageCount( total, perPage );
	return (
		<nav className="zz-pager" aria-label={ __( 'Table pages', 'blubiq' ) }>
			<span className="zz-pager__size">
				{ __( 'Rows per page', 'blubiq' ) }
				<Select
					aria-label={ __( 'Rows per page', 'blubiq' ) }
					hideLabelFromVision
					search="off"
					value={ String( perPage ) }
					options={ PER_PAGE_OPTIONS.map( ( n ) => ( {
						value: String( n ),
						label:
							n > 0
								? String( n )
								: _x( 'All', 'feminine plural', 'blubiq' ),
					} ) ) }
					onChange={ ( value ) => onPerPage( Number( value ) ) }
				/>
			</span>
			<span className="zz-pager__nav">
				<button
					type="button"
					className="zz-pager__btn"
					aria-label={ __( 'Previous page', 'blubiq' ) }
					disabled={ disabled || page <= 1 }
					onClick={ () => onPage( page - 1 ) }
				>
					<Icon name="chevron-left" size={ 16 } />
				</button>
				<span className="zz-pager__info">
					{ sprintf(
						/* translators: 1: Page, 2: Pages. */
						__( 'Page %1$d of %2$d', 'blubiq' ),
						Math.min( page, pages ),
						pages
					) }
				</span>
				<button
					type="button"
					className="zz-pager__btn"
					aria-label={ __( 'Next page', 'blubiq' ) }
					disabled={ disabled || page >= pages }
					onClick={ () => onPage( page + 1 ) }
				>
					<Icon name="chevron-right" size={ 16 } />
				</button>
			</span>
		</nav>
	);
}

 
export interface Selection< K extends string | number > {
	keys: K[];
	all: boolean;
	has: ( key: K ) => boolean;
	toggle: ( key: K, on: boolean ) => void;
	setMany: ( keys: K[], on: boolean ) => void;
	setAll: ( on: boolean ) => void;
	clear: () => void;
}






export function useSelection< K extends string | number >(
	reset: unknown = null
): Selection< K > {
	const [ keys, setKeys ] = useState< K[] >( [] );
	const [ all, setAllState ] = useState( false );
	const resetKey = JSON.stringify( reset );
	useEffect( () => {
		setKeys( [] );
		setAllState( false );
	}, [ resetKey ] );
	return useMemo( () => {
		const set = new Set( keys );
		return {
			keys,
			all,
			has: ( key: K ) => set.has( key ),
			toggle: ( key: K, on: boolean ) => {
				setAllState( false );
				setKeys( ( current ) =>
					on
						? [ ...current.filter( ( k ) => k !== key ), key ]
						: current.filter( ( k ) => k !== key )
				);
			},
			setMany: ( many: K[], on: boolean ) => {
				setAllState( false );
				setKeys( ( current ) =>
					on
						? Array.from( new Set( [ ...current, ...many ] ) )
						: current.filter( ( k ) => ! many.includes( k ) )
				);
			},
			setAll: ( on: boolean ) => setAllState( on ),
			clear: () => {
				setKeys( [] );
				setAllState( false );
			},
		};
	}, [ keys, all ] );
}









export function SelectAllBox< K extends string | number >( {
	keys,
	selection,
}: {
	keys: K[];
	selection: Selection< K >;
} ) {
	const ref = useRef< HTMLInputElement >( null );
	const on = keys.filter( ( key ) => selection.has( key ) ).length;
	const checked = keys.length > 0 && on === keys.length;
	useLayoutEffect( () => {
		if ( ref.current ) {
			ref.current.indeterminate = on > 0 && ! checked;
		}
	}, [ on, checked ] );
	return (
		<input
			ref={ ref }
			type="checkbox"
			checked={ checked }
			disabled={ ! keys.length }
			aria-label={ __( 'Select the rows on the page', 'blubiq' ) }
			onChange={ ( event ) =>
				selection.setMany( keys, event.target.checked )
			}
		/>
	);
}









export function RowBox< K extends string | number >( {
	id,
	label,
	selection,
}: {
	id: K;
	label: string;
	selection: Selection< K >;
} ) {
	return (
		<input
			type="checkbox"
			checked={ selection.all || selection.has( id ) }
			aria-label={ sprintf(
				/* translators: %s: Row. */
				__( 'Select %s', 'blubiq' ),
				label
			) }
			onChange={ ( event ) =>
				selection.toggle( id, event.target.checked )
			}
		/>
	);
}

 
export interface BulkAction {
	key: string;
	label: string;
	icon: string;
	onClick: () => void;
	danger?: boolean;
	disabled?: boolean;
}












export function BulkBar< K extends string | number >( {
	selection,
	onPage,
	total,
	actions,
	anchor,
}: {
	selection: Selection< K >;
	onPage: number;
	total: number;
	actions: BulkAction[];
	 
	anchor?: React.RefObject< HTMLElement | null >;
} ) {
	const count = selection.all ? total : selection.keys.length;
	const barRef = useRef< HTMLDivElement >( null );
	const [ shown, setShown ] = useState( count > 0 );
	const [ leaving, setLeaving ] = useState( false );
	const last = useRef( count );
	if ( count > 0 ) {
		last.current = count;
	}
	useEffect( () => {
		if ( count > 0 ) {
			setShown( true );
			setLeaving( false );
			return undefined;
		}
		if ( ! shown ) {
			return undefined;
		}
		setLeaving( true );
		const timer = window.setTimeout( () => setShown( false ), 200 );
		return () => window.clearTimeout( timer );
	}, [ count, shown ] );
	const { clear } = selection;
	useEffect( () => {
		if ( count === 0 ) {
			return undefined;
		}
		const onKey = ( event: KeyboardEvent ) => {
			if ( event.key === 'Escape' ) {
				clear();
			}
		};
		document.addEventListener( 'keydown', onKey );
		return () => document.removeEventListener( 'keydown', onKey );
	}, [ count, clear ] );
	useLayoutEffect( () => {
		if ( ! shown || ! barRef.current || ! anchor?.current ) {
			return undefined;
		}
		return anchorBulkBar( barRef.current, anchor.current );
	}, [ shown, anchor ] );
	if ( ! shown ) {
		return null;
	}
	const shownCount = count > 0 ? count : last.current;
	return createPortal(
		<div
			ref={ barRef }
			className={ `zz-bulkbar${ leaving ? ' is-leaving' : '' }` }
			role="toolbar"
			aria-label={ __( 'Selected rows', 'blubiq' ) }
		>
			<Tooltip
				text={ sprintf(
					/* translators: %d: Selected rows. */
					_n(
						'%d row selected',
						'%d rows selected',
						shownCount,
						'blubiq'
					),
					shownCount
				) }
			>
				<span className="zz-bulkbar__count">{ shownCount }</span>
			</Tooltip>
			<span className="zz-bulkbar__sep" />
			<div className="zz-bulkbar__actions">
				{ total > onPage && (
					<button
						type="button"
						className={ `zz-bulkbar__btn${
							selection.all ? ' is-pressed' : ''
						}` }
						aria-pressed={ selection.all }
						onClick={ () => selection.setAll( ! selection.all ) }
					>
						<Icon name="check-check" size={ 16 } />
						{ selection.all
							? sprintf(
									/* translators: %d: Rows on the page. */
									__( 'This page only (%d)', 'blubiq' ),
									onPage
								)
							: sprintf(
									/* translators: %d: Total rows. */
									__( 'All %d', 'blubiq' ),
									total
								) }
					</button>
				) }
				{ actions.map( ( action ) => (
					<button
						key={ action.key }
						type="button"
						className={ `zz-bulkbar__btn${
							action.danger ? ' is-danger' : ''
						}` }
						disabled={ action.disabled }
						onClick={ action.onClick }
					>
						<Icon name={ action.icon } size={ 16 } />
						{ action.label }
					</button>
				) ) }
			</div>
			<span className="zz-bulkbar__sep" />
			<Tooltip text={ __( 'Clear selection', 'blubiq' ) }>
				<button
					type="button"
					className="zz-bulkbar__close"
					aria-label={ __( 'Clear selection', 'blubiq' ) }
					onClick={ clear }
				>
					<Icon name="x" size={ 16 } />
				</button>
			</Tooltip>
		</div>,
		document.body
	);
}
