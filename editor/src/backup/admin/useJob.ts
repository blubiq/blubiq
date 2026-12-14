













import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useRef,
	useState,
} from 'react';
import { __ } from '../../i18n';
import type { ApiError } from '../../api/types';
import { backupApi } from './api';
import type { BackupJob } from './types';

 
const DISMISSED_KEY = 'blubiq:backup:dismissed';




function readDismissed(): string {
	try {
		return window.localStorage.getItem( DISMISSED_KEY ) ?? '';
	} catch {
		return '';
	}
}






function writeDismissed( id: string ): void {
	try {
		window.localStorage.setItem( DISMISSED_KEY, id );
	} catch {
		
	}
}






const wait = ( ms: number ) =>
	new Promise< void >( ( resolve ) => window.setTimeout( resolve, ms ) );

 
const MIN_ROUND = 1500;

 
const PROGRESS_MS = 3000;

 
const MAX_PROGRESS_FAILURES = 10;

 
const ACCESS_CODES = [
	'rest_cookie_invalid_nonce',
	'rest_forbidden',
	'rest_not_logged_in',
];







const accessError = ( error: ApiError ): boolean =>
	error.status === 401 ||
	error.status === 403 ||
	ACCESS_CODES.includes( error.code );

 
export interface JobControl {
	 
	job: BackupJob | null;
	 
	running: boolean;
	 
	visible: boolean;
	 
	trouble: string;
	 
	loggedOut: boolean;
	 
	start: ( job: BackupJob ) => void;
	 
	adopt: ( job: BackupJob | null ) => void;
	stop: () => Promise< void >;
	resume: () => Promise< void >;
	 
	dismiss: () => void;
}

 
export const busyReason = (): string =>
	__(
		'A job is already running: wait for it to finish (one job at a time).',
		'blubiq'
	);







export function useJobRunner(
	initial: BackupJob | null,
	onFinish: ( job: BackupJob ) => void
): JobControl {
	const [ job, setJob ] = useState< BackupJob | null >( initial );
	const [ trouble, setTrouble ] = useState( '' );
	const [ loggedOut, setLoggedOut ] = useState( false );
	const [ dismissed, setDismissed ] = useState( readDismissed );
	
	const [ seen, setSeen ] = useState< string[] >( [] );
	
	const generation = useRef( 0 );
	const driving = useRef( false );
	const alive = useRef( true );
	const finish = useRef( onFinish );
	finish.current = onFinish;

	useEffect( () => {
		alive.current = true;
		return () => {
			
			alive.current = false;
		};
	}, [] );

	const drive = useCallback( async ( first: BackupJob ) => {
		const mine = ++generation.current;
		driving.current = true;
		setSeen( ( ids ) =>
			ids.includes( first.id ) ? ids : [ ...ids, first.id ]
		);
		let current = first;
		let failures = 0;
		
		let token = first.token ?? '';
		
		let anonymous = false;
		const mineStill = () => alive.current && generation.current === mine;
		while ( mineStill() && current.status === 'running' ) {
			const began = Date.now();
			try {
				const next = anonymous
					? await backupApi.progress( current.id, token )
					: await backupApi.run( current.id );
				if ( ! mineStill() ) {
					return;
				}
				current = next;
				token = next.token || token;
				failures = 0;
				setTrouble( '' );
				setJob( next );
			} catch ( error ) {
				if ( ! mineStill() ) {
					return;
				}
				if ( ! anonymous && accessError( error as ApiError ) ) {
					setLoggedOut( true );
					if ( current.type === 'restore' && token ) {
						
						anonymous = true;
						continue;
					}
					
					driving.current = false;
					return;
				}
				failures++;
				if ( anonymous && failures >= MAX_PROGRESS_FAILURES ) {
					
					setTrouble(
						__(
							'I can no longer follow the restore from here: log in again to see how it went.',
							'blubiq'
						)
					);
					driving.current = false;
					return;
				}
				if ( failures >= 2 ) {
					setTrouble(
						__(
							'The server isn’t responding: I’ll try again shortly. The job also continues on its own, in the background.',
							'blubiq'
						)
					);
				}
				await wait( Math.min( 30000, 2000 * 2 ** ( failures - 1 ) ) );
				continue;
			}
			const spent = Date.now() - began;
			const pause = anonymous ? PROGRESS_MS : MIN_ROUND;
			if ( current.status === 'running' && spent < pause ) {
				await wait( pause - spent );
			}
		}
		if ( ! mineStill() ) {
			return;
		}
		driving.current = false;
		finish.current( current );
	}, [] );

	
	useEffect( () => {
		if ( initial && initial.status === 'running' ) {
			void drive( initial );
		}
		
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [] );

	const start = useCallback(
		( next: BackupJob ) => {
			setJob( next );
			setTrouble( '' );
			setDismissed( '' );
			if ( next.status === 'running' ) {
				void drive( next );
			} else {
				setSeen( ( ids ) => [ ...ids, next.id ] );
				finish.current( next );
			}
		},
		[ drive ]
	);

	const adopt = useCallback(
		( next: BackupJob | null ) => {
			if ( driving.current ) {
				return;
			}
			setJob( next );
			if ( next && next.status === 'running' ) {
				void drive( next );
			}
		},
		[ drive ]
	);

	const stop = useCallback( async () => {
		if ( ! job ) {
			return;
		}
		
		generation.current++;
		driving.current = false;
		try {
			const next = await backupApi.stop( job.id );
			setJob( next );
			finish.current( next );
		} catch ( error ) {
			setTrouble(
				( error as ApiError ).message ||
					__( 'Could not stop it: try again.', 'blubiq' )
			);
			
			if ( job.status === 'running' ) {
				void drive( job );
			}
		}
	}, [ job, drive ] );

	const resume = useCallback( async () => {
		if ( ! job ) {
			return;
		}
		setTrouble( '' );
		try {
			const next = await backupApi.resume( job.id );
			start( next );
		} catch ( error ) {
			setTrouble(
				( error as ApiError ).message ||
					__( 'Could not resume it: try again.', 'blubiq' )
			);
		}
	}, [ job, start ] );

	const dismiss = useCallback( () => {
		if ( job ) {
			setDismissed( job.id );
			writeDismissed( job.id );
		}
	}, [ job ] );

	const running = !! job && job.status === 'running';
	const visible =
		!! job &&
		job.id !== dismissed &&
		( running ||
			seen.includes( job.id ) ||
			job.status === 'error' ||
			( job.status === 'stopped' && job.canResume ) );

	return {
		job,
		running,
		visible,
		trouble,
		loggedOut,
		start,
		adopt,
		stop,
		resume,
		dismiss,
	};
}

export const JobContext = createContext< JobControl | null >( null );

 
export function useJob(): JobControl {
	const control = useContext( JobContext );
	if ( ! control ) {
		throw new Error( 'useJob fuori da BackupApp' );
	}
	return control;
}
