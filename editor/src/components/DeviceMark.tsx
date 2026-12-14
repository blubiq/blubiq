






import { createContext, useContext } from 'react';
import { Dropdown } from '../ui/Popover';
import { __, sprintf } from '../i18n';
import { CODES, WIDTHS } from '../../../schema/breakpoints';
import {
	customRangeLabel,
	deviceIcon,
	deviceName,
	isDevice,
} from '../document/responsive';
import { useBarDevices } from '../document/useBreakpoints';
import { useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { DeviceMarkContext } from '../ui/InfoTip';
import { Tooltip } from '../ui/Tooltip';

 
export function DeviceMark() {
	const device = useEditorStore( ( s ) => s.device );
	const setDevice = useEditorStore( ( s ) => s.setDevice );
	const items = useBarDevices();
	const current = items.find( ( item ) => item.key === device );
	const name = deviceName(
		device,
		current?.custom ? [ current.custom ] : []
	);
	const label = sprintf(
		/* translators: %s: Device, e.g. Tablet. */
		__( 'Value for %s: switch device', 'blubiq' ),
		name
	);
	return (
		<Dropdown
			className="zz-device-mark"
			contentClassName="zz-device-mark__menu"
			popoverProps={ { placement: 'bottom-start', offset: 6 } }
			renderToggle={ ( { isOpen, onToggle } ) => (
				<Tooltip text={ label } side="top">
					<button
						type="button"
						className={ `zz-device-mark__toggle${
							device === 'desktop' ? '' : ' is-device'
						}` }
						aria-label={ label }
						aria-expanded={ isOpen }
						onClick={ ( event ) => {
							
							event.preventDefault();
							event.stopPropagation();
							onToggle();
						} }
					>
						<Icon
							name={
								isDevice( device )
									? deviceIcon( device )
									: 'devices'
							}
							size={ 13 }
						/>
					</button>
				</Tooltip>
			) }
			renderContent={ ( { onClose } ) => (
				<div
					className="zz-device-mark__list"
					role="menu"
					aria-label={ __( 'Preview device', 'blubiq' ) }
				>
					{ items.map( ( item ) => {
						const standard = isDevice( item.key ) ? item.key : null;
						return (
							<button
								key={ item.key }
								type="button"
								role="menuitemradio"
								aria-checked={ item.key === device }
								className="zz-device-mark__item"
								onClick={ () => {
									setDevice( item.key );
									onClose();
								} }
							>
								<Icon
									name={
										standard
											? deviceIcon( standard )
											: 'devices'
									}
									size={ 15 }
								/>
								<span className="zz-device-mark__name">
									{ deviceName(
										item.key,
										item.custom ? [ item.custom ] : []
									) }
								</span>
								<span className="zz-device-mark__size">
									{ standard
										? `${ CODES[ standard ] } · ${ WIDTHS[ standard ] }px`
										: item.custom &&
											customRangeLabel( item.custom ) }
								</span>
							</button>
						);
					} ) }
				</div>
			) }
		/>
	);
}









export function FluidMark( { onClick }: { onClick: () => void } ) {
	const device = useEditorStore( ( s ) => s.device );
	const label = __(
		'Fluid size (clamp): it applies to all devices, from the minimum to the maximum. Click to set it device by device.',
		'blubiq'
	);
	return (
		<Tooltip text={ label } side="top">
			<button
				type="button"
				className="zz-device-mark__toggle is-fluid"
				aria-label={ label }
				onClick={ ( event ) => {
					event.preventDefault();
					event.stopPropagation();
					onClick();
				} }
			>
				<Icon
					name={
						isDevice( device ) ? deviceIcon( device ) : 'devices'
					}
					size={ 13 }
				/>
			</button>
		</Tooltip>
	);
}

 
const PerDeviceContext = createContext( false );

 
export const useStoredPerDevice = (): boolean => useContext( PerDeviceContext );










export function ResponsiveField( {
	active,
	perDevice = false,
	children,
}: {
	active: boolean;
	perDevice?: boolean;
	children: React.ReactNode;
} ) {
	if ( ! active ) {
		return <>{ children }</>;
	}
	return (
		<PerDeviceContext.Provider value={ perDevice }>
			<DeviceMarkContext.Provider value={ <DeviceMark /> }>
				{ children }
			</DeviceMarkContext.Provider>
		</PerDeviceContext.Provider>
	);
}
