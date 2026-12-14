









import { useState } from 'react';
import { __, _x } from '../i18n';
import { FloatingSaveBar } from '../ui/SaveBar';
import { Button } from '@wordpress/components';
import { Choice } from '../ui/controls';
import { DateField } from '../ui/DateTimeField';
import { Icon } from '../ui/Icon';
import { TagField } from '../ui/TagField';
import { statementTips } from './AccessibilityHelp';
import { errorMessage, privacyApi } from './api';
import { ReaderModal } from './DocumentsView';
import { AccessibilityBasics, FieldBox, fieldId } from './forms';
import { PIcon } from './icons';
import { InfoModal, InfoTextControl, InfoTextareaControl } from './InfoModal';
import { ToolbarCard } from './ToolbarCard';
import {
	clearChanged,
	focusFirstError,
	serverErrors,
	validateSettings,
	type FieldErrors,
} from './validate';
import type { ViewProps } from './PrivacyApp';
import type { AccessibilitySettings, Obligation } from './types';

const levelLabel = ( level: Obligation[ 'level' ] ): string =>
	( {
		required: __( 'Required', 'blubiq' ),
		recommended: _x(
			'Recommended',
			'masculine, accessibility option',
			'blubiq'
		),
		exempt: __( 'Exempt', 'blubiq' ),
		info: __( 'Good to know', 'blubiq' ),
	} )[ level ];







export const issuesList = ( text: string ): string[] =>
	text
		.split( /\n+/ )
		.map( ( line ) => line.trim() )
		.filter( Boolean );

 
function Duties( { items }: { items: Obligation[] } ) {
	if ( ! items.length ) {
		return (
			<p>
				{ __(
					'Save the statement to see the site’s obligations.',
					'blubiq'
				) }
			</p>
		);
	}
	return (
		<ul className="zz-pv-duties">
			{ items.map( ( item ) => (
				<li key={ item.id } className={ `is-${ item.level }` }>
					<span className={ `zz-pv-duty is-${ item.level }` }>
						{ levelLabel( item.level ) }
					</span>
					<div>
						<strong>{ item.title }</strong>
						<span>{ item.text }</span>
						{ ( item.law || item.url ) && (
							<span className="zz-pv-duties__law">
								{ item.law }
								{ item.url && (
									<>
										{ ' ' }
										<a
											href={ item.url }
											target="_blank"
											rel="noreferrer"
										>
											{ _x(
												'Source',
												'credit or reference source',
												'blubiq'
											) }
											<PIcon
												name="external"
												size={ 12 }
											/>
										</a>
									</>
								) }
							</span>
						) }
					</div>
				</li>
			) ) }
		</ul>
	);
}

export function AccessibilityView( props: ViewProps ) {
	const { config, state, setState, notify } = props;
	const [ value, setValue ] = useState< AccessibilitySettings >(
		state.settings.accessibility
	);
	const [ errors, setErrors ] = useState< FieldErrors >( {} );
	const [ busy, setBusy ] = useState( false );
	const [ reading, setReading ] = useState( false );
	const [ duties, setDuties ] = useState( false );
	const dirty =
		JSON.stringify( value ) !==
		JSON.stringify( state.settings.accessibility );
	const doc = state.documents.find( ( item ) => item.id === 'accessibility' );
	const tips = statementTips();
	const required = state.a11y.filter(
		( item ) => item.level === 'required'
	).length;
	const change = ( next: AccessibilitySettings ) => {
		setErrors( clearChanged( errors, 'accessibility', value, next ) );
		setValue( next );
	};
	const set =
		< K extends keyof AccessibilitySettings >( key: K ) =>
		( next: AccessibilitySettings[ K ] ) =>
			change( { ...value, [ key ]: next } );
	const field = ( key: keyof AccessibilitySettings ) => {
		const path = `accessibility.${ key }`;
		return {
			path,
			error: errors[ path ],
			attrs: {
				id: fieldId( path ),
				'aria-invalid': errors[ path ] ? ( true as const ) : undefined,
			},
		};
	};
	const invalid = ( found: FieldErrors ) => {
		setErrors( found );
		notify( {
			status: 'error',
			text: __(
				'Statement not saved: check the fields marked in red.',
				'blubiq'
			),
		} );
		focusFirstError();
	};

	const save = async () => {
		const found = validateSettings( { accessibility: value } );
		if ( Object.keys( found ).length ) {
			invalid( found );
			return;
		}
		setBusy( true );
		try {
			const next = await privacyApi.save( { accessibility: value } );
			setState( next );
			setValue( next.settings.accessibility );
			setErrors( {} );
			notify( {
				status: 'success',
				text: __( 'Saved. The statement has been updated.', 'blubiq' ),
			} );
		} catch ( error ) {
			const fields = serverErrors( error );
			if ( Object.keys( fields ).length ) {
				invalid( fields );
			} else {
				notify( {
					status: 'error',
					text: errorMessage( error, __( 'Not saved.', 'blubiq' ) ),
				} );
			}
		}
		setBusy( false );
	};

	const textarea = (
		key: 'service' | 'burden' | 'alternatives',
		label: string,
		info: string,
		rows = 3
	) => {
		const f = field( key );
		return (
			<FieldBox path={ f.path } error={ f.error }>
				<InfoTextareaControl
					label={ label }
					info={ info }
					value={ value[ key ] }
					onChange={ set( key ) }
					rows={ rows }
					{ ...f.attrs }
				/>
			</FieldBox>
		);
	};

	return (
		<>
			<section className="zz-stats-card zz-pv-panel zz-pv-a11y-duties">
				<header className="zz-pv-card__head">
					<div>
						<h2>
							<PIcon name="accessibility" size={ 18 } />
							{ __( 'What the law asks of this site', 'blubiq' ) }
						</h2>
						<p className="zz-pv-muted">
							{ __(
								'It depends on who publishes the site and what it offers: it updates when you change “Who publishes the site” below or turn on the shop.',
								'blubiq'
							) }
						</p>
					</div>
					<Button
						variant="secondary"
						icon={ <Icon name="info" size={ 16 } /> }
						aria-haspopup="dialog"
						onClick={ () => setDuties( true ) }
					>
						{ required > 0
							? `${ __( 'Information', 'blubiq' ) } (${ required })`
							: __( 'Information', 'blubiq' ) }
					</Button>
				</header>
				{ duties && (
					<InfoModal
						wide
						title={ __(
							'What the law asks of this site',
							'blubiq'
						) }
						onClose={ () => setDuties( false ) }
					>
						<p>
							{ __(
								'It depends on who publishes the site and what it offers: it updates when you change “Who publishes the site” or turn on the shop.',
								'blubiq'
							) }
						</p>
						<Duties items={ state.a11y } />
					</InfoModal>
				) }
			</section>

			<section className="zz-stats-card zz-pv-panel zz-pv-a11y-statement">
				<header className="zz-pv-card__head zz-pv-card__head--tight">
					<h2>{ __( 'Accessibility statement', 'blubiq' ) }</h2>
					{ doc?.available && (
						<div className="zz-pv-actions">
							<Button
								variant="secondary"
								icon={ <PIcon name="eye" size={ 16 } /> }
								onClick={ () => setReading( true ) }
							>
								{ __( 'Preview', 'blubiq' ) }
							</Button>
							{ doc.url && (
								<Button
									variant="tertiary"
									href={ doc.url }
									target="_blank"
									rel="noreferrer"
									icon={
										<PIcon name="external" size={ 16 } />
									}
								>
									{ __( 'Open the page', 'blubiq' ) }
								</Button>
							) }
						</div>
					) }
				</header>
				<AccessibilityBasics
					value={ value }
					onChange={ change }
					errors={ errors }
				/>
				{ value.enabled && (
					<>
						<div className="zz-pv-grid2">
							<Choice
								label={ __( 'Compliance status', 'blubiq' ) }
								info={ tips.status }
								variant="segmented"
								allowUnset={ false }
								value={ value.status }
								options={ [
									{
										value: 'full',
										label: __( 'Compliant', 'blubiq' ),
									},
									{
										value: 'partial',
										label: __( 'Partial', 'blubiq' ),
									},
									{
										value: 'none',
										label: __( 'Non-compliant', 'blubiq' ),
									},
								] }
								onChange={ ( next ) =>
									set( 'status' )(
										next as AccessibilitySettings[ 'status' ]
									)
								}
							/>
							<Choice
								label={ __( 'Reference standard', 'blubiq' ) }
								info={ tips.standard }
								variant="segmented"
								allowUnset={ false }
								value={ value.standard }
								options={ [
									{
										value: 'wcag21aa',
										label: __(
											'WCAG 2.1 AA (EN 301 549)',
											'blubiq'
										),
									},
									{
										value: 'wcag22aa',
										label: __( 'WCAG 2.2 AA', 'blubiq' ),
									},
								] }
								onChange={ ( next ) =>
									set( 'standard' )(
										next as AccessibilitySettings[ 'standard' ]
									)
								}
							/>
						</div>
						{ textarea(
							'service',
							__( 'Service description', 'blubiq' ),
							tips.service
						) }
						<FieldBox
							path="accessibility.issues"
							error={ errors[ 'accessibility.issues' ] }
						>
							<TagField
								label={ __( 'Inaccessible content', 'blubiq' ) }
								info={ tips.issues }
								values={ issuesList( value.issues ) }
								onChange={ ( list ) =>
									set( 'issues' )( list.join( '\n' ) )
								}
								placeholder={ __(
									'Write an item and press Enter',
									'blubiq'
								) }
								lines
								editable
							/>
						</FieldBox>
						{ textarea(
							'burden',
							__( 'Disproportionate burden', 'blubiq' ),
							tips.burden
						) }
						{ textarea(
							'alternatives',
							__( 'Accessible alternatives', 'blubiq' ),
							tips.alternatives
						) }
						<div className="zz-pv-grid2">
							<Choice
								label={ __( 'Assessment', 'blubiq' ) }
								info={ tips.evaluation }
								variant="segmented"
								allowUnset={ false }
								value={ value.evaluation }
								options={ [
									{
										value: 'self',
										label: __(
											'Self-assessment',
											'blubiq'
										),
									},
									{
										value: 'third',
										label: __(
											'By third parties',
											'blubiq'
										),
									},
								] }
								onChange={ ( next ) =>
									set( 'evaluation' )(
										next as AccessibilitySettings[ 'evaluation' ]
									)
								}
							/>
							{ value.evaluation === 'third' && (
								<FieldBox
									path="accessibility.evaluator"
									error={
										errors[ 'accessibility.evaluator' ]
									}
								>
									<InfoTextControl
										label={ __( 'Who did it *', 'blubiq' ) }
										info={ tips.evaluator }
										value={ value.evaluator }
										onChange={ set( 'evaluator' ) }
										{ ...field( 'evaluator' ).attrs }
									/>
								</FieldBox>
							) }
							<FieldBox
								path="accessibility.methods"
								error={ errors[ 'accessibility.methods' ] }
							>
								<InfoTextControl
									label={ __( 'How you checked', 'blubiq' ) }
									info={ tips.methods }
									value={ value.methods }
									onChange={ set( 'methods' ) }
									{ ...field( 'methods' ).attrs }
								/>
							</FieldBox>
							<FieldBox
								path="accessibility.reviewDate"
								error={ errors[ 'accessibility.reviewDate' ] }
							>
								<DateField
									label={ __( 'Last review', 'blubiq' ) }
									info={ tips.reviewDate }
									value={ value.reviewDate }
									max="today"
									onChange={ ( next ) =>
										set( 'reviewDate' )( next ?? '' )
									}
								/>
							</FieldBox>
							<FieldBox
								path="accessibility.responseDays"
								error={ errors[ 'accessibility.responseDays' ] }
							>
								<InfoTextControl
									type="number"
									min={ 1 }
									max={ 60 }
									label={ __(
										'Days to reply to reports',
										'blubiq'
									) }
									info={ tips.responseDays }
									value={ String( value.responseDays ) }
									onChange={ ( next ) =>
										set( 'responseDays' )( Number( next ) )
									}
									{ ...field( 'responseDays' ).attrs }
								/>
							</FieldBox>
							{ value.entity === 'public' && (
								<FieldBox
									path="accessibility.agidUrl"
									error={ errors[ 'accessibility.agidUrl' ] }
								>
									<InfoTextControl
										type="url"
										label={ __(
											'Statement on AgID’s site',
											'blubiq'
										) }
										info={ tips.agidUrl }
										value={ value.agidUrl }
										onChange={ set( 'agidUrl' ) }
										{ ...field( 'agidUrl' ).attrs }
									/>
								</FieldBox>
							) }
						</div>
					</>
				) }
				<FloatingSaveBar
					dirty={ dirty }
					busy={ busy }
					onSave={ () => void save() }
					onReset={ () => {
						setValue( state.settings.accessibility );
						setErrors( {} );
					} }
				/>
			</section>

			<ToolbarCard { ...props } />

			{ reading && doc && (
				<ReaderModal
					doc={ doc }
					locale={ config.locale }
					onClose={ () => setReading( false ) }
				/>
			) }
		</>
	);
}
