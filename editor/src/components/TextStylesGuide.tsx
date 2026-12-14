



import { __, sprintf } from '../i18n';
import { useEditorStore } from '../store';
import { fontStack } from '../design/fonts';
import {
	BASE_TEXT_STYLES,
	textStyleName,
	textStyleUse,
} from '../design/textStyles';

interface ScaleEntry {
	font?: string;
	size?: string | Record< string, string >;
	weight?: number;
	lineHeight?: number | string | Record< string, number | string >;
	letterSpacing?: string | Record< string, string >;
	transform?: string;
	style?: string;
	decoration?: string;
}

 
const desktop = < T, >( value: T | Record< string, T > | undefined ) =>
	value && typeof value === 'object'
		? ( ( value as Record< string, T > ).desktop ??
			Object.values( value as Record< string, T > )[ 0 ] )
		: ( value as T | undefined );

 
function sizes( value: ScaleEntry[ 'size' ] ): string {
	if ( ! value || typeof value !== 'object' ) {
		return value ?? '';
	}
	return Object.entries( value )
		.map( ( [ device, size ] ) =>
			device === 'desktop' ? size : `${ device } ${ size }`
		)
		.join( ' · ' );
}

 
export function TextStylesGuide( { intro = true }: { intro?: boolean } ) {
	const typography = useEditorStore(
		( s ) => s.library.tokens?.tokens.typography
	);
	const scale = ( typography?.scale ?? {} ) as Record< string, ScaleEntry >;
	const fonts = ( typography?.fonts ?? {} ) as Record<
		string,
		{ family: string; fallback?: string }
	>;
	const keys = [
		...BASE_TEXT_STYLES.filter( ( key ) => scale[ key ] ),
		...Object.keys( scale ).filter(
			( key ) => ! BASE_TEXT_STYLES.includes( key )
		),
	];
	return (
		<div className="zz-text-guide">
			{ intro && (
				<p className="zz-guide-modal__what">
					{ __(
						'The text style only changes the look: font, size, weight and spacing taken from the design system, the same across the whole site. Changing a style in the site settings changes all the texts that use it.',
						'blubiq'
					) }
				</p>
			) }
			<ul className="zz-text-guide__list">
				{ keys.map( ( key ) => {
					const entry = scale[ key ];
					const font = fonts[ entry.font ?? 'body' ];
					const size = desktop( entry.size );
					return (
						<li key={ key } className="zz-text-guide__item">
							<span
								className="zz-text-guide__sample"
								style={ {
									fontFamily: font
										? fontStack(
												font.family,
												font.fallback
											)
										: undefined,
									
									fontSize: size
										? `min(${ size }, 40px)`
										: undefined,
									fontWeight: entry.weight,
									lineHeight: String(
										desktop( entry.lineHeight ) ?? 1.2
									),
									letterSpacing: desktop(
										entry.letterSpacing
									),
									textTransform:
										entry.transform as React.CSSProperties[ 'textTransform' ],
									fontStyle: entry.style,
									textDecoration: entry.decoration,
								} }
							>
								{ textStyleName( key ) }
							</span>
							<span className="zz-text-guide__meta">
								{ [
									font?.family,
									sizes( entry.size ),
									entry.weight
										? sprintf(
												/* translators: %d: Font weight, e.g. 700. */
												__( 'weight %d', 'blubiq' ),
												entry.weight
											)
										: '',
								]
									.filter( Boolean )
									.join( ' · ' ) }
							</span>
							<span className="zz-text-guide__use">
								{ textStyleUse( key ) }
							</span>
						</li>
					);
				} ) }
			</ul>
			<p className="zz-text-guide__note">
				{ __(
					'“Default” keeps the style the widget already has: the paragraph for texts, the level’s style for headings (h2 for an H2 heading).',
					'blubiq'
				) }
			</p>
		</div>
	);
}

 
export function HeadingLevelsGuide() {
	const rows: [ string, string ][] = [
		[
			'H1',
			__(
				'The page title. Only one: it’s usually in the first section.',
				'blubiq'
			),
		],
		[
			'H2',
			__(
				'The heading of each main section (Services, About us, Contact).',
				'blubiq'
			),
		],
		[
			'H3',
			__(
				'Headings inside an H2 section: cards, services, questions.',
				'blubiq'
			),
		],
		[ 'H4', __( 'Headings inside an H3, for details.', 'blubiq' ) ],
		[
			'H5 · H6',
			__(
				'Even lower levels: rarely needed, in long and highly structured pages.',
				'blubiq'
			),
		],
	];
	return (
		<div className="zz-text-guide">
			<p className="zz-guide-modal__what">
				{ __(
					'The level says what place the heading has in the page structure, like the chapters of a book. Search engines, AIs and screen readers read it to understand the page outline.',
					'blubiq'
				) }
			</p>
			<ul className="zz-text-guide__levels">
				{ rows.map( ( [ level, text ] ) => (
					<li key={ level }>
						<b>{ level }</b>
						<span>{ text }</span>
					</li>
				) ) }
			</ul>
			<h3>{ __( 'Simple rules', 'blubiq' ) }</h3>
			<ul>
				<li>{ __( 'Only one H1 per page.', 'blubiq' ) }</li>
				<li>
					{ __(
						'Don’t skip levels: after an H2 comes an H3, not an H4.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'The level isn’t the size: if an H2 needs to look smaller or larger, change “Text style” and keep the right level.',
						'blubiq'
					) }
				</li>
			</ul>
		</div>
	);
}
