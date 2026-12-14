




import { useState } from 'react';
import { __, _x } from '../i18n';
import { Choice } from '../ui/controls';
import { DebouncedText } from './DebouncedText';

 
export const ORDER_FIRST = -9999;
export const ORDER_LAST = 9999;

export type OrderChoice = 'first' | 'last' | 'custom' | '';

export function orderChoice( value: unknown ): OrderChoice {
	if ( typeof value !== 'number' ) {
		return '';
	}
	if ( value === ORDER_FIRST ) {
		return 'first';
	}
	return value === ORDER_LAST ? 'last' : 'custom';
}

const integer = ( text: string ): number | null => {
	const amount = Number( text );
	return text.trim() !== '' &&
		Number.isInteger( amount ) &&
		Math.abs( amount ) <= ORDER_LAST
		? amount
		: null;
};

export function OrderField( {
	label,
	help,
	value,
	onChange,
}: {
	label: string;
	help?: string;
	value: unknown;
	onChange: ( value: number | undefined ) => void;
} ) {
	const saved = orderChoice( value );
	const [ custom, setCustom ] = useState( saved === 'custom' );
	const shown = custom && saved === '' ? 'custom' : saved;
	return (
		<div className="zz-flex-item">
			<Choice
				label={ label }
				help={ help }
				variant="segmented"
				options={ [
					{ value: 'first', label: __( 'First', 'blubiq' ) },
					{
						value: 'last',
						label: _x(
							'Last',
							'masculine, flex item position',
							'blubiq'
						),
					},
					{
						value: 'custom',
						label: _x( 'Custom', 'tailored layout', 'blubiq' ),
					},
				] }
				value={ shown }
				onChange={ ( next ) => {
					setCustom( next === 'custom' );
					if ( next === 'first' ) {
						onChange( ORDER_FIRST );
					} else if ( next === 'last' ) {
						onChange( ORDER_LAST );
					} else if ( next === '' || saved !== 'custom' ) {
						
						onChange( undefined );
					}
				} }
			/>
			{ shown === 'custom' && (
				<DebouncedText
					label={ __( 'Position', 'blubiq' ) }
					type="number"
					step={ 1 }
					value={ saved === 'custom' ? String( value ) : '' }
					placeholder="0"
					help={ __(
						'Lower comes first: 0 is the normal place, -1 puts it before the others.',
						'blubiq'
					) }
					validate={ ( next ) =>
						next === '' || integer( next ) !== null
							? null
							: __(
									'Write a whole number between -9999 and 9999.',
									'blubiq'
								)
					}
					onChange={ ( next ) =>
						onChange( integer( next ) ?? undefined )
					}
				/>
			) }
		</div>
	);
}

export type SizeChoice = 'none' | 'grow' | 'shrink' | 'custom' | '';

 
const SIZES: Record< 'none' | 'grow' | 'shrink', [ number, number ] > = {
	none: [ 0, 0 ],
	grow: [ 1, 0 ],
	shrink: [ 0, 1 ],
};

export function sizeChoice( grow: unknown, shrink: unknown ): SizeChoice {
	if ( grow === undefined && shrink === undefined ) {
		return '';
	}
	const found = Object.entries( SIZES ).find(
		( [ , [ g, s ] ] ) => g === grow && s === shrink
	);
	return found ? ( found[ 0 ] as SizeChoice ) : 'custom';
}

const factor = ( text: string ): number | null => {
	const amount = Number( text );
	return text.trim() !== '' && amount >= 0 && amount <= 20 ? amount : null;
};

export function FlexSizeField( {
	label,
	grow,
	shrink,
	onChange,
}: {
	label: string;
	grow: unknown;
	shrink: unknown;
	onChange: ( next: {
		grow: number | undefined;
		shrink: number | undefined;
	} ) => void;
} ) {
	const saved = sizeChoice( grow, shrink );
	const [ custom, setCustom ] = useState( saved === 'custom' );
	
	const shown = custom ? 'custom' : saved;
	const number = ( which: 'grow' | 'shrink', text: string, help: string ) => (
		<DebouncedText
			label={ text }
			help={ help }
			type="number"
			step="any"
			value={
				typeof ( which === 'grow' ? grow : shrink ) === 'number'
					? String( which === 'grow' ? grow : shrink )
					: ''
			}
			placeholder={ which === 'grow' ? '0' : '1' }
			validate={ ( next ) =>
				next === '' || factor( next ) !== null
					? null
					: __( 'A number from 0 to 20.', 'blubiq' )
			}
			onChange={ ( next ) =>
				onChange( {
					grow:
						which === 'grow'
							? ( factor( next ) ?? undefined )
							: ( grow as number | undefined ),
					shrink:
						which === 'shrink'
							? ( factor( next ) ?? undefined )
							: ( shrink as number | undefined ),
				} )
			}
		/>
	);
	return (
		<div className="zz-flex-item">
			<Choice
				label={ label }
				help={ __(
					'How it grows or shrinks relative to the other elements in the container. With a width, it starts from that.',
					'blubiq'
				) }
				variant="chips"
				options={ [
					{
						value: 'none',
						label: _x( 'None', 'feminine', 'blubiq' ),
					},
					{ value: 'grow', label: __( 'Grow', 'blubiq' ) },
					{
						value: 'shrink',
						label: _x( 'Shrink', 'verb, flex item', 'blubiq' ),
					},
					{
						value: 'custom',
						label: _x( 'Custom', 'tailored layout', 'blubiq' ),
					},
				] }
				value={ shown }
				onChange={ ( next ) => {
					setCustom( next === 'custom' );
					if (
						next === 'none' ||
						next === 'grow' ||
						next === 'shrink'
					) {
						const [ g, s ] = SIZES[ next ];
						onChange( { grow: g, shrink: s } );
					} else if ( next === '' ) {
						onChange( { grow: undefined, shrink: undefined } );
					}
				} }
			/>
			{ shown === 'custom' && (
				<div className="zz-flex-item__numbers">
					{ number(
						'grow',
						__( 'Grows', 'blubiq' ),
						__(
							'0 doesn’t grow; 2 takes twice the free space of one with 1.',
							'blubiq'
						)
					) }
					{ number(
						'shrink',
						__( 'Shrinks', 'blubiq' ),
						__( '0 never shrinks; 1 like the others.', 'blubiq' )
					) }
				</div>
			) }
		</div>
	);
}
