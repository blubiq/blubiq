












import { useEffect, useRef, useState } from 'react';
import { Button } from './Button';
import { __, sprintf, _x } from '../i18n';
import { CodeEditor } from '../components/code/CodeEditor';
import type { Language } from '../components/code/codemirror';
import type { FormatError } from '../components/code/format';
import { CodeHelp } from './CodeHelp';
import { FileImport } from './FileImport';
import { Icon } from './Icon';
import { InfoTip } from './InfoTip';
import { ResizeHandle } from './ResizeHandle';
import { Tooltip } from './Tooltip';
import { useFullScreen } from './useFullScreen';
import './code-field.css';

 
const FILES: Record< Language, { accept: string; formats: string } > = {
	html: {
		accept: '.html,.htm,.txt,text/html,text/plain',
		formats: '.html, .htm, .txt',
	},
	twig: {
		accept: '.twig,.html,.htm,.txt,text/html,text/plain',
		formats: '.twig, .html, .txt',
	},
	css: { accept: '.css,.txt,text/css,text/plain', formats: '.css, .txt' },
	javascript: {
		accept: '.js,.mjs,.txt,text/javascript,application/javascript,text/plain',
		formats: '.js, .mjs, .txt',
	},
	json: { accept: '.json,application/json', formats: '.json' },
};

 
const NAMES: Record< Language, string > = {
	html: 'HTML',
	twig: 'Twig',
	css: 'CSS',
	javascript: 'JavaScript',
	json: 'JSON',
};









function CodePreview( {
	language,
	value,
}: {
	language: Language;
	value: string;
} ) {
	const lines = value.split( '\n' );
	return (
		<>
			{ language === 'html' && (
				<iframe
					className="zz-import__frame"
					title={ __( 'HTML preview', 'blubiq' ) }
					sandbox=""
					srcDoc={ value }
				/>
			) }
			<p className="zz-import__label">
				{ sprintf(
					/* translators: 1: Number of lines, 2: Language. */
					__( '%1$d lines of %2$s', 'blubiq' ),
					lines.length,
					NAMES[ language ]
				) }
			</p>
			<pre>{ lines.slice( 0, 400 ).join( '\n' ) }</pre>
		</>
	);
}

export function CodeField( {
	label,
	help,
	info,
	language = 'html',
	value,
	disabled = false,
	debounce = 0,
	hideLabel = false,
	onChange,
}: {
	label: string;
	 
	hideLabel?: boolean;
	help?: React.ReactNode;
	 
	info?: string;
	 
	language?: Language;
	value: string;
	 
	disabled?: boolean;
	 
	debounce?: number;
	onChange: ( value: string ) => void;
} ) {
	const [ text, setText ] = useState( value );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const pending = useRef< string | null >( null );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const onChangeRef = useRef( onChange );
	onChangeRef.current = onChange;
	const root = useRef< HTMLDivElement >( null );
	const [ importing, setImporting ] = useState( false );
	const [ helping, setHelping ] = useState( false );
	const { full, setFull } = useFullScreen( root, importing || helping );

	
	useEffect( () => {
		if ( pending.current === null ) {
			setText( value );
		}
	}, [ value ] );

	const flush = useRef( () => {
		clearTimeout( timer.current );
		if ( pending.current !== null ) {
			const next = pending.current;
			pending.current = null;
			onChangeRef.current( next );
		}
	} ).current;
	
	useEffect( () => flush, [ flush ] );

	const change = ( next: string ) => {
		setText( next );
		setError( '' );
		if ( ! debounce ) {
			onChange( next );
			return;
		}
		pending.current = next;
		clearTimeout( timer.current );
		timer.current = setTimeout( flush, debounce );
	};

	const format = async () => {
		setBusy( true );
		setError( '' );
		try {
			const { formatCode } = await import(
				  '../components/code/format'
			);
			change( await formatCode( text, language ) );
		} catch ( reason ) {
			const { message = '', line } = ( reason ?? {} ) as FormatError;
			setError(
				line
					? sprintf(
							/* translators: 1: Line number, 2: Error (in English, from Prettier). */
							__(
								'I can’t format it: there is an error at line %1$d (%2$s).',
								'blubiq'
							),
							line,
							message
						)
					: __(
							'I can’t format it: check that the code is complete.',
							'blubiq'
						)
			);
		}
		setBusy( false );
	};

	 
	const tool = (
		icon: string,
		tip: string,
		onClick: () => void,
		pressed?: boolean
	) => (
		<Tooltip text={ tip }>
			<button
				type="button"
				className="zz-codefield__tool"
				aria-label={ tip }
				aria-pressed={ pressed }
				onClick={ onClick }
			>
				<Icon name={ icon } size={ 16 } />
			</button>
		</Tooltip>
	);

	return (
		<div
			ref={ root }
			className={ `zz-codefield${ full ? ' is-full' : '' }` }
		>
			{ full && (
				<div
					className="zz-codefield__backdrop"
					aria-hidden="true"
					onClick={ () => setFull( false ) }
				/>
			) }
			<div className="zz-codefield__frame">
				<div className="zz-codefield__head">
					<span
						className={
							hideLabel
								? 'screen-reader-text'
								: 'zz-codefield__label'
						}
					>
						{ label }
						{ info && ! hideLabel && (
							<InfoTip
								text={ info }
								label={ sprintf(
									/* translators: %s: Field name. */
									__( 'What it means: %s', 'blubiq' ),
									label
								) }
							/>
						) }
					</span>
					<span className="zz-codefield__tools">
						{ ! disabled && text.trim() !== '' && (
							<Button
								variant="tertiary"
								size="small"
								isBusy={ busy }
								disabled={ busy }
								onClick={ () => void format() }
							>
								<Icon name="sparkles" size={ 14 } />
								{ _x(
									'Format',
									'verb, code formatting',
									'blubiq'
								) }
							</Button>
						) }
						{ ! disabled &&
							tool(
								'file-up',
								sprintf(
									/* translators: %s: Language, e.g. CSS. */
									__( 'Import a %s file', 'blubiq' ),
									NAMES[ language ]
								),
								() => setImporting( true )
							) }
						{ tool(
							'help',
							sprintf(
								/* translators: %s: Language, e.g. CSS. */
								__( '%s guide: how to write', 'blubiq' ),
								NAMES[ language ]
							),
							() => setHelping( true )
						) }
						{ ! disabled &&
							tool(
								full ? 'minimize' : 'maximize',
								full
									? __( 'Scale down', 'blubiq' )
									: __( 'Large screen', 'blubiq' ),
								() => setFull( ! full ),
								full
							) }
					</span>
				</div>
				{ disabled ? (
					<pre className="zz-codefield__readonly">
						{ text || '—' }
					</pre>
				) : (
					<div className="zz-codefield__editor">
						<CodeEditor
							value={ text }
							language={ language }
							label={ label }
							onChange={ change }
						/>
						{ ! full && (
							<ResizeHandle
								target={ () =>
									root.current?.querySelector< HTMLElement >(
										'.cm-editor'
									) ?? null
								}
								content={ ( el ) =>
									el.querySelector( '.cm-scroller' )
										?.scrollHeight ?? el.scrollHeight
								}
								min={ 80 }
							/>
						) }
					</div>
				) }
				{ help && <p className="zz-codefield__help">{ help }</p> }
				{ error && (
					<p className="zz-codefield__error" role="alert">
						{ error }
					</p>
				) }
			</div>
			{ importing && (
				<FileImport
					title={ sprintf(
						/* translators: %s: Language, e.g. CSS. */
						__( 'Import a %s file', 'blubiq' ),
						NAMES[ language ]
					) }
					accept={ FILES[ language ].accept }
					formats={ FILES[ language ].formats }
					appendLabel={ __( 'Add at the end', 'blubiq' ) }
					maxBytes={ 1024 * 1024 }
					read={ async ( file ) => {
						const code = ( await file.text() ).replace(
							/\r\n/g,
							'\n'
						);
						if ( ! code.trim() ) {
							throw new Error(
								__( 'The file is empty.', 'blubiq' )
							);
						}
						return code;
					} }
					preview={ ( code ) => (
						<CodePreview language={ language } value={ code } />
					) }
					onClose={ () => setImporting( false ) }
					onImport={ ( code, mode ) => {
						setImporting( false );
						change(
							mode === 'append' && text.trim()
								? `${ text.replace( /\s+$/, '' ) }\n\n${ code }`
								: code
						);
					} }
				/>
			) }
			{ helping && (
				<CodeHelp
					language={ language }
					onClose={ () => setHelping( false ) }
				/>
			) }
		</div>
	);
}
