















// eslint-disable-next-line no-restricted-imports
import { createInterpolateElement } from '@wordpress/element';
import { useCallback, useEffect, useState } from 'react';
import { Button, Notice, TextControl } from '@wordpress/components';
import { __, sprintf } from '../i18n';
import { areaMethod } from '../api/current';
import {
	connectMessage,
	consoleState,
	GSC_CHANNEL,
	inspectUrl,
	mainSitemap,
} from '../seo/searchConsole';
import type { SearchConsoleSitemap, SearchConsoleStatus } from '../seo/types';
import { PlatformLogo } from '../pixels/admin/logos';
import { Details } from '../ui/Collapse';
import { CopyField } from '../ui/CopyBlock';
import { Icon } from '../ui/Icon';
import { Skeleton } from '../ui/Loader';

 
const ADD_URL = 'https://search.google.com/search-console/welcome';
const BING_URL = 'https://www.bing.com/webmasters/';

const external = (
	<span className="screen-reader-text">
		{ __( '(opens in a new tab)', 'blubiq' ) }
	</span>
);








function Out( {
	href,
	children,
}: {
	href: string;
	 
	children?: React.ReactNode;
} ) {
	return (
		<a href={ href } target="_blank" rel="noopener noreferrer">
			{ children }
			{ external }
		</a>
	);
}

export function SeoConsoleStep( {
	siteUrl,
	codes,
	touched,
	codeValid,
	onCode,
	onSaveCodes,
}: {
	 
	siteUrl: string;
	 
	codes: Record< string, unknown >;
	 
	touched: boolean;
	codeValid: ( value: string ) => boolean;
	onCode: ( engine: 'google' | 'bing', value: string ) => void;
	 
	onSaveCodes: () => Promise< void >;
} ) {
	const [ status, setStatus ] = useState< SearchConsoleStatus | null >(
		null
	);
	const [ loaded, setLoaded ] = useState( false );
	const [ sitemaps, setSitemaps ] = useState< SearchConsoleSitemap[] | null >(
		null
	);
	const [ busy, setBusy ] = useState< string | null >( null );
	const [ message, setMessage ] = useState< {
		text: string;
		error: boolean;
	} | null >( null );
	const [ codeSaved, setCodeSaved ] = useState( false );

	const load = useCallback( async () => {
		const next = await areaMethod( 'seo', 'gscStatus' )().catch(
			() => null
		);
		setStatus( next );
		setLoaded( true );
		if ( next?.connected && next.property ) {
			areaMethod( 'seo', 'gscSitemaps' )()
				.then( ( result ) => setSitemaps( result.sitemaps ) )
				.catch( () => setSitemaps( [] ) );
		}
	}, [] );

	useEffect( () => {
		void load();
	}, [ load ] );

	
	useEffect( () => {
		const onResult = ( data: unknown ) => {
			const payload = data as { type?: string; result?: string } | null;
			if ( payload?.type !== GSC_CHANNEL ) {
				return;
			}
			const result = String( payload.result ?? '' );
			setBusy( null );
			setMessage( {
				text: connectMessage( result ),
				error: result !== 'connected' && result !== 'missing',
			} );
			void load();
		};
		if ( typeof BroadcastChannel !== 'undefined' ) {
			const channel = new BroadcastChannel( GSC_CHANNEL );
			channel.onmessage = ( event ) => onResult( event.data );
			return () => channel.close();
		}
		const onStorage = ( event: StorageEvent ) => {
			if ( event.key !== GSC_CHANNEL || ! event.newValue ) {
				return;
			}
			try {
				onResult( JSON.parse( event.newValue ) );
			} catch {}
		};
		window.addEventListener( 'storage', onStorage );
		return () => window.removeEventListener( 'storage', onStorage );
	}, [ load ] );

	const act = async ( key: string, task: () => Promise< void > ) => {
		setBusy( key );
		setMessage( null );
		try {
			await task();
		} catch ( caught ) {
			setMessage( {
				text:
					caught instanceof Error ? caught.message : String( caught ),
				error: true,
			} );
		}
		setBusy( null );
	};

	const connect = async () => {
		
		const popup = window.open(
			status?.waitUrl ?? '',
			GSC_CHANNEL,
			'popup,width=520,height=720'
		);
		setBusy( 'connect' );
		setMessage( null );
		try {
			const { url } = await areaMethod( 'seo', 'gscConnect' )(
				window.location.href,
				!! popup
			);
			if ( popup ) {
				popup.location.href = url;
				setMessage( {
					text: __(
						'In the Google window choose the account you manage the site with and give your consent.',
						'blubiq'
					),
					error: false,
				} );
			} else {
				window.location.href = url;
			}
		} catch ( caught ) {
			popup?.close();
			setMessage( {
				text:
					caught instanceof Error ? caught.message : String( caught ),
				error: true,
			} );
		}
		setBusy( null );
	};

	const addSite = () =>
		act( 'add', async () => {
			setStatus( await areaMethod( 'seo', 'gscAddSite' )() );
			setMessage( {
				text: __(
					'The site is in Search Console, verified, and the sitemap is submitted. Google starts reading it in the next few days.',
					'blubiq'
				),
				error: false,
			} );
			void load();
		} );

	const submitSitemap = () =>
		act( 'sitemap', async () => {
			setSitemaps(
				( await areaMethod( 'seo', 'gscSubmitSitemap' )() ).sitemaps
			);
		} );

	const saveCode = () =>
		act( 'code', async () => {
			await onSaveCodes();
			setCodeSaved( true );
		} );

	if ( ! loaded ) {
		return (
			<Skeleton
				shape="lines"
				count={ 4 }
				label={ __( 'Search Console…', 'blubiq' ) }
			/>
		);
	}

	const state = consoleState( status );
	const property = status?.links.property || siteUrl;
	const sitemapUrl =
		status?.sitemapUrl ||
		status?.links.sitemap ||
		`${ siteUrl }wp-sitemap.xml`;
	const google = String( codes.google ?? '' );
	const bing = String( codes.bing ?? '' );
	const googleWrong = touched && ! codeValid( google );
	const bingWrong = touched && ! codeValid( bing );
	const sent = sitemaps ? mainSitemap( sitemaps, sitemapUrl ) : undefined;

	let auto: React.ReactNode = null;
	if ( state === 'connect' || state === 'waiting' ) {
		auto = (
			<>
				<p>
					{ __(
						'Connect the Google account you manage the site with: the builder adds the site to Search Console, verifies it and submits the sitemap by itself.',
						'blubiq'
					) }
				</p>
				<div>
					<Button
						variant="primary"
						onClick={ () => void connect() }
						isBusy={ busy === 'connect' }
						disabled={ busy !== null || state === 'waiting' }
						aria-describedby={
							state === 'waiting'
								? 'zz-seo-wizard-gsc-waiting'
								: undefined
						}
					>
						{ __( 'Connect Search Console', 'blubiq' ) }
					</Button>
				</div>
				{ state === 'waiting' && (
					<p
						className="zz-seo-wizard__console-note"
						id="zz-seo-wizard-gsc-waiting"
					>
						{ __(
							'Automatic connection is not available yet: meanwhile do the steps by hand below, it takes five minutes.',
							'blubiq'
						) }
					</p>
				) }
			</>
		);
	} else if ( state === 'add' ) {
		auto = (
			<>
				<p>
					{ status?.email
						? sprintf(
								/* translators: %s: Google account email. */
								__(
									'The account %s doesn’t have this site in Search Console yet: the builder adds it, verifies it with a code in the homepage and submits the sitemap.',
									'blubiq'
								),
								status.email
							)
						: __(
								'The connected Google account doesn’t have this site in Search Console yet: the builder adds it, verifies it with a code in the homepage and submits the sitemap.',
								'blubiq'
							) }
				</p>
				<div>
					<Button
						variant="primary"
						onClick={ () => void addSite() }
						isBusy={ busy === 'add' }
						disabled={ busy !== null }
					>
						{ __( 'Add the site to Search Console', 'blubiq' ) }
					</Button>
				</div>
			</>
		);
	} else if ( state === 'done' ) {
		auto = (
			<>
				<p className="zz-seo-wizard__console-ok">
					<Icon name="check" size={ 16 } />
					<span>
						{ __( 'Connected:', 'blubiq' ) }{ ' ' }
						<code>{ status?.property }</code>
						{ status?.email ? ` · ${ status.email }` : '' }
					</span>
				</p>
				{ sitemaps === null && (
					<Skeleton
						shape="lines"
						count={ 1 }
						label={ __( 'Sitemap…', 'blubiq' ) }
					/>
				) }
				{ sitemaps !== null &&
					( sent ? (
						<p className="zz-seo-wizard__console-ok">
							<Icon name="check" size={ 16 } />
							<span>
								{ __(
									'Sitemap submitted to Google.',
									'blubiq'
								) }
							</span>
						</p>
					) : (
						<div>
							<Button
								variant="primary"
								onClick={ () => void submitSitemap() }
								isBusy={ busy === 'sitemap' }
								disabled={
									busy !== null || ! status?.canSubmit
								}
							>
								{ __( 'Submit the sitemap', 'blubiq' ) }
							</Button>
						</div>
					) ) }
				<p className="zz-seo-wizard__console-note">
					{ createInterpolateElement(
						__(
							'<a>Ask Google to read the homepage right away</a> (“Request indexing” in URL Inspection).',
							'blubiq'
						),
						{ a: <Out href={ inspectUrl( property, siteUrl ) } /> }
					) }
				</p>
			</>
		);
	}

	const manual = (
		<ol className="zz-seo-wizard__console-steps">
			<li>
				<span>
					{ createInterpolateElement(
						__(
							'Open <a>Search Console</a>, choose “Add property” and then “URL prefix”, with this address:',
							'blubiq'
						),
						{ a: <Out href={ status?.links.add || ADD_URL } /> }
					) }
				</span>
				<CopyField
					text={ siteUrl }
					what={ __( 'the site address', 'blubiq' ) }
					mono
				/>
			</li>
			<li>
				<span>
					{ __(
						'As the verification method choose “HTML tag”, copy the tag and paste it here (the code alone works too). Save the code, go back to Search Console and press “Verify”.',
						'blubiq'
					) }
				</span>
				<div className="zz-seo-wizard__console-code">
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						label={ __( 'Google code', 'blubiq' ) }
						help={
							googleWrong
								? __(
										'The code only: letters, numbers and the symbols _ = + / . : -',
										'blubiq'
									)
								: undefined
						}
						className={ googleWrong ? 'is-invalid' : undefined }
						value={ google }
						onChange={ ( text ) => {
							setCodeSaved( false );
							onCode( 'google', text );
						} }
					/>
					<Button
						variant="secondary"
						onClick={ () => void saveCode() }
						isBusy={ busy === 'code' }
						disabled={
							busy !== null || ! google || ! codeValid( google )
						}
					>
						{ __( 'Save the code', 'blubiq' ) }
					</Button>
				</div>
				{ codeSaved && (
					<p className="zz-seo-wizard__console-ok" role="status">
						<Icon name="check" size={ 16 } />
						<span>
							{ __(
								'Saved: the code is in the homepage. Now press “Verify” in Search Console.',
								'blubiq'
							) }
						</span>
					</p>
				) }
			</li>
			<li>
				<span>
					{ createInterpolateElement(
						__(
							'In the <a>Sitemaps</a> section paste this address and press “Submit”:',
							'blubiq'
						),
						{
							a: (
								<Out
									href={
										status?.links.sitemaps ||
										'https://search.google.com/search-console/sitemaps'
									}
								/>
							),
						}
					) }
				</span>
				<CopyField
					text={ sitemapUrl }
					what={ __( 'the sitemap address', 'blubiq' ) }
					mono
				/>
			</li>
			<li>
				<span>
					{ createInterpolateElement(
						__(
							'In <a>URL Inspection</a> check the homepage and press “Request indexing”: Google reads it among the first. Do the same for the most important pages.',
							'blubiq'
						),
						{ a: <Out href={ inspectUrl( property, siteUrl ) } /> }
					) }
				</span>
			</li>
		</ol>
	);

	return (
		<>
			<h3 className="zz-seo-wizard__heading">
				<PlatformLogo id="search-console" size={ 28 } />
				{ __( 'Google Search Console', 'blubiq' ) }
			</h3>
			<p className="zz-onboarding__help">
				{ __(
					'The step that makes the site findable on Google. A new site, without Search Console, can stay out of searches for weeks: here you tell Google the site exists and hand it the list of pages. It’s free, a Google account is enough.',
					'blubiq'
				) }
			</p>

			{ message && (
				<Notice
					status={ message.error ? 'error' : 'success' }
					isDismissible={ false }
				>
					{ message.text }
				</Notice>
			) }

			{ auto && <div className="zz-seo-wizard__console">{ auto }</div> }

			{ state === 'manual' ? (
				<div className="zz-seo-wizard__console">{ manual }</div>
			) : (
				<Details
					defaultOpen={ state === 'waiting' || !! google }
					chevron
					className="zz-seo-wizard__console-details"
					summary={
						state === 'done'
							? __(
									'Without connecting: the manual steps',
									'blubiq'
								)
							: __( 'By hand, step by step', 'blubiq' )
					}
				>
					{ manual }
				</Details>
			) }

			<Details
				defaultOpen={ !! bing }
				chevron
				className="zz-seo-wizard__console-details"
				summary={
					<span className="zz-seo-wizard__heading">
						<PlatformLogo id="bing" size={ 24 } />
						{ __( 'Bing Webmaster Tools (optional)', 'blubiq' ) }
					</span>
				}
			>
				<p className="zz-seo-wizard__console-note">
					{ createInterpolateElement(
						__(
							'In <a>Bing Webmaster Tools</a> choose “Import from Google Search Console”, or paste the verification code here. Bing also powers Copilot and other AI engines.',
							'blubiq'
						),
						{ a: <Out href={ status?.links.bing || BING_URL } /> }
					) }
				</p>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Bing code', 'blubiq' ) }
					help={
						bingWrong
							? __(
									'The code only: letters, numbers and the symbols _ = + / . : -',
									'blubiq'
								)
							: undefined
					}
					className={ bingWrong ? 'is-invalid' : undefined }
					value={ bing }
					onChange={ ( text ) => onCode( 'bing', text ) }
				/>
			</Details>
		</>
	);
}
