








import { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { SearchField } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Popover } from '../ui/Popover';
import { Tooltip } from '../ui/Tooltip';
import { editorConfig } from '../config';
import { emailMode, isEmailMode, type EmailModeConfig } from './mode';
import './placeholder-menu.css';

export interface PlaceholderItem {
	key: string;
	label: string;
	 
	emails: string[];
}

 
const NAME = /^[a-zA-Z0-9_]{1,64}$/;







export function hostPlaceholders( list: unknown ): Record< string, string > {
	if ( ! list || typeof list !== 'object' || Array.isArray( list ) ) {
		return {};
	}
	const out: Record< string, string > = {};
	for ( const [ key, label ] of Object.entries( list ) ) {
		if ( NAME.test( key ) && typeof label === 'string' ) {
			out[ key ] = label.trim() || key;
		}
	}
	return out;
}








export function placeholderItems(
	mode: Pick< EmailModeConfig, 'placeholders' | 'catalog' > | null,
	host: Record< string, string > = {}
): PlaceholderItem[] {
	const shared = { ...host, ...( mode?.placeholders ?? {} ) };
	const common = Object.entries( shared ).map( ( [ key, label ] ) => ( {
		key,
		label,
		emails: [],
	} ) );
	const others = new Map< string, PlaceholderItem >();
	for ( const entry of Object.values( mode?.catalog ?? {} ) ) {
		for ( const [ key, label ] of Object.entries( entry.placeholders ) ) {
			if ( key in shared ) {
				continue;
			}
			const item = others.get( key ) ?? { key, label, emails: [] };
			item.emails.push( entry.label );
			others.set( key, item );
		}
	}
	return [
		...common,
		...[ ...others.values() ].sort( ( a, b ) =>
			a.key.localeCompare( b.key )
		),
	];
}

 
export const editorPlaceholders = (): PlaceholderItem[] =>
	placeholderItems(
		emailMode(),
		hostPlaceholders( editorConfig()?.placeholders )
	);

 
export const hasPlaceholders = (): boolean =>
	isEmailMode() || editorPlaceholders().length > 0;

 
export const attributeTip = (): string =>
	isEmailMode()
		? __(
				'Attribute: a piece of data filled in on submission, such as the customer’s name',
				'blubiq'
			)
		: __( 'Attribute: a value filled in on the published page', 'blubiq' );






function where( emails: string[] ): string {
	if ( emails.length <= 2 ) {
		return emails.join( ', ' );
	}
	return sprintf(
		/* translators: 1: Two emails, 2: How many others. */
		__( '%1$s and %2$d more', 'blubiq' ),
		emails.slice( 0, 2 ).join( ', ' ),
		emails.length - 2
	);
}

export function PlaceholderMenu( {
	onPick,
}: {
	onPick: ( text: string ) => void;
} ) {
	const [ query, setQuery ] = useState( '' );
	const root = useRef< HTMLDivElement >( null );
	const items = useMemo( editorPlaceholders, [] );
	const email = isEmailMode();
	
	useEffect( () => {
		root.current?.querySelector< HTMLInputElement >( 'input' )?.focus();
	}, [] );
	const q = query
		.trim()
		.toLowerCase()
		.replace( /^\{+|\}+$/g, '' );
	const shown = items.filter(
		( item ) =>
			! q ||
			[ item.key, item.label, ...item.emails ].some( ( text ) =>
				text.toLowerCase().includes( q )
			)
	);
	return (
		<div ref={ root } className="zz-placeholder-menu">
			<SearchField
				value={ query }
				onChange={ setQuery }
				label={ __( 'Search for an attribute', 'blubiq' ) }
				placeholder={ __( 'Search for an attribute…', 'blubiq' ) }
			/>
			<ul role="menu" className="zz-placeholder-menu__list">
				{ shown.map( ( item ) => (
					<li key={ item.key } role="none">
						<button
							type="button"
							role="menuitem"
							className="zz-placeholder-menu__item"
							onMouseDown={ ( event ) => event.preventDefault() }
							onClick={ () => onPick( `{{${ item.key }}}` ) }
						>
							<code>{ `{{${ item.key }}}` }</code>
							<span className="zz-placeholder-menu__label">
								{ item.label }
							</span>
							{ email && (
								<small>
									{ item.emails.length
										? where( item.emails )
										: __( 'All emails', 'blubiq' ) }
								</small>
							) }
						</button>
					</li>
				) ) }
				{ ! shown.length && (
					<li className="zz-placeholder-menu__empty">
						{ __( 'No attributes found.', 'blubiq' ) }
					</li>
				) }
			</ul>
		</div>
	);
}








export function PlaceholderButton( {
	onPick,
}: {
	onPick: ( text: string ) => void;
} ) {
	const [ open, setOpen ] = useState( false );
	const anchor = useRef< HTMLButtonElement >( null );
	const tip = attributeTip();
	return (
		<>
			<Tooltip text={ tip }>
				<button
					ref={ anchor }
					type="button"
					className="zz-placeholder-field__button"
					aria-label={ tip }
					aria-haspopup="dialog"
					aria-expanded={ open }
					
					onMouseDown={ ( event ) => event.preventDefault() }
					onClick={ () => setOpen( ! open ) }
				>
					<Icon name="braces" size={ 16 } />
				</button>
			</Tooltip>
			{ open && (
				<Popover
					anchor={ anchor.current ?? undefined }
					placement="bottom-end"
					offset={ 8 }
					className="zz-placeholder-popover"
					onClose={ () => setOpen( false ) }
				>
					<PlaceholderMenu
						onPick={ ( text ) => {
							setOpen( false );
							onPick( text );
						} }
					/>
				</Popover>
			) }
		</>
	);
}









export function insertAt(
	value: string,
	text: string,
	start: number | null,
	end: number | null
): { value: string; caret: number } {
	const from = Math.min( start ?? value.length, value.length );
	const to = Math.max( from, Math.min( end ?? from, value.length ) );
	return {
		value: value.slice( 0, from ) + text + value.slice( to ),
		caret: from + text.length,
	};
}
