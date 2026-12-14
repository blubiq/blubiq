












import { __, sprintf } from '../i18n';
import { Icon } from './Icon';
import { CopyTip, useCopied } from './CopyButton';
import './copy-block.css';


export { copyText } from './CopyButton';










export function CopyField( {
	label,
	text,
	what,
	mono = true,
}: {
	label?: string;
	text: string;
	what?: string;
	mono?: boolean;
} ) {
	const { copied, failed, copy } = useCopied();
	const tip = sprintf(
		/* translators: %s: What is copied (e.g. the address). */
		__( 'Copy %s', 'blubiq' ),
		what ?? label?.toLowerCase() ?? __( 'the value', 'blubiq' )
	);
	return (
		<div className="zz-copy-field-wrap">
			{ label && <span className="zz-field__label">{ label }</span> }
			<div className={ `zz-copy-field${ mono ? ' is-mono' : '' }` }>
				<input
					type="text"
					className="zz-copy-field__input"
					readOnly
					value={ text }
					aria-label={ label || what }
					onFocus={ ( event ) => event.target.select() }
				/>
				<CopyTip label={ tip } copied={ copied } failed={ failed }>
					<button
						type="button"
						className={ `zz-copy-field__button${
							copied ? ' is-copied zz-copied' : ''
						}` }
						aria-label={ copied ? __( 'Copied', 'blubiq' ) : tip }
						onClick={ () => void copy( text ) }
					>
						<Icon name={ copied ? 'check' : 'copy' } size={ 16 } />
					</button>
				</CopyTip>
			</div>
		</div>
	);
}











export function CopyBlock( {
	label,
	text,
	onChange,
	rows = 8,
}: {
	label: string;
	text: string;
	 
	onChange?: ( text: string ) => void;
	rows?: number;
} ) {
	const { copied, failed, copy } = useCopied();
	const id = `zz-copy-${ label.replace( /\W+/g, '-' ).toLowerCase() }`;
	if ( ! onChange && ! text.includes( '\n' ) ) {
		return (
			<div className="zz-copy-block">
				<CopyField label={ label } text={ text } />
			</div>
		);
	}
	return (
		<div className="zz-copy-block">
			<div className="zz-copy-block__head">
				{ onChange ? (
					<label htmlFor={ id }>
						<strong>{ label }</strong>
					</label>
				) : (
					<strong>{ label }</strong>
				) }
				<CopyTip
					label={ sprintf(
						/* translators: %s: Text name. */
						__( 'Copy “%s”', 'blubiq' ),
						label
					) }
					copied={ copied }
					failed={ failed }
				>
					<button
						type="button"
						className={ `zz-copy-block__copy${
							copied ? ' is-copied zz-copied' : ''
						}` }
						onClick={ () => void copy( text ) }
					>
						<Icon name={ copied ? 'check' : 'copy' } size={ 14 } />
						{ __( 'Copy', 'blubiq' ) }
					</button>
				</CopyTip>
			</div>
			{ onChange ? (
				<textarea
					id={ id }
					className="zz-copy-block__text is-editable"
					value={ text }
					rows={ rows }
					spellCheck={ false }
					onChange={ ( event ) => onChange( event.target.value ) }
				/>
			) : (
				<pre className="zz-copy-block__text">{ text }</pre>
			) }
		</div>
	);
}
