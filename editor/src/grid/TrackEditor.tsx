




import { useState } from 'react';
import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import { Choice } from '../ui/controls';
import { Collapse } from '../ui/Collapse';
import { Icon } from '../ui/Icon';
import { Field } from '../inspector/Field';
import { DebouncedText } from '../inspector/DebouncedText';
import {
	expandTracks,
	hasAutoRepeat,
	MAX_TRACKS,
	parseTrack,
	parseTracks,
	serializeTracks,
	type Track,
	tracksOf,
	tracksValue,
} from './tracks';

export type TrackMode = 'none' | 'equal' | 'custom' | 'auto';

 
export function trackMode( value: unknown ): TrackMode {
	if ( value === undefined || value === null || value === '' ) {
		return 'none';
	}
	if ( typeof value === 'number' ) {
		return 'equal';
	}
	const tracks = parseTracks( value );
	return tracks && hasAutoRepeat( tracks ) ? 'auto' : 'custom';
}

 
export function autoParts( value: unknown ): {
	min: string;
	fill: boolean;
} {
	const match =
		typeof value === 'string'
			? /repeat\((auto-fit|auto-fill),\s*minmax\(([^,]+),/.exec( value )
			: null;
	return {
		min: match?.[ 2 ].trim() ?? '240px',
		fill: match?.[ 1 ] === 'auto-fill',
	};
}

export const autoValue = ( min: string, fill: boolean ): string =>
	`repeat(${ fill ? 'auto-fill' : 'auto-fit' }, minmax(${ min }, 1fr))`;

const trackError = ( text: string ): string | null =>
	parseTrack( text )
		? null
		: __(
				'Write a size: 1fr, 240px, 30%, auto, min-content, minmax(200px, 1fr) or fit-content(300px).',
				'blubiq'
			);

const tracksError = ( text: string ): string | null =>
	text.trim() === '' || parseTracks( text )
		? null
		: __(
				'Invalid tracks: sizes separated by spaces, like 1fr 2fr or repeat(auto-fit, minmax(240px, 1fr)).',
				'blubiq'
			);

export function TrackEditor( {
	axis,
	value,
	onChange,
}: {
	axis: 'columns' | 'rows';
	 
	value: unknown;
	onChange: ( next: number | string | undefined ) => void;
} ) {
	const columns = axis === 'columns';
	const mode = trackMode( value );
	const [ open, setOpen ] = useState( false );
	const tracks = expandTracks( tracksOf( value ) ?? [] ) ?? [];
	const setTracks = ( next: Track[] ) =>
		onChange( next.length ? tracksValue( next ) : undefined );
	const count = typeof value === 'number' ? value : tracks.length || 2;
	const auto = autoParts( value );
	const options = [
		...( columns
			? []
			: [ { value: 'none', label: __( 'Auto', 'blubiq' ) } ] ),
		{ value: 'equal', label: __( 'Equal', 'blubiq' ) },
		{ value: 'custom', label: _x( 'Custom', 'tailored layout', 'blubiq' ) },
		...( columns
			? [
					{
						value: 'auto',
						label: __( 'Auto', 'blubiq' ),
					},
				]
			: [] ),
	];
	const cssField = (
		<DebouncedText
			code
			label={
				columns
					? __( 'Columns in CSS', 'blubiq' )
					: __( 'Rows in CSS', 'blubiq' )
			}
			help={ __(
				'Like grid-template-columns: for example 1fr 2fr, 300px 1fr or repeat(auto-fit, minmax(240px, 1fr)).',
				'blubiq'
			) }
			value={ typeof value === 'string' ? value : '' }
			validate={ tracksError }
			onChange={ ( text ) =>
				onChange( text.trim() === '' ? undefined : text.trim() )
			}
		/>
	);
	return (
		<div className="zz-grid-tracks">
			<Choice
				label={
					columns ? __( 'Columns', 'blubiq' ) : __( 'Rows', 'blubiq' )
				}
				help={
					columns
						? __(
								'Equal: all the same width. Custom: each column its own (fr splits the free space, px stays fixed). Auto: as many columns as fit (they wrap on their own), at least as wide as the chosen size.',
								'blubiq'
							)
						: __(
								'Auto: rows appear on their own, as tall as the content. Equal or custom: rows chosen by you.',
								'blubiq'
							)
				}
				variant="segmented"
				allowUnset={ false }
				options={ options }
				value={ mode === 'none' && columns ? 'equal' : mode }
				onChange={ ( next ) => {
					if ( next === mode ) {
						return;
					}
					if ( next === 'none' ) {
						onChange( undefined );
					} else if ( next === 'equal' ) {
						onChange( Math.min( MAX_TRACKS, count ) );
					} else if ( next === 'custom' ) {
						onChange(
							serializeTracks(
								Array.from( { length: count }, () => ( {
									type: 'size' as const,
									size: columns ? '1fr' : 'auto',
								} ) )
							)
						);
					} else {
						onChange( autoValue( '240px', false ) );
					}
				} }
			/>
			{ mode === 'equal' && (
				<Field
					name={ `${ axis }-count` }
					def={ {
						type: 'number',
						label: columns
							? __( 'How many columns', 'blubiq' )
							: __( 'How many rows', 'blubiq' ),
						min: 1,
						max: 12,
					} }
					value={ value }
					onChange={ ( next ) =>
						onChange(
							typeof next === 'number'
								? Math.max(
										1,
										Math.min(
											MAX_TRACKS,
											Math.round( next )
										)
									)
								: undefined
						)
					}
				/>
			) }
			{ mode === 'custom' && (
				<ol
					className="zz-grid-tracks__list"
					aria-label={
						columns
							? __( 'Column size', 'blubiq' )
							: __( 'Row size', 'blubiq' )
					}
				>
					{ tracks.map( ( track, i ) => (
						<li key={ i } className="zz-grid-tracks__item">
							<DebouncedText
								code
								label={
									columns
										? sprintf(
												/* translators: %d: Column number. */
												__( 'Column %d', 'blubiq' ),
												i + 1
											)
										: sprintf(
												/* translators: %d: Row number. */
												__( 'Line %d', 'blubiq' ),
												i + 1
											)
								}
								value={ serializeTracks( [ track ] ) }
								validate={ trackError }
								onChange={ ( text ) => {
									const parsed = parseTrack( text );
									if ( parsed ) {
										setTracks(
											tracks.map( ( each, j ) =>
												j === i ? parsed : each
											)
										);
									}
								} }
							/>
							<Button
								size="small"
								icon={ <Icon name="x" /> }
								label={
									columns
										? sprintf(
												/* translators: %d: Column number. */
												__(
													'Remove column %d',
													'blubiq'
												),
												i + 1
											)
										: sprintf(
												/* translators: %d: Row number. */
												__( 'Remove row %d', 'blubiq' ),
												i + 1
											)
								}
								disabled={ columns && tracks.length < 2 }
								onClick={ () =>
									setTracks(
										tracks.filter( ( _, j ) => j !== i )
									)
								}
							/>
						</li>
					) ) }
				</ol>
			) }
			{ mode === 'custom' && (
				<div className="zz-grid-tracks__actions">
					<Button
						variant="secondary"
						size="small"
						icon={ <Icon name="plus" /> }
						disabled={ tracks.length >= MAX_TRACKS }
						onClick={ () =>
							setTracks( [
								...tracks,
								{
									type: 'size',
									size: columns ? '1fr' : 'auto',
								},
							] )
						}
					>
						{ columns
							? __( 'Add a column', 'blubiq' )
							: __( 'Add a row', 'blubiq' ) }
					</Button>
					<Button
						variant="tertiary"
						size="small"
						aria-expanded={ open }
						onClick={ () => setOpen( ! open ) }
					>
						{ __( 'Write in CSS', 'blubiq' ) }
					</Button>
				</div>
			) }
			{ mode === 'auto' && cssField }
			{ mode === 'custom' && (
				<Collapse open={ open }>{ cssField }</Collapse>
			) }
			{ mode === 'auto' && (
				<>
					<Field
						name={ `${ axis }-min` }
						def={ {
							type: 'number',
							label: __( 'Minimum width of a column', 'blubiq' ),
							units: [ 'px', 'rem', 'em' ],
							min: 80,
							max: 600,
						} }
						value={ auto.min }
						onChange={ ( next ) => {
							const min =
								typeof next === 'number' ? `${ next }px` : next;
							if (
								typeof min === 'string' &&
								parseTrack( min )
							) {
								onChange( autoValue( min, auto.fill ) );
							}
						} }
					/>
					<Choice
						label={ __( 'With few cards', 'blubiq' ) }
						help={ __(
							'Stretch: the cards fill the whole row. Keep the space: they stay at their size and the empty space stays on the right.',
							'blubiq'
						) }
						variant="segmented"
						allowUnset={ false }
						options={ [
							{ value: 'fit', label: __( 'Stretch', 'blubiq' ) },
							{
								value: 'fill',
								label: __( 'Keep the space', 'blubiq' ),
							},
						] }
						value={ auto.fill ? 'fill' : 'fit' }
						onChange={ ( next ) =>
							onChange( autoValue( auto.min, next === 'fill' ) )
						}
					/>
				</>
			) }
		</div>
	);
}
