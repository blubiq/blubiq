import { __ } from '../i18n';
import type { StyleKit } from '../config';
import { atDevice, type Responsive } from './TextLookFields';
import './KitCard.css';

type FontToken = { family: string; fallback?: string };

 
const SWATCHES = [ 'primary', 'secondary', 'text', 'accent' ];





export function KitCard( {
	kit,
	selected,
	current,
	onSelect,
	wide = false,
}: {
	kit: StyleKit;
	selected: boolean;
	current: boolean;
	onSelect: () => void;
	 
	wide?: boolean;
} ) {
	const colors = kit.tokens.colors as Record< string, string >;
	const fonts = (
		kit.tokens.typography as unknown as {
			fonts: Record< string, FontToken >;
		}
	 ).fonts;
	const family = ( font?: FontToken ) =>
		font ? `'${ font.family }', ${ font.fallback ?? 'sans-serif' }` : '';
	return (
		<button
			type="button"
			className={ `zz-kit${ selected ? ' is-selected' : '' }${
				wide ? ' zz-kit--wide' : ''
			}` }
			aria-pressed={ selected }
			onClick={ onSelect }
		>
			<span
				className="zz-kit__preview"
				style={ {
					background: colors.background,
					color: colors.text,
					
					borderRadius: atDevice(
						(
							kit.tokens.radius as Record<
								string,
								Responsive< string >
							>
						 ).m
					),
				} }
				aria-hidden="true"
			>
				<span
					className="zz-kit__sample"
					style={ { fontFamily: family( fonts.heading ) } }
				>
					Aa
				</span>
				<span className="zz-kit__swatches">
					{ SWATCHES.map( ( key ) => (
						<i
							key={ key }
							style={ { background: colors[ key ] } }
						/>
					) ) }
				</span>
			</span>
			<span className="zz-kit__name">
				{ kit.title }
				{ current && (
					<span className="zz-kit__badge">
						{ __( 'In use', 'blubiq' ) }
					</span>
				) }
			</span>
			<span className="zz-kit__description">{ kit.description }</span>
			<span className="zz-kit__fonts">
				{ [
					...new Set(
						[ fonts.heading, fonts.body ]
							.filter( Boolean )
							.map( ( font ) => font.family )
					),
				].join( ' + ' ) }
			</span>
		</button>
	);
}
