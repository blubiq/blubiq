





import { __, _x } from '../i18n';
import type { GlobalClass } from '../api/types';
import { type ClassMap, newClassId } from './classes';

 
export const starterClasses = (): GlobalClass[] => {
	const boxes = __( 'Boxes', 'blubiq' );
	const layout = __( 'Layout', 'blubiq' );
	const text = __( 'Text', 'blubiq' );
	const effects = __( 'Effects', 'blubiq' );
	return [
		{
			name: 'card',
			label: __( 'Card', 'blubiq' ),
			group: boxes,
			type: 'container',
			style: {
				padding: 'l',
				background: { color: 'surface' },
				radius: 'm',
				shadow: 's',
				hover: { shadow: 'm' },
			},
		},
		{
			name: 'card-bordo',
			label: __( 'Card with border', 'blubiq' ),
			group: boxes,
			type: 'container',
			style: {
				padding: 'l',
				radius: 'm',
				border: { width: '1px', style: 'solid', color: 'border' },
				hover: { border: { color: 'primary' } },
			},
		},
		{
			name: 'superficie',
			label: __( 'Surface', 'blubiq' ),
			group: boxes,
			style: { background: { color: 'surface' }, radius: 'm' },
		},
		{
			name: 'pillola',
			label: __( 'Pill', 'blubiq' ),
			group: boxes,
			style: {
				radius: 'full',
				padding: { top: '2xs', bottom: '2xs', left: 's', right: 's' },
				background: { color: 'surface' },
			},
		},
		{
			name: 'stack-s',
			label: __( 'Tight stack', 'blubiq' ),
			group: layout,
			type: 'container',
			style: { direction: 'column', gap: 's' },
		},
		{
			name: 'stack-m',
			label: __( 'Stack', 'blubiq' ),
			group: layout,
			type: 'container',
			style: { direction: 'column', gap: 'm' },
		},
		{
			name: 'stack-l',
			label: __( 'Wide stack', 'blubiq' ),
			group: layout,
			type: 'container',
			style: { direction: 'column', gap: 'l' },
		},
		{
			name: 'riga',
			label: __( 'Centered row', 'blubiq' ),
			group: layout,
			type: 'container',
			style: {
				direction: { desktop: 'row', mobile: 'column' },
				align: 'center',
				gap: 'm',
				wrap: true,
			},
		},
		{
			name: 'stretto',
			label: __( 'Narrow width', 'blubiq' ),
			group: layout,
			style: { maxWidth: 'narrow' },
		},
		{
			name: 'centrato',
			label: __( 'Centered text', 'blubiq' ),
			group: text,
			style: { textAlign: 'center' },
		},
		{
			name: 'tenue',
			label: _x( 'Muted text', 'starter style option', 'blubiq' ),
			group: text,
			style: { color: 'text-muted' },
		},
		{
			name: 'occhiello',
			label: __( 'Eyebrow', 'blubiq' ),
			group: text,
			type: 'heading',
			style: {
				color: 'accent',
				typography: {
					preset: 'small',
					transform: 'uppercase',
					letterSpacing: '0.08em',
					weight: 600,
				},
			},
		},
		{
			name: 'ombra-morbida',
			label: __( 'Soft shadow', 'blubiq' ),
			group: effects,
			style: { shadow: 's', hover: { shadow: 'l', duration: 300 } },
		},
		{
			name: 'solo-desktop',
			label: _x(
				'Desktop only',
				'starter template, with article',
				'blubiq'
			),
			group: effects,
			style: { visibility: { tablet: false, mobile: false } },
		},
		{
			name: 'solo-telefono',
			label: __( 'Mobile only', 'blubiq' ),
			group: effects,
			style: {
				visibility: { desktop: false, tablet: false, mobile: true },
			},
		},
	];
};







export function addStarter( classes: ClassMap ): {
	classes: ClassMap;
	added: number;
} {
	const next: ClassMap = { ...classes };
	const names = new Set( Object.values( classes ).map( ( c ) => c.name ) );
	let added = 0;
	for ( const each of starterClasses() ) {
		if ( names.has( each.name ) ) {
			continue;
		}
		next[ newClassId( next ) ] = each;
		added++;
	}
	return { classes: next, added };
}
