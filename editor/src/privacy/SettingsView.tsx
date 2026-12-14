








import { useState } from 'react';
import { __, _n, sprintf } from '../i18n';
import { FloatingSaveBar } from '../ui/SaveBar';
import { Button } from '@wordpress/components';
import { Tabs } from '../ui/controls';
import { errorMessage, privacyApi } from './api';
import {
	AiFields,
	HostingFields,
	LawsFields,
	OwnerFields,
	ProcessingFields,
	processingOn,
	RetentionFields,
	ShopFields,
} from './forms';
import { PIcon } from './icons';
import { PrefillModal } from './PrefillModal';
import {
	clearChanged,
	focusFirstError,
	serverErrors,
	validateSettings,
	type FieldErrors,
} from './validate';
import type { ViewProps } from './PrivacyApp';
import type { PrefillItem, Settings } from './types';

type Groups = Pick<
	Settings,
	| 'owner'
	| 'dpo'
	| 'representative'
	| 'laws'
	| 'chRepresentative'
	| 'ukRepresentative'
	| 'hosting'
	| 'processing'
	| 'retention'
	| 'shop'
	| 'ai'
>;

type Tab = 'owner' | 'site' | 'hosting' | 'shop';

const pick = ( settings: Settings ): Groups => ( {
	owner: settings.owner,
	dpo: settings.dpo,
	representative: settings.representative,
	laws: settings.laws,
	chRepresentative: settings.chRepresentative,
	ukRepresentative: settings.ukRepresentative,
	hosting: settings.hosting,
	processing: settings.processing,
	retention: settings.retention,
	shop: settings.shop,
	ai: settings.ai,
} );

 
const tabOf = ( path: string ): Tab =>
	(
		( {
			owner: 'owner',
			dpo: 'owner',
			representative: 'owner',
			laws: 'owner',
			chRepresentative: 'owner',
			ukRepresentative: 'owner',
			processing: 'site',
			ai: 'site',
			hosting: 'hosting',
			retention: 'hosting',
			shop: 'shop',
		} ) as Record< string, Tab >
	 )[ path.split( '.' )[ 0 ] ] ?? 'owner';

export function SettingsView( { state, setState, notify }: ViewProps ) {
	const [ form, setForm ] = useState< Groups >( () =>
		pick( state.settings )
	);
	
	const [ tab, setTab ] = useState< Tab >( () => {
		const sub = window.location.hash.split( '/' )[ 1 ] ?? '';
		return ( [ 'owner', 'site', 'hosting', 'shop' ] as string[] ).includes(
			sub
		)
			? ( sub as Tab )
			: 'owner';
	} );
	const [ busy, setBusy ] = useState( '' );
	const [ errors, setErrors ] = useState< FieldErrors >( {} );
	
	const [ prefilled, setPrefilled ] = useState< PrefillItem[] | null >(
		null
	);
	const dirty =
		JSON.stringify( form ) !== JSON.stringify( pick( state.settings ) );
	const hosts = state.catalog.filter(
		( service ) => service.group === 'hosting'
	);
	const set =
		< K extends keyof Groups >( key: K ) =>
		( value: Groups[ K ] ) => {
			setErrors( clearChanged( errors, key, form[ key ], value ) );
			setForm( { ...form, [ key ]: value } );
		};

	const invalid = ( found: FieldErrors ) => {
		setErrors( found );
		const first = Object.keys( found )[ 0 ];
		if ( first ) {
			setTab( tabOf( first ) );
		}
		notify( {
			status: 'error',
			text: sprintf(
				/* translators: %d: Fields to fix. */
				_n(
					'Data not saved: %d field to correct, marked in red.',
					'Data not saved: %d fields to correct, marked in red.',
					Object.keys( found ).length,
					'blubiq'
				),
				Object.keys( found ).length
			),
		} );
		focusFirstError();
	};

	const save = async () => {
		const found = validateSettings( form );
		if ( Object.keys( found ).length ) {
			invalid( found );
			return;
		}
		setBusy( 'save' );
		try {
			const next = await privacyApi.save( form );
			setState( next );
			setForm( pick( next.settings ) );
			setErrors( {} );
			notify( {
				status: 'success',
				text: __(
					'Data saved. The documents have been updated.',
					'blubiq'
				),
			} );
		} catch ( error ) {
			const fields = serverErrors( error );
			if ( Object.keys( fields ).length ) {
				invalid( fields );
			} else {
				notify( {
					status: 'error',
					text: errorMessage(
						error,
						__( 'Data not saved.', 'blubiq' )
					),
				} );
			}
		}
		setBusy( '' );
	};

	const prefill = async () => {
		setBusy( 'prefill' );
		try {
			const result = await privacyApi.prefill();
			setState( result.state );
			setForm( { ...form, owner: { ...result.state.settings.owner } } );
			setPrefilled( result.items ?? [] );
		} catch ( error ) {
			notify( {
				status: 'error',
				text: errorMessage( error, __( 'Data not copied.', 'blubiq' ) ),
			} );
		}
		setBusy( '' );
	};

	 
	const label = ( key: Tab, text: string ): string => {
		const count = Object.keys( errors ).filter(
			( path ) => tabOf( path ) === key
		).length;
		return count ? `${ text } (${ count })` : text;
	};

	const tabs: Array< [ Tab, string ] > = [
		[ 'owner', label( 'owner', __( 'Controller', 'blubiq' ) ) ],
		[ 'site', label( 'site', __( 'What the site does', 'blubiq' ) ) ],
		[
			'hosting',
			label( 'hosting', __( 'Hosting and retention', 'blubiq' ) ),
		],
		
		[ 'shop', label( 'shop', __( 'Shop', 'blubiq' ) ) ],
	];
	
	const selling =
		state.shop || processingOn( form.processing, state.detected, 'orders' );

	return (
		<section className="zz-stats-card zz-pv-panel zz-pv-settings">
			<header className="zz-pv-card__head">
				<Tabs
					tabs={ tabs }
					value={ tab }
					onChange={ setTab }
					label={ __( 'Data', 'blubiq' ) }
				/>
				{ tab === 'owner' && (
					<Button
						variant="secondary"
						isBusy={ busy === 'prefill' }
						disabled={ !! busy }
						onClick={ () => void prefill() }
					>
						{ __(
							'Copy the empty data from SEO and invoicing',
							'blubiq'
						) }
					</Button>
				) }
			</header>
			{ tab === 'owner' && (
				<>
					<OwnerFields
						errors={ errors }
						owner={ form.owner }
						onChange={ set( 'owner' ) }
						dpo={ form.dpo }
						onDpo={ set( 'dpo' ) }
						representative={ form.representative }
						onRepresentative={ set( 'representative' ) }
					/>
					<LawsFields
						errors={ errors }
						country={ form.owner.country }
						laws={ form.laws }
						onLaws={ set( 'laws' ) }
						chRepresentative={ form.chRepresentative }
						onChRepresentative={ set( 'chRepresentative' ) }
						ukRepresentative={ form.ukRepresentative }
						onUkRepresentative={ set( 'ukRepresentative' ) }
						suggested={ state.laws?.suggested }
					/>
				</>
			) }
			{ tab === 'site' && (
				<>
					<p className="zz-pv-muted">
						{ __(
							'“Auto” uses what the builder sees on the site (forms, newsletter, shop, comments). Choose Yes or No if it is different.',
							'blubiq'
						) }
					</p>
					<ProcessingFields
						value={ form.processing }
						detected={ state.detected }
						onChange={ set( 'processing' ) }
					/>
					<h3 className="zz-pv-subhead">
						<PIcon name="bot" size={ 18 } />
						{ __( 'Artificial intelligence', 'blubiq' ) }
					</h3>
					<p className="zz-pv-muted">
						{ __(
							'For the notice on the use of AI (AI Act, Art. 50; Law 132/2025). The page is needed if the site has an AI chat, publishes content created with AI or uses it for automated decisions.',
							'blubiq'
						) }
					</p>
					<AiFields
						errors={ errors }
						value={ form.ai }
						onChange={ set( 'ai' ) }
						chat={ processingOn(
							form.processing,
							state.detected,
							'aiChat'
						) }
						content={ processingOn(
							form.processing,
							state.detected,
							'aiContent'
						) }
						professional={ form.owner.type === 'professional' }
					/>
				</>
			) }
			{ tab === 'hosting' && (
				<>
					<h3>{ __( 'Hosting', 'blubiq' ) }</h3>
					<HostingFields
						errors={ errors }
						value={ form.hosting }
						hosts={ hosts }
						onChange={ set( 'hosting' ) }
					/>
					<h3>{ __( 'How long data is kept', 'blubiq' ) }</h3>
					<RetentionFields
						value={ form.retention }
						onChange={ set( 'retention' ) }
					/>
				</>
			) }
			{ tab === 'shop' && (
				<>
					<p className="zz-pv-muted">
						{ __(
							'Turn on “Online sales” if the site sells, even without WooCommerce: with an external payment (Stripe, PayPal, SumUp…) or by pointing to a shop on another platform. You need the terms of sale, the Shipping and returns page and the withdrawal page.',
							'blubiq'
						) }
					</p>
					<ProcessingFields
						only={ [ 'orders' ] }
						value={ form.processing }
						detected={ state.detected }
						onChange={ set( 'processing' ) }
					/>
					{ selling && (
						<ShopFields
							errors={ errors }
							value={ form.shop }
							onChange={ set( 'shop' ) }
						/>
					) }
				</>
			) }
			{ prefilled && (
				<PrefillModal
					items={ prefilled }
					onClose={ () => setPrefilled( null ) }
				/>
			) }
			<FloatingSaveBar
				dirty={ dirty }
				busy={ busy === 'save' }
				onSave={ () => void save() }
				onReset={ () => {
					setForm( pick( state.settings ) );
					setErrors( {} );
				} }
			/>
		</section>
	);
}
