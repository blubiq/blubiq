






import type { BarDevice, DeviceKey } from '../document/responsive';

export function deviceForWidth(
	width: number,
	bar: BarDevice[]
): DeviceKey | null {
	if ( ! bar.length ) {
		return null;
	}
	const custom = bar.find(
		( item ) =>
			item.custom &&
			( item.custom.from === null || width >= item.custom.from ) &&
			( item.custom.to === null || width <= item.custom.to )
	);
	if ( custom ) {
		return custom.key;
	}
	const standard = bar
		.filter( ( item ) => ! item.custom )
		.sort( ( a, b ) => b.width - a.width );
	if ( ! standard.length ) {
		return bar[ 0 ].key;
	}
	return (
		standard.find( ( item ) => width >= item.width ) ??
		standard[ standard.length - 1 ]
	).key;
}
