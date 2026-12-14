





 
export const MORE_HIDDEN_KEY = 'zz-bk-staging-more-hidden';

 
export interface StagingLimit {
	max: number;
	used: number;
	more: { message: string } | null;
}

 
export function wasMoreHidden(): boolean {
	try {
		return window.localStorage.getItem( MORE_HIDDEN_KEY ) === '1';
	} catch {
		return false;
	}
}

 
export function rememberMoreHidden(): void {
	try {
		window.localStorage.setItem( MORE_HIDDEN_KEY, '1' );
	} catch {
		
	}
}








export const showMoreLock = ( limit: StagingLimit, hidden: boolean ): boolean =>
	!! limit.more && limit.used >= limit.max && ! hidden;








export const moreLine = ( limit: StagingLimit, hidden: boolean ): string =>
	limit.more && ! showMoreLock( limit, hidden ) ? limit.more.message : '';
