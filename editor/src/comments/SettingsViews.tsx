




import { createContext, useContext, useId, useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import {
	Button,
	CheckboxControl,
	Notice,
	TextControl,
} from '@wordpress/components';
import { Choice } from '../ui/controls';
import { Collapse } from '../ui/Collapse';
import { CopyField } from '../ui/CopyBlock';
import { Icon } from '../ui/Icon';
import { InfoToggle } from '../ui/InfoTip';
import { InfoTextControl } from '../ui/InfoTextControl';
import { TagField } from '../ui/TagField';
import { ScheduleField } from '../ui/ScheduleField';
import { CountriesField } from '../ui/CountriesField';
import { flagSvg, languageFlag } from '../stats/ValueIcon';
import '../ui/tags.css';
import { changed, clampNumber, SECTIONS } from './chart';
import type { ViewProps } from './CommentsApp';
import type {
	AntispamSettings,
	AttachmentSettings,
	AttachmentType,
	CommentSettings,
	InlineSettings,
	DeleteReason,
	SocialInfo,
	SocialProviderSettings,
	SocialSettings,
	WordPressRules,
} from './types';

 
const ZEN0LAB_URL = 'https://zen0lab.com';







export function withZen0lab( text: string ): React.ReactNode {
	const parts = text.split( 'Zen0lab' );
	if ( parts.length === 1 ) {
		return text;
	}
	return parts.map( ( part, index ) => (
		<span key={ index }>
			{ index > 0 && (
				<a
					href={ ZEN0LAB_URL }
					target="_blank"
					rel="noopener noreferrer"
				>
					Zen0lab
				</a>
			) }
			{ part }
		</span>
	) );
}














function Toggle( {
	label,
	help,
	note,
	icon,
	checked,
	onChange,
}: {
	label: string;
	help?: string;
	note?: React.ReactNode;
	icon?: React.ReactNode;
	checked: boolean;
	onChange: ( value: boolean ) => void;
} ) {
	return (
		<InfoToggle
			label={ label }
			info={ help }
			note={ note }
			icon={ icon }
			checked={ checked }
			onChange={ onChange }
		/>
	);
}

function NumberField( {
	label,
	help,
	info,
	value,
	min,
	max,
	onChange,
}: {
	label: string;
	help?: string;
	 
	info?: string;
	value: number;
	min: number;
	max: number;
	onChange: ( value: number ) => void;
} ) {
	if ( info ) {
		return (
			<InfoTextControl
				className="zz-cm-number"
				type="number"
				min={ min }
				max={ max }
				label={ label }
				info={ info }
				value={ String( value ) }
				onChange={ ( next ) =>
					onChange( clampNumber( next, min, max ) )
				}
			/>
		);
	}
	return (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			className="zz-cm-number"
			type="number"
			min={ min }
			max={ max }
			label={ label }
			help={ help }
			value={ String( value ) }
			onChange={ ( next ) => onChange( clampNumber( next, min, max ) ) }
		/>
	);
}







function Flag( { country }: { country: string } ) {
	if ( ! country ) {
		return null;
	}
	return (
		<span
			className="zz-cm-flag"
			aria-hidden="true"
			
			dangerouslySetInnerHTML={ { __html: flagSvg( country ) } }
		/>
	);
}









function Badges( {
	items,
	onRemove,
	mono = false,
}: {
	items: { key: string; label: string; flag?: string }[];
	onRemove: ( key: string ) => void;
	mono?: boolean;
} ) {
	if ( ! items.length ) {
		return null;
	}
	return (
		<div className={ `zz-cm-badges${ mono ? ' is-mono' : '' }` }>
			{ items.map( ( item ) => (
				<span key={ item.key } className="zz-tag">
					{ item.flag && <Flag country={ item.flag } /> }
					<span className="zz-tag__text" title={ item.label }>
						{ item.label }
					</span>
					<button
						type="button"
						className="zz-tag__remove"
						aria-label={ sprintf(
							/* translators: %s: Item. */
							__( 'Remove %s', 'blubiq' ),
							item.label
						) }
						onClick={ () => onRemove( item.key ) }
					>
						<Icon name="x" size={ 12 } />
					</button>
				</span>
			) ) }
		</div>
	);
}
















function LinesField( {
	label,
	help,
	placeholder,
	values,
	onChange,
	validate,
	max,
	mono = false,
	type = 'text',
}: {
	label: string;
	help?: string;
	placeholder?: string;
	values: string[];
	onChange: ( values: string[] ) => void;
	validate?: ( value: string ) => string | null;
	max?: number;
	mono?: boolean;
	type?: 'text' | 'email';
} ) {
	const [ text, setText ] = useState( '' );
	const [ error, setError ] = useState( '' );
	const add = ( raw: string ) => {
		const next = [ ...values ];
		const rejected: string[] = [];
		let problem = '';
		for ( const line of raw.split( /\r?\n/ ) ) {
			const item = line.trim();
			if ( ! item || next.includes( item ) ) {
				continue;
			}
			let invalid = validate ? validate( item ) : null;
			if ( ! invalid && max && next.length >= max ) {
				invalid = sprintf(
					/* translators: %d: Maximum number of entries. */
					__( 'At most %d entries.', 'blubiq' ),
					max
				);
			}
			if ( invalid ) {
				problem = problem || invalid;
				rejected.push( item );
			} else {
				next.push( item );
			}
		}
		if ( next.length !== values.length ) {
			onChange( next );
		}
		setText( rejected.join( ' ' ) );
		setError( problem );
	};
	return (
		<div className="zz-field zz-cm-listfield">
			<span className="zz-field__label">{ label }</span>
			<Badges
				mono={ mono }
				items={ values.map( ( item ) => ( {
					key: item,
					label: item,
				} ) ) }
				onRemove={ ( item ) =>
					onChange( values.filter( ( v ) => v !== item ) )
				}
			/>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				className={ mono ? 'zz-cm-mono' : undefined }
				hideLabelFromVision
				label={ label }
				type={ type }
				placeholder={ placeholder }
				value={ text }
				onChange={ ( next ) => {
					setText( next );
					setError( '' );
				} }
				onKeyDown={ ( event ) => {
					if ( event.key === 'Enter' ) {
						event.preventDefault();
						add( text );
					}
				} }
				onPaste={ ( event ) => {
					const pasted = event.clipboardData.getData( 'text' );
					if ( /\n/.test( pasted.trim() ) ) {
						event.preventDefault();
						add( pasted );
					}
				} }
				onBlur={ () => {
					if ( text.trim() ) {
						add( text );
					}
				} }
			/>
			{ error && (
				<p className="zz-field__help is-error" role="alert">
					{ error }
				</p>
			) }
			{ help && <p className="zz-field__help">{ help }</p> }
		</div>
	);
}










function FlagChecks( {
	items,
	value,
	onChange,
}: {
	items: [ string, string ][];
	value: string[];
	onChange: ( value: string[] ) => void;
} ) {
	const id = useId();
	return (
		<div className="zz-cm-scripts zz-cm-langs">
			{ items.map( ( [ key, label ] ) => (
				<label
					key={ key }
					className="zz-cm-flagcheck"
					htmlFor={ `${ id }-${ key }` }
				>
					<input
						id={ `${ id }-${ key }` }
						type="checkbox"
						checked={ value.includes( key ) }
						onChange={ ( event ) =>
							onChange(
								event.target.checked
									? [ ...value, key ]
									: value.filter( ( v ) => v !== key )
							)
						}
					/>
					<Flag country={ languageFlag( key ) } />
					<span>{ label }</span>
				</label>
			) ) }
		</div>
	);
}

 
function Checks< T extends string >( {
	items,
	value,
	onChange,
}: {
	items: [ T, string ][];
	value: T[];
	onChange: ( value: T[] ) => void;
} ) {
	return (
		<div className="zz-cm-scripts">
			{ items.map( ( [ key, label ] ) => (
				<CheckboxControl
					key={ key }
					__nextHasNoMarginBottom
					label={ label }
					checked={ value.includes( key ) }
					onChange={ ( checked ) =>
						onChange(
							checked
								? [ ...value, key ]
								: value.filter( ( v ) => v !== key )
						)
					}
				/>
			) ) }
		</div>
	);
}






export const keyList = ( text: string ): string[] =>
	text
		.split( /\r?\n/ )
		.map( ( line ) => line.trim() )
		.filter( Boolean );

 
export const SectionContext = createContext( '' );

function Group( {
	id,
	title,
	intro,
	children,
}: {
	id: string;
	title: string;
	intro?: React.ReactNode;
	children: React.ReactNode;
} ) {
	const section = useContext( SectionContext );
	if ( section && section !== id ) {
		return null;
	}
	return (
		<section className="zz-cm-card zz-cm-group">
			<h2>{ title }</h2>
			{ intro && <p className="zz-cm-muted">{ intro }</p> }
			<div className="zz-cm-fields">{ children }</div>
		</section>
	);
}







export function sectionItems(
	view: 'area' | 'antispam'
): { key: string; label: string; icon: string }[] {
	const names: Record< string, [ string, string ] > = {
		where: [ __( 'Where it appears', 'blubiq' ), 'layout-template' ],
		reading: [ __( 'Reading', 'blubiq' ), 'eye' ],
		participation: [ __( 'Participation', 'blubiq' ), 'users' ],
		subscriptions: [ __( 'Subscriptions and privacy', 'blubiq' ), 'mail' ],
		social: [ __( 'Social login', 'blubiq' ), 'log-in' ],
		attachments: [ __( 'Attachments', 'blubiq' ), 'paperclip' ],
		inline: [ __( 'Paragraph comments', 'blubiq' ), 'pilcrow' ],
		rules: [ __( 'WordPress rules', 'blubiq' ), 'settings' ],
		antispam: [ __( 'Antispam', 'blubiq' ), 'shield' ],
		level: [ __( 'How strict', 'blubiq' ), 'sliders' ],
		scripts: [ __( 'Allowed scripts', 'blubiq' ), 'type' ],
		languages: [ __( 'Allowed languages', 'blubiq' ), 'languages' ],
		countries: [ __( 'Countries', 'blubiq' ), 'globe' ],
		content: [ __( 'Who writes and what they write', 'blubiq' ), 'pencil' ],
		learning: [ __( 'Learn and remember', 'blubiq' ), 'sparkles' ],
		digest: [ __( 'Email digest', 'blubiq' ), 'mail' ],
		other: [ __( 'More', 'blubiq' ), 'ellipsis' ],
	};
	return SECTIONS[ view ].map( ( key ) => ( {
		key,
		label: names[ key ][ 0 ],
		icon: names[ key ][ 1 ],
	} ) );
}

 
const socialSteps = ( id: string ): string => {
	if ( id === 'google' ) {
		return __(
			'In Google Cloud Console open "APIs & Services › Credentials", create an "OAuth client ID" of type "Web application" and paste the address below among the "Authorized redirect URIs". Copy the Client ID and Client secret into the fields.',
			'blubiq'
		);
	}
	if ( id === 'facebook' ) {
		return __(
			'In Meta for Developers create an app of type "Consumer", add the "Facebook Login" product and paste the address below among the "Valid OAuth Redirect URIs". The App ID and App Secret (Settings › Basic) are the Client ID and Client secret. To let everyone use it, put the app in "Live" mode.',
			'blubiq'
		);
	}
	if ( id === 'apple' ) {
		return __(
			'On Apple’s developer site (the Apple Developer Program is required) create a "Services ID" with "Sign in with Apple", add the site’s domain and paste the address below among the "Return URLs". Then in "Keys" create a key with "Sign in with Apple" and download the .p8 file. The Services ID is the Client ID; Team ID and Key ID are at the top right and next to the key.',
			'blubiq'
		);
	}
	if ( id === 'microsoft' ) {
		return __(
			'In Microsoft Entra (App registrations) create a registration with "Accounts in any organizational directory and personal Microsoft accounts", platform "Web", and paste the address below among the "Redirect URIs". The Application (client) ID is the Client ID; you create the Client secret in "Certificates & secrets" (it expires: note the date).',
			'blubiq'
		);
	}
	if ( id === 'dropbox' ) {
		return __(
			'In the Dropbox App Console create a "Scoped access" app, on the Permissions tab turn on "account_info.read" and paste the address below among the "Redirect URIs". App key and App secret are the Client ID and Client secret.',
			'blubiq'
		);
	}
	if ( id === 'github' ) {
		return __(
			'In GitHub open Settings › Developer settings › OAuth Apps, create an app and paste the address below as the "Authorization callback URL". Client ID and Client secret (Generate a new client secret) go in the fields.',
			'blubiq'
		);
	}
	return __(
		'Create an OAuth app in the provider’s console and paste the address below among the authorized redirect URIs.',
		'blubiq'
	);
};







function SocialIcon( { info }: { info: SocialInfo[ 'providers' ][ number ] } ) {
	if ( ! info.icon ) {
		return null;
	}
	
	const colors = OFFICIAL_COLORS[ info.id ];
	if ( info.id === 'microsoft' ) {
		return (
			<svg
				className="zz-cm-social__icon"
				viewBox="0 0 24 24"
				width="18"
				height="18"
				aria-hidden="true"
				focusable="false"
			>
				{ [
					[ 0, 0 ],
					[ 12.59, 0 ],
					[ 0, 12.59 ],
					[ 12.59, 12.59 ],
				].map( ( [ x, y ], index ) => (
					<rect
						key={ index }
						x={ x }
						y={ y }
						width="11.41"
						height="11.41"
						fill={ colors[ index ] }
					/>
				) ) }
			</svg>
		);
	}
	if ( colors ) {
		const pieces = info.icon.split( /(?<=Z)/i ).filter( Boolean );
		return (
			<svg
				className="zz-cm-social__icon"
				viewBox="0 0 24 24"
				width="18"
				height="18"
				aria-hidden="true"
				focusable="false"
			>
				{ pieces.map( ( d, index ) => (
					<path
						key={ index }
						fill={ colors[ index % colors.length ] }
						d={ d }
					/>
				) ) }
			</svg>
		);
	}
	return (
		<svg
			className="zz-cm-social__icon"
			viewBox="0 0 24 24"
			width="18"
			height="18"
			aria-hidden="true"
			focusable="false"
		>
			<path fill={ info.color || 'currentColor' } d={ info.icon } />
		</svg>
	);
}






const OFFICIAL_COLORS: Record< string, string[] > = {
	microsoft: [ '#F25022', '#7FBA00', '#00A4EF', '#FFB900' ],
	google: [ '#4285F4', '#34A853', '#FBBC05', '#EA4335' ],
};

 
function SocialProvider( {
	info,
	value,
	saved,
	onChange,
	agreement,
}: {
	info: SocialInfo[ 'providers' ][ number ];
	value: SocialProviderSettings;
	 
	saved: SocialProviderSettings | undefined;
	onChange: ( value: SocialProviderSettings ) => void;
	 
	agreement: boolean;
} ) {
	const typed = typeof value.secret === 'string' ? value.secret : '';
	const hasSecret =
		! value.removeSecret && ( typed !== '' || saved?.secret === true );
	
	const apple = info.id === 'apple';
	const fields = info.fields ?? [];
	
	const zenzero = value.via === 'zenzero';
	const missing = zenzero
		? ! info.zenzero || ! agreement
		: value.clientId === '' ||
			! hasSecret ||
			fields.some( ( field ) => ! value[ field ] );
	let missingNote: string = __(
		'The button appears only when Client ID and Client secret are present.',
		'blubiq'
	);
	if ( zenzero && info.zenzero ) {
		missingNote = __(
			'The button appears when you accept the data processing agreement, below, and save.',
			'blubiq'
		);
	} else if ( zenzero ) {
		missingNote = sprintf(
			/* translators: %s: Social network name. */
			__(
				'The button appears when the Zen0lab service offers login with %s: not yet for now.',
				'blubiq'
			),
			info.label
		);
	} else if ( apple ) {
		missingNote = __(
			'The button appears only when Services ID, Team ID, Key ID and the .p8 key are present.',
			'blubiq'
		);
	}
	return (
		<div className="zz-cm-social">
			<Toggle
				label={ sprintf(
					/* translators: %s: Social network name (Google, Facebook…). */
					__( 'Login with %s', 'blubiq' ),
					info.label
				) }
				icon={ <SocialIcon info={ info } /> }
				help={ socialSteps( info.id ) }
				note={
					value.enabled && missing
						? withZen0lab( missingNote )
						: undefined
				}
				checked={ value.enabled }
				onChange={ ( enabled ) => onChange( { ...value, enabled } ) }
			/>
			{ value.enabled && (
				<Choice
					label={ __( 'With which app', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'site',
							label: __( 'Your app', 'blubiq' ),
							info: __(
								'You create the app in the social network’s console (the “i” next to the name says how): on the consent page the visitor sees the name of your app.',
								'blubiq'
							),
						},
						{
							value: 'zenzero',
							label: info.zenzero
								? __( 'The Zen0lab app', 'blubiq' )
								: __(
										'The Zen0lab app (coming soon)',
										'blubiq'
									),
							info: sprintf(
								/* translators: %s: Social network name. */
								__(
									'No app to create: consent is requested by the Zen0lab app, and on the %s page the visitor sees “Zen0lab”. Name, email and photo pass for a moment through the Zen0lab service, which forwards them to the site signed without saving them: Zen0lab processes them on your behalf (data processor), under the agreement below. The bqLegal privacy policy writes this on its own; with another policy, add it yourself.',
									'blubiq'
								),
								info.label
							),
						},
					] }
					value={ zenzero ? 'zenzero' : 'site' }
					onChange={ ( via ) =>
						onChange( {
							...value,
							via: via === 'zenzero' ? 'zenzero' : 'site',
						} )
					}
				/>
			) }
			{ value.enabled && ! zenzero && (
				<>
					<p className="zz-cm-muted">
						{ info.docsUrl && (
							<a
								href={ info.docsUrl }
								target="_blank"
								rel="noreferrer noopener"
							>
								{ sprintf(
									/* translators: %s: Social network name. */
									__( 'Open the %s console', 'blubiq' ),
									info.label
								) }
							</a>
						) }
					</p>
					<div className="zz-cm-social__address">
						<CopyField
							label={ __( 'Redirect address', 'blubiq' ) }
							what={ __( 'the address', 'blubiq' ) }
							text={ info.redirectUri }
						/>
						<p className="zz-px-muted">
							{ __(
								'To copy into the console, identical character by character. It changes if you change the site address or the permalinks.',
								'blubiq'
							) }
						</p>
					</div>
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={
							apple
								? __( 'Services ID (Client ID)', 'blubiq' )
								: __( 'Client ID', 'blubiq' )
						}
						autoComplete="off"
						value={ value.clientId }
						onChange={ ( clientId ) =>
							onChange( { ...value, clientId } )
						}
					/>
					{ fields.length > 0 && (
						<div className="zz-cm-pair">
							{ fields.map( ( field ) => (
								<TextControl
									key={ field }
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									label={
										field === 'teamId'
											? __( 'Team ID', 'blubiq' )
											: __( 'Key ID', 'blubiq' )
									}
									autoComplete="off"
									value={ value[ field ] ?? '' }
									onChange={ ( next ) =>
										onChange( {
											...value,
											[ field ]: next.toUpperCase(),
										} )
									}
								/>
							) ) }
						</div>
					) }
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="password"
						label={
							apple
								? __( 'Private key (.p8 file)', 'blubiq' )
								: __( 'Client secret', 'blubiq' )
						}
						autoComplete="new-password"
						placeholder={ hasSecret ? '••••••••••••' : '' }
						help={
							hasSecret
								? __(
										'Set. It can’t be read back: enter a new one only to change it.',
										'blubiq'
									)
								: __(
										'Not set. The secret is saved encrypted and never leaves the server.',
										'blubiq'
									)
						}
						value={ typed }
						onChange={ ( secret ) =>
							onChange( {
								...value,
								secret:
									secret === ''
										? saved?.secret === true
										: secret,
								removeSecret: false,
							} )
						}
					/>
					{ hasSecret && (
						<Button
							variant="link"
							isDestructive
							onClick={ () =>
								onChange( {
									...value,
									secret: false,
									removeSecret: true,
								} )
							}
						>
							{ __( 'Remove the secret', 'blubiq' ) }
						</Button>
					) }
				</>
			) }
		</div>
	);
}






function AgreementBox( {
	state,
	form,
	setForm,
}: Pick< ViewProps, 'state' | 'form' | 'setForm' > ) {
	const agreement = state.agreement;
	const providers = form.settings.social.providers;
	const saved = state.settings.social.providers;
	const onZenzero = ( p: SocialProviderSettings | undefined ) =>
		!! p?.enabled && p.via === 'zenzero';
	const used = Object.values( providers ).some( onZenzero );
	
	const added = Object.entries( providers ).some(
		( [ id, p ] ) => onZenzero( p ) && ! onZenzero( saved[ id ] )
	);
	const ticked = form.agreement === agreement.version;
	const link = (
		<a href={ agreement.url } target="_blank" rel="noreferrer noopener">
			{ agreement.current
				? __( 'Review the agreement', 'blubiq' )
				: __( 'Read the full agreement', 'blubiq' ) }
		</a>
	);
	return (
		<Collapse open={ used }>
			<section className="zz-cm-dpa" aria-labelledby="zz-cm-dpa-title">
				<h3 id="zz-cm-dpa-title" className="zz-cm-dpa__title">
					{ agreement.title }
				</h3>
				{ agreement.current && agreement.accepted ? (
					<p className="zz-cm-dpa__ok">
						{ sprintf(
							/* translators: 1: User name, 2: Date, 3: Version. */
							__(
								'Agreement accepted by %1$s on %2$s (version %3$s).',
								'blubiq'
							),
							agreement.accepted.userName,
							agreement.accepted.dateLabel,
							agreement.accepted.version
						) }{ ' ' }
						{ link }
					</p>
				) : (
					<>
						<p className="zz-cm-muted">
							{ agreement.inForce
								? withZen0lab(
										sprintf(
											/* translators: %s: Agreement version. */
											__(
												'There is a new version of the agreement (%s). Social networks already on the Zen0lab app keep working; to move others it must be accepted.',
												'blubiq'
											),
											agreement.version
										)
									)
								: withZen0lab(
										__(
											'With the Zen0lab app the commenter’s profile passes for a moment through the Zen0lab service, which processes it on your behalf: a written agreement is required (art. 28 GDPR). In short:',
											'blubiq'
										)
									) }
						</p>
						<ul className="zz-cm-dpa__list">
							{ agreement.essentials.map( ( point ) => (
								<li key={ point }>{ point }</li>
							) ) }
						</ul>
						<p className="zz-cm-dpa__link">{ link }</p>
						<CheckboxControl
							__nextHasNoMarginBottom
							label={ __(
								'I accept the data processing agreement on behalf of the site owner',
								'blubiq'
							) }
							checked={ ticked }
							onChange={ ( checked ) =>
								setForm( {
									...form,
									agreement: checked ? agreement.version : '',
								} )
							}
						/>
						<Collapse open={ added && ! ticked }>
							<p className="zz-cm-dpa__need">
								{ withZen0lab(
									__(
										'Without the agreement, “Save” won’t move these social networks to the Zen0lab app.',
										'blubiq'
									)
								) }
							</p>
						</Collapse>
					</>
				) }
			</section>
		</Collapse>
	);
}

 
function SocialGroup( { state, form, setForm }: ViewProps ) {
	const s = form.settings;
	const social = s.social;
	const set = ( next: SocialSettings ) =>
		setForm( { ...form, settings: { ...s, social: next } } );
	
	const agreement =
		state.agreement.inForce || form.agreement === state.agreement.version;
	return (
		<Group
			id="social"
			title={ __( 'Social login', 'blubiq' ) }
			intro={ withZen0lab(
				__(
					'Commenters can log in with Google, Facebook, Apple, Microsoft, Dropbox or GitHub: name and email arrive verified and the comment carries the "Verified with" mark. For each social network you use an app you created in its console (the “i” next to each one says how) or, when the Zen0lab service offers it, the Zen0lab app, with nothing to create. It never links to a site user by email.',
					'blubiq'
				)
			) }
		>
			{ ! state.social.https && (
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'The site isn’t on https: social networks accept addresses without https only for testing (localhost), and Apple not even there.',
						'blubiq'
					) }
				</Notice>
			) }
			{ state.social.providers.map( ( info ) => (
				<SocialProvider
					key={ info.id }
					info={ info }
					value={
						social.providers[ info.id ] ?? {
							enabled: false,
							clientId: '',
							secret: false,
						}
					}
					saved={ state.settings.social.providers[ info.id ] }
					agreement={ agreement }
					onChange={ ( provider ) =>
						set( {
							...social,
							providers: {
								...social.providers,
								[ info.id ]: provider,
							},
						} )
					}
				/>
			) ) }
			<AgreementBox state={ state } form={ form } setForm={ setForm } />
			<NumberField
				label={ __( 'Days the login stays valid', 'blubiq' ) }
				info={ __(
					'The login cookie expires after this many days (1 to 90) or with "Log out".',
					'blubiq'
				) }
				value={ social.sessionDays }
				min={ 1 }
				max={ 90 }
				onChange={ ( sessionDays ) =>
					set( { ...social, sessionDays } )
				}
			/>
			<Toggle
				label={ __( 'Social profile photo', 'blubiq' ) }
				help={ __(
					'Off: colored initials, no data to third parties. On: whoever views the page downloads the photo from the social network’s server (Apple and Microsoft don’t provide it).',
					'blubiq'
				) }
				checked={ social.avatars }
				onChange={ ( avatars ) => set( { ...social, avatars } ) }
			/>
			<div className="zz-cm-create-users">
				<Choice
					label={ __(
						'Create a site user on first login',
						'blubiq'
					) }
					help={ __(
						'Off by default: social login is only for commenting. Created users only have the Subscriber role and are linked to the social ID (never to the email: if the email already belongs to a user, none is created and no one logs in).',
						'blubiq'
					) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{ value: 'off', label: __( 'Never', 'blubiq' ) },
						{
							value: 'registration',
							label: state.social.registrationOpen
								? __(
										'If registration is open (right now it is)',
										'blubiq'
									)
								: __(
										'If registration is open (right now it isn’t)',
										'blubiq'
									),
						},
						{
							value: 'always',
							label: __( 'Always', 'blubiq' ),
						},
					] }
					value={ social.createUsers }
					onChange={ ( createUsers ) =>
						set( {
							...social,
							createUsers:
								createUsers as SocialSettings[ 'createUsers' ],
						} )
					}
				/>
			</div>
		</Group>
	);
}

 
export function AreaView( props: ViewProps ) {
	const { state, config, form, setForm } = props;
	const s = form.settings;
	const set =
		< K extends keyof CommentSettings >( key: K ) =>
		( value: CommentSettings[ K ] ) =>
			setForm( { ...form, settings: { ...s, [ key ]: value } } );
	const files =
		< K extends keyof AttachmentSettings >( key: K ) =>
		( value: AttachmentSettings[ K ] ) =>
			setForm( {
				...form,
				settings: {
					...s,
					attachments: { ...s.attachments, [ key ]: value },
				},
			} );
	const para =
		< K extends keyof InlineSettings >( key: K ) =>
		( value: InlineSettings[ K ] ) =>
			setForm( {
				...form,
				settings: { ...s, inline: { ...s.inline, [ key ]: value } },
			} );
	const who = [
		{ value: 'all', label: __( 'All', 'blubiq' ) },
		{
			value: 'users',
			label: __( 'Only logged-in users', 'blubiq' ),
		},
	];
	const rule =
		< K extends keyof WordPressRules >( key: K ) =>
		( value: WordPressRules[ K ] ) =>
			setForm( {
				...form,
				wordpress: { ...form.wordpress, [ key ]: value },
			} );
	return (
		<SectionContext.Provider value={ props.section }>
			<Group
				id="where"
				title={ __( 'Where it appears', 'blubiq' ) }
				intro={ __(
					'In builder pages and templates you place the area with the Comments widget. Here you choose whether to use it also in theme posts and under "Post" templates that don’t have the widget.',
					'blubiq'
				) }
			>
				<Toggle
					label={ __(
						'blubiq area in place of the theme’s',
						'blubiq'
					) }
					help={ __(
						'Off: the theme’s comments stay, protected by the blubiq antispam.',
						'blubiq'
					) }
					note={
						state.conflict
							? sprintf(
									/* translators: %s: Plugin name. */
									__(
										'With %s active, its area applies.',
										'blubiq'
									),
									state.conflict
								)
							: undefined
					}
					checked={ s.enabled }
					onChange={ set( 'enabled' ) }
				/>
			</Group>

			<Group id="reading" title={ __( 'Reading', 'blubiq' ) }>
				<Choice
					label={ __( 'Order', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'newest',
							label: __( 'Newest', 'blubiq' ),
						},
						{
							value: 'oldest',
							label: __( 'Oldest', 'blubiq' ),
						},
						{
							value: 'popular',
							label: __( 'Most voted', 'blubiq' ),
						},
						{
							value: 'discussed',
							label: __( 'Most discussed', 'blubiq' ),
						},
					] }
					value={ s.order }
					onChange={ ( value ) =>
						set( 'order' )( value as CommentSettings[ 'order' ] )
					}
				/>
				<NumberField
					label={ __( 'Comments at a time', 'blubiq' ) }
					help={ __(
						'The others with "Load more comments".',
						'blubiq'
					) }
					value={ s.perPage }
					min={ 1 }
					max={ 50 }
					onChange={ set( 'perPage' ) }
				/>
				<Choice
					label={ __( 'More comments', 'blubiq' ) }
					help={ __(
						'On scroll: they arrive on their own at the bottom of the page. The Comments widget can choose otherwise.',
						'blubiq'
					) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'button',
							label: __( 'With the button', 'blubiq' ),
						},
						{
							value: 'scroll',
							label: _x(
								'On scroll',
								'settings, while scrolling',
								'blubiq'
							),
						},
					] }
					value={ s.loadMode }
					onChange={ ( value ) =>
						set( 'loadMode' )(
							value as CommentSettings[ 'loadMode' ]
						)
					}
				/>
				<Choice
					label={ __( 'Avatar', 'blubiq' ) }
					help={
						s.avatars === 'gravatar'
							? __(
									'Gravatar receives the fingerprint of the commenter’s email: mention it in the privacy policy.',
									'blubiq'
								)
							: __(
									'Colored initials send data to no one.',
									'blubiq'
								)
					}
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'initials',
							label: __( 'Initials', 'blubiq' ),
						},
						{ value: 'gravatar', label: 'Gravatar' },
						{
							value: 'none',
							label: __( 'None', 'blubiq' ),
						},
					] }
					value={ s.avatars }
					onChange={ ( value ) =>
						set( 'avatars' )(
							value as CommentSettings[ 'avatars' ]
						)
					}
				/>
				<Toggle
					label={ __( 'New comments without reloading', 'blubiq' ) }
					help={ __(
						'While the page is open, "2 new comments" appears (checked every minute).',
						'blubiq'
					) }
					checked={ s.liveUpdates }
					onChange={ set( 'liveUpdates' ) }
				/>
				<Toggle
					label={ __( '"New" badge since the last visit', 'blubiq' ) }
					help={ __(
						'Returning visitors see which comments arrived afterwards, and how many. The browser remembers it, without cookies.',
						'blubiq'
					) }
					checked={ s.highlightNew }
					onChange={ set( 'highlightNew' ) }
				/>
				<Toggle
					label={ __( 'Search in comments', 'blubiq' ) }
					help={ __(
						'It appears when there are more than three comments.',
						'blubiq'
					) }
					checked={ s.search }
					onChange={ set( 'search' ) }
				/>
				<Toggle
					label={ __( 'Shorten long comments', 'blubiq' ) }
					help={ __( 'With "Read more" to open them.', 'blubiq' ) }
					checked={ s.collapseLong }
					onChange={ set( 'collapseLong' ) }
				/>
				<Toggle
					label={ __( 'Replies collapsed at first', 'blubiq' ) }
					help={ __(
						'Conversations are visible, replies with a click. Useful for long discussions.',
						'blubiq'
					) }
					checked={ s.repliesCollapsed }
					onChange={ set( 'repliesCollapsed' ) }
				/>
				<Toggle
					label={ __( 'Comments bubble', 'blubiq' ) }
					help={ __(
						'A button at the bottom with the number of comments, while reading the post: it leads to the area.',
						'blubiq'
					) }
					checked={ s.bubble }
					onChange={ set( 'bubble' ) }
				/>
			</Group>

			<Group id="participation" title={ __( 'Participation', 'blubiq' ) }>
				<Choice
					label={ __( 'Votes', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'both',
							label: __( 'Like and dislike', 'blubiq' ),
						},
						{
							value: 'up',
							label: __( 'Like only', 'blubiq' ),
						},
						{
							value: 'off',
							label: __( 'None', 'blubiq' ),
						},
					] }
					value={ s.voting }
					onChange={ ( value ) =>
						set( 'voting' )( value as CommentSettings[ 'voting' ] )
					}
				/>
				{ s.voting !== 'off' && (
					<Toggle
						label={ __( 'Visitors can vote too', 'blubiq' ) }
						help={ __(
							'Without logging in. From the same connection at most three votes per comment count.',
							'blubiq'
						) }
						checked={ s.guestVotes }
						onChange={ set( 'guestVotes' ) }
					/>
				) }
				<NumberField
					label={ __(
						'Minutes to edit or delete your own comment',
						'blubiq'
					) }
					help={ __(
						'0 = never. From the same browser it was written with, or when logged in to the site.',
						'blubiq'
					) }
					value={ s.editMinutes }
					min={ 0 }
					max={ 1440 }
					onChange={ set( 'editMinutes' ) }
				/>
				<Toggle
					label={ __( 'Bold, italic, code and quotes', 'blubiq' ) }
					checked={ s.toolbar }
					onChange={ set( 'toolbar' ) }
				/>
				<Toggle
					label={ __( '"Website" field', 'blubiq' ) }
					help={ __(
						'Off by default: it’s the field spam likes best.',
						'blubiq'
					) }
					checked={ s.website }
					onChange={ set( 'website' ) }
				/>
				<Toggle
					label={ __( 'Star rating of the content', 'blubiq' ) }
					help={ __(
						'Above the comments, from 1 to 5 stars with the average. In builder pages there is also the Rating widget.',
						'blubiq'
					) }
					checked={ s.rating }
					onChange={ set( 'rating' ) }
				/>
				<Toggle
					label={ __( 'Share a comment', 'blubiq' ) }
					help={ __(
						'WhatsApp, Facebook, X, LinkedIn, email or copied link; on mobile the system share menu.',
						'blubiq'
					) }
					checked={ s.share }
					onChange={ set( 'share' ) }
				/>
				<Toggle
					label={ __( 'Visitor reports', 'blubiq' ) }
					checked={ s.reports }
					onChange={ set( 'reports' ) }
				/>
				{ s.reports && (
					<NumberField
						label={ __( 'Reports before moderation', 'blubiq' ) }
						help={ __(
							'The comment is hidden and the moderator receives the WordPress email.',
							'blubiq'
						) }
						value={ s.reportThreshold }
						min={ 1 }
						max={ 50 }
						onChange={ set( 'reportThreshold' ) }
					/>
				) }
				<div className="zz-cm-pair">
					<NumberField
						label={ __( 'Minimum characters', 'blubiq' ) }
						value={ s.minLength }
						min={ 1 }
						max={ 1000 }
						onChange={ set( 'minLength' ) }
					/>
					<NumberField
						label={ __( 'Maximum characters', 'blubiq' ) }
						value={ s.maxLength }
						min={ 50 }
						max={ 65000 }
						onChange={ set( 'maxLength' ) }
					/>
				</div>
			</Group>

			<Group
				id="subscriptions"
				title={ __( 'Subscriptions and privacy', 'blubiq' ) }
			>
				<Toggle
					label={ __( 'Email subscriptions', 'blubiq' ) }
					help={ __(
						'"Notify me when someone replies", "For every new comment" and "Follow the discussion", with address confirmation.',
						'blubiq'
					) }
					checked={ s.subscriptions }
					onChange={ set( 'subscriptions' ) }
				/>
				<Toggle
					label={ __( 'Privacy consent checkbox', 'blubiq' ) }
					help={ __(
						'Required for those who comment without logging in, with the link to your privacy policy.',
						'blubiq'
					) }
					checked={ s.consent }
					onChange={ set( 'consent' ) }
				/>
				{ s.consent && (
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Consent text', 'blubiq' ) }
						help={ __(
							'Empty: the default text. The link to the privacy policy (Settings › Privacy) is added on its own.',
							'blubiq'
						) }
						placeholder={ __(
							'I have read the privacy policy and consent to the storage of my data to publish the comment.',
							'blubiq'
						) }
						value={ s.consentText }
						onChange={ set( 'consentText' ) }
					/>
				) }
			</Group>

			<SocialGroup { ...props } />

			<Group
				id="attachments"
				title={ __( 'Attachments', 'blubiq' ) }
				intro={ __(
					'Anyone who comments or replies can attach images and, if you want, PDFs. Files are in a closed uploads folder and open only from the site; those of a pending comment aren’t public until you approve it.',
					'blubiq'
				) }
			>
				<Toggle
					label={ __(
						'Attachments on comments and replies',
						'blubiq'
					) }
					help={ __(
						'Off by default. Every file is checked by the server (real type, size) and images are re-encoded; a comment with attachments goes through the same antispam as the others.',
						'blubiq'
					) }
					checked={ s.attachments.enabled }
					onChange={ files( 'enabled' ) }
				/>
				{ s.attachments.enabled && (
					<>
						<Choice
							label={ __( 'Who can attach', 'blubiq' ) }
							variant="segmented"
							allowUnset={ false }
							options={ who }
							value={ s.attachments.who }
							onChange={ ( value ) =>
								files( 'who' )(
									value as AttachmentSettings[ 'who' ]
								)
							}
						/>
						<div className="zz-cm-pair">
							<NumberField
								label={ __( 'Files per comment', 'blubiq' ) }
								value={ s.attachments.maxFiles }
								min={ 1 }
								max={ 10 }
								onChange={ files( 'maxFiles' ) }
							/>
							<NumberField
								label={ __( 'Maximum size (MB)', 'blubiq' ) }
								help={ sprintf(
									/* translators: %d: Megabytes the server accepts. */
									__(
										'The server accepts files up to %d MB.',
										'blubiq'
									),
									state.server.maxUploadMb
								) }
								value={ s.attachments.maxSizeMb }
								min={ 1 }
								max={ Math.max( 1, state.server.maxUploadMb ) }
								onChange={ files( 'maxSizeMb' ) }
							/>
						</div>
						<Checks< AttachmentType >
							items={ [
								[ 'jpg', 'JPG' ],
								[ 'png', 'PNG' ],
								[ 'gif', 'GIF' ],
								[ 'webp', 'WebP' ],
								[ 'pdf', 'PDF' ],
							] }
							value={ s.attachments.types }
							onChange={ ( value ) =>
								
								files( 'types' )(
									value.length ? value : s.attachments.types
								)
							}
						/>
					</>
				) }
			</Group>

			<Group
				id="inline"
				title={ __( 'Paragraph comments', 'blubiq' ) }
				intro={ __(
					'Hovering over a paragraph of the post shows a button with the number of comments, and the reader comments on that very paragraph. The comment stays in the normal discussion, with "On: “…”".',
					'blubiq'
				) }
			>
				<Toggle
					label={ __( 'Comments on post paragraphs', 'blubiq' ) }
					help={ __(
						'Off by default. They apply to the post text (WordPress editor or a template’s Content field), not to the text blocks of a page built with the builder.',
						'blubiq'
					) }
					checked={ s.inline.enabled }
					onChange={ para( 'enabled' ) }
				/>
				{ s.inline.enabled && (
					<>
						<Checks< string >
							items={ state.server.postTypes.map(
								( type ) =>
									[ type.name, type.label ] as [
										string,
										string,
									]
							) }
							value={ s.inline.postTypes }
							onChange={ para( 'postTypes' ) }
						/>
						<Choice
							label={ __(
								'Who can comment on a paragraph',
								'blubiq'
							) }
							variant="segmented"
							allowUnset={ false }
							options={ who }
							value={ s.inline.who }
							onChange={ ( value ) =>
								para( 'who' )(
									value as InlineSettings[ 'who' ]
								)
							}
						/>
					</>
				) }
			</Group>

			<Group
				id="rules"
				title={ __( 'WordPress rules', 'blubiq' ) }
				intro={ __(
					'They apply to all comments, as in Settings › Discussion.',
					'blubiq'
				) }
			>
				<Toggle
					label={ __( 'Approve every comment manually', 'blubiq' ) }
					checked={ form.wordpress.moderation }
					onChange={ rule( 'moderation' ) }
				/>
				<Toggle
					label={ __(
						'Anyone with an already approved comment doesn’t wait',
						'blubiq'
					) }
					checked={ form.wordpress.previouslyApproved }
					onChange={ rule( 'previouslyApproved' ) }
				/>
				<Toggle
					label={ __( 'Name and email required', 'blubiq' ) }
					checked={ form.wordpress.requireNameEmail }
					onChange={ rule( 'requireNameEmail' ) }
				/>
				<Toggle
					label={ __( 'Only logged-in users can comment', 'blubiq' ) }
					checked={ form.wordpress.registration }
					onChange={ rule( 'registration' ) }
				/>
				<NumberField
					label={ __( 'Reply levels', 'blubiq' ) }
					help={ __( '1 = no nested replies.', 'blubiq' ) }
					value={ form.wordpress.threadDepth }
					min={ 1 }
					max={ 10 }
					onChange={ rule( 'threadDepth' ) }
				/>
				<NumberField
					label={ __(
						'Links beyond which it waits for moderation',
						'blubiq'
					) }
					help={ __(
						'WordPress rule, before the antispam. 0 = no limit.',
						'blubiq'
					) }
					value={ form.wordpress.maxLinks }
					min={ 0 }
					max={ 50 }
					onChange={ rule( 'maxLinks' ) }
				/>
				{   }
				<TagField
					label={ __( 'Words that send to moderation', 'blubiq' ) }
					info={ __(
						'Words, names, emails, URLs or IPs: type and press Enter. It also applies inside words ("press" finds "WordPress").',
						'blubiq'
					) }
					lines
					editable
					values={ keyList( form.wordpress.moderationKeys ) }
					onChange={ ( values ) =>
						rule( 'moderationKeys' )( values.join( '\n' ) )
					}
				/>
				<TagField
					label={ __(
						'Banned words: the comment goes to the trash',
						'blubiq'
					) }
					info={ __(
						'Type and press Enter, as above. For more precise rules (whole word, regular expressions) use the Antispam rules.',
						'blubiq'
					) }
					lines
					editable
					values={ keyList( form.wordpress.disallowedKeys ) }
					onChange={ ( values ) =>
						rule( 'disallowedKeys' )( values.join( '\n' ) )
					}
				/>
				<p className="zz-cm-all-rules">
					<a
						className="button zz-button-soft"
						href={ config.urls.discussion }
					>
						{ __( 'All rules', 'blubiq' ) }
					</a>
				</p>
			</Group>
		</SectionContext.Provider>
	);
}

 
const scripts = (): [ string, string ][] => [
	[ 'latin', __( 'Latin (Italian, English…)', 'blubiq' ) ],
	[ 'cyrillic', __( 'Cyrillic', 'blubiq' ) ],
	[ 'greek', __( 'Greek', 'blubiq' ) ],
	[ 'arabic', __( 'Arabic', 'blubiq' ) ],
	[ 'hebrew', __( 'Hebrew', 'blubiq' ) ],
	[ 'han', __( 'Chinese', 'blubiq' ) ],
	[ 'japanese', __( 'Japanese', 'blubiq' ) ],
	[ 'hangul', __( 'Korean', 'blubiq' ) ],
	[ 'devanagari', __( 'Devanagari (Hindi)', 'blubiq' ) ],
	[ 'thai', __( 'Thai', 'blubiq' ) ],
];

 
const languages = (): [ string, string ][] => [
	[ 'it', __( 'Italian', 'blubiq' ) ],
	[ 'en', __( 'English', 'blubiq' ) ],
	[ 'es', __( 'Spanish', 'blubiq' ) ],
	[ 'fr', __( 'French', 'blubiq' ) ],
	[ 'de', __( 'German', 'blubiq' ) ],
	[ 'pt', __( 'Portuguese', 'blubiq' ) ],
	[ 'nl', __( 'Dutch', 'blubiq' ) ],
	[ 'pl', __( 'Polish', 'blubiq' ) ],
	[ 'ro', __( 'Romanian', 'blubiq' ) ],
	[ 'ca', __( 'Catalan', 'blubiq' ) ],
	[ 'sv', __( 'Swedish', 'blubiq' ) ],
	[ 'da', __( 'Danish', 'blubiq' ) ],
	[ 'fi', __( 'Finnish', 'blubiq' ) ],
	[ 'cs', __( 'Czech', 'blubiq' ) ],
	[ 'hr', __( 'Croatian', 'blubiq' ) ],
	[ 'hu', __( 'Hungarian', 'blubiq' ) ],
	[ 'tr', __( 'Turkish', 'blubiq' ) ],
	[ 'el', __( 'Greek', 'blubiq' ) ],
	[ 'ru', __( 'Russian', 'blubiq' ) ],
	[ 'uk', __( 'Ukrainian', 'blubiq' ) ],
	[ 'bg', __( 'Bulgarian', 'blubiq' ) ],
];

 
const deleteReasons = (): [ DeleteReason, string ][] => [
	[ 'honeypot', __( 'Honeypot field filled in', 'blubiq' ) ],
	[ 'bbcode', __( 'BBCode links ([url=…])', 'blubiq' ) ],
	[ 'known_email', __( 'Email already marked as spam', 'blubiq' ) ],
	[ 'pattern', __( 'Typical spam phrases', 'blubiq' ) ],
	[ 'custom_rule', __( 'One of your rules', 'blubiq' ) ],
	[ 'country', __( 'Country not allowed', 'blubiq' ) ],
	[ 'language', __( 'Language not allowed', 'blubiq' ) ],
	[ 'script', __( 'Alphabet not allowed', 'blubiq' ) ],
	[ 'disposable', __( 'Disposable email', 'blubiq' ) ],
	[ 'email_domain', __( 'Email domain doesn’t exist', 'blubiq' ) ],
];

 
export function AntispamView( {
	state,
	config,
	form,
	setForm,
	section,
}: ViewProps ) {
	const a = form.settings.antispam;
	const set =
		< K extends keyof AntispamSettings >( key: K ) =>
		( value: AntispamSettings[ K ] ) =>
			setForm( {
				...form,
				settings: {
					...form.settings,
					antispam: { ...a, [ key ]: value },
				},
			} );
	const levels: Record< AntispamSettings[ 'level' ], string > = {
		relaxed: __(
			'Stops only obvious spam: moderation from 55 points, spam from 90.',
			'blubiq'
		),
		balanced: __(
			'Recommended: moderation from 40 points, spam from 70.',
			'blubiq'
		),
		strict: __(
			'When in doubt it waits for a moderator: moderation from 30 points, spam from 55.',
			'blubiq'
		),
	};
	return (
		<SectionContext.Provider value={ section }>
			<Group
				id="antispam"
				title={ __( 'Comment antispam', 'blubiq' ) }
				intro={ __(
					'Everything works on your site, without external services. Each comment gets points for suspicious signals (links, hurry, honeypot, spammers already seen…) and loses them for good ones (site login, already approved comments). In the Comments list the Antispam column says why.',
					'blubiq'
				) }
			>
				<Toggle
					label={ __( 'Antispam on', 'blubiq' ) }
					help={ __(
						'For all comments: blubiq area, theme form, reviews, apps.',
						'blubiq'
					) }
					checked={ a.enabled }
					onChange={ set( 'enabled' ) }
				/>
			</Group>

			<Group id="level" title={ __( 'How strict', 'blubiq' ) }>
				<Choice
					label={ __( 'Strictness', 'blubiq' ) }
					help={ levels[ a.level ] }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'relaxed',
							label: __( 'Tolerant', 'blubiq' ),
						},
						{
							value: 'balanced',
							label: _x(
								'Balanced',
								'settings views, feminine',
								'blubiq'
							),
						},
						{
							value: 'strict',
							label: __( 'Strict', 'blubiq' ),
						},
					] }
					value={ a.level }
					onChange={ ( value ) =>
						set( 'level' )( value as AntispamSettings[ 'level' ] )
					}
				/>
				<Choice
					label={ __( 'Obvious spam', 'blubiq' ) }
					help={ __(
						'As in Antispam Bee: sure spam can be deleted right away, without filling the Spam folder. What counts as obvious you choose below.',
						'blubiq'
					) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'discard',
							label: __( 'Don’t save it', 'blubiq' ),
						},
						{
							value: 'spam',
							label: __( 'As spam', 'blubiq' ),
						},
					] }
					value={ a.obvious }
					onChange={ ( value ) =>
						set( 'obvious' )(
							value as AntispamSettings[ 'obvious' ]
						)
					}
				/>
				<Checks
					items={ deleteReasons() }
					value={ a.deleteReasons }
					onChange={ set( 'deleteReasons' ) }
				/>
				<div className="zz-cm-pair">
					<NumberField
						label={ __( 'Minimum seconds to write', 'blubiq' ) }
						value={ a.minSeconds }
						min={ 0 }
						max={ 60 }
						onChange={ set( 'minSeconds' ) }
					/>
					<NumberField
						label={ __( 'Maximum links', 'blubiq' ) }
						value={ a.maxLinks }
						min={ 0 }
						max={ 20 }
						onChange={ set( 'maxLinks' ) }
					/>
					<NumberField
						label={ __(
							'Comments per IP in 10 minutes',
							'blubiq'
						) }
						help={ __( '0 = no limit.', 'blubiq' ) }
						value={ a.rateLimit }
						min={ 0 }
						max={ 100 }
						onChange={ set( 'rateLimit' ) }
					/>
				</div>
			</Group>

			<Group
				id="scripts"
				title={ __( 'Allowed scripts', 'blubiq' ) }
				intro={ __(
					'A comment written almost entirely in another alphabet gets points. No box = no check.',
					'blubiq'
				) }
			>
				<Checks
					items={ scripts() }
					value={ a.scripts }
					onChange={ set( 'scripts' ) }
				/>
			</Group>

			<Group
				id="languages"
				title={ __( 'Allowed languages', 'blubiq' ) }
				intro={ __(
					'Like Antispam Bee: a long enough comment in another language gets points. The language is recognized on your server, from the most common words. No box = no check.',
					'blubiq'
				) }
			>
				<FlagChecks
					items={ languages() }
					value={ a.languages }
					onChange={ set( 'languages' ) }
				/>
				{ state.language &&
					languages().some( ( [ key ] ) => key === state.language ) &&
					! changed( a.languages, [ state.language ] ) && (
						<p>
							<Button
								variant="secondary"
								onClick={ () =>
									set( 'languages' )( [ state.language ] )
								}
							>
								{ __( 'Only the site’s language', 'blubiq' ) }
							</Button>
						</p>
					) }
			</Group>

			<Group
				id="countries"
				title={ __( 'Countries', 'blubiq' ) }
				intro={ __(
					'The commenter’s country comes from Cloudflare or another CDN headers, without external services.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'Country check', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'off',
							label: __( 'None', 'blubiq' ),
						},
						{
							value: 'allow',
							label: __( 'Only these countries', 'blubiq' ),
						},
						{
							value: 'block',
							label: __( 'All except these', 'blubiq' ),
						},
					] }
					value={ a.countryMode }
					onChange={ ( value ) =>
						set( 'countryMode' )(
							value as AntispamSettings[ 'countryMode' ]
						)
					}
				/>
				{ a.countryMode !== 'off' && (
					<CountriesField
						label={ __( 'Countries', 'blubiq' ) }
						locale={ config.locale }
						help={
							state.country
								? sprintf(
										/* translators: %s: Country code, e.g. IT. */
										__(
											'The country arrives: yours right now is %s.',
											'blubiq'
										),
										state.country
									)
								: __(
										'On this site the country doesn’t arrive right now: while it’s missing, the check does nothing.',
										'blubiq'
									)
						}
						value={ a.countries }
						onChange={ set( 'countries' ) }
					/>
				) }
			</Group>

			<Group
				id="content"
				title={ __( 'Who writes and what they write', 'blubiq' ) }
			>
				<Toggle
					label={ __( 'Typical spam phrases', 'blubiq' ) }
					help={ __(
						'Drugs, casinos, SEO services, shortened links, "targeted visitors"…: recognized from day one, before the filter has learned.',
						'blubiq'
					) }
					checked={ a.patterns }
					onChange={ set( 'patterns' ) }
				/>
				<Toggle
					label={ __( 'Disposable email', 'blubiq' ) }
					help={ __(
						'Temporary addresses (Mailinator, YOPmail…), from a list in the plugin.',
						'blubiq'
					) }
					checked={ a.disposable }
					onChange={ set( 'disposable' ) }
				/>
				<Toggle
					label={ __( 'The email domain must exist', 'blubiq' ) }
					help={ __(
						'Your server asks DNS whether the domain receives email. No data goes to external services.',
						'blubiq'
					) }
					checked={ a.emailDomain }
					onChange={ set( 'emailDomain' ) }
				/>
				<Toggle
					label={ __( 'Trust people with a Gravatar', 'blubiq' ) }
					help={ __(
						'Like Antispam Bee: anyone with a Gravatar photo loses a few points. Gravatar receives the fingerprint of the email: mention it in the privacy policy.',
						'blubiq'
					) }
					checked={ a.gravatar }
					onChange={ set( 'gravatar' ) }
				/>
				<LinesField
					label={ __( 'Your rules', 'blubiq' ) }
					help={ __(
						'Type a rule and press Enter: a word or phrase, or a regular expression between slashes (/casin[oò]/i). They apply to text, name, email and site; matches get 80 points.',
						'blubiq'
					) }
					placeholder={ '/\\bcrypto\\s+profit/i' }
					mono
					max={ 200 }
					validate={ ( rule ) =>
						rule.length > 200
							? __( 'At most 200 characters.', 'blubiq' )
							: null
					}
					values={ a.rules ? a.rules.split( '\n' ) : [] }
					onChange={ ( rules ) =>
						set( 'rules' )( rules.join( '\n' ) )
					}
				/>
			</Group>

			<Group id="learning" title={ __( 'Learn and remember', 'blubiq' ) }>
				<Toggle
					label={ __( 'Learn from your decisions', 'blubiq' ) }
					help={ __(
						'When you mark a comment as spam or approve it, the filter learns its words and remembers who wrote it.',
						'blubiq'
					) }
					checked={ a.learning }
					onChange={ set( 'learning' ) }
				/>
				<Toggle
					label={ __( 'blubiq shared antispam', 'blubiq' ) }
					help={ __(
						'It recognizes spam already seen by other sites with blubiq. Only unreadable fingerprints of IP, email and link domains go out, never the texts; the visitor waits at most 2 seconds. The privacy policy states this on its own. The site must be connected to blubiq.',
						'blubiq'
					) }
					note={
						a.shared && ! state.shared.linked ? (
							<>
								{ __(
									'The site isn’t connected to blubiq: it stays off until you connect it.',
									'blubiq'
								) }{ ' ' }
								<a href={ state.shared.accountUrl }>
									{ __( 'Connect the site', 'blubiq' ) }
								</a>
							</>
						) : undefined
					}
					checked={ a.shared }
					onChange={ set( 'shared' ) }
				/>
				<Toggle
					label={ __(
						'Trust people with already approved comments',
						'blubiq'
					) }
					checked={ a.trustApproved }
					onChange={ set( 'trustApproved' ) }
				/>
				<NumberField
					label={ __( 'Purge spam after (days)', 'blubiq' ) }
					help={ __(
						'0 = never. Before deleting it, the filter learns from sure spam.',
						'blubiq'
					) }
					value={ a.spamDays }
					min={ 0 }
					max={ 365 }
					onChange={ set( 'spamDays' ) }
				/>
			</Group>

			<Group id="digest" title={ __( 'Email digest', 'blubiq' ) }>
				<Choice
					label={ __( 'Spam digest', 'blubiq' ) }
					help={ __(
						'Spam stopped, comments accepted and pending.',
						'blubiq'
					) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'off',
							label: __( 'Never', 'blubiq' ),
						},
						{
							value: 'daily',
							label: __( 'Every day', 'blubiq' ),
						},
						{
							value: 'weekly',
							label: __( 'Every Monday', 'blubiq' ),
						},
						{
							value: 'custom',
							label: __( 'Custom', 'blubiq' ),
						},
					] }
					value={ a.digest }
					onChange={ ( value ) =>
						set( 'digest' )( value as AntispamSettings[ 'digest' ] )
					}
				/>
				<Collapse open={ a.digest === 'custom' }>
					<ScheduleField
						label={ __( 'When it arrives', 'blubiq' ) }
						value={ a.digestRule }
						onChange={ set( 'digestRule' ) }
					/>
				</Collapse>
				<Collapse open={ a.digest !== 'off' }>
					<div className="zz-cm-fields">
						{   }
						<Toggle
							label={ __(
								'Custom: to other addresses too',
								'blubiq'
							) }
							help={ __(
								'The digest always goes to the site administrator. Turn on to send it to other people too.',
								'blubiq'
							) }
							note={
								state.adminEmail
									? sprintf(
											/* translators: %s: Administrator email. */
											__(
												'It always goes to %s.',
												'blubiq'
											),
											state.adminEmail
										)
									: undefined
							}
							checked={ a.digestTo === 'custom' }
							onChange={ ( on ) =>
								set( 'digestTo' )( on ? 'custom' : 'admin' )
							}
						/>
						{ a.digestTo === 'custom' && (
							<LinesField
								label={ __(
									'Other email addresses',
									'blubiq'
								) }
								help={ __(
									'Type an address and press Enter, up to 10.',
									'blubiq'
								) }
								type="email"
								placeholder="nome@esempio.it"
								max={ 10 }
								validate={ ( email ) =>
									/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( email )
										? null
										: __(
												'It doesn’t look like an email address.',
												'blubiq'
											)
								}
								values={ a.digestEmails }
								onChange={ set( 'digestEmails' ) }
							/>
						) }
					</div>
				</Collapse>
			</Group>

			<Group id="other" title={ __( 'More', 'blubiq' ) }>
				<Toggle
					label={ __( 'Captcha in comments too', 'blubiq' ) }
					help={
						state.captcha
							? sprintf(
									/* translators: %s: Captcha name (e.g. Cloudflare Turnstile). */
									__(
										'Uses the default form captcha: %s. Usually not needed.',
										'blubiq'
									),
									(
										{
											turnstile: 'Cloudflare Turnstile',
											recaptcha2: 'Google reCAPTCHA v2',
											recaptcha: 'Google reCAPTCHA v3',
											hcaptcha: 'hCaptcha',
											friendly: 'Friendly Captcha',
											altcha: 'ALTCHA',
										} as Record< string, string >
									 )[ state.captcha ] ?? state.captcha
								)
							: __(
									'First set it up in Form management › Antispam.',
									'blubiq'
								)
					}
					checked={ a.captcha }
					onChange={ set( 'captcha' ) }
				/>
				{ ! state.captcha && (
					<p className="zz-cm-muted">
						<a href={ config.urls.forms }>
							{ __( 'Form management › Antispam', 'blubiq' ) }
						</a>
					</p>
				) }
				<Toggle
					label={ __( 'Accept trackbacks and pingbacks', 'blubiq' ) }
					help={ __(
						'Off by default: today they come almost only from spam.',
						'blubiq'
					) }
					checked={ a.pings }
					onChange={ set( 'pings' ) }
				/>
				<Choice
					label={ __( 'IP saved with the comment', 'blubiq' ) }
					help={ __(
						'Without the last part it’s what GDPR requires; the antispam still uses the fingerprint of the full IP.',
						'blubiq'
					) }
					variant="segmented"
					allowUnset={ false }
					options={ [
						{
							value: 'anonymized',
							label: __( 'Without the last part', 'blubiq' ),
						},
						{
							value: 'full',
							label: __( 'Full', 'blubiq' ),
						},
					] }
					value={ a.ip }
					onChange={ ( value ) =>
						set( 'ip' )( value as AntispamSettings[ 'ip' ] )
					}
				/>
			</Group>
		</SectionContext.Provider>
	);
}
