






import { __, _n, sprintf, _x } from '../i18n';
import type { Operation } from '../api/types';
import { getEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { zzPromptFields } from '../ui/confirm';
import {
	type ConvertField,
	convertKind,
	replaceEverywhere,
	variableTypeFor,
} from './convert';
import { freeKey, varRef, variableError } from './variables';
import { editorConfig } from '../config';
import './convert.css';

export interface ConvertToVariableProps {
	 
	fieldKey: string;
	 
	type: string;
	 
	label: string;
	 
	value: unknown;
	 
	nodeId: string | null;
	 
	fieldsFor: ( type: string ) => Record< string, ConvertField >;
	 
	onConvert: ( ref: string ) => void;
	 
	run: ( operations: Operation[], label: string ) => void;
}






export function ConvertToVariable( props: ConvertToVariableProps ) {
	const { type, value, label } = props;
	const kind = convertKind( type, value );
	if ( ! kind || ! editorConfig()?.canTheme ) {
		return null;
	}
	return (
		<Tooltip
			text={ sprintf(
				/* translators: %s: Field value, e.g. 24px. */
				__( 'Convert %s to a design system variable', 'blubiq' ),
				String( value )
			) }
		>
			<button
				type="button"
				className="zz-var-convert"
				aria-label={ sprintf(
					/* translators: %s: Field name, e.g. Padding. */
					__( 'Convert to variable: %s', 'blubiq' ),
					label
				) }
				onClick={ () => void convert( props ) }
			>
				<Icon name="variable" size={ 14 } />
			</button>
		</Tooltip>
	);
}






async function convert( props: ConvertToVariableProps ): Promise< void > {
	const { fieldKey, type, label, value, nodeId, fieldsFor } = props;
	const kind = convertKind( type, value );
	const state = getEditorStore().getState();
	const tokens = state.library.tokens?.tokens;
	if ( ! kind || ! tokens || typeof value !== 'string' ) {
		return;
	}
	
	const skip = ( set: Operation[] ): Operation[] =>
		set
			.map( ( operation ) => {
				if (
					operation.op !== 'update' ||
					operation.nodeId !== nodeId ||
					! operation.set
				) {
					return operation;
				}
				const kept = Object.fromEntries(
					Object.entries( operation.set ).filter(
						( [ path ] ) =>
							path !== `style.${ fieldKey }` &&
							! path.startsWith( `style.${ fieldKey }.` )
					)
				);
				return { ...operation, set: kept };
			} )
			.filter(
				( operation ) =>
					operation.op !== 'update' ||
					Object.keys( operation.set ?? {} ).length > 0
			);
	const others =
		nodeId && state.document
			? skip(
					replaceEverywhere(
						state.document.root,
						value,
						varRef( 'x' ),
						kind,
						fieldsFor
					).operations
				)
			: [];
	const count = others.reduce(
		( sum, operation ) =>
			sum +
			( operation.op === 'update'
				? Object.keys( operation.set ?? {} ).length
				: 0 ),
		0
	);
	const answer = await zzPromptFields(
		{
			title: __( 'Convert to variable', 'blubiq' ),
			text: sprintf(
				/* translators: %s: Value, e.g. 24px. */
				__(
					'%s becomes a design system variable, saved right away: changing it changes all the fields that use it.',
					'blubiq'
				),
				value
			),
			confirmLabel: __( 'Create the variable', 'blubiq' ),
			tone: 'info',
			...( count
				? {
						check: {
							label: sprintf(
								/* translators: 1: Number of values, 2: Value, e.g. 24px. */
								_n(
									'Use everywhere: also %1$d other field of the page with %2$s',
									'Use everywhere: also the other %1$d fields of the page with %2$s',
									count,
									'blubiq'
								),
								count,
								value
							),
							checked: false,
						},
					}
				: {} ),
		},
		[
			{ label: __( 'Variable name', 'blubiq' ), value: label },
			{
				label: __( 'Group (optional)', 'blubiq' ),
				value: '',
				placeholder:
					kind === 'color'
						? __( 'Colors', 'blubiq' )
						: _x(
								'Spacing',
								'convert to variable, plural',
								'blubiq'
							),
			},
		]
	);
	const name = answer?.values[ 0 ];
	if ( ! answer || ! name ) {
		return;
	}
	const group = answer.values[ 1 ] ?? '';
	const variable = {
		type: variableTypeFor( kind, fieldKey ),
		value,
		label: name,
		...( group ? { group } : {} ),
	};
	if ( variableError( variable ) ) {
		getEditorStore()
			.getState()
			.showNotice(
				__( 'This value cannot become a variable.', 'blubiq' ),
				4000
			);
		return;
	}
	const variables = tokens.variables ?? {};
	const key = freeKey( name, variables );
	const saved = await getEditorStore()
		.getState()
		.saveTokens( {
			...tokens,
			variables: { ...variables, [ key ]: variable },
		} );
	if ( ! saved ) {
		return;
	}
	const ref = varRef( key );
	props.onConvert( ref );
	if ( answer.checked && others.length ) {
		const doc = getEditorStore().getState().document;
		const operations = doc
			? skip(
					replaceEverywhere( doc.root, value, ref, kind, fieldsFor )
						.operations
				)
			: [];
		if ( operations.length ) {
			props.run(
				operations,
				sprintf(
					/* translators: %s: Variable name. */
					__( 'Use the variable %s everywhere', 'blubiq' ),
					name
				)
			);
		}
	}
}
