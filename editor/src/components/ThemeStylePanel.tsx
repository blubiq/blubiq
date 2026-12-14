






import { useMemo } from 'react';
import type { DocNode, Operation } from '../api/types';
import {
	applyStyleUpdate,
	THEME_WIDGETS,
	type ThemeWidgetGroup,
	themeWidgetStyle,
} from '../design/themeStyle';
import { useEditorStore } from '../store';
import { StylePanel } from './StylePanel';

type Values = Record< string, unknown >;

export function ThemeStylePanel( {
	group,
	values,
	onChange,
}: {
	group: ThemeWidgetGroup;
	 
	values: Values | undefined;
	 
	onChange: ( style: Values | undefined ) => void;
} ) {
	const device = useEditorStore( ( s ) => s.device );
	const style = useMemo(
		() => themeWidgetStyle( group, values ),
		[ group, values ]
	);
	
	const node = useMemo(
		(): DocNode =>
			( {
				id: `zz-theme-${ group }`,
				type: THEME_WIDGETS[ group ],
				props: {},
				style: style ?? {},
			} ) as DocNode,
		[ group, style ]
	);
	const run = ( operations: Operation[] ) => {
		let next = style;
		for ( const operation of operations ) {
			if ( operation.op === 'update' ) {
				next = applyStyleUpdate(
					next,
					operation as { set?: Values; unset?: string[] }
				);
			}
		}
		onChange( next );
	};
	return (
		<StylePanel
			node={ node }
			device={ device }
			run={ run }
			hint={ () => null }
			tab="style"
			scope="theme"
		/>
	);
}
