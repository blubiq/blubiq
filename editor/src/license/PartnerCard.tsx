









import { useEffect, useId, useState } from 'react';
import { __, sprintf } from '../i18n';
import { ApiError } from '../api/types';
import { CopyField } from '../ui/CopyBlock';
import { FloatingSaveBar, type SaveBarResult } from '../ui/SaveBar';
import { ToggleControl } from '../ui/Switch';
import { TextControl } from '../ui/TextControl';
import { uiLocale } from '../ui/locale';
import {
	loadAffiliate,
	savePartner,
	type AffiliateState,
	type LicenseState,
} from './api';
import { LicenseIcon } from './icons';
import { ExternalButton, Fact } from './parts';
import { money, partnerCode, partnerCodeValid } from './view';








export function PartnerCard( {
	state,
	onState,
}: {
	state: LicenseState;
	onState: ( next: LicenseState ) => void;
} ) {
	const titleId = useId();
	const saved = state.partner;
	const [ code, setCode ] = useState( saved.code );
	const [ credit, setCredit ] = useState( saved.credit );
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< SaveBarResult | null >( null );
	const [ affiliate, setAffiliate ] = useState< AffiliateState | null >(
		null
	);
	const [ loading, setLoading ] = useState( false );
	const connected = state.account.connected;

	
	const load = async ( fresh: boolean ) => {
		setLoading( true );
		try {
			setAffiliate( ( await loadAffiliate( fresh ) ).affiliate );
		} catch {
			setAffiliate( null );
		} finally {
			setLoading( false );
		}
	};
	useEffect( () => {
		setAffiliate( null );
		if ( ! connected ) {
			return;
		}
		let live = true;
		loadAffiliate( false )
			.then( ( data ) => live && setAffiliate( data.affiliate ) )
			.catch( () => live && setAffiliate( null ) );
		return () => {
			live = false;
		};
	}, [ connected ] );

	const clean = partnerCode( code );
	const valid = partnerCodeValid( clean );
	const dirty = clean !== saved.code || credit !== saved.credit;

	const save = async () => {
		if ( ! valid ) {
			setResult( {
				status: 'error',
				messages: [
					__(
						'The partner code has 8 lowercase letters or digits: copy it again from the partner’s blubiq account.',
						'blubiq'
					),
				],
			} );
			return;
		}
		setBusy( true );
		setResult( null );
		try {
			const next = await savePartner( clean, credit );
			onState( next );
			setCode( next.partner.code );
			setCredit( next.partner.credit );
			setResult( {
				status: 'success',
				messages: [ next.message || __( 'Saved.', 'blubiq' ) ],
			} );
		} catch ( error ) {
			setResult( {
				status: 'error',
				messages: [
					error instanceof ApiError
						? error.message
						: __( 'Something went wrong: try again.', 'blubiq' ),
				],
			} );
		} finally {
			setBusy( false );
		}
	};

	const own = affiliate?.available ? affiliate : null;
	const locale = uiLocale();
	const amount = ( cents?: number ) =>
		money( cents ?? 0, own?.currency ?? 'EUR', locale );

	return (
		<section
			className="zz-license-card zz-license-partner"
			aria-labelledby={ titleId }
		>
			<header className="zz-license-card__head">
				<span className="zz-license-card__icon">
					<LicenseIcon name="partner" size={ 22 } />
				</span>
				<div className="zz-license-card__title">
					<span className="zz-license-card__eyebrow">
						{ __( 'Affiliation', 'blubiq' ) }
					</span>
					<h3 id={ titleId }>
						{ __( 'Recommend blubiq', 'blubiq' ) }
					</h3>
				</div>
			</header>

			{ connected && own && (
				<div className="zz-license-partner__own">
					<p className="zz-license-card__lead">
						{ __(
							'Your partner link: whoever buys a blubiq plan after opening it earns you a commission, once per account. It is an affiliate link: say so when you share it.',
							'blubiq'
						) }
					</p>
					<CopyField
						label={ __( 'Your partner link', 'blubiq' ) }
						text={ own.link ?? '' }
						what={ __( 'the partner link', 'blubiq' ) }
					/>
					<dl className="zz-license-facts">
						<Fact icon="link" label={ __( 'Visits', 'blubiq' ) }>
							{ String( own.visits ?? 0 ) }
						</Fact>
						<Fact
							icon="user"
							label={ __( 'Customers brought', 'blubiq' ) }
						>
							{ String( own.customers ?? 0 ) }
						</Fact>
						<Fact
							icon="calendar"
							label={ __( 'Pending', 'blubiq' ) }
						>
							{ amount( own.pending ) }
						</Fact>
						<Fact icon="partner" label={ __( 'Earned', 'blubiq' ) }>
							{ sprintf(
								/* translators: 1: Earned and not yet paid, 2: Already paid. */
								__( '%1$s (paid: %2$s)', 'blubiq' ),
								amount( own.earned ),
								amount( own.paid )
							) }
						</Fact>
					</dl>
					<div className="zz-license-actions">
						{ own.pageUrl && (
							<ExternalButton
								href={ own.pageUrl }
								icon="external"
							>
								{ __( 'Open in the account', 'blubiq' ) }
							</ExternalButton>
						) }
						{ own.termsUrl && (
							<ExternalButton href={ own.termsUrl } icon="info">
								{ __( 'Affiliate terms', 'blubiq' ) }
							</ExternalButton>
						) }
						<button
							type="button"
							className={ `button${
								loading ? ' zz-is-loading' : ''
							}` }
							aria-busy={ loading || undefined }
							disabled={ loading }
							onClick={ () => void load( true ) }
						>
							<LicenseIcon name="refresh" size={ 16 } />
							{ __( 'Refresh', 'blubiq' ) }
						</button>
					</div>
				</div>
			) }

			{ connected && affiliate && ! affiliate.available && (
				<p className="zz-license-card__lead">
					{ __(
						'The blubiq affiliate program is coming: your partner link will appear here.',
						'blubiq'
					) }
				</p>
			) }

			{ ! connected && (
				<p className="zz-license-card__lead">
					{ __(
						'Connect the site to your blubiq account to see your partner link here: whoever buys a plan from it earns you a commission.',
						'blubiq'
					) }
				</p>
			) }

			<div className="zz-license-partner__site">
				<TextControl
					label={ __( 'Partner code of this site', 'blubiq' ) }
					help={
						saved.constant
							? __(
									'Set in wp-config.php with BLUBIQ_PARTNER: the field is not used.',
									'blubiq'
								)
							: __(
									'If an agency or a freelancer built the site, write their code: blubiq purchase links on this site carry it. It doesn’t change the price.',
									'blubiq'
								)
					}
					value={ saved.constant ? saved.active : code }
					disabled={ saved.constant || busy }
					spellCheck={ false }
					autoComplete="off"
					maxLength={ 200 }
					onChange={ setCode }
				/>
				{ own?.code && ! saved.constant && clean !== own.code && (
					<button
						type="button"
						className="button button-link"
						onClick={ () => setCode( own.code ?? '' ) }
					>
						{ __( 'Use my code', 'blubiq' ) }
					</button>
				) }
				<ToggleControl
					label={ __(
						'Show “Made with blubiq” at the bottom of the site',
						'blubiq'
					) }
					help={ __(
						'A small link at the end of every public page, off by default. With the partner code the link carries it.',
						'blubiq'
					) }
					checked={ credit }
					disabled={ busy }
					onChange={ setCredit }
				/>
			</div>

			<FloatingSaveBar
				dirty={ dirty }
				busy={ busy }
				result={ result }
				text={ __( 'You changed the affiliation settings.', 'blubiq' ) }
				onSave={ () => void save() }
				onReset={ () => {
					setCode( saved.code );
					setCredit( saved.credit );
				} }
			/>
		</section>
	);
}
