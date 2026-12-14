













import { PageHeadBadge, PageHeadBadges } from '../ui/PageHeadTools';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Collapse } from '../ui/Collapse';
import { __, sprintf, _x } from '../i18n';
import { Notice } from '@wordpress/components';
import { Icon } from '../ui/Icon';
import { guardMove, NavChanges, useUnsavedChanges } from '../ui/NavChanges';
import { Select } from '../ui/Select';
import { DateField } from '../ui/DateTimeField';
import { SliderMark, useSlider } from '../ui/motion';
import { ModuleProLock } from '../ui/ProLock';
import { Tooltip } from '../ui/Tooltip';
import { ProSlot, useProSlots } from '../proSlots';
import { NavToggle, useNavCollapse } from '../ui/NavCollapse';
import { NavFlyout } from './NavFlyout';
import { checkFastEndpoint, forgetReports, statsApi } from './api';
import {
	dimensionLabel,
	periodOptions,
	rangeFor,
	shiftDay,
	valueLabel,
	type Period,
} from './format';
import { Activation, StatsSettingsPanel } from './StatsSettings';
import { StatsCleanup } from './StatsCleanup';
import { GuideSlot } from './Guide';
import { featureOf, lockedView, VIEWS } from './views';
import {
	statsPro,
	type CompareMode,
	type StatsCtx,
	type View,
} from './context';
import type {
	Filters,
	Part,
	Realtime,
	StatsAdminConfig,
	StatsState,
} from './types';

 
const NAV: Array< {
	group?: string;
	icon?: string;
	items: Array< { view: View; label: string; icon: string } >;
} > = [
	{
		items: [
			{
				view: 'overview',
				label: __( 'Overview', 'blubiq' ),
				icon: 'dashboard',
			},
			{
				view: 'realtime',
				label: __( 'Real time', 'blubiq' ),
				icon: 'activity',
			},
		],
	},
	{
		group: __( 'Traffic', 'blubiq' ),
		icon: 'chart',
		items: [
			{
				view: 'pages',
				label: __( 'Pages', 'blubiq' ),
				icon: 'file-text',
			},
			{
				view: 'sources',
				label: __( 'Sources', 'blubiq' ),
				icon: 'compass',
			},
			{
				view: 'campaigns',
				label: __( 'Campaigns', 'blubiq' ),
				icon: 'megaphone',
			},
			{
				view: 'devices',
				label: __( 'Devices', 'blubiq' ),
				icon: 'devices',
			},
			{
				view: 'places',
				label: __( 'Locations', 'blubiq' ),
				icon: 'map-pin',
			},
			{
				view: 'hours',
				label: __( 'Days and hours', 'blubiq' ),
				icon: 'calendar-clock',
			},
		],
	},
	{
		group: __( 'Behavior', 'blubiq' ),
		icon: 'users',
		items: [
			{
				view: 'visits',
				label: __( 'Visits', 'blubiq' ),
				icon: 'users',
			},
			{
				view: 'returning',
				label: __( 'Returning visitor', 'blubiq' ),
				icon: 'refresh',
			},
			{
				view: 'journeys',
				label: __( 'Paths', 'blubiq' ),
				icon: 'route',
			},
			{
				view: 'sections',
				label: __( 'Page sections', 'blubiq' ),
				icon: 'section',
			},
			{
				view: 'events',
				label: __( 'Actions', 'blubiq' ),
				icon: 'pointer',
			},
			{
				view: 'vitals',
				label: __( 'Real speed', 'blubiq' ),
				icon: 'timer',
			},
		],
	},
	{
		group: __( 'Results', 'blubiq' ),
		icon: 'target',
		items: [
			{
				view: 'goals',
				label: __( 'Goals', 'blubiq' ),
				icon: 'target',
			},
			{
				view: 'funnels',
				label: __( 'Funnels', 'blubiq' ),
				icon: 'funnel',
			},
			{
				view: 'revenue',
				label: _x( 'Revenue', 'plural, stats app', 'blubiq' ),
				icon: 'coins',
			},
			{
				view: 'attribution',
				label: __( 'Attribution', 'blubiq' ),
				icon: 'split',
			},
			{
				view: 'ab',
				label: __( 'A/B test', 'blubiq' ),
				icon: 'layers',
			},
		],
	},
	{
		group: __( 'Tools', 'blubiq' ),
		icon: 'settings',
		items: [
			{
				view: 'explore',
				label: __( 'Explore', 'blubiq' ),
				icon: 'telescope',
			},
			{
				view: 'cleanup',
				label: __( 'Table cleanup', 'blubiq' ),
				icon: 'trash',
			},
			{
				view: 'settings',
				label: __( 'Settings', 'blubiq' ),
				icon: 'settings',
			},
		],
	},
];

 
const TOOL_VIEWS: View[] = [ 'settings', 'cleanup' ];

const ALL_VIEWS = NAV.flatMap( ( group ) =>
	group.items.map( ( i ) => i.view )
);

 
function fromUrl(): {
	view: View;
	filters: Filters;
	labels: Record< string, string >;
	post: number;
} {
	const params = new URLSearchParams( window.location.search );
	const view = params.get( 'view' ) as View | null;
	const filters: Filters = {};
	const labels: Record< string, string > = {};
	params.forEach( ( value, key ) => {
		const match = /^filter_([a-z]+)$/.exec( key );
		if ( match && value ) {
			filters[ match[ 1 ] as keyof Filters ] = value;
		}
		
		const label = /^label_([a-z]+)$/.exec( key );
		if ( label && value ) {
			labels[ label[ 1 ] ] = value;
		}
	} );
	return {
		view: view && ALL_VIEWS.includes( view ) ? view : 'overview',
		filters,
		labels,
		post: Number( params.get( 'post' ) ) || 0,
	};
}







function ExportLock( {
	config,
}: {
	config: Pick< StatsAdminConfig, 'locks' >;
} ) {
	const why =
		config.locks?.proTexts?.stats_export ||
		__( 'From bqPlus up, with the blubiq Pro extension.', 'blubiq' );
	return (
		<Tooltip text={ why } wrap>
			<a
				className="zz-stats__tool"
				href={ config.locks?.upgradeUrl || undefined }
				target="_blank"
				rel="noopener noreferrer"
				aria-label={ `${ __( 'Export CSV', 'blubiq' ) }: ${ why }` }
			>
				<Icon name="lock" size={ 16 } />
				{ __( 'Export CSV', 'blubiq' ) }
			</a>
		</Tooltip>
	);
}

export function StatsApp( {
	config,
}: {
	config: StatsAdminConfig & { privacyUrl: string };
} ) {
	const locale = config.locale;
	const today = config.today;
	
	
	useProSlots();
	const pro = statsPro( config );
	
	const firstDay = pro
		? undefined
		: shiftDay( today, 1 - ( config.freeDays ?? 30 ) );
	const initial = useMemo( fromUrl, [] );
	const [ view, setView ] = useState< View >( initial.view );
	
	const unsaved = useUnsavedChanges();
	const pick = ( next: View ) =>
		next === view ? setView( next ) : guardMove( () => setView( next ) );
	const [ state, setState ] = useState< StatsState | null >( config.state );
	const enabled = state?.settings.enabled ?? config.enabled;
	const [ period, setPeriod ] = useState< Period >( '30d' );
	const [ custom, setCustom ] = useState( {
		from: shiftDay( today, -29 ),
		to: today,
	} );
	const [ compareChoice, setCompare ] = useState< CompareMode >( 'prev' );
	
	const compare: CompareMode = pro ? compareChoice : 'off';
	
	const [ filters, setFilters ] = useState< Filters >( () =>
		pro || ! initial.filters.page
			? initial.filters
			: { page: initial.filters.page }
	);
	const [ labels, setLabels ] = useState< Record< string, string > >(
		initial.labels
	);
	const [ pagePost, setPagePost ] = useState( initial.post );
	const [ tick, setTick ] = useState( 0 );
	
	const [ realtime, setRealtime ] = useState< Realtime | null >( null );
	const [ hasData, setHasData ] = useState< boolean | null >( null );

	const range = period === 'custom' ? custom : rangeFor( period, today );

	
	useEffect( () => {
		statsApi
			.report( {
				from: shiftDay( today, -364 ),
				to: today,
				parts: [],
				filters: {},
			} )
			.then( ( data ) => setHasData( data.summary.views > 0 ) )
			.catch( () => setHasData( false ) );
	}, [ today, enabled ] );

	
	useEffect( () => {
		if ( initial.post ) {
			statsApi
				.sections( initial.post )
				.then( ( data ) =>
					setLabels( ( prev ) => ( {
						...prev,
						page: data.title || prev.page || '',
					} ) )
				)
				.catch( () => {} );
		}
	}, [ initial.post ] );

	
	useEffect( () => {
		if ( config.check ) {
			checkFastEndpoint( config.check )
				.then( ( ok ) => statsApi.check( ok ) )
				.then( setState )
				.catch( () => {} );
		}
	}, [ config.check ] );

	
	useEffect( () => {
		const url = new URL( window.location.href );
		url.searchParams.set( 'view', view );
		Array.from( url.searchParams.keys() )
			.filter(
				( key ) =>
					key.startsWith( 'filter_' ) ||
					key.startsWith( 'label_' ) ||
					key === 'post'
			)
			.forEach( ( key ) => url.searchParams.delete( key ) );
		for ( const [ key, value ] of Object.entries( filters ) ) {
			url.searchParams.set( `filter_${ key }`, String( value ) );
			
			if (
				[ 'page', 'entry', 'exit' ].includes( key ) &&
				labels[ key ]
			) {
				url.searchParams.set( `label_${ key }`, labels[ key ] );
			}
		}
		if ( filters.page && pagePost ) {
			url.searchParams.set( 'post', String( pagePost ) );
		}
		window.history.replaceState( null, '', url.toString() );
	}, [ view, filters, labels, pagePost ] );

	const addFilter: StatsCtx[ 'addFilter' ] = ( key, value, label, post ) => {
		setFilters( ( prev ) => ( { ...prev, [ key ]: value } ) );
		setLabels( ( prev ) => ( { ...prev, [ key ]: label } ) );
		if ( key === 'page' ) {
			setPagePost( post ?? 0 );
		}
	};
	const removeFilter = ( key: keyof Filters ) => {
		setFilters( ( prev ) => {
			const next = { ...prev };
			delete next[ key ];
			return next;
		} );
		if ( key === 'page' ) {
			setPagePost( 0 );
		}
	};

	const ctx: StatsCtx = {
		config,
		locale,
		today,
		from: range.from,
		to: range.to,
		filters,
		labels,
		compare,
		currency: config.currency,
		pagePost,
		tick,
		addFilter,
		go: setView,
	};

	const items = NAV.map( ( group ) => ( {
		...group,
		items: group.items.filter(
			( item ) =>
				( ! TOOL_VIEWS.includes( item.view ) ||
					( config.canManage && state ) ) &&
				( item.view !== 'revenue' || !! config.currency )
		),
	} ) );
	const [ navRef, navBox ] = useSlider< HTMLDivElement >( [ view ] );
	const viewRef = useRef< HTMLDivElement >( null );
	const navCollapse = useNavCollapse();

	const tool = TOOL_VIEWS.includes( view );
	const showActivation = ! enabled && hasData === false && ! tool;
	const Current = VIEWS[ view ];
	const locked = lockedView( view );

	return (
		<div className="zz-stats">
			<PageHeadBadges>
				<PageHeadBadge
					tone={ enabled ? 'ok' : 'off' }
					tip={
						enabled
							? __(
									'Visits are counted, without cookies.',
									'blubiq'
								)
							: __(
									'Visits aren’t counted: turn them on from Tools › Settings.',
									'blubiq'
								)
					}
				>
					{ enabled
						? __( 'Statistics on', 'blubiq' )
						: __( 'Statistics off', 'blubiq' ) }
				</PageHeadBadge>
				{   }
				<ProSlot
					name="stats.realtime"
					fallback={ null }
					enabled={ enabled }
					tick={ tick }
					locale={ locale }
					locks={ config.locks }
					onRealtime={ setRealtime }
					onOpen={ () => setView( 'realtime' ) }
				/>
			</PageHeadBadges>

			<div className={ `zz-stats__layout ${ navCollapse.className }` }>
				<nav
					id="zz-stats-nav"
					ref={ navCollapse.navRef }
					className="zz-stats-nav zz-navc__nav"
					aria-label={ __( 'Statistics sections', 'blubiq' ) }
				>
					<NavToggle { ...navCollapse } controls="zz-stats-nav" />
					<div ref={ navRef } className="zz-stats-nav__list">
						<SliderMark
							box={ navBox }
							className="zz-stats-nav__mark"
						/>
						{ items.map( ( group, g ) => {
							if ( ! group.items.length ) {
								return null;
							}
							
							if ( group.group ) {
								const inside = group.items.some(
									( item ) => item.view === view
								);
								
								return (
									<Fragment key={ `g${ g }` }>
										<NavFlyout
											label={ group.group }
											icon={ group.icon ?? 'layers' }
											active={ inside }
											expanded={ inside }
											items={ group.items.map(
												( item ) => ( {
													key: item.view,
													label: item.label,
													icon: item.icon,
												} )
											) }
											current={ view }
											onSelect={ ( key ) =>
												pick( key as View )
											}
										/>
										<Collapse
											open={ inside }
											className="zz-stats-nav__sub"
										>
											{ group.items.map( ( item ) => (
												<button
													key={ item.view }
													type="button"
													className="zz-stats-nav__item zz-stats-nav__subitem zz-navc__item"
													aria-current={
														view === item.view
															? 'page'
															: undefined
													}
													onClick={ () =>
														pick( item.view )
													}
												>
													<Icon
														name={ item.icon }
														size={ 16 }
													/>
													<span className="zz-navc__label">
														{ item.label }
													</span>
													<NavChanges
														show={
															unsaved &&
															view === item.view
														}
													/>
												</button>
											) ) }
										</Collapse>
									</Fragment>
								);
							}
							return group.items.map( ( item ) => (
								<button
									key={ item.view }
									type="button"
									className="zz-stats-nav__item zz-navc__item"
									aria-current={
										view === item.view ? 'page' : undefined
									}
									onClick={ () => pick( item.view ) }
								>
									<Icon name={ item.icon } size={ 18 } />
									<span className="zz-navc__label">
										{ item.label }
									</span>
									<NavChanges
										show={ unsaved && view === item.view }
									/>
								</button>
							) );
						} ) }
					</div>
				</nav>

				<main className="zz-stats__main">
					{ ! enabled && ! showActivation && ! tool && (
						<Notice status="warning" isDismissible={ false }>
							{ __(
								'Statistics are off: you see the numbers collected before. They turn back on in Settings.',
								'blubiq'
							) }
						</Notice>
					) }
					{ ! tool && ! showActivation && (
						<div className="zz-stats__bar">
							<div className="zz-stats__controls">
								<Select
									className="zz-stats__period"
									label={ __( 'Period', 'blubiq' ) }
									hideLabelFromVision
									value={ period }
									options={ periodOptions( pro ) }
									onChange={ ( value ) =>
										setPeriod( value as Period )
									}
									search="off"
								/>
								{ period === 'custom' && (
									<div className="zz-stats__dates">
										<DateField
											label={ _x(
												'From',
												'date start, masculine',
												'blubiq'
											) }
											value={ custom.from }
											min={ firstDay }
											max={ custom.to }
											onChange={ ( from ) =>
												from &&
												setCustom( { ...custom, from } )
											}
										/>
										<DateField
											label={ __( 'To', 'blubiq' ) }
											value={ custom.to }
											min={ custom.from }
											max={ today }
											onChange={ ( to ) =>
												to &&
												setCustom( { ...custom, to } )
											}
										/>
									</div>
								) }
								<ProSlot
									name="stats.compare"
									fallback={ null }
									value={ compareChoice }
									onChange={ setCompare }
									locks={ config.locks }
								/>
							</div>
							<div className="zz-stats__tools">
								<button
									type="button"
									className="zz-stats__tool"
									onClick={ () => {
										forgetReports();
										setTick( tick + 1 );
									} }
								>
									<Icon name="refresh" size={ 16 } />
									{ __( 'Refresh', 'blubiq' ) }
								</button>
								<ProSlot
									name="stats.export"
									ctx={ ctx }
									locks={ config.locks }
									fallback={
										<ExportLock config={ config } />
									}
								/>
							</div>
						</div>
					) }
					{ ! tool && ! showActivation && (
						<div className="zz-stats__filters">
							{ (
								Object.keys( filters ) as Array< keyof Filters >
							 ).map( ( key ) => (
								<span
									key={ key }
									className="zz-stats__chip zz-view-in"
								>
									<span>
										{ dimensionLabel( key ) }:{ ' ' }
										<strong>
											{ labels[ key ] ||
												( key === 'page'
													? filters[ key ]
													: valueLabel(
															key as Part,
															String(
																filters[ key ]
															),
															locale
														) ) }
										</strong>
									</span>
									<button
										type="button"
										onClick={ () => removeFilter( key ) }
										aria-label={ sprintf(
											/* translators: %s: Filter name. */
											__(
												'Remove the %s filter',
												'blubiq'
											),
											dimensionLabel( key )
										) }
									>
										<Icon name="x" size={ 14 } />
									</button>
								</span>
							) ) }
							<ProSlot
								name="stats.filterAdd"
								fallback={ null }
								ctx={ ctx }
								locks={ config.locks }
							/>
						</div>
					) }

					<div key={ view } ref={ viewRef } className="zz-view-in">
						<GuideSlot view={ view } root={ viewRef } />
						{ view === 'cleanup' && state && (
							<StatsCleanup
								siteName={ config.site }
								locale={ locale }
							/>
						) }
						{ view === 'settings' && state && (
							<StatsSettingsPanel
								state={ state }
								privacyUrl={ config.privacyUrl }
								locale={ locale }
								locks={ config.locks }
								onSaved={ setState }
							/>
						) }
						{ showActivation && (
							<Activation
								canManage={ config.canManage }
								onEnabled={ ( next ) => {
									setState( next );
									setView( 'overview' );
								} }
							/>
						) }
						{ ! tool && ! showActivation && Current && (
							<Current ctx={ ctx } realtime={ realtime } />
						) }
						{ ! tool && ! showActivation && ! Current && (
							<ProSlot
								name="stats.view"
								view={ view }
								ctx={ ctx }
								realtime={ realtime }
								locks={ config.locks }
								fallback={
									<ModuleProLock
										locks={ config.locks }
										feature={ featureOf( view ) }
										title={ locked.title }
										text={ locked.text }
									/>
								}
							/>
						) }
					</div>
				</main>
			</div>
		</div>
	);
}
