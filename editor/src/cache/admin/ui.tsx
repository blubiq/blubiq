





import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useId,
	useRef,
	useState,
} from 'react';
import { Button, Modal } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Tooltip } from '../../ui/Tooltip';
import { SliderMark, useSlider } from '../../ui/motion';
import { Switch } from '../../ui/Switch';
import { InfoTip } from '../../ui/InfoTip';
import type { SitePage } from './types';
import { PageList, usePageSearch, useOutside } from '../../ui/PagePicker';


export { PagePicker } from '../../ui/PagePicker';

 

 
export type Notify = ( text: string, status?: 'success' | 'error' ) => void;

export const NotifyContext = createContext< Notify >( () => undefined );

 
export const useNotify = (): Notify => useContext( NotifyContext );

 


export { InfoTip };

 
export interface Explain {
	title: string;
	 
	what: string;
	 
	how?: string;
	 
	howTitle?: string;
	 
	steps?: string[];
	 
	when?: string[];
	 
	whenTitle?: string;
	 
	careful?: string[];
}









export function InfoModal( {
	explain,
	onClose,
}: {
	explain: Explain;
	onClose: () => void;
} ) {
	return (
		<Modal
			title={ explain.title }
			onRequestClose={ onClose }
			className="zz-modal zz-cache-explain"
		>
			<p className="zz-cache-explain__what">{ explain.what }</p>
			{ explain.how && (
				<section>
					<h3>
						{ explain.howTitle ?? __( 'How it works', 'blubiq' ) }
					</h3>
					<p>{ explain.how }</p>
				</section>
			) }
			{ !! explain.steps?.length && (
				<section>
					<h3>{ __( 'Steps to follow', 'blubiq' ) }</h3>
					<ol>
						{ explain.steps.map( ( item ) => (
							<li key={ item }>{ item }</li>
						) ) }
					</ol>
				</section>
			) }
			{ !! explain.when?.length && (
				<section>
					<h3>
						{ explain.whenTitle ??
							__( 'When to turn it on', 'blubiq' ) }
					</h3>
					<ul>
						{ explain.when.map( ( item ) => (
							<li key={ item }>{ item }</li>
						) ) }
					</ul>
				</section>
			) }
			{ !! explain.careful?.length && (
				<section className="is-careful">
					<h3>
						<Icon name="triangle-alert" size={ 15 } />
						{ __( 'What to watch out for', 'blubiq' ) }
					</h3>
					<ul>
						{ explain.careful.map( ( item ) => (
							<li key={ item }>{ item }</li>
						) ) }
					</ul>
				</section>
			) }
			<div className="zz-cache-explain__actions">
				<Button variant="primary" onClick={ onClose }>
					{ __( 'Got it', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}








export function InfoButton( {
	explain,
	label,
}: {
	explain: Explain;
	label?: string;
} ) {
	const [ open, setOpen ] = useState( false );
	return (
		<>
			{ label ? (
				<Button
					variant="secondary"
					size="compact"
					icon={ <Icon name="info" size={ 15 } /> }
					onClick={ () => setOpen( true ) }
				>
					{ label }
				</Button>
			) : (
				<button
					type="button"
					className="zz-cache-info"
					aria-label={ sprintf(
						/* translators: %s: Option name. */
						__( 'What “%s” is', 'blubiq' ),
						explain.title
					) }
					onClick={ () => setOpen( true ) }
				>
					<Icon name="info" size={ 15 } />
				</button>
			) }
			{ open && (
				<InfoModal
					explain={ explain }
					onClose={ () => setOpen( false ) }
				/>
			) }
		</>
	);
}

 













export function ChoiceInfo( {
	label,
	value,
	options,
	onChange,
}: {
	label: string;
	value: string;
	options: { value: string; label: string; explain: Explain }[];
	onChange: ( value: string ) => void;
} ) {
	const id = useId();
	const [ ref, box ] = useSlider< HTMLDivElement >( [
		value,
		options.map( ( option ) => option.value ).join(),
	] );
	const move = ( event: React.KeyboardEvent, index: number ) => {
		const delta = (
			{
				ArrowRight: 1,
				ArrowDown: 1,
				ArrowLeft: -1,
				ArrowUp: -1,
			} as Record< string, number >
		 )[ event.key ];
		if ( ! delta ) {
			return;
		}
		event.preventDefault();
		const next = ( index + delta + options.length ) % options.length;
		onChange( options[ next ].value );
		ref.current
			?.querySelectorAll< HTMLElement >( '[role="radio"]' )
			[ next ]?.focus();
	};
	return (
		<div className="zz-field zz-choice">
			<span className="zz-field__label" id={ `${ id }-label` }>
				{ label }
			</span>
			<div
				ref={ ref }
				className="zz-choice__options zz-choice__options--segmented zz-choice-info"
				role="radiogroup"
				aria-labelledby={ `${ id }-label` }
			>
				<SliderMark box={ box } />
				{ options.map( ( option, index ) => {
					const checked = option.value === value;
					const focusable =
						checked ||
						( 0 === index &&
							! options.some( ( one ) => one.value === value ) );
					return (
						<span
							key={ option.value }
							className={ `zz-choice-info__item${
								checked ? ' is-checked' : ''
							}` }
							data-active={ checked ? 'true' : undefined }
						>
							<button
								type="button"
								role="radio"
								aria-checked={ checked }
								tabIndex={ focusable ? 0 : -1 }
								className={ `zz-choice__option${
									checked ? ' is-checked' : ''
								}` }
								onClick={ () =>
									! checked && onChange( option.value )
								}
								onKeyDown={ ( event ) => move( event, index ) }
							>
								{ option.label }
							</button>
							<InfoButton explain={ option.explain } />
						</span>
					);
				} ) }
			</div>
		</div>
	);
}

 













export function Toggle( {
	label,
	info,
	explain,
	checked,
	onChange,
	disabled = false,
}: {
	label: string;
	info?: string;
	explain?: Explain;
	checked: boolean;
	onChange: ( checked: boolean ) => void;
	disabled?: boolean;
} ) {
	const id = useId();
	return (
		<div className={ `zz-ctoggle${ disabled ? ' is-disabled' : '' }` }>
			<Switch
				id={ id }
				checked={ checked }
				onChange={ onChange }
				disabled={ disabled }
			/>
			<label className="zz-ctoggle__label" htmlFor={ id }>
				{ label }
			</label>
			{ explain && <InfoButton explain={ explain } /> }
			{ ! explain && info && (
				<InfoTip
					text={ info }
					label={ sprintf(
						/* translators: %s: Option name. */
						__( 'What “%s” is', 'blubiq' ),
						label
					) }
				/>
			) }
		</div>
	);
}

 
export function FieldLabel( {
	label,
	info,
	explain,
	htmlFor,
}: {
	label: string;
	info?: string;
	explain?: Explain;
	htmlFor?: string;
} ) {
	return (
		<span className="zz-cache-label">
			<label htmlFor={ htmlFor }>{ label }</label>
			{ explain && <InfoButton explain={ explain } /> }
			{ ! explain && info && (
				<InfoTip
					text={ info }
					label={ sprintf(
						/* translators: %s: Field name. */
						__( 'What “%s” is', 'blubiq' ),
						label
					) }
				/>
			) }
		</span>
	);
}

 






const pathOf = ( url: string ): string => {
	try {
		return new URL( url ).pathname || '/';
	} catch {
		return url;
	}
};























export function TagInput( {
	label,
	help,
	info,
	values,
	onChange,
	placeholder,
	off,
	onOff,
	wide = false,
	disabled = false,
	pages,
}: {
	label: string;
	help?: string;
	info?: string;
	values: string[];
	onChange: ( values: string[] ) => void;
	placeholder?: string;
	off?: string[];
	onOff?: ( off: string[] ) => void;
	wide?: boolean;
	disabled?: boolean;
	pages?: 'path' | 'url';
} ) {
	const id = useId();
	const [ text, setText ] = useState( '' );
	const [ open, setOpen ] = useState( false );
	const [ active, setActive ] = useState( -1 );
	const input = useRef< HTMLInputElement >( null );
	const box = useRef< HTMLDivElement >( null );
	const { results, loading } = usePageSearch( !! pages && open, text );
	const close = useCallback( () => setOpen( false ), [] );
	useOutside( open, box, close );

	const add = ( raw: string ) => {
		const items = raw
			.split( /[\n,]+/ )
			.map( ( item ) => item.trim() )
			.filter( ( item ) => item && ! values.includes( item ) );
		if ( items.length ) {
			onChange( [ ...values, ...items ] );
		}
		setText( '' );
	};
	const entry = ( page: SitePage ): string =>
		'path' === pages ? pathOf( page.url ) : page.url;
	const chosen = ( page: SitePage ) =>
		values.includes( entry( page ) ) ||
		values.includes( pathOf( page.url ) ) ||
		values.includes( page.url );
	const pick = ( page: SitePage ) => {
		if ( ! chosen( page ) ) {
			onChange( [ ...values, entry( page ) ] );
		}
		setText( '' );
		setActive( -1 );
		input.current?.focus();
	};
	const remove = ( value: string ) => {
		onChange( values.filter( ( item ) => item !== value ) );
		if ( off && onOff && off.includes( value ) ) {
			onOff( off.filter( ( item ) => item !== value ) );
		}
		input.current?.focus();
	};
	const toggle = ( value: string ) => {
		if ( ! off || ! onOff ) {
			return;
		}
		onOff(
			off.includes( value )
				? off.filter( ( item ) => item !== value )
				: [ ...off, value ]
		);
	};
	
	const shown = ( value: string ) =>
		pages && value.startsWith( window.location.origin )
			? value.slice( window.location.origin.length ) || '/'
			: value;
	const listId = `${ id }-list`;

	return (
		<div
			ref={ box }
			className={ `zz-field zz-tags${ wide ? ' is-wide' : '' }${
				disabled ? ' is-disabled' : ''
			}` }
		>
			{ info ? (
				<FieldLabel label={ label } info={ info } htmlFor={ id } />
			) : (
				<label className="zz-field__label" htmlFor={ id }>
					{ label }
				</label>
			) }
			<div className="zz-tags__wrap">
				{   }
				{ /* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */ }
				<div
					className="zz-tags__box"
					onClick={ ( event ) => {
						if ( event.target === event.currentTarget ) {
							input.current?.focus();
						}
					} }
				>
					{ values.map( ( value ) => {
						const isOff = !! off?.includes( value );
						return (
							<span
								key={ value }
								className={ `zz-tag${ isOff ? ' is-off' : '' }` }
							>
								{ onOff ? (
									<button
										type="button"
										className="zz-tag__text"
										aria-pressed={ ! isOff }
										title={
											isOff
												? __(
														'Off: click to turn it back on',
														'blubiq'
													)
												: __(
														'On: click to turn it off without deleting it',
														'blubiq'
													)
										}
										disabled={ disabled }
										onClick={ () => toggle( value ) }
										onKeyDown={ ( event ) => {
											if (
												event.key === 'Delete' ||
												event.key === 'Backspace'
											) {
												event.preventDefault();
												remove( value );
											}
										} }
									>
										{ value }
									</button>
								) : (
									<span
										className="zz-tag__text"
										title={ value }
									>
										{ shown( value ) }
									</span>
								) }
								<button
									type="button"
									className="zz-tag__remove"
									aria-label={ sprintf(
										/* translators: %s: Item. */
										__( 'Remove %s', 'blubiq' ),
										value
									) }
									disabled={ disabled }
									onClick={ () => remove( value ) }
									onKeyDown={ ( event ) => {
										if (
											event.key === 'Delete' ||
											event.key === 'Backspace'
										) {
											event.preventDefault();
											remove( value );
										}
									} }
								>
									<Icon name="x" size={ 12 } />
								</button>
							</span>
						);
					} ) }
					<input
						ref={ input }
						id={ id }
						className="zz-tags__input"
						role={ pages ? 'combobox' : undefined }
						aria-expanded={ pages ? open : undefined }
						aria-controls={ pages && open ? listId : undefined }
						aria-autocomplete={ pages ? 'list' : undefined }
						value={ text }
						placeholder={ values.length ? '' : placeholder }
						disabled={ disabled }
						onFocus={ () => pages && setOpen( true ) }
						onChange={ ( event ) => {
							setText( event.target.value );
							setActive( -1 );
							if ( pages ) {
								setOpen( true );
							}
						} }
						onKeyDown={ ( event ) => {
							if ( pages && event.key === 'ArrowDown' ) {
								event.preventDefault();
								setOpen( true );
								setActive(
									Math.min( active + 1, results.length - 1 )
								);
							} else if ( pages && event.key === 'ArrowUp' ) {
								event.preventDefault();
								setActive( Math.max( active - 1, -1 ) );
							} else if ( event.key === 'Escape' ) {
								setOpen( false );
							} else if (
								event.key === 'Enter' ||
								event.key === ','
							) {
								event.preventDefault();
								
								if (
									pages &&
									open &&
									event.key === 'Enter' &&
									results[ active ]
								) {
									pick( results[ active ] );
								} else {
									add( text );
								}
							} else if (
								( event.key === 'Backspace' ||
									event.key === 'Delete' ) &&
								'' === text &&
								values.length
							) {
								event.preventDefault();
								remove( values[ values.length - 1 ] );
							}
						} }
						onPaste={ ( event ) => {
							const pasted =
								event.clipboardData.getData( 'text' );
							if ( /[\n,]/.test( pasted ) ) {
								event.preventDefault();
								add( text + pasted );
							}
						} }
						onBlur={ () => text.trim() && add( text ) }
					/>
				</div>
				{ pages && open && ! disabled && (
					<PageList
						id={ listId }
						results={ results }
						loading={ loading }
						active={ active }
						chosen={ chosen }
						onPick={ pick }
						onActive={ setActive }
						hint={ __(
							'Or type a path and press Enter.',
							'blubiq'
						) }
					/>
				) }
			</div>
			{ help && <p className="zz-field__help">{ help }</p> }
		</div>
	);
}












export function PathPicker( {
	label,
	value,
	onChange,
	placeholder,
}: {
	label: string;
	value: string;
	onChange: ( value: string ) => void;
	placeholder?: string;
} ) {
	const id = useId();
	const [ open, setOpen ] = useState( false );
	const [ active, setActive ] = useState( 0 );
	const box = useRef< HTMLDivElement >( null );
	
	const search = value.startsWith( '/' ) ? '' : value;
	const { results, loading } = usePageSearch( open, search );
	const close = useCallback( () => setOpen( false ), [] );
	useOutside( open, box, close );
	useEffect( () => setActive( 0 ), [ results ] );
	const pick = ( page: SitePage ) => {
		onChange( pathOf( page.url ) );
		setOpen( false );
	};
	return (
		<div className="zz-pages zz-pages--single" ref={ box }>
			<input
				id={ id }
				className="zz-pages__input"
				type="text"
				role="combobox"
				aria-label={ label }
				aria-expanded={ open }
				aria-controls={ `${ id }-list` }
				aria-autocomplete="list"
				value={ value }
				placeholder={ placeholder }
				onFocus={ () => setOpen( true ) }
				onChange={ ( event ) => {
					onChange( event.target.value );
					setOpen( true );
				} }
				onKeyDown={ ( event ) => {
					if ( event.key === 'ArrowDown' ) {
						event.preventDefault();
						setOpen( true );
						setActive( Math.min( active + 1, results.length - 1 ) );
					} else if ( event.key === 'ArrowUp' ) {
						event.preventDefault();
						setActive( Math.max( active - 1, 0 ) );
					} else if (
						event.key === 'Enter' &&
						open &&
						results[ active ]
					) {
						event.preventDefault();
						pick( results[ active ] );
					} else if (
						event.key === 'Escape' ||
						event.key === 'Tab'
					) {
						setOpen( false );
					}
				} }
			/>
			{ open && (
				<PageList
					id={ `${ id }-list` }
					results={ results }
					loading={ loading }
					active={ active }
					chosen={ ( page ) => pathOf( page.url ) === value }
					onPick={ pick }
					onActive={ setActive }
					hint={ __(
						'Or type a path, for example /products.',
						'blubiq'
					) }
				/>
			) }
		</div>
	);
}

 
export { MenuButton } from '../../ui/MenuButton';

 









export function Progress( {
	value,
	total,
	label,
}: {
	value: number;
	total: number;
	label: string;
} ) {
	const percent = total > 0 ? Math.min( 100, ( value / total ) * 100 ) : 0;
	return (
		<div className="zz-progress">
			<div className="zz-progress__head">
				<span>{ label }</span>
				<strong>{ Math.round( percent ) }%</strong>
			</div>
			<div
				className="zz-progress__track"
				role="progressbar"
				aria-valuemin={ 0 }
				aria-valuemax={ total }
				aria-valuenow={ value }
				aria-label={ label }
			>
				<span style={ { width: `${ percent }%` } } />
			</div>
		</div>
	);
}







export function InlineResult( {
	result,
}: {
	result: {
		status: 'success' | 'warning' | 'error';
		messages: string[];
	} | null;
} ) {
	if ( ! result ) {
		return null;
	}
	return (
		<div
			className={ `zz-inline-result is-${ result.status }` }
			role="status"
		>
			<Icon
				name={
					result.status === 'success' ? 'check' : 'triangle-alert'
				}
				size={ 15 }
			/>
			<div>
				{ result.messages.map( ( message ) => (
					<p key={ message }>{ message }</p>
				) ) }
			</div>
		</div>
	);
}




export function useNotifyAction() {
	const notify = useNotify();
	const [ busy, setBusy ] = useState( '' );
	
	const [ done, setDone ] = useState( '' );
	useEffect( () => {
		if ( ! done ) {
			return undefined;
		}
		const timer = window.setTimeout( () => setDone( '' ), 2600 );
		return () => window.clearTimeout( timer );
	}, [ done ] );
	const run = useCallback(
		async < T, >(
			key: string,
			action: () => Promise< T >,
			ok: ( value: T ) => string
		): Promise< T | null > => {
			setBusy( key );
			try {
				const value = await action();
				notify( ok( value ) );
				setDone( key );
				return value;
			} catch ( error ) {
				notify(
					( error as { message?: string } )?.message ??
						__( 'It didn’t work: try again.', 'blubiq' ),
					'error'
				);
				return null;
			} finally {
				setBusy( '' );
			}
		},
		[ notify ]
	);
	return { busy, run, done };
}
















export function PurgeButton( {
	label,
	icon = 'trash',
	busy,
	done,
	empty,
	emptyReason,
	variant = 'primary',
	onClick,
}: {
	label: string;
	icon?: string;
	busy: boolean;
	done: boolean;
	empty: boolean;
	emptyReason: string;
	variant?: 'primary' | 'secondary';
	onClick: () => void;
} ) {
	const off = empty && ! busy && ! done;
	const button = (
		<Button
			variant={ variant }
			accessibleWhenDisabled
			disabled={ busy || done || empty }
			className={ `zz-purge-button${ done ? ' is-done' : '' }` }
			onClick={ onClick }
		>
			{ busy && <span className="zz-loader__spin" aria-hidden="true" /> }
			{ done && ! busy && <Icon name="check" size={ 16 } /> }
			{ ! busy && ! done && <Icon name={ icon } size={ 16 } /> }
			<span aria-live="polite">
				{ busy && __( 'Cleaning in progress…', 'blubiq' ) }
				{ done && ! busy && __( 'Cleaning complete', 'blubiq' ) }
				{ ! busy && ! done && label }
			</span>
		</Button>
	);
	return off ? (
		<Tooltip text={ emptyReason } wrap>
			{ button }
		</Tooltip>
	) : (
		button
	);
}
