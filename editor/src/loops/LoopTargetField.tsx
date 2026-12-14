




import { Button } from '../ui/Button';
import { __, sprintf } from '../i18n';
import type { PropDef } from '../api/types';
import { useEditorStore } from '../store';
import { Select } from '../ui/Select';
import { loopName, loopsOf, resolveTarget } from './filterTarget';
import './loops.css';

export function LoopTargetField( {
	def,
	value,
	onChange,
}: {
	def: PropDef;
	value: unknown;
	onChange: ( value: unknown ) => void;
} ) {
	const root = useEditorStore( ( s ) => s.document?.root );
	const selectedId = useEditorStore( ( s ) => s.selectedId );
	const select = useEditorStore( ( s ) => s.select );
	const written = typeof value === 'string' ? value : '';
	const loops = loopsOf( root );
	const linked = resolveTarget( root, selectedId ?? '', written );
	const linkedLoop = loops.find( ( loop ) => loop.id === linked );
	const missing = written !== '' && ! linkedLoop;
	const nearest = resolveTarget( root, selectedId ?? '', '' );
	const nearestLoop = loops.find( ( loop ) => loop.id === nearest );

	let help: string;
	if ( ! loops.length ) {
		help = __(
			'There is no loop on the page yet: turn on “Repeat children (loop)” on a container.',
			'blubiq'
		);
	} else if ( linkedLoop ) {
		help = sprintf(
			/* translators: %s: Loop name with its ID. */
			__( 'Filter: %s', 'blubiq' ),
			loopName( linkedLoop )
		);
	} else {
		help = def.help ?? '';
	}

	return (
		<div className="zz-loop-target">
			<Select
				label={ def.label }
				value={ written }
				warning={
					missing
						? sprintf(
								/* translators: %s: Loop ID written in the filter. */
								__(
									'The %s loop is no longer on the page: choose another.',
									'blubiq'
								),
								written
							)
						: undefined
				}
				help={ help }
				options={ [
					{
						value: '',
						label: nearestLoop
							? sprintf(
									/* translators: %s: Name of the closest loop. */
									__(
										'Connect to the nearest loop: %s',
										'blubiq'
									),
									loopName( nearestLoop )
								)
							: __( 'Connect to the nearest loop', 'blubiq' ),
					},
					...loops.map( ( loop ) => ( {
						value: loop.id,
						label: loopName( loop ),
					} ) ),
					...( missing
						? [
								{
									value: written,
									label: sprintf(
										/* translators: %s: ID that no longer exists. */
										__( '%s (not found)', 'blubiq' ),
										written
									),
									disabled: true,
								},
							]
						: [] ),
				] }
				onChange={ ( next ) => onChange( next || undefined ) }
			/>
			{ linkedLoop && (
				<Button
					variant="link"
					onClick={ () => select( linkedLoop.id ) }
				>
					{ __( 'Go to the loop', 'blubiq' ) }
				</Button>
			) }
		</div>
	);
}
