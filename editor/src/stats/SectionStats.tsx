














import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { getConfig } from '../config';
import { useEditorStore } from '../store';
import { useSeoStore } from '../seo/store';
import { Tabs } from '../ui/controls';
import { Icon } from '../ui/Icon';
import { CountUp } from '../ui/motion';
import { ModuleProLock } from '../ui/ProLock';
import { ProSlot } from '../proSlots';
import { statsApi } from './api';
import { formatNumber } from './format';
import type { DeviceGroup, HeatmapData, SectionStats } from './types';
import { uiLocale } from '../ui/locale';
import { deviceForGroup, deviceGroup } from './heatMath';
import { useVisibleDevices } from '../document/useBreakpoints';
import './sections.css';
import { Skeleton } from '../ui/Loader';
import type { DocumentId } from '../api/types';

 
export type HeatLayer = 'numbers' | 'clicks' | 'scroll';

 
const STATS_EXIT_MS = 200;

 
export const dayBefore = ( days: number ): string => {
	const date = new Date();
	date.setDate( date.getDate() - days );
	return [
		date.getFullYear(),
		String( date.getMonth() + 1 ).padStart( 2, '0' ),
		String( date.getDate() ).padStart( 2, '0' ),
	].join( '-' );
};

 
export interface SectionStatsState {
	open: boolean;
	 
	postId: DocumentId;
	data: SectionStats | null;
	loading: boolean;
	error: string;
	days: number;
	setDays: ( days: number ) => void;
	 
	layer: HeatLayer;
	setLayer: ( layer: HeatLayer ) => void;
	 
	group: DeviceGroup | '';
	setGroup: ( group: DeviceGroup | '' ) => void;
	heat: HeatmapData | null;
	 
	setHeat: ( heat: HeatmapData | null ) => void;
	 
	heatLoading: boolean;
	setHeatLoading: ( loading: boolean ) => void;
}

 
export function useSectionStats(): SectionStatsState {
	const open = useEditorStore( ( s ) => s.statsOpen );
	const postId = useEditorStore( ( s ) => s.postId );
	const [ days, setDays ] = useState( 30 );
	const [ data, setData ] = useState< SectionStats | null >( null );
	const [ loading, setLoading ] = useState( false );
	const [ error, setError ] = useState( '' );
	const device = useEditorStore( ( s ) => s.device );
	const setDevice = useEditorStore( ( s ) => s.setDevice );
	const visible = useVisibleDevices();
	const [ layer, setLayer ] = useState< HeatLayer >( 'numbers' );
	
	
	
	const [ all, setAll ] = useState( false );
	useEffect( () => setAll( false ), [ device ] );
	const group: DeviceGroup | '' = all ? '' : deviceGroup( device );
	const setGroup = ( next: DeviceGroup | '' ) => {
		if ( next === '' ) {
			setAll( true );
			return;
		}
		setAll( false );
		const target = deviceForGroup( next, device, visible );
		if ( target !== device ) {
			setDevice( target as typeof device );
		}
	};
	const [ heat, setHeat ] = useState< HeatmapData | null >( null );
	const [ heatLoading, setHeatLoading ] = useState( false );
	useEffect( () => {
		if ( ! open ) {
			setData( null );
			return;
		}
		let stale = false;
		setLoading( true );
		setError( '' );
		statsApi
			.sections( postId, dayBefore( days - 1 ), dayBefore( 0 ) )
			.then( ( stats ) => ! stale && setData( stats ) )
			.catch(
				( e ) =>
					! stale &&
					setError(
						( e as { message?: string } )?.message ??
							__( 'The statistics could not be read.', 'blubiq' )
					)
			)
			.finally( () => ! stale && setLoading( false ) );
		return () => {
			stale = true;
		};
	}, [ open, postId, days ] );
	return {
		open,
		postId,
		data: open ? data : null,
		loading,
		error,
		days,
		setDays,
		layer,
		setLayer,
		group,
		setGroup,
		heat: open && layer !== 'numbers' ? heat : null,
		setHeat,
		heatLoading: open && heatLoading,
		setHeatLoading,
	};
}

 
function statsUrl( base: string, data: SectionStats ): string {
	const url = new URL( base, window.location.href );
	url.searchParams.set( 'view', 'overview' );
	url.searchParams.set( 'post', String( data.postId ) );
	if ( data.paths?.[ 0 ] ) {
		url.searchParams.set( 'filter_page', String( data.paths[ 0 ].id ) );
	}
	return url.toString();
}








 
export const STATS_DOCK = 'zz-stats-dock';

export function SectionStatsPanel( {
	state,
	doc,
}: {
	state: SectionStatsState;
	doc: Document | null;
} ) {
	
	
	
	
	const [ shown, setShown ] = useState( state.open );
	const seoOpen = useSeoStore( ( s ) => s.open );
	const structureOpen = useEditorStore( ( s ) => s.structureOpen );
	const other = seoOpen || structureOpen;
	const wasOpen = useRef( state.open );
	const otherBefore = useRef( other );
	const swapped = useRef( false );
	if ( state.open && ! wasOpen.current ) {
		swapped.current = otherBefore.current;
	}
	wasOpen.current = state.open;
	otherBefore.current = other;
	
	const last = useRef( state );
	if ( state.open ) {
		last.current = state;
	}
	useEffect( () => {
		if ( state.open ) {
			setShown( true );
			return undefined;
		}
		const reduced = window.matchMedia(
			'(prefers-reduced-motion: reduce)'
		).matches;
		const timer = window.setTimeout(
			() => setShown( false ),
			reduced ? 0 : STATS_EXIT_MS
		);
		return () => window.clearTimeout( timer );
	}, [ state.open ] );
	if ( ! state.open && ( ! shown || other ) ) {
		return null;
	}
	const panel = (
		<SectionStatsPanelBody
			state={ state.open ? state : last.current }
			doc={ doc }
			closing={ ! state.open }
			still={ swapped.current }
		/>
	);
	
	const dock = document.getElementById( STATS_DOCK );
	return dock ? createPortal( panel, dock ) : panel;
}

function SectionStatsPanelBody( {
	state,
	doc,
	closing,
	still,
}: {
	state: SectionStatsState;
	doc: Document | null;
	closing: boolean;
	 
	still: boolean;
} ) {
	const toggle = useEditorStore( ( s ) => s.toggleStats );
	const config = getConfig().stats;
	const lang = uiLocale();
	const { data, loading, error, days, setDays, layer } = state;
	const n = ( value: number ) => formatNumber( value, lang );

	let body: React.ReactNode;
	if ( error ) {
		body = <p className="zz-page-stats__error">{ error }</p>;
	} else if ( ! data ) {
		body = (
			<Skeleton
				shape="tiles"
				count={ 2 }
				label={ __( 'Reading the statistics…', 'blubiq' ) }
			/>
		);
	} else if ( ! data.enabled && ! data.views ) {
		body = (
			<div className="zz-page-stats__empty">
				<Icon name="chart" size={ 28 } />
				<p>
					<strong>{ __( 'Statistics are off.', 'blubiq' ) }</strong>{ ' ' }
					{ __(
						'When on, they count the site’s visits without cookies and here show how many people see each section of this page and where they stop scrolling.',
						'blubiq'
					) }
				</p>
				{ config?.url && (
					<a className="zz-button" href={ config.url }>
						{ config.canManage
							? __( 'Turn on statistics', 'blubiq' )
							: __( 'Open statistics', 'blubiq' ) }
					</a>
				) }
			</div>
		);
	} else if ( ! data.views && layer !== 'numbers' ) {
		
		body = (
			<ProSlot
				name="stats.pagePanel"
				part="heat"
				state={ state }
				doc={ doc }
				fallback={ null }
			/>
		);
	} else if ( ! data.views ) {
		body = (
			<div className="zz-page-stats__empty">
				<Icon name="eye" size={ 28 } />
				<p>
					<strong>
						{ sprintf(
							/* translators: %d: Number of days. */
							__( 'No visits in the last %d days.', 'blubiq' ),
							days
						) }
					</strong>{ ' ' }
					{ __(
						'When visitors open the published page, here and above each section you will see how many look at it, the clicks and where they stop scrolling.',
						'blubiq'
					) }
				</p>
				<p className="zz-page-stats__muted">
					{ __(
						'Your own visits aren’t counted: to test, open the page in a private window.',
						'blubiq'
					) }
				</p>
				{ data.url && (
					<a
						className="zz-button"
						href={ data.url }
						target="_blank"
						rel="noreferrer"
					>
						{ __( 'Open the page', 'blubiq' ) }
						<span className="screen-reader-text">
							{ __( '(opens in a new tab)', 'blubiq' ) }
						</span>
					</a>
				) }
			</div>
		);
	} else {
		body = (
			<>
				<div className="zz-page-stats__tiles">
					<div>
						<span>{ __( 'Views', 'blubiq' ) }</span>
						<CountUp
							value={ data.summary?.views ?? data.views }
							format={ n }
						/>
					</div>
					<div>
						<span>{ __( 'Visitors', 'blubiq' ) }</span>
						<CountUp
							value={ data.summary?.visitors ?? 0 }
							format={ n }
						/>
					</div>
				</div>
				{   }
				<ProSlot
					name="stats.pagePanel"
					part="details"
					state={ state }
					doc={ doc }
					fallback={
						<ModuleProLock
							locks={ getConfig() }
							feature="stats_heatmap"
							title={ __( 'Sections and heatmap', 'blubiq' ) }
							text={ __(
								'How much of the views each section gets, clicks, how far people scroll and the heatmap over the page; page duration and bounce.',
								'blubiq'
							) }
						/>
					}
				/>
				{ config?.url && (
					<a
						className="zz-page-stats__more"
						href={ statsUrl( config.url, data ) }
					>
						{ __( 'All the page’s statistics', 'blubiq' ) }
						<Icon name="arrow-right" size={ 14 } />
					</a>
				) }
			</>
		);
	}

	return (
		<aside
			className={ `zz-page-stats${ closing ? ' is-closing' : '' }${
				still ? ' is-still' : ''
			}${ loading ? ' is-loading' : '' }` }
			aria-hidden={ closing || undefined }
			aria-label={ __( 'Page statistics', 'blubiq' ) }
		>
			<header className="zz-page-stats__head">
				<h2>{ __( 'Page statistics', 'blubiq' ) }</h2>
				<button
					type="button"
					className="zz-page-stats__close"
					onClick={ toggle }
					aria-label={ __( 'Close the statistics', 'blubiq' ) }
				>
					<Icon name="x" size={ 16 } />
				</button>
			</header>
			{   }
			<ProSlot
				name="stats.pagePanel"
				part="days"
				state={ state }
				doc={ doc }
				fallback={
					<Tabs
						tabs={ [
							[ '7', __( '7 days', 'blubiq' ) ],
							[ '30', __( '30 days', 'blubiq' ) ],
						] }
						value={ String( Math.min( days, 30 ) ) }
						onChange={ ( value ) => setDays( Number( value ) ) }
						label={ __( 'Period', 'blubiq' ) }
					/>
				}
			/>
			{   }
			<ProSlot
				name="stats.pagePanel"
				part="layers"
				state={ state }
				doc={ doc }
				fallback={ null }
			/>
			<div className="zz-page-stats__body">{ body }</div>
		</aside>
	);
}
