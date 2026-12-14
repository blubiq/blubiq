








import { Button, CheckboxControl, TextControl } from '@wordpress/components';
import { useState } from 'react';
import { __, sprintf, _x } from '../../i18n';
import { Card, Pill } from '../../pixels/admin/ui';
import { identityUrl } from './api';
import type {
	FastBuilderConfig,
	DeviceSizes,
	Job,
	Proposal,
	ProposalChanges,
	ThemeButton,
} from './types';

const ROLES: Record< string, string > = {
	primary: _x( 'Primary', 'brand color, masculine', 'blubiq' ),
	secondary: __( 'Secondary', 'blubiq' ),
	accent: __( 'Accent', 'blubiq' ),
	text: __( 'Text', 'blubiq' ),
	'text-muted': __( 'Muted text', 'blubiq' ),
	background: __( 'Background', 'blubiq' ),
	surface: __( 'Surface', 'blubiq' ),
	border: __( 'Border', 'blubiq' ),
};

const LEVELS: Record< string, string > = {
	display: __( 'Display', 'blubiq' ),
	h1: 'H1',
	h2: 'H2',
	h3: 'H3',
	h4: 'H4',
	h5: 'H5',
	h6: 'H6',
	lead: __( 'Introduction', 'blubiq' ),
	body: __( 'Text', 'blubiq' ),
	small: __( 'Small', 'blubiq' ),
};

 
const CLASSES: Record< string, string > = {
	card: __( 'Card', 'blubiq' ),
	eyebrow: _x( 'Eyebrow', 'proposal view, text above title', 'blubiq' ),
	'section-title': _x( 'Section title', 'proposal view, generic', 'blubiq' ),
	'button-secondary': __( 'Secondary button', 'blubiq' ),
};







function sizesText( sizes: DeviceSizes, fluid: boolean ): string {
	if ( fluid ) {
		return sprintf(
			/* translators: 1: Size on the phone, 2: Size at the artboard width. */
			__( '%1$spx → %2$spx', 'blubiq' ),
			sizes.mobile,
			sizes.max
		);
	}
	return sprintf(
		/* translators: 1: Desktop, 2: Tablet, 3: Mobile (px). */
		__( 'Desktop %1$spx · Tablet %2$spx · Mobile %3$spx', 'blubiq' ),
		sizes.desktop,
		sizes.tablet,
		sizes.mobile
	);
}








function ButtonSample( {
	button,
	label,
}: {
	button: ThemeButton;
	label: string;
} ) {
	return (
		<li>
			<span className="zz-fb-theme__label">{ label }</span>
			<span
				className="zz-fb-theme__button"
				style={ {
					background: button.background ?? 'transparent',
					color: button.text,
					border: button.border
						? `${ button.borderWidth ?? 1 }px solid ${
								button.border
							}`
						: undefined,
					borderRadius: button.pill ? 999 : button.radius,
					padding: `${ Math.min( button.paddingY, 20 ) }px ${ Math.min(
						button.paddingX,
						40
					) }px`,
					fontWeight: button.weight,
					textTransform: button.uppercase ? 'uppercase' : undefined,
					letterSpacing: button.letterSpacing,
				} }
			>
				{ __( 'Button', 'blubiq' ) }
			</span>
		</li>
	);
}








function FontSourcePill( { source, use }: { source: string; use: string } ) {
	switch ( source ) {
		case 'google':
			return <Pill tone="ok">{ __( 'Google Fonts', 'blubiq' ) }</Pill>;
		case 'custom':
			return (
				<Pill tone="ok">
					{ __( 'Uploaded to the site', 'blubiq' ) }
				</Pill>
			);
		case 'local':
			return <Pill tone="ok">{ __( 'In the plugin', 'blubiq' ) }</Pill>;
		default:
			return (
				<Pill tone="warn">
					{ sprintf(
						/* translators: %s: Font used instead. */
						__( 'Missing: for now %s', 'blubiq' ),
						use
					) }
				</Pill>
			);
	}
}

export function ProposalView( {
	job,
	proposal,
	fontsUrl,
	config,
	busy,
	onAnswer,
}: {
	job: Job;
	proposal: Proposal;
	fontsUrl: string;
	 
	config: FastBuilderConfig;
	busy: boolean;
	onAnswer: ( choice: 'apply' | 'skip', changes?: ProposalChanges ) => void;
} ) {
	const waiting = job.status === 'proposal';
	const colors = proposal.colors.colors;
	const dark = proposal.colors.dark;
	const missing = Object.values( proposal.fonts.sources ?? {} ).some(
		( font ) => font.source === 'missing'
	);
	const fluid = proposal.mode === 'fluid';
	const theme = proposal.tema;
	const classes = proposal.classi ?? [];
	const [ kept, setKept ] = useState< string[] >( () =>
		classes.map( ( item ) => item.nome )
	);
	
	const found = ( [ 'logo', 'favicon' ] as const ).filter(
		( what ) => job.identity?.[ what ]
	);
	const [ identity, setIdentity ] = useState< {
		logo?: boolean;
		favicon?: boolean;
	} >( () => ( {
		logo: job.identity?.logo?.keep ?? false,
		favicon: job.identity?.favicon?.keep ?? false,
	} ) );
	
	const motto = job.identity?.motto ?? null;
	const [ tagline, setTagline ] = useState( () => motto?.answer ?? '' );
	let mottoHelp = __(
		"It isn't in the design: write it yourself, or leave it empty to skip it.",
		'blubiq'
	);
	if ( motto?.sure ) {
		mottoHelp = __(
			'Found in the design: change it if needed, or clear the field to skip it.',
			'blubiq'
		);
	} else if ( motto?.text ) {
		mottoHelp = __(
			"I couldn't find it for sure: write it yourself (the suggestion is in the field), or leave it empty to skip it.",
			'blubiq'
		);
	}
	const identityChanges =
		found.length > 0 || motto
			? {
					identity: {
						...( found.length > 0 ? identity : {} ),
						...( motto ? { tagline: tagline.trim() } : {} ),
					},
				}
			: {};
	const toggle = ( name: string, on: boolean ) =>
		setKept( ( list ) =>
			on ? [ ...list, name ] : list.filter( ( item ) => item !== name )
		);
	return (
		<Card
			className="zz-fb-proposal"
			title={ __( 'Design system from the design', 'blubiq' ) }
			sub={
				waiting
					? __(
							'Site colors, fonts, sizes, global settings and classes: apply them to get pages like the design, or continue with the current ones.',
							'blubiq'
						)
					: __( 'What the design proposed.', 'blubiq' )
			}
			actions={
				! waiting &&
				( job.tokens === 'apply' ? (
					<Pill tone="ok">{ __( 'Applied', 'blubiq' ) }</Pill>
				) : (
					<Pill tone="off">{ __( 'Not applied', 'blubiq' ) }</Pill>
				) )
			}
		>
			<h3 className="zz-fb-sub">{ __( 'Colors', 'blubiq' ) }</h3>
			<ul className="zz-fb-swatches">
				{ Object.keys( ROLES ).map(
					( key ) =>
						colors[ key ] && (
							<li key={ key }>
								<span
									className="zz-fb-swatch"
									style={ { background: colors[ key ] } }
								/>
								<span className="zz-fb-swatch__role">
									{ ROLES[ key ] }
								</span>
								<code>{ colors[ key ] }</code>
							</li>
						)
				) }
				{ dark?.background && (
					<li>
						<span
							className="zz-fb-swatch"
							style={ { background: dark.background } }
						/>
						<span className="zz-fb-swatch__role">
							{ __( 'Dark sections', 'blubiq' ) }
						</span>
						<code>{ dark.background }</code>
					</li>
				) }
			</ul>
			<h3 className="zz-fb-sub">{ __( 'Font', 'blubiq' ) }</h3>
			<ul className="zz-fb-fonts">
				{ Object.entries( proposal.fonts.sources ?? {} ).map(
					( [ role, font ] ) => (
						<li key={ role }>
							<span className="zz-fb-fonts__role">
								{ role === 'heading'
									? __( 'Headings', 'blubiq' )
									: __( 'Text', 'blubiq' ) }
							</span>
							<strong>{ font.family }</strong>
							<span className="zz-fb-fonts__weights">
								{ ( font.used ?? [] ).join( ' · ' ) }
							</span>
							<FontSourcePill
								source={ font.source }
								use={ font.use }
							/>
						</li>
					)
				) }
			</ul>
			{ missing && (
				<p className="zz-fb-hint">
					{ __(
						'A font in the design isn’t among Google’s: upload its files to use the real one.',
						'blubiq'
					) }{ ' ' }
					<a href={ fontsUrl }>{ __( 'Upload fonts', 'blubiq' ) }</a>
				</p>
			) }
			<h3 className="zz-fb-sub">{ __( 'Texts', 'blubiq' ) }</h3>
			{ proposal.sizes && (
				<p className="zz-fb-hint zz-fb-hint--top">
					{ fluid
						? __(
								'Fluid mode: each size grows with the screen, from the mobile size at 360 px to the design size at the artboard width, then stops.',
								'blubiq'
							)
						: __(
								'Classic mode: one size for desktop, tablet and mobile.',
								'blubiq'
							) }
				</p>
			) }
			<table className="zz-fb-scale">
				<tbody>
					{ Object.keys( LEVELS ).map( ( key ) => {
						const level = proposal.scale[ key ];
						if ( ! level ) {
							return null;
						}
						return (
							<tr key={ key }>
								<th scope="row">{ LEVELS[ key ] }</th>
								<td>
									<span
										className="zz-fb-scale__sample"
										style={ {
											fontSize: `${ Math.min(
												level.px * 0.5,
												40
											) }px`,
											fontWeight: level.weight,
											textTransform:
												level.transform === 'uppercase'
													? 'uppercase'
													: undefined,
										} }
									>
										{ level.font === 'heading'
											? proposal.fonts.heading
											: proposal.fonts.body }
									</span>
								</td>
								<td className="zz-fb-scale__values">
									{ proposal.sizes?.[ key ]
										? sizesText(
												proposal.sizes[ key ],
												fluid
											)
										: Object.entries( level.size )
												.map( ( [ device, value ] ) =>
													device === 'wide'
														? value
														: `${ device } ${ value }`
												)
												.join( ' · ' ) }
								</td>
								<td className="zz-fb-scale__values">
									{ level.weight } · { level.lineHeight }
								</td>
							</tr>
						);
					} ) }
				</tbody>
			</table>
			{ theme &&
				( theme.buttons ||
					theme.links ||
					theme.fields ||
					theme.images ) && (
					<>
						<h3 className="zz-fb-sub">
							{ __( 'Global settings', 'blubiq' ) }
						</h3>
						<ul className="zz-fb-theme">
							{ theme.buttons?.primary && (
								<ButtonSample
									button={ theme.buttons.primary }
									label={ __( 'Primary button', 'blubiq' ) }
								/>
							) }
							{ theme.buttons?.secondary && (
								<ButtonSample
									button={ theme.buttons.secondary }
									label={ __( 'Secondary button', 'blubiq' ) }
								/>
							) }
							{ theme.links && (
								<li>
									<span className="zz-fb-theme__label">
										{ __( 'Link', 'blubiq' ) }
									</span>
									<span
										style={ {
											color: theme.links.color,
											textDecoration: theme.links
												.underline
												? 'underline'
												: 'none',
										} }
									>
										{ __( 'A link in the text', 'blubiq' ) }
									</span>
								</li>
							) }
							{ theme.fields && (
								<li>
									<span className="zz-fb-theme__label">
										{ _x(
											'Form fields',
											'proposal view, forms as moduli',
											'blubiq'
										) }
									</span>
									<span
										className="zz-fb-theme__field"
										style={ {
											borderColor: theme.fields.border,
											borderWidth:
												theme.fields.borderWidth,
											borderRadius: theme.fields.pill
												? 999
												: theme.fields.radius,
											background: theme.fields.background,
										} }
									/>
								</li>
							) }
							{ theme.images && (
								<li>
									<span className="zz-fb-theme__label">
										{ __( 'Images', 'blubiq' ) }
									</span>
									<span className="zz-fb-scale__values">
										{ sprintf(
											/* translators: %s: Corner radius in px. */
											__( '%spx corners', 'blubiq' ),
											theme.images.radius
										) }
									</span>
								</li>
							) }
						</ul>
					</>
				) }
			{ found.length > 0 && (
				<>
					<h3 className="zz-fb-sub">
						{ __( 'Site logo and icon', 'blubiq' ) }
					</h3>
					<ul className="zz-fb-identity">
						{ found.map( ( what ) => {
							const item = job.identity?.[ what ];
							if ( ! item ) {
								return null;
							}
							const label =
								what === 'logo'
									? __( 'Logo', 'blubiq' )
									: __( 'Site icon (favicon)', 'blubiq' );
							return (
								<li key={ what }>
									<img
										src={ identityUrl(
											config.restRoot,
											config.nonce,
											job.id,
											what
										) }
										alt=""
										className={ `zz-fb-identity__${ what }` }
									/>
									<div>
										{ waiting ? (
											<CheckboxControl
												__nextHasNoMarginBottom
												label={ label }
												checked={ !! identity[ what ] }
												onChange={ ( on ) =>
													setIdentity(
														( current ) => ( {
															...current,
															[ what ]: on,
														} )
													)
												}
											/>
										) : (
											<strong>{ label }</strong>
										) }
										<span className="zz-fb-hint">
											{ item.source === 'upload'
												? sprintf(
														/* translators: %s: Name of the uploaded image. */
														__(
															'From the uploaded images: %s',
															'blubiq'
														),
														item.name
													)
												: __(
														'From the design PDF',
														'blubiq'
													) }
											{ item.replaces &&
												' · ' +
													__(
														'The site already has one: tick it to replace it.',
														'blubiq'
													) }
										</span>
									</div>
								</li>
							);
						} ) }
					</ul>
				</>
			) }
			{ motto && (
				<>
					<h3 className="zz-fb-sub">
						{ __( 'Site tagline', 'blubiq' ) }
					</h3>
					{ waiting ? (
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __(
								'The short sentence under the site name',
								'blubiq'
							) }
							hideLabelFromVision
							value={ tagline }
							placeholder={ motto.text || motto.current }
							maxLength={ 120 }
							help={ mottoHelp }
							onChange={ setTagline }
						/>
					) : (
						<p>
							{ motto.answer
								? `«${ motto.answer }»`
								: __( 'Skipped.', 'blubiq' ) }
						</p>
					) }
				</>
			) }
			{ classes.length > 0 && (
				<>
					<h3 className="zz-fb-sub">
						{ __( 'Global classes', 'blubiq' ) }
					</h3>
					<ul className="zz-fb-classes">
						{ classes.map( ( item ) => {
							const label =
								CLASSES[ item.nome ] ??
								item.etichetta ??
								item.nome;
							return (
								<li key={ item.nome }>
									{ waiting ? (
										<CheckboxControl
											__nextHasNoMarginBottom
											label={ label }
											checked={ kept.includes(
												item.nome
											) }
											onChange={ ( on ) =>
												toggle( item.nome, on )
											}
										/>
									) : (
										<span>{ label }</span>
									) }
									<code>.{ item.nome }</code>
								</li>
							);
						} ) }
					</ul>
					{ waiting && (
						<p className="zz-fb-hint">
							{ __(
								'The checked classes are saved with the design system: the AI uses them instead of repeating the style on each element.',
								'blubiq'
							) }
						</p>
					) }
				</>
			) }
			{ waiting && (
				<div className="zz-fb-actions">
					<Button
						variant="secondary"
						disabled={ busy }
						onClick={ () => onAnswer( 'skip', identityChanges ) }
					>
						{ __( 'Continue without', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						isBusy={ busy }
						disabled={ busy }
						onClick={ () =>
							onAnswer(
								'apply',
								classes.length > 0
									? { classes: kept, ...identityChanges }
									: identityChanges
							)
						}
					>
						{ __( 'Apply and continue', 'blubiq' ) }
					</Button>
				</div>
			) }
		</Card>
	);
}
