










import { useEffect, useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import { Button, CheckboxControl, Notice } from '@wordpress/components';
import type { ProLocks } from '../config';
import { ProSlot } from '../proSlots';
import { Collapse } from '../ui/Collapse';
import { ToggleControl } from '../ui/Switch';
import { Select } from '../ui/Select';
import { TagField } from '../ui/TagField';
import { ModuleProLock } from '../ui/ProLock';
import { FloatingSaveBar, type SaveBarResult } from '../ui/SaveBar';
import { statsApi } from './api';
import { statsPro } from './context';
import { SettingGuide } from './Guide';
import type { StatsSettings, StatsState } from './types';

 
export type SettingsPart =
	'summary' | 'heatmap' | 'tracking' | 'returning' | 'geo';

 
const message = ( error: unknown ): string =>
	( error as { message?: string } )?.message ??
	__( 'Could not save: try again.', 'blubiq' );

 
const MAX_IPS = 50;

 
const MAX_PATHS = 50;

const IPV4 =
	/^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

 
const isIpv6 = ( value: string ): boolean => {
	if ( ! /^[0-9a-f:.]+$/i.test( value ) || ! value.includes( ':' ) ) {
		return false;
	}
	const halves = value.split( '::' );
	if ( halves.length > 2 ) {
		return false;
	}
	const last = value.split( ':' ).pop() ?? '';
	if ( last.includes( '.' ) && ! IPV4.test( last ) ) {
		return false;
	}
	const groups = halves
		.flatMap( ( half ) => ( half ? half.split( ':' ) : [] ) )
		.map( ( group ) => ( group.includes( '.' ) ? 'v4' : group ) );
	const count = groups.reduce(
		( total, group ) => total + ( group === 'v4' ? 2 : 1 ),
		0
	);
	const valid = groups.every(
		( group ) => group === 'v4' || /^[0-9a-f]{1,4}$/i.test( group )
	);
	return valid && ( halves.length === 2 ? count < 8 : count === 8 );
};






export const ipError = ( value: string ): string | null => {
	const [ address, ...extra ] = value.split( '/' );
	if ( extra.length || ! ( IPV4.test( address ) || isIpv6( address ) ) ) {
		return sprintf(
			/* translators: %s: Entry typed. */
			__(
				'“%s” is not a valid IP address: enter for example 203.0.113.7, 2001:db8::1 or a network like 192.168.1.0/24.',
				'blubiq'
			),
			value
		);
	}
	const bits = value.split( '/' )[ 1 ];
	const max = isIpv6( address ) ? 128 : 32;
	if (
		bits !== undefined &&
		( ! /^\d{1,3}$/.test( bits ) || Number( bits ) > max )
	) {
		return sprintf(
			/* translators: 1: Entry typed, 2: Maximum network bits. */
			__(
				'“%1$s”: after the / a number from 0 to %2$d is needed.',
				'blubiq'
			),
			value,
			max
		);
	}
	return null;
};

 
const normalizeIp = ( value: string ): string => {
	const [ address, bits ] = value.trim().toLowerCase().split( '/' );
	return bits !== undefined && /^\d+$/.test( bits )
		? `${ address }/${ Number( bits ) }`
		: value.trim().toLowerCase();
};






export const pathError = ( value: string ): string | null =>
	value.startsWith( '/' ) &&
	! value.startsWith( '//' ) &&
	! /[?#]/.test( value ) &&
	value.length <= 191
		? null
		: sprintf(
				/* translators: %s: Entry typed. */
				__(
					'“%s” is not a valid path: it must start with / and have no parameters (?) or anchors (#), for example /thanks/ or /wp-admin*.',
					'blubiq'
				),
				value
			);

 
export function Activation( {
	canManage,
	onEnabled,
}: {
	canManage: boolean;
	onEnabled: ( state: StatsState ) => void;
} ) {
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	const enable = async () => {
		setBusy( true );
		setError( '' );
		try {
			onEnabled( await statsApi.saveSettings( { enabled: true } ) );
		} catch ( e ) {
			setError( message( e ) );
			setBusy( false );
		}
	};
	return (
		<section className="zz-stats-card zz-stats-activation">
			<h2>
				{ __(
					'Site statistics, without cookies and without external services',
					'blubiq'
				) }
			</h2>
			<ul>
				<li>
					{ __(
						'Visits, pages, sources, devices and countries, plus actions: forms submitted, purchases, button clicks, calls, WhatsApp.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'In the editor you see how many visitors reach each section and how many click.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'The data stays in this site’s database: no cookies, the IP address isn’t saved, visitors are recognized only for a day.',
						'blubiq'
					) }
				</li>
				<li>
					{ __(
						'The script weighs about 2 KB and starts after the page loads: it doesn’t slow the site down.',
						'blubiq'
					) }
				</li>
			</ul>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ canManage ? (
				<Button
					variant="primary"
					onClick={ enable }
					isBusy={ busy }
					disabled={ busy }
				>
					{ _x( 'Turn on statistics', 'settings button', 'blubiq' ) }
				</Button>
			) : (
				<p>
					{ __(
						'Statistics are off: an administrator can turn them on.',
						'blubiq'
					) }
				</p>
			) }
		</section>
	);
}












function CollectIp( {
	draft,
	change,
	state,
}: {
	draft: StatsSettings;
	change: ( changes: Partial< StatsSettings > ) => void;
	state: StatsState;
} ) {
	const saved = state.settings.collectIp;
	const other = state.status.otherCmp ?? '';
	const legal = state.status.legalUrl ?? '';
	const legalLink = legal ? (
		<>
			{ ' ' }
			<a href={ legal }>{ __( 'Open the cookie banner', 'blubiq' ) }</a>
		</>
	) : null;
	return (
		<div id="zz-stats-ip" className="zz-stats-settings__block">
			<ToggleControl
				__nextHasNoMarginBottom
				label={ __( 'Save visitors’ IP addresses', 'blubiq' ) }
				help={
					draft.collectIp
						? __(
								'For visitors who accept statistics in the cookie banner, the full IP address of each visit is saved and the same browser is recognized on the following days too. With the bqLegal banner the script starts only after consent: visitors who don’t accept aren’t counted. IP addresses are deleted with the detail, after the days you keep.',
								'blubiq'
							)
						: __(
								'Off, visits are anonymous: the IP address isn’t saved and visitors are recognized only for a day.',
								'blubiq'
							)
				}
				checked={ draft.collectIp }
				onChange={ ( collectIp ) => change( { collectIp } ) }
			/>
			<Collapse open={ draft.collectIp && ! saved }>
				<Notice status="info" isDismissible={ false }>
					{ other
						? sprintf(
								/* translators: %s: Name of the other cookie banner plugin. */
								__(
									'The IP address is personal data: statistics then need consent. When you save, bqLegal lists blubiq statistics among the statistics services. Consent is asked by %s: IP addresses are saved only for visitors who accept statistics there, the others are counted anonymously.',
									'blubiq'
								),
								other
							)
						: __(
								'The IP address is personal data: statistics then need consent, and visitors who don’t accept are no longer counted. When you save, bqLegal lists blubiq statistics among the statistics services, turns on the cookie banner if it’s off and asks visitors who already chose for consent again.',
								'blubiq'
							) }
					{ legalLink }
				</Notice>
			</Collapse>
			<Collapse open={ ! draft.collectIp && saved }>
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'When you save, the IP addresses already saved are deleted and visits go back to being anonymous.',
						'blubiq'
					) }
				</Notice>
			</Collapse>
			<Collapse
				open={
					draft.collectIp &&
					saved &&
					state.settings.enabled &&
					! state.status.consent
				}
			>
				<Notice status="warning" isDismissible={ false }>
					{ __(
						'The cookie banner is off: without consent no IP address is saved. Turn it on in bqLegal.',
						'blubiq'
					) }
					{ legalLink }
				</Notice>
			</Collapse>
		</div>
	);
}

 
const SETTING_KEY = 'blubiq:stats-setting';

export function StatsSettingsPanel( {
	state,
	privacyUrl,
	locale,
	locks,
	onSaved,
}: {
	state: StatsState;
	privacyUrl: string;
	locale: string;
	locks?: ProLocks;
	onSaved: ( state: StatsState ) => void;
} ) {
	const [ draft, setDraft ] = useState< StatsSettings >( state.settings );
	const [ busy, setBusy ] = useState( false );
	
	const [ notice, setNotice ] = useState< SaveBarResult | null >( null );
	const change = ( changes: Partial< StatsSettings > ) =>
		setDraft( { ...draft, ...changes } );
	const dirty = JSON.stringify( draft ) !== JSON.stringify( state.settings );

	const save = async () => {
		setBusy( true );
		setNotice( null );
		try {
			const saved = await statsApi.saveSettings( draft );
			setDraft( saved.settings );
			onSaved( saved );
			setNotice( {
				status: 'success',
				messages: [ __( 'Settings saved.', 'blubiq' ) ],
			} );
		} catch ( e ) {
			setNotice( { status: 'error', messages: [ message( e ) ] } );
		}
		setBusy( false );
	};

	
	const slot = { draft, change, state, locale, onSaved, locks };
	
	const retention = [ 7, 14, 30, 60, 90 ].filter(
		( days ) =>
			days <= 30 ||
			statsPro( { locks } ) ||
			days === state.settings.retention
	);

	
	useEffect( () => {
		let target = '';
		try {
			target = window.sessionStorage.getItem( SETTING_KEY ) ?? '';
			window.sessionStorage.removeItem( SETTING_KEY );
		} catch {}
		const block = target ? document.getElementById( target ) : null;
		if ( ! block ) {
			return;
		}
		block.scrollIntoView( { behavior: 'smooth', block: 'center' } );
		block.classList.add( 'is-flash' );
		const timer = window.setTimeout(
			() => block.classList.remove( 'is-flash' ),
			2400
		);
		return () => window.clearTimeout( timer );
	}, [] );

	const processed = state.status.processed
		? new Intl.DateTimeFormat( locale, {
				dateStyle: 'medium',
				timeStyle: 'short',
			} ).format( new Date( state.status.processed * 1000 ) )
		: __( 'never', 'blubiq' );

	return (
		<div className="zz-stats-view">
			<section className="zz-stats-card zz-stats-settings">
				<h2>{ __( 'Settings', 'blubiq' ) }</h2>
				<ToggleControl
					__nextHasNoMarginBottom
					label={ _x(
						'Statistics on',
						'statistics settings status',
						'blubiq'
					) }
					help={ __(
						'When off, the script no longer runs and the collected numbers remain.',
						'blubiq'
					) }
					checked={ draft.enabled }
					onChange={ ( enabled ) => change( { enabled } ) }
				/>
				<Select
					label={ __( 'Detail kept', 'blubiq' ) }
					help={ __(
						'For cross filters (for example "from Google on smartphone"). Totals per day are kept forever.',
						'blubiq'
					) }
					value={ String( draft.retention ) }
					options={ retention.map( ( days ) => ( {
						value: String( days ),
						label: sprintf(
							/* translators: %d: Number of days. */
							__( '%d days', 'blubiq' ),
							days
						),
					} ) ) }
					onChange={ ( value ) =>
						change( { retention: Number( value ) } )
					}
				/>
				<fieldset className="zz-stats-settings__roles">
					<legend>
						{ __( 'Don’t count people logged in as', 'blubiq' ) }
					</legend>
					{ state.roles.map( ( role ) => (
						<CheckboxControl
							__nextHasNoMarginBottom
							key={ role.value }
							label={ role.label }
							checked={ draft.excludeRoles.includes(
								role.value
							) }
							onChange={ ( on ) =>
								change( {
									excludeRoles: on
										? [ ...draft.excludeRoles, role.value ]
										: draft.excludeRoles.filter(
												( r ) => r !== role.value
											),
								} )
							}
						/>
					) ) }
				</fieldset>
				<TagField
					label={ __( 'IP addresses not to count', 'blubiq' ) }
					help={ __(
						'Enter an address and press Enter (or comma, or space): for example the office or the agency. Networks work too, like 192.168.1.0/24. At most 50.',
						'blubiq'
					) }
					placeholder={ __( 'For example 203.0.113.7', 'blubiq' ) }
					values={ draft.excludeIps }
					onChange={ ( excludeIps ) => change( { excludeIps } ) }
					normalize={ normalizeIp }
					validate={ ipError }
					max={ MAX_IPS }
				/>
				<TagField
					label={ __( 'Pages not to count', 'blubiq' ) }
					help={ __(
						'Paths the statistics ignore, for example a thank-you or test page. Enter the path and press Enter; * stands for “anything” (for example /thanks/* or /products*). At most 50.',
						'blubiq'
					) }
					placeholder={ __( 'For example /thanks/', 'blubiq' ) }
					values={ draft.excludePaths }
					onChange={ ( excludePaths ) => change( { excludePaths } ) }
					normalize={ ( value ) => value.trim().toLowerCase() }
					validate={ pathError }
					max={ MAX_PATHS }
				/>
				<ToggleControl
					__nextHasNoMarginBottom
					label={ __(
						'Respect "Do Not Track" and "Global Privacy Control"',
						'blubiq'
					) }
					info={ <SettingGuide name="dnt" /> }
					checked={ draft.respectDnt }
					onChange={ ( respectDnt ) => change( { respectDnt } ) }
				/>
				<CollectIp draft={ draft } change={ change } state={ state } />
				<ProSlot
					name="stats.settings"
					part="summary"
					fallback={ null }
					{ ...slot }
				/>
				<ProSlot
					name="stats.settings"
					part="heatmap"
					fallback={
						<ModuleProLock
							locks={ locks }
							feature="stats_heatmap"
							title={ __( 'Click heatmap', 'blubiq' ) }
							text={ __(
								'Where visitors click and how far they get in each section of your pages, in the editor and in Page sections.',
								'blubiq'
							) }
						/>
					}
					{ ...slot }
				/>
				<ProSlot
					name="stats.settings"
					part="tracking"
					fallback={ null }
					{ ...slot }
				/>
				<ProSlot
					name="stats.settings"
					part="returning"
					fallback={
						<ModuleProLock
							locks={ locks }
							feature="stats_returning"
							title={ __(
								'Recognize returning visitors',
								'blubiq'
							) }
							text={ __(
								'How many visitors come back after a few days and how often, without cookies.',
								'blubiq'
							) }
						/>
					}
					{ ...slot }
				/>
				<div id="zz-stats-geo" className="zz-stats-settings__block">
					<ProSlot
						name="stats.settings"
						part="geo"
						fallback={
							<ModuleProLock
								locks={ locks }
								feature="stats_pro"
								title={ __(
									'Email summary, real speed, searches, regions and cities',
									'blubiq'
								) }
								text={ __(
									'The visits summary in your email, page speed for real visitors, the words searched on your site and places down to the city.',
									'blubiq'
								) }
							/>
						}
						{ ...slot }
					/>
				</div>
				<FloatingSaveBar
					dirty={ dirty }
					busy={ busy }
					result={ notice }
					onSave={ () => void save() }
					onReset={ () => setDraft( state.settings ) }
				/>

				<Notice
					status="info"
					isDismissible={ false }
					className="zz-stats-settings__privacy"
				>
					{ state.settings.collectIp
						? __(
								'The statistics use no cookies, but they save personal data: the IP address of visitors who accept statistics. The data controller is whoever runs the site. Add to the privacy policy the text blubiq suggests and have it checked by whoever handles the site’s privacy.',
								'blubiq'
							)
						: __(
								'The statistics use no cookies and save no personal data; the data controller is whoever runs the site. Add to the privacy policy the text blubiq suggests and have it checked by whoever handles the site’s privacy.',
								'blubiq'
							) }{ ' ' }
					<a href={ privacyUrl }>
						{ __( 'Open the privacy policy guide', 'blubiq' ) }
					</a>
				</Notice>
			</section>

			{   }
			<section className="zz-stats-card zz-stats-settings">
				<h2>{ __( 'How the data arrives', 'blubiq' ) }</h2>
				<p className="zz-stats-note">
					{ __(
						'The page script sends each visit to a site address; a WordPress run every minute puts it into the statistics tables.',
						'blubiq'
					) }
				</p>
				<dl className="zz-stats-settings__status">
					<dt>{ __( 'Visits arrive at', 'blubiq' ) }</dt>
					<dd>
						{ state.status.fast
							? __(
									'fast address, without loading WordPress',
									'blubiq'
								)
							: __( 'WordPress (REST)', 'blubiq' ) }
						{ ! state.status.fast &&
							state.status.fastAllowed &&
							` · ${ __( 'the fast address doesn’t respond on this server', 'blubiq' ) }` }
					</dd>
					<dt>{ __( 'Last processing', 'blubiq' ) }</dt>
					<dd>{ processed }</dd>
				</dl>
			</section>
		</div>
	);
}
