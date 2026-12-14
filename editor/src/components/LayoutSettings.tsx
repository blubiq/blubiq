








import { __, _x } from '../i18n';
import type { TokensState } from '../api/types';
import type { Device } from '../../../schema/breakpoints';
import { UnitSlider } from '../inspector/Dimensions';
import { ShadowControl } from '../inspector/EffectControls';
import type { SliderRange, SliderUnit } from '../inspector/units';
import { Details } from '../ui/Collapse';
import { ResponsiveField } from './DeviceMark';
import { GroupGuide } from './GroupGuide';
import { atDevice, type Responsive, withDevice } from './TextLookFields';
import './layout-settings.css';

type TokenSet = TokensState[ 'tokens' ];
type MeasureGroup = 'containers' | 'spacing' | 'radius';

interface MeasureSpec {
	units: SliderUnit[];
	ranges: Partial< Record< SliderUnit, SliderRange > >;
	 
	names: () => Record< string, [ string, string ] >;
	 
	fixed: string[];
}

const SPECS: Record< MeasureGroup, MeasureSpec > = {
	containers: {
		units: [ 'px', '%', 'vw', 'rem' ],
		ranges: {
			px: { min: 320, max: 2560, step: 10 },
			'%': { min: 10, max: 100, step: 1 },
			vw: { min: 10, max: 100, step: 1 },
			rem: { min: 20, max: 160, step: 1 },
		},
		names: () => ( {
			narrow: [
				_x( 'Narrow', 'masculine, layout width', 'blubiq' ),
				__(
					'For long text and posts: lines of 60–80 characters, which are easy to read. Used by sections with “Narrow” width.',
					'blubiq'
				),
			],
			content: [
				__( 'Content', 'blubiq' ),
				__(
					'The normal width of sections: beyond this size the content stays centered with margins at the sides.',
					'blubiq'
				),
			],
			wide: [
				_x( 'Wide', 'layout width, masculine', 'blubiq' ),
				__(
					'For galleries, product grids and sections that need room to breathe. Used by sections with “Wide” width.',
					'blubiq'
				),
			],
		} ),
		fixed: [],
	},
	spacing: {
		units: [ 'px', 'rem', 'em', 'vw' ],
		ranges: {
			px: { min: 0, max: 200, step: 1 },
			rem: { min: 0, max: 12, step: 0.125 },
			em: { min: 0, max: 12, step: 0.125 },
			vw: { min: 0, max: 20, step: 0.5 },
		},
		names: () => ( {
			'2xs': [
				'2XS',
				__(
					'The smallest space: between an icon and its text.',
					'blubiq'
				),
			],
			xs: [
				'XS',
				__(
					'Between neighboring elements, such as tags or buttons in a row.',
					'blubiq'
				),
			],
			s: [ 'S', __( 'Inside buttons and form fields.', 'blubiq' ) ],
			m: [
				'M',
				__(
					'The normal space between the elements of a group, such as heading and text.',
					'blubiq'
				),
			],
			l: [ 'L', __( 'Inside cards and between columns.', 'blubiq' ) ],
			xl: [ 'XL', __( 'Between the blocks of a section.', 'blubiq' ) ],
			'2xl': [ '2XL', __( 'Above and below sections.', 'blubiq' ) ],
			'3xl': [
				'3XL',
				__(
					'The largest: above and below important sections, such as the opening of the page.',
					'blubiq'
				),
			],
		} ),
		fixed: [ 'none' ],
	},
	radius: {
		units: [ 'px', 'rem', 'em', '%' ],
		ranges: {
			px: { min: 0, max: 120, step: 1 },
			rem: { min: 0, max: 8, step: 0.125 },
			em: { min: 0, max: 8, step: 0.125 },
			'%': { min: 0, max: 50, step: 1 },
		},
		names: () => ( {
			s: [
				__( 'Small', 'blubiq' ),
				__( 'Fields, tags and small buttons.', 'blubiq' ),
			],
			m: [
				__( 'Medium', 'blubiq' ),
				__( 'Buttons, images and cards.', 'blubiq' ),
			],
			l: [
				__( 'Large', 'blubiq' ),
				__( 'Sections and large boxes.', 'blubiq' ),
			],
			full: [
				_x( 'Round', 'layout settings, circular', 'blubiq' ),
				__(
					'Pills and circles: a very large size fully rounds the short sides.',
					'blubiq'
				),
			],
		} ),
		fixed: [ 'none' ],
	},
};











function MeasureRow( {
	group,
	name,
	value,
	device,
	onChange,
}: {
	group: MeasureGroup;
	name: string;
	value: Responsive< string >;
	device: Device;
	onChange: ( next: Responsive< string > ) => void;
} ) {
	const spec = SPECS[ group ];
	const [ label, help ] = spec.names()[ name ] ?? [ name, '' ];
	const desktop = atDevice( value ) ?? '';
	const own = atDevice( value, device );
	const shown = own ?? desktop;
	return (
		<div className={ `zz-layout__row zz-layout__row--${ group }` }>
			<ResponsiveField active>
				<UnitSlider
					label={ label }
					help={ help || undefined }
					units={ spec.units }
					ranges={ spec.ranges }
					custom
					value={ own }
					placeholder={ device === 'desktop' ? undefined : desktop }
					onChange={ ( next ) => {
						
						if (
							device === 'desktop' &&
							( next === undefined || next === '' )
						) {
							return;
						}
						const updated = withDevice(
							value,
							device,
							next === undefined ? undefined : String( next )
						);
						if ( updated !== undefined ) {
							onChange( updated );
						}
					} }
				/>
			</ResponsiveField>
			{   }
			<span className="zz-layout__sample" aria-hidden="true">
				{ group === 'spacing' && (
					<i style={ { width: `min(100%, ${ shown })` } } />
				) }
				{ group === 'radius' && (
					<i style={ { borderRadius: shown } } />
				) }
			</span>
		</div>
	);
}









export function LayoutSettings( {
	tokens,
	device,
	onChange,
}: {
	tokens: TokenSet;
	device: Device;
	onChange: ( mutate: ( tokens: TokenSet ) => void ) => void;
} ) {
	const measures = ( group: MeasureGroup ) =>
		Object.entries( tokens[ group ] )
			.filter( ( [ name ] ) => ! SPECS[ group ].fixed.includes( name ) )
			.map( ( [ name, value ] ) => (
				<MeasureRow
					key={ `${ group }-${ name }` }
					group={ group }
					name={ name }
					value={ value }
					device={ device }
					onChange={ ( next ) =>
						onChange( ( t ) => {
							t[ group ][ name ] = next;
						} )
					}
				/>
			) );
	const shadowNames: Record< string, string > = {
		s: __( 'Small shadow', 'blubiq' ),
		m: __( 'Medium shadow', 'blubiq' ),
		l: __( 'Large shadow', 'blubiq' ),
	};
	const groups: [ string, React.ReactNode ][] = [
		[ __( 'Container widths', 'blubiq' ), measures( 'containers' ) ],
		[ __( 'Spacing scale', 'blubiq' ), measures( 'spacing' ) ],
		[ __( 'Rounded corners', 'blubiq' ), measures( 'radius' ) ],
		[
			__( 'Site shadows', 'blubiq' ),
			Object.entries( tokens.shadows )
				.filter( ( [ name ] ) => name !== 'none' )
				.map( ( [ name, value ] ) => (
					<div key={ name } className="zz-layout__row">
						<ShadowControl
							label={ shadowNames[ name ] ?? name }
							value={ value }
							tokens={ [] }
							free
							onChange={ ( next ) =>
								
								onChange( ( t ) => {
									t.shadows[ name ] = next ?? 'none';
								} )
							}
						/>
						<span
							className="zz-layout__sample zz-layout__sample--shadow"
							aria-hidden="true"
						>
							<i style={ { boxShadow: value } } />
						</span>
					</div>
				) ),
		],
	];
	return (
		<div className="zz-style zz-layout">
			{ groups.map( ( [ title, fields ], index ) => (
				<Details
					key={ title }
					className="zz-style__group"
					summaryClassName="zz-style__title"
					summary={ title }
					aside={ <GroupGuide title={ title } /> }
					
					defaultOpen={ index === 0 }
				>
					<div className="zz-style__fields zz-stagger">
						{ fields }
					</div>
				</Details>
			) ) }
		</div>
	);
}
