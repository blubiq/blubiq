


import { __, _n, sprintf, _x } from '../../i18n';

 
export interface OverviewCell {
	postId: number;
	status: string;
	progress: { total: number; translated: number; stale: number } | null;
	editUrl: string;
}







export const percent = ( part: number, total: number ): number =>
	total > 0 ? Math.round( ( part / total ) * 100 ) : 0;






export function cellState( cell?: OverviewCell ): {
	tone: 'ok' | 'warn' | 'error' | 'off';
	label: string;
	todo: boolean;
} {
	if ( ! cell ) {
		return { tone: 'off', label: __( 'To create', 'blubiq' ), todo: true };
	}
	if ( ! cell.progress ) {
		return { tone: 'off', label: __( 'Detached', 'blubiq' ), todo: false };
	}
	const { total, translated, stale } = cell.progress;
	if ( stale > 0 ) {
		return {
			tone: 'warn',
			label: sprintf(
				/* translators: %d: Texts to update. */
				_n( '%d to update', '%d to update', stale, 'blubiq' ),
				stale
			),
			todo: true,
		};
	}
	if ( translated < total ) {
		return {
			tone: 'warn',
			label: sprintf(
				/* translators: %d: Percentage translated. */
				__( 'Translated at %d%%', 'blubiq' ),
				percent( translated, total )
			),
			todo: true,
		};
	}
	if ( 'publish' !== cell.status ) {
		return {
			tone: 'off',
			label: _x( 'Draft', 'state, in draft', 'blubiq' ),
			todo: false,
		};
	}
	return { tone: 'ok', label: __( 'Translated', 'blubiq' ), todo: false };
}
