




import { __, sprintf } from '../i18n';
import {
	BASE,
	type BreakpointTokens,
	CODES,
	DEFAULT_CLASSIC,
	DEVICES,
	type Device,
	WIDTHS,
} from '../../../schema/breakpoints';
import { deviceIcon, deviceLabel } from '../document/responsive';
import { Choice } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { FluidNewBadge } from './FluidIntro';

export function ResponsiveSettings( {
	value,
	saved,
	onChange,
}: {
	value: BreakpointTokens | undefined;
	 
	saved: BreakpointTokens | undefined;
	onChange: ( next: BreakpointTokens ) => void;
} ) {
	const mode = value?.mode === 'classic' ? 'classic' : 'fluid';
	const chosen: Device[] = value?.devices ?? DEFAULT_CLASSIC;
	
	const emit = ( next: BreakpointTokens ) =>
		onChange( value?.custom ? { ...next, custom: value.custom } : next );
	const toClassic = mode === 'classic' && saved?.mode !== 'classic';

	const toggle = ( device: Device ) => {
		const next = chosen.includes( device )
			? chosen.filter( ( d ) => d !== device )
			: [ ...chosen, device ];
		emit( {
			mode,
			devices: DEVICES.filter(
				( d ) => d !== BASE && next.includes( d )
			),
		} );
	};

	return (
		<div className="zz-responsive">
			<Choice
				label={ __( 'Mode', 'blubiq' ) }
				
				help={
					mode === 'fluid'
						? __(
								'Between two devices with a value, the size changes continuously, without steps (clamp). The CSS considers all nine devices; at the top you only see the ones chosen below.',
								'blubiq'
							)
						: __(
								'Stepped values, only on the active devices (breakpoints). The ones turned off don’t appear at the top: their values stay saved and come back when you turn them on again.',
								'blubiq'
							)
				}
				variant="segmented"
				allowUnset={ false }
				value={ mode }
				options={ [
					{
						value: 'fluid',
						label: __( 'Fluid', 'blubiq' ),
						
						aside: (
							<FluidNewBadge
								onChoose={ () =>
									mode !== 'fluid' &&
									emit( {
										mode: 'fluid',
										...( value?.devices
											? { devices: value.devices }
											: {} ),
									} )
								}
							/>
						),
					},
					{
						value: 'classic',
						label: __( 'Classic', 'blubiq' ),
					},
				] }
				onChange={ ( next ) =>
					emit( {
						mode: next as 'fluid' | 'classic',
						...( value?.devices ? { devices: value.devices } : {} ),
					} )
				}
			/>
			{
				<div
					className="zz-responsive__devices"
					role="group"
					aria-label={ __( 'Active devices', 'blubiq' ) }
				>
					{ [ ...DEVICES ].reverse().map( ( device ) => {
						const on = device === BASE || chosen.includes( device );
						return (
							<Tooltip
								key={ device }
								text={ sprintf(
									/* translators: %d: Width in pixels. */
									__( 'from %d px', 'blubiq' ),
									WIDTHS[ device ]
								) }
							>
								<button
									type="button"
									role="switch"
									aria-checked={ on }
									disabled={ device === BASE }
									className={ `zz-responsive__device${
										on ? ' is-on' : ''
									}` }
									onClick={ () => toggle( device ) }
								>
									<Icon
										name={ deviceIcon( device ) }
										size={ 15 }
									/>
									<span>{ deviceLabel( device ) }</span>
									<code>{ CODES[ device ] }</code>
								</button>
							</Tooltip>
						);
					} ) }
				</div>
			}
			{ toClassic && (
				<p className="zz-field__help zz-responsive__warning">
					{ __(
						'On saving, all pages, templates and global blocks switch to classic mode: active devices with no value receive what was shown in fluid. The editor reloads.',
						'blubiq'
					) }
				</p>
			) }
		</div>
	);
}
