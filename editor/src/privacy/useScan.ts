





import { useState } from 'react';
import { __ } from '../i18n';
import { errorMessage, privacyApi, scanPage, scanUrl } from './api';
import type { BrowserPage, PrivacyState, ScanResult } from './types';

export type ScanPhase =
	'idle' | 'server' | 'browser' | 'saving' | 'done' | 'error';

export interface ScanProgress {
	phase: ScanPhase;
	done: number;
	total: number;
	result: ScanResult | null;
	error: string;
}

 
export function scanShare( progress: ScanProgress ): number {
	switch ( progress.phase ) {
		case 'server':
			return 0.15;
		case 'browser':
			return (
				0.15 +
				0.75 * ( progress.total ? progress.done / progress.total : 0 )
			);
		case 'saving':
			return 0.95;
		case 'done':
			return 1;
		default:
			return 0;
	}
}

export function useScan( onState: ( state: PrivacyState ) => void ) {
	const [ progress, setProgress ] = useState< ScanProgress >( {
		phase: 'idle',
		done: 0,
		total: 0,
		result: null,
		error: '',
	} );

	const start = async () => {
		setProgress( {
			phase: 'server',
			done: 0,
			total: 0,
			result: null,
			error: '',
		} );
		try {
			const server = await privacyApi.scanServer();
			const urls = server.urls ?? [];
			const pages: BrowserPage[] = [];
			for ( let i = 0; i < urls.length; i++ ) {
				setProgress( ( now ) => ( {
					...now,
					phase: 'browser',
					done: i,
					total: urls.length,
				} ) );
				pages.push(
					await scanPage( scanUrl( urls[ i ], server.token ?? '' ) )
				);
			}
			setProgress( ( now ) => ( {
				...now,
				phase: 'saving',
				done: urls.length,
			} ) );
			const result = await privacyApi.scanBrowser( pages );
			onState( await privacyApi.state() );
			setProgress( ( now ) => ( { ...now, phase: 'done', result } ) );
			return result;
		} catch ( error ) {
			setProgress( ( now ) => ( {
				...now,
				phase: 'error',
				error: errorMessage( error, __( 'Scan failed.', 'blubiq' ) ),
			} ) );
			return null;
		}
	};

	return { progress, start };
}

 
export function scanStatusText( progress: ScanProgress ): string {
	switch ( progress.phase ) {
		case 'server':
			return __( 'Reading the pages from the server…', 'blubiq' );
		case 'browser':
			return `${ __( 'Opening the pages in the browser', 'blubiq' ) } (${
				progress.done + 1
			}/${ progress.total })…`;
		case 'saving':
			return __( 'Analyzing the results…', 'blubiq' );
		case 'done':
			return __( 'Scan completed.', 'blubiq' );
		case 'error':
			return progress.error;
		default:
			return '';
	}
}
