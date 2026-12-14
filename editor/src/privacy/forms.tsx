






import { __, sprintf, _x } from '../i18n';
import {
	CheckboxControl,
	TextControl,
	TextareaControl,
} from '@wordpress/components';
import { Details } from '../ui/Collapse';
import { CountrySelect } from '../ui/CountrySelect';
import { AiToolsField } from './AiToolsField';
import { Choice, radioKeyDown } from '../ui/controls';
import { DateField } from '../ui/DateTimeField';
import { Select } from '../ui/Select';
import { PIcon } from './icons';

import { ToggleControl } from './parts';
import { FieldLabel } from '../ui/InfoTip';
import { StatementHelp, statementTips } from './AccessibilityHelp';
import { InfoModalButton, InfoTextControl } from './InfoModal';
import {
	LAWS,
	lawActive,
	lawForced,
	lawTexts,
	needsRepresentative,
} from './laws';
import type { FieldErrors } from './validate';
import type {
	AccessibilitySettings,
	AiContent,
	AiSettings,
	LawId,
	Owner,
	ProcessingKey,
	Representative,
	Settings,
} from './types';
import { uiLocale } from '../ui/locale';

type Field< T > = {
	value: T;
	onChange: ( value: T ) => void;
	errors?: FieldErrors;
};

 
export const fieldId = ( path: string ): string =>
	`zz-pv-f-${ path.replace( /[^a-zA-Z0-9]+/g, '-' ) }`;

const errorId = ( path: string ): string => `${ fieldId( path ) }__error`;

 
export function FieldBox( {
	path,
	error,
	children,
	className = '',
}: {
	path: string;
	error?: string;
	children: React.ReactNode;
	className?: string;
} ) {
	return (
		<div
			className={ `zz-pv-field${ error ? ' has-error' : '' }${
				className ? ` ${ className }` : ''
			}` }
			data-field={ path }
		>
			{ children }
			{ error && (
				<p className="zz-pv-field__error" id={ errorId( path ) }>
					<PIcon name="alert" size={ 14 } />
					<span>{ error }</span>
				</p>
			) }
		</div>
	);
}

 
const describe = ( path: string, error?: string, help?: string ) => {
	const ids = [
		help ? `${ fieldId( path ) }__help` : '',
		error ? errorId( path ) : '',
	].filter( Boolean );
	return {
		id: fieldId( path ),
		'aria-invalid': error ? ( true as const ) : undefined,
		'aria-describedby': ids.length ? ids.join( ' ' ) : undefined,
	};
};

 
const adminLocale = (): string =>
	( typeof window !== 'undefined' && window.blubiqPrivacyAdmin?.locale ) ||
	uiLocale();













function CountryField( {
	label,
	value,
	onChange,
	path,
	error,
	required,
	empty,
}: {
	label: string;
	value: string;
	onChange: ( code: string ) => void;
	path: string;
	error?: string;
	required?: boolean;
	empty?: string;
} ) {
	return (
		<FieldBox path={ path } error={ error }>
			<CountrySelect
				id={ fieldId( path ) }
				label={ mark( label, required ) }
				value={ value }
				locale={ adminLocale() }
				empty={ empty }
				onChange={ onChange }
			/>
		</FieldBox>
	);
}

 
const mark = ( label: string, required?: boolean ): string =>
	required ? `${ label } *` : label;

const text = (
	label: string,
	value: string,
	onChange: ( value: string ) => void,
	extra: {
		help?: string;
		 
		info?: string;
		type?: 'text' | 'email' | 'tel' | 'url';
		placeholder?: string;
		path?: string;
		error?: string;
		required?: boolean;
		maxLength?: number;
	} = {}
) => {
	const field = (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			hideLabelFromVision={ !! extra.info }
			label={ mark( label, extra.required ) }
			value={ value }
			onChange={ onChange }
			help={ extra.help }
			type={ extra.type }
			placeholder={ extra.placeholder }
			maxLength={ extra.maxLength }
			aria-required={ extra.required || undefined }
			{ ...( extra.path
				? describe( extra.path, extra.error, extra.help )
				: {} ) }
		/>
	);
	const control = extra.info ? (
		<div className="zz-pv-infofield">
			<FieldLabel
				label={ mark( label, extra.required ) }
				info={ extra.info }
				htmlFor={ extra.path ? fieldId( extra.path ) : undefined }
			/>
			{ field }
		</div>
	) : (
		field
	);
	return extra.path ? (
		<FieldBox path={ extra.path } error={ extra.error }>
			{ control }
		</FieldBox>
	) : (
		control
	);
};

 
const area = (
	path: string,
	label: string,
	value: string,
	onChange: ( value: string ) => void,
	extra: {
		help?: string;
		 
		info?: string;
		error?: string;
		rows?: number;
		required?: boolean;
	} = {}
) => (
	<FieldBox path={ path } error={ extra.error }>
		{ extra.info ? (
			<div className="zz-pv-infofield">
				<FieldLabel
					label={ mark( label, extra.required ) }
					info={ extra.info }
					htmlFor={ fieldId( path ) }
				/>
				<TextareaControl
					__nextHasNoMarginBottom
					hideLabelFromVision
					label={ mark( label, extra.required ) }
					value={ value }
					onChange={ onChange }
					rows={ extra.rows ?? 3 }
					{ ...describe( path, extra.error ) }
				/>
			</div>
		) : (
			<TextareaControl
				__nextHasNoMarginBottom
				label={ mark( label, extra.required ) }
				help={ extra.help }
				value={ value }
				onChange={ onChange }
				rows={ extra.rows ?? 3 }
				{ ...describe( path, extra.error, extra.help ) }
			/>
		) }
	</FieldBox>
);

export const ownerTypes = (): Array< {
	value: Owner[ 'type' ];
	label: string;
	hint: string;
	icon: string;
} > => [
	{
		value: 'company',
		label: _x( 'Company', 'legal entity, form field', 'blubiq' ),
		hint: __( 'S.r.l., S.p.A., S.n.c., S.a.s.', 'blubiq' ),
		icon: 'building',
	},
	{
		value: 'individual',
		label: __( 'Sole proprietorship', 'blubiq' ),
		hint: __( 'Business with a VAT number', 'blubiq' ),
		icon: 'store',
	},
	{
		value: 'professional',
		label: __( 'Professional', 'blubiq' ),
		hint: __( 'Freelance professional', 'blubiq' ),
		icon: 'scale',
	},
	{
		value: 'association',
		label: __( 'Association', 'blubiq' ),
		hint: __( 'Non-profit organization', 'blubiq' ),
		icon: 'inbox',
	},
	{
		value: 'person',
		label: __( 'Private', 'blubiq' ),
		hint: __( 'Personal blog, no VAT number', 'blubiq' ),
		icon: 'file',
	},
];

 
export function OwnerType( { value, onChange }: Field< Owner[ 'type' ] > ) {
	const types = ownerTypes();
	return (
		<div className="zz-field">
			<span className="zz-field__label" id="zz-pv-owner-type">
				{ __( 'Who runs the site', 'blubiq' ) }
			</span>
			<div
				className="zz-pv-types"
				role="radiogroup"
				aria-labelledby="zz-pv-owner-type"
			>
				{ types.map( ( type, index ) => {
					const checked = type.value === value;
					return (
						<button
							key={ type.value }
							type="button"
							role="radio"
							aria-checked={ checked }
							tabIndex={ checked ? 0 : -1 }
							className={ `zz-pv-type${ checked ? ' is-selected' : '' }` }
							onClick={ () => onChange( type.value ) }
							onKeyDown={ ( event ) =>
								radioKeyDown(
									event,
									index,
									types.length,
									( next ) => onChange( types[ next ].value )
								)
							}
						>
							<PIcon name={ type.icon } size={ 20 } />
							<strong>{ type.label }</strong>
							<span>{ type.hint }</span>
						</button>
					);
				} ) }
			</div>
		</div>
	);
}

 
export function OwnerFields( {
	owner,
	onChange,
	dpo,
	onDpo,
	representative,
	onRepresentative,
	errors = {},
	required = false,
}: {
	owner: Owner;
	onChange: ( owner: Owner ) => void;
	dpo: Settings[ 'dpo' ];
	onDpo: ( dpo: Settings[ 'dpo' ] ) => void;
	representative: Settings[ 'representative' ];
	onRepresentative: ( value: Settings[ 'representative' ] ) => void;
	errors?: FieldErrors;
	 
	required?: boolean;
} ) {
	const set =
		< K extends keyof Owner >( key: K ) =>
		( value: Owner[ K ] ) =>
			onChange( { ...owner, [ key ]: value } );
	const business = [ 'company', 'individual', 'professional' ].includes(
		owner.type
	);
	const located = owner.type !== 'person';
	const italy = ( owner.country || 'IT' ).toUpperCase() === 'IT';
	
	const euRepresentative = needsRepresentative( 'eu', {}, owner.country );
	const showEuRepresentative =
		euRepresentative ||
		!! representative.name ||
		!! representative.address ||
		!! representative.email ||
		Object.keys( errors ).some( ( key ) =>
			key.startsWith( 'representative.' )
		);
	const field = ( key: keyof Owner, need = false ) => ( {
		path: `owner.${ key }`,
		error: errors[ `owner.${ key }` ],
		required: required && need,
	} );
	return (
		<>
			<OwnerType value={ owner.type } onChange={ set( 'type' ) } />
			<div className="zz-pv-grid2">
				{ text(
					owner.type === 'person'
						? __( 'First and last name', 'blubiq' )
						: __( 'Name or company name', 'blubiq' ),
					owner.name,
					set( 'name' ),
					{
						...field( 'name', true ),
						maxLength: 160,
						help:
							owner.type === 'company'
								? __(
										'As in the company registry extract, e.g. “Rossi Studio S.r.l.”.',
										'blubiq'
									)
								: undefined,
					}
				) }
				{ owner.type === 'company' &&
					text(
						__( 'Legal form', 'blubiq' ),
						owner.legalForm,
						set( 'legalForm' ),
						{
							...field( 'legalForm' ),
							help: __(
								'E.g. S.r.l. Empty if already in the name.',
								'blubiq'
							),
						}
					) }
				{ text(
					__( 'Address', 'blubiq' ),
					owner.street,
					set( 'street' ),
					field( 'street', located )
				) }
				{ text(
					__( 'ZIP code', 'blubiq' ),
					owner.postalCode,
					set( 'postalCode' ),
					{ ...field( 'postalCode', located ), maxLength: 12 }
				) }
				{ text(
					__( 'City', 'blubiq' ),
					owner.city,
					set( 'city' ),
					field( 'city', located )
				) }
				{ text(
					__( 'Province', 'blubiq' ),
					owner.province,
					( value ) =>
						set( 'province' )(
							italy ? value.toUpperCase().slice( 0, 2 ) : value
						),
					{
						...field( 'province', located && italy ),
						
						info: __( 'Abbreviation, e.g. MI.', 'blubiq' ),
					}
				) }
				<CountryField
					label={ __( 'Country', 'blubiq' ) }
					value={ owner.country || 'IT' }
					onChange={ set( 'country' ) }
					path="owner.country"
					error={ errors[ 'owner.country' ] }
				/>
				{ business &&
					text(
						__( 'VAT number', 'blubiq' ),
						owner.vatId,
						set( 'vatId' ),
						{ ...field( 'vatId', true ), maxLength: 20 }
					) }
				{ text(
					__( 'Tax code', 'blubiq' ),
					owner.taxCode,
					( value ) => set( 'taxCode' )( value.toUpperCase() ),
					{
						...field(
							'taxCode',
							owner.type === 'association' && ! owner.vatId
						),
						maxLength: 20,
						help: business
							? __(
									'Empty if the same as the VAT number.',
									'blubiq'
								)
							: undefined,
					}
				) }
				{ text( __( 'Email', 'blubiq' ), owner.email, set( 'email' ), {
					...field( 'email', true ),
					type: 'email',
				} ) }
				{ owner.type !== 'person' &&
					text( __( 'PEC', 'blubiq' ), owner.pec, set( 'pec' ), {
						...field( 'pec' ),
						type: 'email',
					} ) }
				{ text( __( 'Phone', 'blubiq' ), owner.phone, set( 'phone' ), {
					...field( 'phone' ),
					type: 'tel',
				} ) }
				{ text(
					__( 'Privacy email', 'blubiq' ),
					owner.privacyEmail,
					set( 'privacyEmail' ),
					{
						...field( 'privacyEmail' ),
						type: 'email',
						
						info: __(
							'Where data requests arrive. Empty: the email above.',
							'blubiq'
						),
					}
				) }
			</div>
			{ ( owner.type === 'company' || owner.type === 'individual' ) && (
				<Details
					defaultOpen={
						!! owner.rea ||
						!! errors[ 'owner.rea' ] ||
						!! errors[ 'owner.shareCapital' ]
					}
					summary={ __( 'Business register', 'blubiq' ) }
					className="zz-pv-details"
				>
					<div className="zz-pv-grid2">
						{ text(
							__( 'REA number', 'blubiq' ),
							owner.rea,
							set( 'rea' ),
							{
								...field( 'rea' ),
								help: __( 'E.g. MI-1234567.', 'blubiq' ),
							}
						) }
						{ owner.type === 'company' &&
							text(
								__( 'Share capital', 'blubiq' ),
								owner.shareCapital,
								set( 'shareCapital' ),
								{
									...field( 'shareCapital' ),
									help: __(
										'E.g. “€10,000 fully paid”.',
										'blubiq'
									),
								}
							) }
					</div>
					{ owner.type === 'company' && (
						<div className="zz-pv-checks">
							<CheckboxControl
								__nextHasNoMarginBottom
								label={ __(
									'Single-member company',
									'blubiq'
								) }
								checked={ owner.soleShareholder }
								onChange={ set( 'soleShareholder' ) }
							/>
							<CheckboxControl
								__nextHasNoMarginBottom
								label={ __(
									'Company in liquidation',
									'blubiq'
								) }
								checked={ owner.liquidation }
								onChange={ set( 'liquidation' ) }
							/>
						</div>
					) }
				</Details>
			) }
			{ owner.type === 'professional' && (
				<div className="zz-pv-grid2">
					{ text(
						__( 'Professional title', 'blubiq' ),
						owner.professionalTitle,
						set( 'professionalTitle' ),
						{
							...field( 'professionalTitle' ),
							help: __(
								'Only for regulated professions, e.g. “Lawyer, Italy”.',
								'blubiq'
							),
						}
					) }
					{ text(
						__( 'Professional body or register', 'blubiq' ),
						owner.professionalBody,
						set( 'professionalBody' ),
						{
							...field( 'professionalBody' ),
							help: __(
								'E.g. “Milan Bar Association, no. 12345”.',
								'blubiq'
							),
						}
					) }
					{ text(
						__( 'Professional rules', 'blubiq' ),
						owner.professionalRules,
						set( 'professionalRules' ),
						{
							...field( 'professionalRules' ),
							help: __(
								'Code of ethics and where to consult it.',
								'blubiq'
							),
						}
					) }
				</div>
			) }
			<Details
				defaultOpen={
					!! dpo.name ||
					!! representative.name ||
					euRepresentative ||
					Object.keys( errors ).some(
						( key ) =>
							key.startsWith( 'dpo.' ) ||
							key.startsWith( 'representative.' )
					)
				}
				summary={
					showEuRepresentative
						? __( 'DPO and EU representative', 'blubiq' )
						: __( 'Data Protection Officer (DPO)', 'blubiq' )
				}
				className="zz-pv-details"
			>
				<div className="zz-pv-grid2">
					{ text(
						__( 'Data Protection Officer (DPO)', 'blubiq' ),
						dpo.name,
						( name ) => onDpo( { ...dpo, name } ),
						{
							path: 'dpo.name',
							error: errors[ 'dpo.name' ],
							help: __(
								'Only if you appointed one (Art. 37 GDPR: mandatory for public bodies and for those who process data on a large scale).',
								'blubiq'
							),
						}
					) }
					{ text(
						__( 'DPO email', 'blubiq' ),
						dpo.email,
						( email ) => onDpo( { ...dpo, email } ),
						{
							path: 'dpo.email',
							error: errors[ 'dpo.email' ],
							type: 'email',
							required: required && !! dpo.name,
						}
					) }
				</div>
				{ showEuRepresentative && (
					<RepresentativeFields
						group="representative"
						label={ __( 'EU representative', 'blubiq' ) }
						help={
							euRepresentative
								? __(
										'The registered office is outside the European Economic Area: if the site offers goods or services to people in the EU or monitors their behavior, a representative in an EU country is needed (Art. 27 GDPR), except for occasional, low-risk processing.',
										'blubiq'
									)
								: __(
										'Only for controllers outside the EU who target people in the EU (Art. 27 GDPR).',
										'blubiq'
									)
						}
						value={ representative }
						onChange={ onRepresentative }
						errors={ errors }
						required={ required }
					/>
				) }
			</Details>
		</>
	);
}

 
function RepresentativeFields( {
	group,
	label,
	help,
	value,
	onChange,
	errors,
	required,
}: {
	group: string;
	label: string;
	help: string;
	value: Representative;
	onChange: ( value: Representative ) => void;
	errors: FieldErrors;
	required: boolean;
} ) {
	return (
		<div className="zz-pv-grid2 zz-pv-representative">
			{ text(
				label,
				value.name,
				( name ) => onChange( { ...value, name } ),
				{
					path: `${ group }.name`,
					error: errors[ `${ group }.name` ],
					maxLength: 120,
					help,
				}
			) }
			{ text(
				__( 'Representative’s address', 'blubiq' ),
				value.address,
				( address ) => onChange( { ...value, address } ),
				{
					path: `${ group }.address`,
					error: errors[ `${ group }.address` ],
					required: required && !! value.name,
					maxLength: 200,
				}
			) }
			{ text(
				__( 'Representative’s email', 'blubiq' ),
				value.email,
				( email ) => onChange( { ...value, email } ),
				{
					path: `${ group }.email`,
					error: errors[ `${ group }.email` ],
					type: 'email',
					required: required && !! value.name,
				}
			) }
		</div>
	);
}






export function LawsFields( {
	country,
	laws,
	onLaws,
	chRepresentative,
	onChRepresentative,
	ukRepresentative,
	onUkRepresentative,
	suggested = {},
	errors = {},
	required = false,
}: {
	country: string;
	laws: Settings[ 'laws' ];
	onLaws: ( laws: Settings[ 'laws' ] ) => void;
	chRepresentative: Representative;
	onChRepresentative: ( value: Representative ) => void;
	ukRepresentative: Representative;
	onUkRepresentative: ( value: Representative ) => void;
	 
	suggested?: Partial< Record< LawId, string > >;
	errors?: FieldErrors;
	required?: boolean;
} ) {
	const representatives: Record<
		LawId,
		{
			value: Representative;
			onChange: ( value: Representative ) => void;
		}
	> = {
		ch: { value: chRepresentative, onChange: onChRepresentative },
		uk: { value: ukRepresentative, onChange: onUkRepresentative },
	};
	return (
		<div className="zz-pv-laws">
			<h3 className="zz-pv-subhead">
				<PIcon name="scale" size={ 18 } />
				{ __( 'Privacy laws', 'blubiq' ) }
			</h3>
			<p className="zz-pv-muted">
				{ __(
					'The European Union’s GDPR and the Italian Privacy Code always apply. Add Switzerland or the United Kingdom if the site is also aimed at people living there or if you are based there: the privacy policy and cookie policy add the parts that are needed. The banner asks all visitors for consent, which is the strictest rule and works there too.',
					'blubiq'
				) }
			</p>
			<div className="zz-pv-laws__list">
				<CheckboxControl
					__nextHasNoMarginBottom
					label={ __(
						'European Union: GDPR and Privacy Code',
						'blubiq'
					) }
					help={ __( 'Always on.', 'blubiq' ) }
					checked
					disabled
					onChange={ () => {} }
				/>
				{ LAWS.map( ( law ) => {
					const texts = lawTexts( law );
					const forced = lawForced( law, country );
					const active = lawActive( law, laws, country );
					const reason = suggested[ law ];
					return (
						<FieldBox
							key={ law }
							path={ `laws.${ law }` }
							error={ errors[ `laws.${ law }` ] }
						>
							<CheckboxControl
								__nextHasNoMarginBottom
								label={ texts.label }
								help={ forced ? texts.forced : texts.help }
								checked={ active }
								disabled={ forced }
								onChange={ ( value ) =>
									onLaws( { ...laws, [ law ]: value } )
								}
							/>
							{ reason && ! active && (
								<p className="zz-pv-note zz-pv-laws__hint">
									<PIcon name="info" size={ 14 } />
									<span>
										{ sprintf(
											/* translators: %s: Reason, e.g. "The shop also sells in Switzerland." */
											__( 'To assess: %s', 'blubiq' ),
											reason
										) }
									</span>
								</p>
							) }
						</FieldBox>
					);
				} ) }
			</div>
			{ LAWS.filter( ( law ) =>
				needsRepresentative( law, laws, country )
			).map( ( law ) => (
				<RepresentativeFields
					key={ law }
					group={
						law === 'ch' ? 'chRepresentative' : 'ukRepresentative'
					}
					label={ lawTexts( law ).representative }
					help={ lawTexts( law ).representativeHelp }
					value={ representatives[ law ].value }
					onChange={ representatives[ law ].onChange }
					errors={ errors }
					required={ required }
				/>
			) ) }
		</div>
	);
}

 
export const processingItems = (): Array< {
	key: ProcessingKey;
	label: string;
	hint: string;
} > => [
	{
		key: 'contact',
		label: __( 'Contact or request forms', 'blubiq' ),
		hint: __( 'The visitor writes to you from the site.', 'blubiq' ),
	},
	{
		key: 'newsletter',
		label: __( 'Newsletter', 'blubiq' ),
		hint: __(
			'You collect emails to send promotional communications.',
			'blubiq'
		),
	},
	{
		key: 'orders',
		label: __( 'Online sales', 'blubiq' ),
		hint: __(
			'Orders, payments, shipping: terms of sale and withdrawal are needed.',
			'blubiq'
		),
	},
	{
		key: 'account',
		label: __( 'User registration', 'blubiq' ),
		hint: __( 'Visitors create an account.', 'blubiq' ),
	},
	{
		key: 'comments',
		label: __( 'Comments', 'blubiq' ),
		hint: __( 'Visitors comment on posts.', 'blubiq' ),
	},
	{
		key: 'ugc',
		label: __( 'Reviews and other user content', 'blubiq' ),
		hint: __(
			'Product reviews, forums, listings: rules and a way to report illegal content are needed (Digital Services Act).',
			'blubiq'
		),
	},
	{
		key: 'booking',
		label: __( 'Bookings', 'blubiq' ),
		hint: __( 'Appointments, tables, rooms, services.', 'blubiq' ),
	},
	{
		key: 'jobs',
		label: __( 'Applications and résumés', 'blubiq' ),
		hint: __( 'You receive CVs from the site.', 'blubiq' ),
	},
	{
		key: 'aiChat',
		label: __( 'Assistant with artificial intelligence', 'blubiq' ),
		hint: __(
			'A chat that replies automatically: it must say right away that it is an AI (AI Act, Art. 50).',
			'blubiq'
		),
	},
	{
		key: 'aiContent',
		label: __( 'Content created with artificial intelligence', 'blubiq' ),
		hint: __(
			'Texts, images, video or audio generated or modified with AI and published on the site.',
			'blubiq'
		),
	},
	{
		key: 'affiliate',
		label: __( 'Affiliate links or sponsored content', 'blubiq' ),
		hint: __(
			'You earn from purchases made through your links or publish paid content: this must be stated clearly.',
			'blubiq'
		),
	},
	{
		key: 'minors',
		label: __( 'Services also aimed at children under 14', 'blubiq' ),
		hint: __(
			'Parental consent is needed (Art. 2-quinquies Privacy Code).',
			'blubiq'
		),
	},
];

 
export function ProcessingFields( {
	value,
	detected,
	onChange,
	only,
}: {
	value: Settings[ 'processing' ];
	detected: Partial< Record< ProcessingKey, boolean > >;
	onChange: ( value: Settings[ 'processing' ] ) => void;
	 
	only?: ProcessingKey[];
} ) {
	return (
		<ul className="zz-pv-questions zz-pv-stagger">
			{ processingItems()
				.filter( ( item ) => ! only || only.includes( item.key ) )
				.map( ( item ) => {
					const current = value[ item.key ];
					let choice = 'auto';
					if ( current === true ) {
						choice = 'yes';
					} else if ( current === false ) {
						choice = 'no';
					}
					return (
						<li
							key={ item.key }
							className={
								( current ?? detected[ item.key ] )
									? 'is-on'
									: ''
							}
						>
							<div>
								<strong>{ item.label }</strong>
								<span className="zz-pv-muted">
									{ item.hint }
								</span>
							</div>
							<Choice
								label={ item.label }
								variant="segmented"
								allowUnset={ false }
								value={ choice }
								options={ [
									{
										value: 'auto',
										label: sprintf(
											/* translators: %s: Yes or no, as the builder sees it. */
											__( 'Auto (%s)', 'blubiq' ),
											detected[ item.key ]
												? __( 'yes', 'blubiq' )
												: __( 'no', 'blubiq' )
										),
									},
									{
										value: 'yes',
										label: __( 'Yes', 'blubiq' ),
									},
									{
										value: 'no',
										label: __( 'No', 'blubiq' ),
									},
								] }
								onChange={ ( next ) =>
									onChange( {
										...value,
										[ item.key ]:
											next === 'auto'
												? null
												: next === 'yes',
									} )
								}
							/>
						</li>
					);
				} ) }
		</ul>
	);
}

 
export const processingOn = (
	value: Settings[ 'processing' ],
	detected: Partial< Record< ProcessingKey, boolean > >,
	key: ProcessingKey
): boolean => Boolean( value[ key ] ?? detected[ key ] ?? false );

 
export function HostingFields( {
	value,
	hosts,
	onChange,
	errors = {},
	required = false,
}: {
	value: Settings[ 'hosting' ];
	hosts: Array< { id: string; name: string } >;
	onChange: ( value: Settings[ 'hosting' ] ) => void;
	errors?: FieldErrors;
	required?: boolean;
} ) {
	return (
		<div className="zz-pv-grid2">
			<FieldBox
				path="hosting.service"
				error={ errors[ 'hosting.service' ] }
			>
				<Select
					id={ fieldId( 'hosting.service' ) }
					label={ mark(
						__( 'Hosting provider', 'blubiq' ),
						required
					) }
					help={ __(
						'It processes all the site’s data: it must be listed among the processors in the privacy notice.',
						'blubiq'
					) }
					value={ value.service }
					options={ [
						{
							value: '',
							label: __( 'Other (write next to it)', 'blubiq' ),
						},
						
						...hosts.map( ( host ) => ( {
							value: host.id,
							label: host.name,
							image:
								( typeof window !== 'undefined' &&
									
									window.blubiqPrivacyAdmin?.hostLogos?.[
										host.id.replace( /^hosting-/, '' )
									] ) ||
								undefined,
						} ) ),
					] }
					onChange={ ( service ) =>
						onChange( { ...value, service } )
					}
					search="on"
				/>
			</FieldBox>
			{ ! value.service && (
				<>
					{ text(
						__( 'Other provider', 'blubiq' ),
						value.name,
						( name ) => onChange( { ...value, name } ),
						{
							path: 'hosting.name',
							error: errors[ 'hosting.name' ],
							help: __(
								'Company name, if not in the list.',
								'blubiq'
							),
						}
					) }
					<CountryField
						label={ __( 'Server country', 'blubiq' ) }
						value={ value.country }
						onChange={ ( country ) =>
							onChange( { ...value, country } )
						}
						path="hosting.country"
						error={ errors[ 'hosting.country' ] }
						required={ required && !! value.name }
						empty={ __( 'I don’t know', 'blubiq' ) }
					/>
				</>
			) }
		</div>
	);
}

const aiContentLabels = (): Record< AiContent, string > => ( {
	text: __( 'Texts', 'blubiq' ),
	images: __( 'Images', 'blubiq' ),
	video: __( 'Video', 'blubiq' ),
	audio: __( 'Audio and voices', 'blubiq' ),
} );







export function AiFields( {
	value,
	onChange,
	errors = {},
	chat,
	content,
	professional,
	required = false,
	compact = false,
}: Field< AiSettings > & {
	chat: boolean;
	content: boolean;
	professional: boolean;
	required?: boolean;
	compact?: boolean;
} ) {
	const set =
		< K extends keyof AiSettings >( key: K ) =>
		( next: AiSettings[ K ] ) =>
			onChange( { ...value, [ key ]: next } );
	const labels = aiContentLabels();
	return (
		<div className="zz-pv-ai">
			{ chat && (
				<fieldset className="zz-pv-fieldset">
					<legend>
						{ _x(
							'AI assistant',
							'form field option, assistant with AI',
							'blubiq'
						) }
					</legend>
					<div className="zz-pv-grid2">
						{ text(
							__( 'Provider', 'blubiq' ),
							value.chatProvider,
							set( 'chatProvider' ),
							{
								path: 'ai.chatProvider',
								error: errors[ 'ai.chatProvider' ],
								required,
								placeholder: __(
									'E.g. OpenAI (ChatGPT)',
									'blubiq'
								),
							}
						) }
						{ text(
							__( 'Assistant name', 'blubiq' ),
							value.chatName,
							set( 'chatName' ),
							{
								path: 'ai.chatName',
								error: errors[ 'ai.chatName' ],
								help: __(
									'How it appears on the site, e.g. “Rossi Assistant”.',
									'blubiq'
								),
							}
						) }
					</div>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'You can ask to speak to a person',
							'blubiq'
						) }
						checked={ value.chatHuman }
						onChange={ set( 'chatHuman' ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'The provider uses conversations to train its models',
							'blubiq'
						) }
						help={ __(
							'Check the contract or the service settings: for businesses it can usually be turned off.',
							'blubiq'
						) }
						checked={ value.chatTraining }
						onChange={ set( 'chatTraining' ) }
					/>
				</fieldset>
			) }
			{ content && (
				<fieldset className="zz-pv-fieldset">
					<legend>
						{ __( 'Content created with AI', 'blubiq' ) }
					</legend>
					<FieldBox
						path="ai.content"
						error={ errors[ 'ai.content' ] }
					>
						<div
							className="zz-pv-checks"
							role="group"
							aria-label={ mark(
								__( 'Generated or modified content', 'blubiq' ),
								required
							) }
							id={ fieldId( 'ai.content' ) }
							tabIndex={ errors[ 'ai.content' ] ? 0 : -1 }
						>
							{ ( Object.keys( labels ) as AiContent[] ).map(
								( key ) => (
									<CheckboxControl
										key={ key }
										__nextHasNoMarginBottom
										label={ labels[ key ] }
										checked={ value.content.includes(
											key
										) }
										onChange={ ( on ) =>
											set( 'content' )(
												on
													? [ ...value.content, key ]
													: value.content.filter(
															( item ) =>
																item !== key
														)
											)
										}
									/>
								)
							) }
						</div>
					</FieldBox>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'We flag generated content with a label (e.g. “Created with AI”)',
							'blubiq'
						) }
						checked={ value.label }
						onChange={ set( 'label' ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'A person reviews it before publishing and is responsible for it',
							'blubiq'
						) }
						checked={ value.review }
						onChange={ set( 'review' ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'We publish texts that inform on matters of public interest',
							'blubiq'
						) }
						help={ __(
							'News, health, politics, environment, finance: without human review they must be flagged as AI-generated.',
							'blubiq'
						) }
						checked={ value.publicInfo }
						onChange={ set( 'publicInfo' ) }
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'We publish realistic images, audio or video of people, places or events (deepfakes)',
							'blubiq'
						) }
						help={ __(
							'They must always be declared as generated or modified with AI.',
							'blubiq'
						) }
						checked={ value.deepfake }
						onChange={ set( 'deepfake' ) }
					/>
				</fieldset>
			) }
			{ ! compact && (
				<>
					{   }
					<AiToolsField
						value={ value.toolList ?? [] }
						onChange={ set( 'toolList' ) }
						choices={
							( typeof window !== 'undefined' &&
								window.blubiqPrivacyAdmin?.aiTools ) ||
							[]
						}
						errors={ errors }
					/>
					{   }
					{ !! value.tools &&
						text(
							__( 'Tools, previous text', 'blubiq' ),
							value.tools,
							set( 'tools' ),
							{
								path: 'ai.tools',
								error: errors[ 'ai.tools' ],
								info: __(
									'The text written before the list above: the privacy notice uses it until you choose at least one tool. Empty it when you have chosen the tools.',
									'blubiq'
								),
							}
						) }
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'We use AI for automated decisions with significant effects on people',
							'blubiq'
						) }
						help={ __(
							'E.g. accepting or rejecting a request without a person checking (Art. 22 GDPR).',
							'blubiq'
						) }
						checked={ value.decisions }
						onChange={ set( 'decisions' ) }
					/>
					{ professional && (
						<ToggleControl
							__nextHasNoMarginBottom
							label={ __(
								'We use AI in work for clients',
								'blubiq'
							) }
							help={ __(
								'Professionals must tell clients clearly (Art. 13 Law 132/2025).',
								'blubiq'
							) }
							checked={ value.professional }
							onChange={ set( 'professional' ) }
						/>
					) }
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __(
							'We do not authorize the use of the site’s content to train AI',
							'blubiq'
						) }
						help={ __(
							'Reservation on text and data mining (Art. 70-quater Law 633/1941): it must be written on the site and also in machine-readable form, e.g. in robots.txt.',
							'blubiq'
						) }
						checked={ value.tdmOptOut }
						onChange={ set( 'tdmOptOut' ) }
					/>
					{ area(
						'ai.notes',
						__( 'More information', 'blubiq' ),
						value.notes,
						set( 'notes' ),
						{ error: errors[ 'ai.notes' ] }
					) }
				</>
			) }
		</div>
	);
}

 
export const entityOptions = (): Array< {
	value: AccessibilitySettings[ 'entity' ];
	label: string;
} > => [
	{ value: 'private', label: __( 'Business or individual', 'blubiq' ) },
	{
		value: 'micro',
		label: __(
			'Microenterprise (fewer than 10 employees and up to 2 million)',
			'blubiq'
		),
	},
	{
		value: 'large',
		label: __(
			'Large enterprise (average turnover over 500 million)',
			'blubiq'
		),
	},
	{
		value: 'public',
		label: __( 'Public administration', 'blubiq' ),
	},
];

 
export function AccessibilityBasics( {
	value,
	onChange,
	errors = {},
}: Field< AccessibilitySettings > ) {
	const set =
		< K extends keyof AccessibilitySettings >( key: K ) =>
		( next: AccessibilitySettings[ K ] ) =>
			onChange( { ...value, [ key ]: next } );
	const tips = statementTips();
	return (
		<>
			<Select
				label={ __( 'Who publishes the site', 'blubiq' ) }
				info={ tips.entity }
				value={ value.entity }
				options={ entityOptions() }
				onChange={ ( next ) =>
					set( 'entity' )( next as AccessibilitySettings[ 'entity' ] )
				}
				search="off"
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Publish the accessibility statement', 'blubiq' ) }
				checked={ value.enabled }
				onChange={ set( 'enabled' ) }
				extra={
					<InfoModalButton
						wide
						title={ __( 'The accessibility statement', 'blubiq' ) }
					>
						<StatementHelp />
					</InfoModalButton>
				}
			/>
			{ value.enabled && (
				<div className="zz-pv-grid2">
					{ text(
						__( 'Email for reports', 'blubiq' ),
						value.contactEmail,
						set( 'contactEmail' ),
						{
							path: 'accessibility.contactEmail',
							error: errors[ 'accessibility.contactEmail' ],
							type: 'email',
							required: ! value.contactPhone,
							info: tips.contactEmail,
						}
					) }
					{ text(
						__( 'Phone for reports', 'blubiq' ),
						value.contactPhone,
						set( 'contactPhone' ),
						{
							path: 'accessibility.contactPhone',
							error: errors[ 'accessibility.contactPhone' ],
							type: 'tel',
							info: tips.contactPhone,
						}
					) }
					<FieldBox
						path="accessibility.date"
						error={ errors[ 'accessibility.date' ] }
					>
						<DateField
							label={ mark(
								__( 'Assessment date', 'blubiq' ),
								true
							) }
							info={ tips.date }
							value={ value.date }
							max="today"
							onChange={ ( next ) => set( 'date' )( next ?? '' ) }
						/>
					</FieldBox>
				</div>
			) }
		</>
	);
}

 
export function RetentionFields( {
	value,
	onChange,
}: Field< Settings[ 'retention' ] > ) {
	const number = (
		key: keyof Settings[ 'retention' ],
		label: string,
		help: string,
		min: number,
		max: number
	) => (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			type="number"
			min={ min }
			max={ max }
			label={ label }
			help={ help }
			value={ String( value[ key ] ) }
			onChange={ ( next ) =>
				onChange( {
					...value,
					[ key ]: Math.max(
						min,
						Math.min( max, Number( next ) || min )
					),
				} )
			}
		/>
	);
	return (
		<div className="zz-pv-grid2">
			{ number(
				'contactMonths',
				__( 'Requests from forms', 'blubiq' ),
				__( 'Months since the last contact.', 'blubiq' ),
				1,
				120
			) }
			{ number(
				'marketingMonths',
				__(
					'Emails to customers without consent (soft spam)',
					'blubiq'
				),
				__(
					'Months since the last purchase (Art. 130 Privacy Code).',
					'blubiq'
				),
				1,
				120
			) }
			{ number(
				'jobsMonths',
				__( 'Résumés', 'blubiq' ),
				__( 'Months.', 'blubiq' ),
				1,
				60
			) }
			{ number(
				'accountMonths',
				__( 'Inactive accounts', 'blubiq' ),
				__( 'Months without logins (0 = until deletion).', 'blubiq' ),
				0,
				120
			) }
		</div>
	);
}

 
export function ShopFields( {
	value,
	onChange,
	errors = {},
}: Field< Settings[ 'shop' ] > ) {
	const set =
		< K extends keyof Settings[ 'shop' ] >( key: K ) =>
		( next: Settings[ 'shop' ][ K ] ) =>
			onChange( { ...value, [ key ]: next } );
	const field = ( key: keyof Settings[ 'shop' ] ) => ( {
		path: `shop.${ key }`,
		error: errors[ `shop.${ key }` ],
	} );
	const channel = value.channel ?? 'site';
	const goods = value.goods ?? true;
	const toggle = (
		key: 'goods' | 'digital' | 'services' | 'subscription',
		label: string,
		help: string,
		checked: boolean
	) => (
		<ToggleControl
			__nextHasNoMarginBottom
			label={ label }
			help={ help }
			checked={ checked }
			onChange={ ( next ) => onChange( { ...value, [ key ]: next } ) }
		/>
	);
	return (
		<>
			{   }
			<h3 className="zz-pv-subhead">
				<PIcon name="store" size={ 18 } />
				{ __( 'What you sell', 'blubiq' ) }
			</h3>
			<div className="zz-pv-sells">
				{ toggle(
					'goods',
					__( 'Physical products', 'blubiq' ),
					__(
						'Items to ship or to be collected: the terms cover delivery, returns and the warranty on goods, and the “Shipping and returns” page is included.',
						'blubiq'
					),
					goods
				) }
				{ toggle(
					'digital',
					__( 'Digital content or services', 'blubiq' ),
					__(
						'Files to download, software, apps, online courses, access to a platform or an online service (SaaS): supply, license to use, updates and conformity (Arts. 135-octies et seq. of the Italian Consumer Code).',
						'blubiq'
					),
					value.digital
				) }
				{ toggle(
					'services',
					__( 'Services', 'blubiq' ),
					__(
						'Work you do for the customer (consulting, jobs, lessons): timing, performance and withdrawal for services (Art. 57 of the Italian Consumer Code).',
						'blubiq'
					),
					value.services
				) }
				{ toggle(
					'subscription',
					__( 'Subscriptions', 'blubiq' ),
					__(
						'One price for each period (month, year…): the terms add duration, renewal, cancellation and price changes.',
						'blubiq'
					),
					!! value.subscription
				) }
				{ errors[ 'shop.goods' ] && (
					<p className="zz-pv-sells__error" role="alert">
						{ errors[ 'shop.goods' ] }
					</p>
				) }
			</div>
			{ value.subscription && (
				<div className="zz-pv-grid2">
					{ text(
						__( 'Subscription periods', 'blubiq' ),
						value.subscriptionPeriods ?? '',
						set( 'subscriptionPeriods' ),
						{
							...field( 'subscriptionPeriods' ),
							info: __(
								'E.g. “monthly or yearly”. Empty: the terms refer to the offer.',
								'blubiq'
							),
						}
					) }
					{ text(
						__( 'How to cancel', 'blubiq' ),
						value.cancelHow ?? '',
						set( 'cancelHow' ),
						{
							...field( 'cancelHow' ),
							info: __(
								'E.g. “from the customer area, with the Cancel button”. Empty: from the members area or by writing to you. Canceling must be as easy as subscribing.',
								'blubiq'
							),
						}
					) }
					<InfoTextControl
						type="number"
						min={ 0 }
						max={ 90 }
						label={ __(
							'Reminder before renewal (days)',
							'blubiq'
						) }
						info={ __(
							'How many days before renewal you send an email with the date and amount. 0: no reminder (recommended at least for yearly subscriptions).',
							'blubiq'
						) }
						value={ String( value.renewalNotice ?? 0 ) }
						onChange={ ( next ) =>
							set( 'renewalNotice' )(
								Math.min(
									90,
									Math.max( 0, Number( next ) || 0 )
								)
							)
						}
					/>
					<ToggleControl
						__nextHasNoMarginBottom
						label={ __( 'Auto-renewal', 'blubiq' ) }
						help={ __(
							'Off: at the end of the term the subscription ends and the customer renews it themselves.',
							'blubiq'
						) }
						checked={ value.autoRenew ?? true }
						onChange={ set( 'autoRenew' ) }
					/>
				</div>
			) }
			{   }
			<div className="zz-pv-grid2">
				<Select
					label={ __( 'Where to buy', 'blubiq' ) }
					info={ __(
						"The terms of sale describe how to order and pay, and where to withdraw: on the site, with an external service's payment page (Stripe, PayPal, SumUp…) or in a shop on another platform (Etsy, Amazon, Shopify…).",
						'blubiq'
					) }
					value={ channel }
					options={ [
						{
							value: 'site',
							label: __(
								'On the site, with the cart (WooCommerce)',
								'blubiq'
							),
						},
						{
							value: 'checkout',
							label: __(
								'On the site, with an external payment',
								'blubiq'
							),
						},
						{
							value: 'platform',
							label: __( 'On another platform', 'blubiq' ),
						},
					] }
					onChange={ ( next ) =>
						set( 'channel' )(
							next as NonNullable<
								Settings[ 'shop' ][ 'channel' ]
							>
						)
					}
				/>
				{ channel !== 'site' &&
					text(
						channel === 'platform'
							? __( 'Platform name', 'blubiq' )
							: __( 'Payment service', 'blubiq' ),
						value.platformName ?? '',
						set( 'platformName' ),
						{
							...field( 'platformName' ),
							required: channel === 'platform',
							info:
								channel === 'platform'
									? __(
											'E.g. Etsy: the terms say that the cart, payment and withdrawal go through there. Also add it to the services in use, for the privacy policy.',
											'blubiq'
										)
									: __(
											'E.g. Stripe: the terms say that payment happens on its page. Also add it to the services in use, for the privacy policy.',
											'blubiq'
										),
						}
					) }
				{ channel === 'platform' &&
					text(
						__( 'Shop address', 'blubiq' ),
						value.platformUrl ?? '',
						set( 'platformUrl' ),
						{
							...field( 'platformUrl' ),
							type: 'url',
							required: true,
							info: __(
								'Your shop on the platform: the terms and the Withdrawal page link to it.',
								'blubiq'
							),
						}
					) }
				{ channel !== 'site' &&
					text(
						__( 'Payment methods', 'blubiq' ),
						value.payments ?? '',
						set( 'payments' ),
						{
							...field( 'payments' ),
							info: __(
								'E.g. “credit card, PayPal, Apple Pay”. Empty: the terms refer to the payment page.',
								'blubiq'
							),
						}
					) }
			</div>
			<div className="zz-pv-grid2">
				{   }
				<InfoTextControl
					type="number"
					min={ 14 }
					max={ 365 }
					label={ __( 'Days for withdrawal', 'blubiq' ) }
					info={ __(
						'At least 14 (Art. 52 Consumer Code).',
						'blubiq'
					) }
					value={ String( value.withdrawalDays ) }
					onChange={ ( next ) =>
						set( 'withdrawalDays' )(
							Math.max( 14, Number( next ) || 14 )
						)
					}
				/>
				{ goods && (
					<Choice
						label={ __( 'Return costs', 'blubiq' ) }
						info={ __(
							'Who pays for the return when the customer withdraws: if they are the customer’s, the terms of sale say so before purchase (Art. 49 Consumer Code).',
							'blubiq'
						) }
						variant="segmented"
						allowUnset={ false }
						value={ value.returnCosts }
						options={ [
							{
								value: 'consumer',
								label: __( 'The customer’s', 'blubiq' ),
							},
							{
								value: 'seller',
								label: __( 'Ours', 'blubiq' ),
							},
						] }
						onChange={ ( next ) =>
							set( 'returnCosts' )(
								next as Settings[ 'shop' ][ 'returnCosts' ]
							)
						}
					/>
				) }
				{ goods &&
					text(
						__( 'Return address', 'blubiq' ),
						value.returnAddress,
						set( 'returnAddress' ),
						{
							...field( 'returnAddress' ),
							info: __(
								'Empty: the registered office.',
								'blubiq'
							),
						}
					) }
				{ goods &&
					text(
						__( 'Delivery times', 'blubiq' ),
						value.deliveryDays,
						set( 'deliveryDays' ),
						{
							...field( 'deliveryDays' ),
							info: __(
								'E.g. “2–4 business days in Italy”.',
								'blubiq'
							),
						}
					) }
				{ goods &&
					text(
						__( 'Where you ship', 'blubiq' ),
						value.shipsTo,
						set( 'shipsTo' ),
						{
							...field( 'shipsTo' ),
							info: __(
								'Empty: WooCommerce’s selling countries.',
								'blubiq'
							),
						}
					) }
				<InfoTextControl
					type="number"
					min={ 14 }
					max={ 21 }
					label={ __( 'Minimum age to buy', 'blubiq' ) }
					info={ __(
						'From what age one can buy in the shop: the terms of sale state it. Usually 18.',
						'blubiq'
					) }
					value={ String( value.minAge ) }
					onChange={ ( next ) =>
						set( 'minAge' )( Number( next ) || 18 )
					}
				/>
				{ text(
					__( 'ADR body', 'blubiq' ),
					value.adrBody,
					set( 'adrBody' ),
					{
						...field( 'adrBody' ),
						info: __(
							'Only if you committed to using one, e.g. a chamber of commerce.',
							'blubiq'
						),
					}
				) }
				{ text(
					__( 'ADR body website', 'blubiq' ),
					value.adrUrl,
					set( 'adrUrl' ),
					{
						...field( 'adrUrl' ),
						type: 'url',
						info: __(
							'The address of the ADR body’s website, if you named one.',
							'blubiq'
						),
					}
				) }
			</div>
			{ goods &&
				area(
					'shop.shippingCosts',
					__( 'Shipping costs', 'blubiq' ),
					value.shippingCosts,
					set( 'shippingCosts' ),
					{
						error: errors[ 'shop.shippingCosts' ],
						info: __(
							'For the “Shipping and returns” page, e.g. “Free over €50, otherwise €5.90 in Italy”. Empty: it refers to the calculation in the cart.',
							'blubiq'
						),
						rows: 2,
					}
				) }
			{ area(
				'shop.commercialGuarantee',
				__( 'Commercial warranty', 'blubiq' ),
				value.commercialGuarantee,
				set( 'commercialGuarantee' ),
				{
					error: errors[ 'shop.commercialGuarantee' ],
					info: __(
						'Only if you offer one in addition to the legal one: duration, what it covers, how to claim it.',
						'blubiq'
					),
				}
			) }
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __(
					'We also sell to professionals and businesses',
					'blubiq'
				) }
				help={ __(
					'The terms of sale add the rules for those who buy with a VAT number: the Consumer Code’s withdrawal applies only to consumers.',
					'blubiq'
				) }
				checked={ value.b2b }
				onChange={ set( 'b2b' ) }
			/>
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __(
					'Write “Order with obligation to pay” on the checkout button',
					'blubiq'
				) }
				help={ __(
					'Art. 51, paragraph 2 Consumer Code: the button must say that ordering obliges you to pay.',
					'blubiq'
				) }
				checked={ value.orderButton }
				onChange={ set( 'orderButton' ) }
			/>
		</>
	);
}
