
















import { __, _n, sprintf } from '../../i18n';
import { attachBubble, bubbleText } from './bubble';
import { createPopup, newId, notify } from './popup';
import {
	DESCRIPTION_RANGE,
	descriptionLength,
	filterVariables,
	insertVariable,
	resolveTemplate,
	typedToken,
	type VariablesData,
} from './variables';

type Field = HTMLInputElement | HTMLTextAreaElement;

 
function readData( root: HTMLElement ): VariablesData | null {
	const script = root.querySelector( '#zz-seo-vars-data' );
	try {
		const data = JSON.parse( script?.textContent ?? '' ) as VariablesData;
		return data?.variables && data?.contexts ? data : null;
	} catch {
		return null;
	}
}







function oneLine( field: HTMLTextAreaElement ): void {
	field.addEventListener( 'keydown', ( event ) => {
		if ( event.key === 'Enter' && ! event.isComposing ) {
			event.preventDefault();
		}
	} );
	field.addEventListener( 'input', () => {
		if ( ! /[\r\n]/.test( field.value ) ) {
			return;
		}
		const cursor = field.selectionStart;
		field.value = field.value.replace( /\s*[\r\n]+\s*/g, ' ' );
		field.setSelectionRange( cursor, cursor );
	} );
}









function valuesOf(
	data: VariablesData,
	field: Field,
	sep: string
): Record< string, string > | null {
	const context = data.contexts[ field.dataset.zzVars ?? '' ];
	return context ? { ...context.values, sep, page: '' } : null;
}








function renderExample( data: VariablesData, field: Field, sep: string ) {
	const box = document.getElementById( `${ field.id }-example` );
	const values = valuesOf( data, field, sep );
	if ( ! box || ! values ) {
		return;
	}
	const description = field.dataset.zzKind === 'description';
	const template = field.value.trim() || field.dataset.zzDefault || '';
	let text = resolveTemplate( template, values );
	const auto = ! text && !! field.dataset.zzAuto && !! values.excerpt;
	if ( auto ) {
		text = values.excerpt;
	}
	const part = ( className: string, content: string ) => {
		const span = document.createElement( 'span' );
		span.className = className;
		span.textContent = content;
		return span;
	};
	box.textContent = '';
	box.classList.toggle( 'is-empty', ! text );
	box.append( part( 'zz-seo-example__label', __( 'Example:', 'blubiq' ) ) );
	box.append( ' ' );
	if ( ! text ) {
		box.append(
			part(
				'zz-seo-example__text',
				description
					? __(
							'no description: Google takes one from the page text.',
							'blubiq'
						)
					: __( 'empty.', 'blubiq' )
			)
		);
		return;
	}
	box.append( part( 'zz-seo-example__text', text ) );
	if ( auto ) {
		box.append(
			' ',
			part(
				'zz-seo-example__note',
				__( '(automatic, from the excerpt or the text)', 'blubiq' )
			)
		);
	}
	
	if ( /\{page\}/.test( template ) ) {
		const second = resolveTemplate( template, {
			...values,
			page: data.page2,
		} );
		if ( second !== text ) {
			box.append(
				part(
					'zz-seo-example__page',
					sprintf(
						/* translators: %s: The example title from the second page. */
						__( 'From page 2: %s', 'blubiq' ),
						second
					)
				)
			);
		}
	}
	if ( description ) {
		const length = Array.from( text ).length;
		const state = descriptionLength( length );
		const judgement = {
			empty: '',
			short: sprintf(
				/* translators: 1: Minimum recommended characters, 2: Maximum. */
				__( 'a bit short: we recommend %1$d to %2$d', 'blubiq' ),
				DESCRIPTION_RANGE.min,
				DESCRIPTION_RANGE.max
			),
			good: sprintf(
				/* translators: 1: Minimum recommended characters, 2: Maximum. */
				__( 'just right (%1$d-%2$d)', 'blubiq' ),
				DESCRIPTION_RANGE.min,
				DESCRIPTION_RANGE.max
			),
			long: sprintf(
				/* translators: %d: Maximum recommended characters. */
				__( 'long: Google cuts it around %d', 'blubiq' ),
				DESCRIPTION_RANGE.max
			),
		}[ state ];
		const count = part(
			`zz-seo-count is-${ state }`,
			`${ sprintf(
				/* translators: %d: Number of characters. */
				_n( '%d character', '%d characters', length, 'blubiq' ),
				length
			) }: ${ judgement }`
		);
		box.append( count );
	}
}








function exampleOf( data: VariablesData, name: string, sep: string ): string {
	if ( name === 'sep' ) {
		return sep;
	}
	if ( name === 'page' ) {
		return data.page2;
	}
	for ( const context of Object.values( data.contexts ) ) {
		const value = context.values?.[ name ];
		if ( context.vars.includes( name ) && value ) {
			return value;
		}
	}
	return '';
}






function variableMenu( data: VariablesData ) {
	const popup = createPopup( 'zz-seo-varmenu' );
	const listId = newId( 'zz-seo-varmenu' );
	const head = document.createElement( 'p' );
	head.className = 'zz-seo-varmenu__head';
	head.textContent = __( 'Variables', 'blubiq' );
	const list = document.createElement( 'ul' );
	list.className = 'zz-select__list';
	list.id = listId;
	list.setAttribute( 'role', 'listbox' );
	list.setAttribute( 'aria-label', __( 'Variables', 'blubiq' ) );
	const empty = document.createElement( 'p' );
	empty.className = 'zz-select__empty';
	empty.textContent = __( 'No variable with this name.', 'blubiq' );
	const foot = document.createElement( 'p' );
	foot.className = 'zz-seo-varmenu__foot';
	foot.textContent = __(
		'↑ ↓ to choose · Enter to insert · Esc to close',
		'blubiq'
	);
	popup.panel.append( head, list, empty, foot );
	
	popup.panel.addEventListener( 'mousedown', ( event ) =>
		event.preventDefault()
	);

	let field: Field | null = null;
	let items: string[] = [];
	let active = -1;
	
	let quiet = false;

	const optionId = ( name: string ) => `${ listId }-${ name }`;

	const setExpanded = ( open: boolean ) => {
		if ( field instanceof HTMLInputElement ) {
			field.setAttribute( 'aria-expanded', String( open ) );
		}
		if ( ! open ) {
			field?.removeAttribute( 'aria-activedescendant' );
		}
	};

	const highlight = ( index: number ) => {
		active = index;
		list.querySelectorAll< HTMLElement >( '[role="option"]' ).forEach(
			( option, i ) => {
				option.classList.toggle( 'is-active', i === index );
				option.setAttribute( 'aria-selected', String( i === index ) );
			}
		);
		const current = items[ index ];
		if ( field && current ) {
			field.setAttribute( 'aria-activedescendant', optionId( current ) );
			document
				.getElementById( optionId( current ) )
				?.scrollIntoView( { block: 'nearest' } );
		} else {
			field?.removeAttribute( 'aria-activedescendant' );
		}
	};

	const close = () => {
		popup.close();
		setExpanded( false );
		active = -1;
	};

	const insert = ( name: string ) => {
		if ( ! field ) {
			return;
		}
		const target = field;
		const start = target.selectionStart ?? target.value.length;
		const end = target.selectionEnd ?? start;
		const next = insertVariable( target.value, name, start, end );
		target.value = next.text;
		close();
		quiet = true;
		target.focus();
		target.setSelectionRange( next.cursor, next.cursor );
		quiet = false;
		notify( target );
	};

	const render = ( query: string | null ) => {
		if ( ! field ) {
			return;
		}
		const context = data.contexts[ field.dataset.zzVars ?? '' ];
		items = filterVariables(
			context?.vars ?? [],
			data.variables,
			query ?? ''
		);
		list.textContent = '';
		items.forEach( ( name ) => {
			const info = data.variables[ name ];
			const option = document.createElement( 'li' );
			option.className = 'zz-select__option zz-seo-varmenu__option';
			option.id = optionId( name );
			option.setAttribute( 'role', 'option' );
			option.setAttribute( 'aria-selected', 'false' );
			const token = document.createElement( 'code' );
			token.className = 'zz-seo-varmenu__token';
			token.textContent = `{${ name }}`;
			const text = document.createElement( 'span' );
			text.className = 'zz-seo-varmenu__text';
			const label = document.createElement( 'span' );
			label.className = 'zz-seo-varmenu__name';
			label.textContent = info?.label ?? name;
			const desc = document.createElement( 'span' );
			desc.className = 'zz-seo-varmenu__desc';
			desc.textContent = info?.description ?? '';
			text.append( label, desc );
			option.append( token, text );
			option.addEventListener( 'click', () => insert( name ) );
			list.append( option );
		} );
		empty.hidden = items.length > 0;
		list.hidden = ! items.length;
		
		highlight( query !== null && items.length ? 0 : -1 );
	};

	const open = ( target: Field, query: string | null ) => {
		field = target;
		render( query );
		popup.open( target );
		setExpanded( true );
	};

	const queryOf = ( target: Field ) =>
		typedToken( target.value, target.selectionStart ?? 0 );

	return {
		attach( target: Field ) {
			target.setAttribute( 'aria-controls', listId );
			if ( target instanceof HTMLInputElement ) {
				target.setAttribute( 'role', 'combobox' );
				target.setAttribute( 'aria-autocomplete', 'list' );
				target.setAttribute( 'aria-expanded', 'false' );
			}
			target.addEventListener( 'focus', () => {
				if ( ! quiet ) {
					open( target, queryOf( target ) );
				}
			} );
			target.addEventListener( 'click', () => {
				if ( ! popup.isOpen() || field !== target ) {
					open( target, queryOf( target ) );
				}
			} );
			target.addEventListener( 'blur', () => {
				if ( field === target ) {
					close();
				}
			} );
			target.addEventListener( 'input', () => {
				const query = queryOf( target );
				if ( query !== null ) {
					open( target, query );
				} else if ( field === target ) {
					
					close();
				}
			} );
			
			( target as HTMLElement ).addEventListener(
				'keydown',
				( event ) => {
					const shown = popup.isOpen() && field === target;
					switch ( event.key ) {
						case 'ArrowDown':
						case 'ArrowUp': {
							if ( ! shown ) {
								if ( event.key === 'ArrowDown' ) {
									event.preventDefault();
									open( target, queryOf( target ) );
									highlight( items.length ? 0 : -1 );
								}
								return;
							}
							event.preventDefault();
							if ( ! items.length ) {
								return;
							}
							const step = event.key === 'ArrowDown' ? 1 : -1;
							highlight(
								( active + step + items.length ) % items.length
							);
							return;
						}
						case 'Enter':
							if ( shown && active >= 0 && items[ active ] ) {
								event.preventDefault();
								insert( items[ active ] );
							}
							return;
						case 'Escape':
							if ( shown ) {
								event.preventDefault();
								event.stopPropagation();
								close();
							}
							return;
						case 'Tab':
							if ( shown ) {
								close();
							}
					}
				}
			);
		},
	};
}






export function initVariableFields( root: HTMLElement ): void {
	root.querySelectorAll< HTMLTextAreaElement >(
		'textarea[data-zz-oneline], textarea[data-zz-vars]'
	).forEach( oneLine );
	const data = readData( root );
	if ( ! data ) {
		return;
	}
	const separator =
		root.querySelector< HTMLSelectElement >( '#zz-seo-separator' );
	const sep = () => separator?.value ?? '-';
	const fields = Array.from(
		root.querySelectorAll< Field >(
			'input[data-zz-vars], textarea[data-zz-vars]'
		)
	);
	const menu = variableMenu( data );
	fields.forEach( ( field ) => {
		const update = () => renderExample( data, field, sep() );
		field.addEventListener( 'input', update );
		field.addEventListener( 'change', update );
		update();
		menu.attach( field );
	} );
	separator?.addEventListener( 'change', () =>
		fields.forEach( ( field ) => renderExample( data, field, sep() ) )
	);

	
	root.querySelectorAll< HTMLElement >( '.zz-seo-var[data-zz-var]' ).forEach(
		( chip ) => {
			const name = chip.dataset.zzVar ?? '';
			const info = data.variables[ name ];
			if ( ! info ) {
				return;
			}
			chip.removeAttribute( 'title' );
			attachBubble( chip, () => {
				const example = exampleOf( data, name, sep() );
				return bubbleText( `{${ name }} · ${ info.label }`, [
					info.description,
					example
						? sprintf(
								/* translators: %s: Example value of the variable. */
								__( 'Example: %s', 'blubiq' ),
								example
							)
						: __( 'It is empty on this site right now.', 'blubiq' ),
				] );
			} );
		}
	);
}
