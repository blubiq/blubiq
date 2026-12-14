





import { __, sprintf } from '../i18n';
import {
	ApiError,
	type LibraryStatus,
	type SectionSummary,
} from '../api/types';

 
export type PlanBadge = 'Pro' | 'Suite';

 
export type OfferKind = 'section' | 'site' | 'page';

 
export interface LibraryOffer {
	name: string;
	title: string;
	 
	thumbnail: string | null;
	badge: PlanBadge;
	 
	buyUrl: string;
	 
	kind?: OfferKind;
}

 
export interface OfferItem {
	name: string;
	title: string;
	thumbnail: string | null;
	plan?: unknown;
	badge?: PlanBadge | null;
}

 
export const sectionSource = ( section: SectionSummary ) =>
	section.source ?? 'local';

 
export const isAgency = ( section: SectionSummary ) =>
	sectionSource( section ) === 'agency';

 
export function planBadge( plan: unknown ): PlanBadge {
	return plan === 'suite' || plan === 'Suite' ? 'Suite' : 'Pro';
}







export function sectionBadge( section: SectionSummary ): PlanBadge | null {
	if ( sectionSource( section ) !== 'cloud' ) {
		return null;
	}
	if ( section.badge ) {
		return section.badge;
	}
	return section.plan === 'pro' || section.plan === 'suite'
		? planBadge( section.plan )
		: null;
}

 
export function badgeTip( badge: PlanBadge ): string {
	return badge === 'Suite'
		? __( 'With bqSuite and higher', 'blubiq' )
		: __( 'With bqPro and higher', 'blubiq' );
}

 
export function upgradeLabel( badge: PlanBadge ): string {
	return badge === 'Suite'
		? __( 'Switch to bqSuite', 'blubiq' )
		: __( 'Switch to bqPro', 'blubiq' );
}

 
export const isOutdated = ( section: SectionSummary ) => !! section.outdated;

 
export const isUnavailable = ( section: SectionSummary ) =>
	!! section.locked || isOutdated( section );







export function offerFor(
	section: SectionSummary,
	buyUrl: string
): LibraryOffer {
	return {
		name: section.name,
		title: section.title,
		thumbnail: section.thumbnail ?? null,
		badge: sectionBadge( section ) ?? planBadge( section.plan ),
		buyUrl,
	};
}








export function offerForItem(
	item: OfferItem,
	kind: OfferKind,
	buyUrl: string
): LibraryOffer {
	return {
		name: item.name,
		title: item.title,
		thumbnail: item.thumbnail,
		badge: item.badge ?? planBadge( item.plan ),
		buyUrl,
		kind,
	};
}

 
export function offerText( kind: OfferKind | undefined, badge: PlanBadge ) {
	const plan = badge === 'Suite' ? 'bqSuite' : 'bqPro';
	if ( kind === 'site' ) {
		return sprintf(
			/* translators: %s: Plan (bqPro or bqSuite). */
			__(
				'This full site is part of the %s cloud library: with this plan, or a higher one, you install it in one click, with pages, menu, header and footer.',
				'blubiq'
			),
			plan
		);
	}
	if ( kind === 'page' ) {
		return sprintf(
			/* translators: %s: Plan (bqPro or bqSuite). */
			__(
				'This full page is part of the %s cloud library: with this plan, or a higher one, you add it in one click.',
				'blubiq'
			),
			plan
		);
	}
	return sprintf(
		/* translators: %s: Plan (bqPro or bqSuite). */
		__(
			'This section is part of the %s cloud library: with this plan, or a higher one, you add it to the page with one click.',
			'blubiq'
		),
		plan
	);
}







function errorInfo(
	error: unknown
): { code: string; data: Record< string, unknown > } | null {
	if ( error instanceof ApiError ) {
		return { code: error.code, data: error.data };
	}
	if (
		error &&
		typeof error === 'object' &&
		typeof ( error as { code?: unknown } ).code === 'string'
	) {
		const data = ( error as { data?: unknown } ).data;
		return {
			code: ( error as { code: string } ).code,
			data:
				data && typeof data === 'object'
					? ( data as Record< string, unknown > )
					: {},
		};
	}
	return null;
}










export function offerFromError(
	error: unknown,
	name: string,
	section?: SectionSummary,
	buyUrl = ''
): LibraryOffer | null {
	const info = errorInfo( error );
	if ( ! info || info.code !== 'blubiq_forbidden' ) {
		return null;
	}
	const { plan, badge, buyUrl: url } = info.data;
	if ( plan === undefined && badge === undefined && url === undefined ) {
		return null;
	}
	return {
		name,
		title: section?.title ?? name,
		thumbnail: section?.thumbnail ?? null,
		badge: planBadge( badge ?? plan ),
		buyUrl: typeof url === 'string' && url ? url : buyUrl,
	};
}








export function matchesQuery( section: SectionSummary, query: string ) {
	const q = query.trim().toLowerCase();
	return (
		! q ||
		[
			section.title,
			section.variant ?? '',
			section.category,
			...section.tags,
			section.site?.name ?? '',
			section.author ?? '',
		].some( ( text ) => text.toLowerCase().includes( q ) )
	);
}








export function splitBySource(
	sections: SectionSummary[],
	query = ''
): { library: SectionSummary[]; agency: SectionSummary[] } {
	const library: SectionSummary[] = [];
	const agency: SectionSummary[] = [];
	for ( const section of sections ) {
		if ( ! isAgency( section ) ) {
			library.push( section );
		} else if ( matchesQuery( section, query ) ) {
			agency.push( section );
		}
	}
	agency.sort( ( a, b ) => a.title.localeCompare( b.title ) );
	return { library, agency };
}

 
export function showAgency( status: LibraryStatus | null ): boolean {
	return !! status?.shared.connected && status.shared.enabled !== false;
}

 
export function agencyLabel( status: LibraryStatus | null ): string {
	const owner = status?.shared.owner?.name?.trim();
	return owner
		? sprintf(
				/* translators: %s: Agency or account name. */
				__( 'Agency library · %s', 'blubiq' ),
				owner
			)
		: __( 'Agency library', 'blubiq' );
}

 
export function agencyTip( section: SectionSummary ): string {
	const site = section.site?.name || section.site?.url || '';
	const author = section.author ?? '';
	if ( site && author ) {
		return sprintf(
			/* translators: 1: Site, 2: Author. */
			__( 'From %1$s, saved by %2$s', 'blubiq' ),
			site,
			author
		);
	}
	if ( site ) {
		/* translators: %s: Site. */
		return sprintf( __( 'From %s', 'blubiq' ), site );
	}
	if ( author ) {
		/* translators: %s: Author. */
		return sprintf( __( 'Saved by %s', 'blubiq' ), author );
	}
	return section.title;
}

 
export function agencyId( name: string ): string | null {
	const match = /^agency\/([a-z0-9]{8,24})$/.exec( name );
	return match ? match[ 1 ] : null;
}

 
export function canSaveToAgency(
	status: LibraryStatus | null,
	canTheme: boolean
): boolean {
	return canTheme && status?.shared.enabled === true;
}

 
export function showConsentRow(
	status: LibraryStatus | null,
	isAdmin: boolean
): boolean {
	return isAdmin && !! status?.ready && ! status.consent;
}







export function needsRefresh( status: LibraryStatus ): boolean {
	return status.stale || status.shared.connected;
}
