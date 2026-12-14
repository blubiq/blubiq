











import { useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf } from '../../i18n';
import {
	categoryLabel,
	fallbackFor,
	type FontCategory,
} from '../../design/fonts';
import { FONT_CATEGORIES } from '../../../../library/lib/googleFonts';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { DataTable, type DataColumn } from '../../ui/DataTable';
import { Tooltip } from '../../ui/Tooltip';
import {
	type CustomFamily,
	type CustomFontFile,
	type Detected,
	errorText,
	type FamilyChanges,
	type FontsState,
	fontsApi,
} from './api';
import { FontPreview } from './FontPreview';
import { ConfirmModal, CustomBadge, FormatBadge, Notice, Pill } from './parts';
import {
	faceWeights,
	type FileWeight,
	fileChanged,
	fileChanges,
	formatsOf,
	sortFiles,
	WEIGHTS,
	weightName,
	weightsSummary,
} from './weights';

 
export type Notify = ( text: string, status?: 'success' | 'error' ) => void;

 
export interface Draft {
	 
	save: () => Promise< boolean >;
	reset: () => void;
}








export const familyStack = ( family: string, category: FontCategory ): string =>
	`"${ family.replace( /["\\]/g, '' ) }", ${ fallbackFor( category ) }`;






const detection = (
	detected: Detected
): { text: string; tone: 'ok' | 'info' | 'warn' | 'muted' } =>
	( {
		file: {
			text: __( 'read from the font', 'blubiq' ),
			tone: 'ok' as const,
		},
		name: {
			text: __( 'from the file name', 'blubiq' ),
			tone: 'info' as const,
		},
		none: {
			text: __( 'not detected: check', 'blubiq' ),
			tone: 'warn' as const,
		},
		manual: {
			text: __( 'chosen by hand', 'blubiq' ),
			tone: 'muted' as const,
		},
	} )[ detected ];

const weightOptions = ( weights: number[] ) =>
	weights.map( ( weight ) => ( {
		value: String( weight ),
		label: weightName( weight ),
	} ) );

const styleOptions = () => [
	{ value: 'normal', label: __( 'Normal', 'blubiq' ) },
	{ value: 'italic', label: __( 'Italic', 'blubiq' ) },
];














export function FamilyCard( {
	family,
	open,
	onToggle,
	onState,
	onDraft,
	notify,
	index,
	reading,
	brotli,
	blockedHost,
}: {
	family: CustomFamily;
	open: boolean;
	onToggle: () => void;
	onState: ( state: FontsState ) => void;
	onDraft: ( id: string, draft: Draft | null ) => void;
	notify: Notify;
	index: number;
	reading: boolean;
	brotli: boolean;
	blockedHost: string;
} ) {
	
	const [ name, setName ] = useState< string | null >( null );
	const [ category, setCategory ] = useState< FontCategory | null >( null );
	const [ edits, setEdits ] = useState< Record< number, FileWeight > >( {} );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState( '' );
	const [ confirm, setConfirm ] = useState( false );
	
	const [ removing, setRemoving ] = useState< CustomFontFile | null >( null );

	const panelId = `zz-font-panel-${ family.id }`;
	
	const stack = familyStack( family.css || family.family, family.category );
	const files = sortFiles( family.files );
	const weights = faceWeights( family.files );
	const formats = formatsOf( family.files );
	const unsure = family.files.filter(
		( file ) => file.detected === 'none'
	).length;
	const variable = family.files.some( ( file ) => file.weightMax !== null );
	const onlyEot =
		family.files.length > 0 &&
		family.files.every( ( file ) => file.format === 'eot' );
	
	const guessed = reading
		? 0
		: family.files.filter(
				( file ) =>
					file.format === 'woff2' &&
					( file.detected === 'name' || file.detected === 'none' )
			).length;

	const typedName = ( name ?? family.family ).trim();
	const nameChanged = name !== null && typedName !== family.family;
	const categoryChanged = category !== null && category !== family.category;
	const changes = fileChanges( family.files, edits );
	const dirty = nameChanged || categoryChanged || changes.length > 0;

	const draftOf = ( file: CustomFontFile ): FileWeight =>
		edits[ file.id ] ?? {
			id: file.id,
			weight: file.weight,
			weightMax: file.weightMax,
			style: file.style,
		};
	const editFile = ( file: CustomFontFile, change: Partial< FileWeight > ) =>
		setEdits( ( all ) => ( {
			...all,
			[ file.id ]: {
				...( all[ file.id ] ?? draftOf( file ) ),
				...change,
			},
		} ) );

	const fileCell =
		(
			part:
				'file' | 'format' | 'weight' | 'style' | 'detected' | 'actions'
		) =>
		( file: CustomFontFile ) => (
			<FileCell
				part={ part }
				file={ file }
				draft={ draftOf( file ) }
				disabled={ saving }
				onChange={ ( change ) => editFile( file, change ) }
				onRemove={ () => setRemoving( file ) }
			/>
		);
	const fileColumns: DataColumn< CustomFontFile >[] = [
		{
			key: 'file',
			label: __( 'Files', 'blubiq' ),
			value: ( file ) => file.name,
			render: fileCell( 'file' ),
		},
		{
			key: 'format',
			label: __( 'Format', 'blubiq' ),
			value: ( file ) => file.format,
			render: fileCell( 'format' ),
		},
		{
			key: 'weight',
			label: __( 'Size', 'blubiq' ),
			value: ( file ) => file.weight,
			render: fileCell( 'weight' ),
		},
		{
			key: 'style',
			label: __( 'Style', 'blubiq' ),
			value: ( file ) => file.style,
			render: fileCell( 'style' ),
		},
		{
			key: 'detected',
			label: __( 'Detected', 'blubiq' ),
			value: ( file ) => detection( file.detected ).text,
			sortable: false,
			render: fileCell( 'detected' ),
		},
		{
			key: 'actions',
			label: __( 'Actions', 'blubiq' ),
			hideLabel: true,
			actions: true,
			className: 'zz-fonts-files__actions',
			render: fileCell( 'actions' ),
		},
	];

	const reset = () => {
		setName( null );
		setCategory( null );
		setEdits( {} );
		setError( '' );
	};

	const save = (): Promise< boolean > => {
		if ( nameChanged && ! typedName ) {
			const message = __( 'Enter the family name.', 'blubiq' );
			setError( message );
			notify( message, 'error' );
			return Promise.resolve( false );
		}
		const payload: FamilyChanges = {};
		if ( nameChanged ) {
			payload.family = typedName;
		}
		if ( categoryChanged && category ) {
			payload.category = category;
		}
		if ( changes.length ) {
			payload.files = changes;
		}
		setSaving( true );
		setError( '' );
		return fontsApi
			.update( family.id, payload )
			.then( ( state ) => {
				onState( state );
				reset();
				notify( __( 'Family saved', 'blubiq' ) );
				return true;
			} )
			.catch( ( e ) => {
				const message = errorText( e );
				setError( message );
				notify( message, 'error' );
				return false;
			} )
			.finally( () => setSaving( false ) );
	};

	
	const latest = useRef< Draft >( { save, reset } );
	latest.current = { save, reset };
	useEffect( () => {
		onDraft(
			family.id,
			dirty
				? {
						save: () => latest.current.save(),
						reset: () => latest.current.reset(),
					}
				: null
		);
	}, [ dirty, family.id, onDraft ] );
	
	useEffect( () => () => onDraft( family.id, null ), [ family.id, onDraft ] );

	const remove = () =>
		fontsApi
			.remove( family.id )
			.then( ( state ) => {
				setConfirm( false );
				onState( state );
				notify( __( 'Family deleted', 'blubiq' ) );
			} )
			.catch( ( e ) => notify( errorText( e ), 'error' ) );

	
	const removeFile = ( file: CustomFontFile ) =>
		fontsApi
			.removeFile( family.id, file.id )
			.then( ( state ) => {
				setRemoving( null );
				setEdits( ( all ) => {
					const next = { ...all };
					delete next[ file.id ];
					return next;
				} );
				onState( state );
				notify(
					state.kept
						? __( 'File deleted', 'blubiq' )
						: __(
								'Family deleted along with its last file',
								'blubiq'
							)
				);
			} )
			.catch( ( e ) => notify( errorText( e ), 'error' ) );
	const lastFile = family.files.length === 1;
	
	const lastOfFace =
		removing !== null &&
		! family.files.some(
			( file ) =>
				file.id !== removing.id &&
				file.weight === removing.weight &&
				file.style === removing.style &&
				file.weightMax === removing.weightMax
		);

	return (
		<article
			id={ `zz-font-${ family.id }` }
			className={ `zz-fonts-family zz-rise${ open ? ' is-open' : '' }` }
			style={ { '--zz-i': Math.min( index, 8 ) } as React.CSSProperties }
		>
			<button
				type="button"
				className="zz-fonts-family__toggle"
				aria-expanded={ open }
				aria-controls={ panelId }
				onClick={ onToggle }
			>
				<span className="zz-fonts-family__title">
					<span
						className="zz-fonts-family__name"
						style={ { fontFamily: stack } }
					>
						{ family.family }
					</span>
					<CustomBadge />
				</span>
				<span className="zz-fonts-family__meta">
					<span>{ categoryLabel( family.category ) }</span>
					<span>
						{ sprintf(
							/* translators: %d: Number of files. */
							_n(
								'%d file',
								'%d files',
								family.files.length,
								'blubiq'
							),
							family.files.length
						) }
					</span>
					{ weights.length > 0 && (
						<span>
							{ sprintf(
								/* translators: %s: Weights (e.g. 400, 700 or 100–900). */
								_n(
									'weight %s',
									'weights %s',
									weights.length,
									'blubiq'
								),
								weightsSummary( weights )
							) }
						</span>
					) }
					<span className="zz-fonts-family__formats">
						{ formats.map( ( format ) => (
							<FormatBadge key={ format } format={ format } />
						) ) }
					</span>
					{ variable && (
						<Pill tone="info">{ __( 'Variable', 'blubiq' ) }</Pill>
					) }
					{ reading && (
						<Pill tone="info">
							<Icon
								name="refresh"
								size={ 13 }
								className="zz-spin"
							/>
							{ __( 'Reading the WOFF2 files…', 'blubiq' ) }
						</Pill>
					) }
					{ unsure > 0 && (
						<Pill tone="warn">
							<Icon name="triangle-alert" size={ 13 } />
							{ __( 'Weights to check', 'blubiq' ) }
						</Pill>
					) }
					{ guessed > 0 && unsure === 0 && (
						<Pill tone="info">
							{ __( 'Weights from the file name', 'blubiq' ) }
						</Pill>
					) }
					{ dirty && (
						<Pill>{ __( 'Changes to save', 'blubiq' ) }</Pill>
					) }
				</span>
				<Icon
					name="chevron-down"
					className="zz-chevron zz-fonts-family__chevron"
				/>
			</button>

			<Collapse open={ open } id={ panelId }>
				<div className="zz-fonts-family__body zz-stagger">
					<FontPreview
						family={ stack }
						faces={ family.files }
						note={
							onlyEot
								? __(
										'This family only has EOT files, which today’s browsers don’t read: the preview and the site use the fallback font. Also upload the WOFF2 (or TTF) of the same font.',
										'blubiq'
									)
								: undefined
						}
					/>

					{ guessed > 0 && (
						<Notice
							tone="warn"
							title={ __(
								'WOFF2 weights taken from the file name',
								'blubiq'
							) }
						>
							<p>
								{ guessText( brotli, blockedHost ) }{ ' ' }
								{ __(
									'Check weight and style in the table below and fix them if they’re wrong: the font works either way.',
									'blubiq'
								) }
							</p>
						</Notice>
					) }

					<div className="zz-fonts-family__fields">
						<div className="zz-fonts-field">
							<label
								className="zz-field__label"
								htmlFor={ `${ panelId }-name` }
							>
								{ __( 'Family name', 'blubiq' ) }
							</label>
							<input
								id={ `${ panelId }-name` }
								type="text"
								value={ name ?? family.family }
								maxLength={ 100 }
								autoComplete="off"
								aria-describedby={ `${ panelId }-name-help` }
								onChange={ ( event ) =>
									setName( event.target.value )
								}
							/>
							<p
								id={ `${ panelId }-name-help` }
								className="zz-field__help"
							>
								{ nameChanged
									? __(
											'After saving, the font is called this in the editor and in the site configuration. Texts that already use it stay the same.',
											'blubiq'
										)
									: __(
											'It’s the name you use to choose the font in the editor. You can change it whenever you want: texts that use the font don’t change.',
											'blubiq'
										) }
							</p>
						</div>
						<Select
							label={ __( 'Category', 'blubiq' ) }
							value={ category ?? family.category }
							options={ FONT_CATEGORIES.map( ( each ) => ( {
								value: each,
								label: categoryLabel( each ),
							} ) ) }
							onChange={ ( value ) =>
								setCategory( value as FontCategory )
							}
							help={ __(
								'It chooses the fallback font, shown while the font loads.',
								'blubiq'
							) }
						/>
					</div>

					<div className="zz-fonts-files">
						<h4 className="zz-fonts__subtitle">
							{ __( 'Family files', 'blubiq' ) }
						</h4>
						<p className="zz-fonts__muted">
							{ __(
								'Each file is a weight in a style. If the detected weight or style isn’t right, fix it here and save: it’s the one the font is used with on pages. Use the trash to delete a file you don’t need.',
								'blubiq'
							) }
						</p>
						<DataTable
							compact
							label={ __( 'Family files', 'blubiq' ) }
							id="fonts-files"
							wrapClass="zz-fonts-files__wrap"
							className="zz-fonts-files__table"
							columns={ fileColumns }
							rows={ files }
							rowKey={ ( file ) => file.id }
							
							sortBy="family"
							rowClass={ ( file ) =>
								file.detected === 'none' &&
								! fileChanged( file, draftOf( file ) )
									? 'is-unsure'
									: ''
							}
						/>
						{ changes.length > 0 && (
							<p className="zz-fonts__muted">
								{ __(
									'The preview shows the saved weights: save to see it with the fixes.',
									'blubiq'
								) }
							</p>
						) }
					</div>

					{ error && (
						<p className="zz-fonts__error" role="alert">
							{ error }
						</p>
					) }
					{   }
					<div className="zz-fonts-family__actions">
						<Button
							variant="secondary"
							isDestructive
							className="zz-fonts-family__delete"
							disabled={ saving }
							onClick={ () => setConfirm( true ) }
						>
							<Icon name="trash" size={ 16 } />
							{ __( 'Delete the family', 'blubiq' ) }
						</Button>
					</div>
				</div>
			</Collapse>

			{ confirm && (
				<ConfirmModal
					title={ sprintf(
						/* translators: %s: Family name. */
						__( 'Delete “%s”?', 'blubiq' ),
						family.family
					) }
					confirmLabel={ __( 'Delete the family', 'blubiq' ) }
					onConfirm={ remove }
					onClose={ () => setConfirm( false ) }
				>
					<p>
						{ sprintf(
							/* translators: %d: Number of files. */
							_n(
								'Delete the family and remove %d file from the WordPress media library.',
								'Delete the family and remove %d files from the WordPress media library.',
								family.files.length,
								'blubiq'
							),
							family.files.length
						) }
					</p>
					<p>
						{ __(
							'Texts that use this font switch to the fallback font. This can’t be undone.',
							'blubiq'
						) }
					</p>
				</ConfirmModal>
			) }

			{ removing && (
				<ConfirmModal
					title={ sprintf(
						/* translators: %s: File name. */
						__( 'Delete “%s”?', 'blubiq' ),
						removing.name
					) }
					confirmLabel={
						lastFile
							? __( 'Delete the file and the family', 'blubiq' )
							: __( 'Delete the file', 'blubiq' )
					}
					onConfirm={ () => removeFile( removing ) }
					onClose={ () => setRemoving( null ) }
				>
					<p>
						{ lastFile
							? sprintf(
									/* translators: %s: Family name. */
									__(
										'This is the last file of “%s”: the family is deleted too and texts that use it switch to the fallback font.',
										'blubiq'
									),
									family.family
								)
							: sprintf(
									/* translators: %s: Family name. */
									__(
										'The file leaves the family “%s” and is deleted from the WordPress media library.',
										'blubiq'
									),
									family.family
								) }
					</p>
					{ ! lastFile && lastOfFace && (
						<p>
							{ sprintf(
								/* translators: %s: Weight with name (e.g. 700 Bold). */
								__(
									'It’s the only file with weight %s in this style: texts with this weight will use the nearest weight.',
									'blubiq'
								),
								weightName( removing.weight )
							) }
						</p>
					) }
					<p>{ __( 'This can’t be undone.', 'blubiq' ) }</p>
				</ConfirmModal>
			) }
		</article>
	);
}







function guessText( brotli: boolean, blockedHost: string ): string {
	if ( brotli ) {
		return __(
			'These WOFF2 files don’t state weight and style, or can’t be read: blubiq took them from the file name.',
			'blubiq'
		);
	}
	if ( blockedHost ) {
		return sprintf(
			/* translators: %s: Domain the files come from (e.g. cdn.example.com). */
			__(
				'The server can’t open WOFF2 files (the PHP brotli extension is missing) and the browser couldn’t download them from %s, which serves them from another domain: weight and style come from the file name.',
				'blubiq'
			),
			blockedHost
		);
	}
	return __(
		'The server can’t open WOFF2 files (the PHP brotli extension is missing) and the browser couldn’t read them: weight and style come from the file name.',
		'blubiq'
	);
}













function FileCell( {
	part,
	file,
	draft,
	disabled,
	onChange,
	onRemove,
}: {
	part: 'file' | 'format' | 'weight' | 'style' | 'detected' | 'actions';
	file: CustomFontFile;
	draft: FileWeight;
	disabled: boolean;
	onChange: ( change: Partial< FileWeight > ) => void;
	onRemove: () => void;
} ) {
	const edited = fileChanged( file, draft );
	const found = detection( file.detected );
	switch ( part ) {
		case 'file':
			return (
				<>
					<div className="zz-fonts-file">
						<span className="zz-fonts-file__name">
							{ file.name }
						</span>
						{ file.path && (
							<span className="zz-fonts-file__path">
								{ sprintf(
									/* translators: %s: File path inside the zip. */
									__( 'In the zip: %s', 'blubiq' ),
									file.path
								) }
							</span>
						) }
					</div>
				</>
			);
		case 'format':
			return (
				<>
					<FormatBadge format={ file.format } />
				</>
			);
		case 'weight':
			return (
				<>
					<WeightFields
						file={ file }
						draft={ draft }
						onChange={ onChange }
					/>
				</>
			);
		case 'style':
			return (
				<>
					<Select
						label={ sprintf(
							/* translators: %s: File name. */
							__( 'Style of %s', 'blubiq' ),
							file.name
						) }
						hideLabelFromVision
						value={ draft.style }
						options={ styleOptions() }
						onChange={ ( value ) =>
							onChange( {
								style: value === 'italic' ? 'italic' : 'normal',
							} )
						}
					/>
				</>
			);
		case 'detected':
			return (
				<>
					{ edited ? (
						<Pill tone="info">
							{ __( 'changed, to save', 'blubiq' ) }
						</Pill>
					) : (
						<Pill tone={ found.tone }>
							{ found.tone === 'warn' && (
								<Icon name="triangle-alert" size={ 13 } />
							) }
							{ found.text }
						</Pill>
					) }
				</>
			);
		default:
			return (
				<>
					<Tooltip text={ __( 'Delete the file', 'blubiq' ) }>
						<button
							type="button"
							className="zz-fonts-icon-button is-danger"
							disabled={ disabled }
							aria-label={ sprintf(
								/* translators: %s: File name. */
								__( 'Delete the file %s', 'blubiq' ),
								file.name
							) }
							onClick={ onRemove }
						>
							<Icon name="trash" size={ 16 } />
						</button>
					</Tooltip>
				</>
			);
	}
}









function WeightFields( {
	file,
	draft,
	onChange,
}: {
	file: CustomFontFile;
	draft: FileWeight;
	onChange: ( change: Partial< FileWeight > ) => void;
} ) {
	if ( file.weightMax === null ) {
		return (
			<Select
				label={ sprintf(
					/* translators: %s: File name. */
					__( 'Weight of %s', 'blubiq' ),
					file.name
				) }
				hideLabelFromVision

				value={ String( draft.weight ) }
				options={ weightOptions( WEIGHTS ) }
				onChange={ ( value ) =>
					onChange( { weight: Number( value ) } )
				}
			/>
		);
	}
	
	const max = draft.weightMax ?? file.weightMax;
	const tops = [ ...new Set( [ ...WEIGHTS, max ] ) ].sort(
		( a, b ) => a - b
	);
	return (
		<div className="zz-fonts-file__range">
			<Select
				label={ sprintf(
					/* translators: %s: File name. */
					__( 'Lighter weight of %s', 'blubiq' ),
					file.name
				) }
				hideLabelFromVision

				value={ String( draft.weight ) }
				options={ weightOptions(
					WEIGHTS.filter( ( weight ) => weight < max )
				) }
				onChange={ ( value ) =>
					onChange( { weight: Number( value ) } )
				}
			/>
			<span aria-hidden="true">–</span>
			<Select
				label={ sprintf(
					/* translators: %s: File name. */
					__( 'Heavier weight of %s', 'blubiq' ),
					file.name
				) }
				hideLabelFromVision

				value={ String( max ) }
				options={ weightOptions(
					tops.filter( ( weight ) => weight > draft.weight )
				) }
				onChange={ ( value ) =>
					onChange( { weightMax: Number( value ) } )
				}
			/>
		</div>
	);
}
