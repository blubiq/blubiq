






import { useId, useState } from 'react';
import { __, sprintf } from '../i18n';
import { Collapse } from '../ui/Collapse';
import { Select } from '../ui/Select';
import { ToggleControl } from './parts';
import type { ButtonOffset } from './types';
import { validLength } from './validate';

 
export const LENGTH_UNITS = [ 'px', 'rem', 'em', '%', 'vw', 'vh' ] as const;

type Unit = ( typeof LENGTH_UNITS )[ number ];






export function splitLength(
	value: string
): { number: string; unit: Unit | null } | null {
	const match = /^(\d+(?:\.\d+)?)(px|rem|em|%|vw|vh)?$/.exec(
		value.trim().toLowerCase()
	);
	return match
		? { number: match[ 1 ], unit: ( match[ 2 ] as Unit ) ?? null }
		: null;
}










export function LengthField( {
	label,
	value,
	placeholder,
	onChange,
}: {
	label: string;
	value: string;
	placeholder: string;
	onChange: ( value: string ) => void;
} ) {
	const id = useId();
	const parsed = splitLength( value );
	const [ ownUnit, setOwnUnit ] = useState< Unit >(
		parsed?.unit ?? splitLength( placeholder )?.unit ?? 'px'
	);
	const unit = parsed?.unit ?? ownUnit;
	const valid = validLength( value );
	const number = parsed ? parsed.number : value;
	return (
		<div
			className={ `zz-field zz-pv-field zz-pv-length${ valid ? '' : ' has-error' }` }
		>
			<label className="zz-field__label" htmlFor={ `${ id }-n` }>
				{ label }
			</label>
			<div className="zz-pv-length__row">
				<input
					id={ `${ id }-n` }
					type="number"
					min={ 0 }
					step="any"
					inputMode="decimal"
					className="zz-pv-length__input"
					value={ number }
					placeholder={
						splitLength( placeholder )?.number ?? placeholder
					}
					aria-invalid={ valid ? undefined : true }
					onChange={ ( event ) => {
						const next = event.target.value.trim();
						onChange( '' === next ? '' : `${ next }${ unit }` );
					} }
				/>
				<Select
					compact
					aria-label={ sprintf(
						/* translators: %s: Distance name. */
						__( 'Unit of “%s”', 'blubiq' ),
						label
					) }
					value={ unit }
					options={ LENGTH_UNITS.map( ( item ) => ( {
						value: item,
						label: item,
					} ) ) }
					onChange={ ( next ) => {
						setOwnUnit( next as Unit );
						if ( parsed ) {
							onChange( `${ parsed.number }${ next }` );
						}
					} }
					search="off"
				/>
			</div>
			{ ! valid && (
				<p className="zz-field__help zz-pv-length__error">
					{ __(
						'Enter a number without the minus: you choose the unit next to it.',
						'blubiq'
					) }
				</p>
			) }
		</div>
	);
}

export const OFFSET_EMPTY: ButtonOffset = {
	custom: false,
	x: '',
	y: '',
	mobileX: '',
	mobileY: '',
};












export function OffsetField( {
	label,
	value,
	onChange,
	sideLabel,
	edgeLabel,
	base,
}: {
	label: string;
	value: ButtonOffset | undefined;
	onChange: ( next: ButtonOffset ) => void;
	sideLabel: string;
	edgeLabel: string | null;
	base: string;
} ) {
	const offset = { ...OFFSET_EMPTY, ...value };
	const set =
		( key: keyof Omit< ButtonOffset, 'custom' > ) => ( next: string ) =>
			onChange( { ...offset, [ key ]: next.trim() } );
	const field = (
		key: keyof Omit< ButtonOffset, 'custom' >,
		text: string,
		placeholder: string
	) => {
		return (
			<LengthField
				label={ text }
				value={ offset[ key ] }
				placeholder={ placeholder }
				onChange={ set( key ) }
			/>
		);
	};

	const distance = ( where: string ) =>
		/* translators: %s: Where it is measured from, for example "from the left" or "from the bottom". */
		sprintf( __( 'Distance %s', 'blubiq' ), where );

	return (
		<div className="zz-pv-offset">
			<ToggleControl
				label={ label }
				help={ __(
					'Start from the chosen position and change the distances from the screen edge. Empty fields keep the usual distance.',
					'blubiq'
				) }
				checked={ offset.custom }
				onChange={ ( custom ) => onChange( { ...offset, custom } ) }
			/>
			<Collapse open={ offset.custom }>
				<div className="zz-pv-offset__body zz-stagger">
					<p className="zz-pv-offset__title">
						{ __( 'On computer', 'blubiq' ) }
					</p>
					<div className="zz-pv-offset__grid">
						{ field( 'x', distance( sideLabel ), base ) }
						{ null !== edgeLabel &&
							field( 'y', distance( edgeLabel ), base ) }
					</div>
					<p className="zz-pv-offset__title">
						{ __( 'On phones', 'blubiq' ) }
					</p>
					<div className="zz-pv-offset__grid">
						{ field(
							'mobileX',
							distance( sideLabel ),
							offset.x || base
						) }
						{ null !== edgeLabel &&
							field(
								'mobileY',
								distance( edgeLabel ),
								offset.y || base
							) }
					</div>
					<p className="zz-pv-offset__note">
						{ __(
							'On phones, empty fields take the desktop distances. On phones with a notch at the top or a bar at the bottom (like iPhones), the space is added by itself so it doesn’t end up underneath.',
							'blubiq'
						) }
					</p>
				</div>
			</Collapse>
		</div>
	);
}
