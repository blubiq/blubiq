





import type {
	ActionType,
	CleanupAction,
	CleanupPermissions,
	CleanupPlan,
	CleanupReport,
} from './api';

 
export const ACTION_ORDER: ActionType[] = [
	'replace',
	'restore',
	'quarantine',
];






export const groupActions = (
	actions: CleanupAction[]
): { type: ActionType; actions: CleanupAction[] }[] =>
	ACTION_ORDER.map( ( type ) => ( {
		type,
		actions: actions.filter( ( action ) => action.type === type ),
	} ) ).filter( ( group ) => group.actions.length > 0 );






export const allIds = ( actions: CleanupAction[] ): string[] =>
	actions.map( ( action ) => action.id );








export const toggleId = (
	selected: string[],
	id: string,
	on: boolean
): string[] => {
	const without = selected.filter( ( other ) => other !== id );
	return on ? [ ...without, id ] : without;
};







export const keepKnown = (
	selected: string[],
	actions: CleanupAction[]
): string[] => {
	const known = new Set( allIds( actions ) );
	return selected.filter( ( id ) => known.has( id ) );
};






export const showCleanButton = ( critical: number ): boolean => critical > 0;







export const canStart = (
	plan: CleanupPlan | null,
	selected: string[]
): boolean => !! plan && selected.length > 0;

 
export type AfterStep = 'updates' | 'core' | 'salts' | 'passwords';








export const afterSteps = (
	permissions: CleanupPermissions,
	plan: CleanupPlan | null
): AfterStep[] => {
	const candidates = plan?.candidates ?? [];
	const steps: AfterStep[] = [];
	if (
		permissions.updatePlugins &&
		candidates.some( ( item ) => 'core' !== item.type )
	) {
		steps.push( 'updates' );
	}
	if (
		permissions.updateCore &&
		candidates.some( ( item ) => 'core' === item.type )
	) {
		steps.push( 'core' );
	}
	if ( permissions.rotateSalts ) {
		steps.push( 'salts' );
	}
	if ( permissions.resetPasswords ) {
		steps.push( 'passwords' );
	}
	return steps;
};






export const closesSessions = ( permissions: CleanupPermissions ): boolean =>
	permissions.rotateSalts || permissions.resetPasswords;






export const reportCounts = (
	report: CleanupReport
): {
	done: number;
	skipped: number;
	review: number;
	failed: number;
	quarantined: number;
	replaced: number;
} => {
	const count = (
		test: ( item: CleanupReport[ 'actions' ][ number ] ) => boolean
	) => report.actions.filter( test ).length;
	return {
		done: count( ( item ) => 'done' === item.status ),
		skipped: count( ( item ) => 'skipped' === item.status ),
		review: count( ( item ) => 'review' === item.status ),
		failed: count( ( item ) => 'failed' === item.status ),
		quarantined: count(
			( item ) => 'done' === item.status && 'quarantine' === item.type
		),
		replaced: count(
			( item ) => 'done' === item.status && 'quarantine' !== item.type
		),
	};
};








export const sessionClosed = ( failure: unknown ): boolean => {
	const error = failure as { status?: number; code?: string } | null;
	return (
		!! error &&
		( 401 === error.status ||
			403 === error.status ||
			'rest_cookie_invalid_nonce' === error.code ||
			'rest_forbidden' === error.code )
	);
};
