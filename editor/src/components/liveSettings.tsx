










import { useEffect, useRef, useState } from 'react';
import { area } from '../api/current';
import type { SiteSettingsKey } from '../api/types';
import { Button } from '../ui/Button';
import { __, sprintf, _x } from '../i18n';
import { getEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { InfoTip } from '../ui/InfoTip';
import { setSiteDraft } from './siteDraft';
import './liveSettings.css';

export type LiveStatus = 'idle' | 'saving' | 'saved' | 'error';

 
export const LIVE_SAVE_DELAY = 500;

const messageOf = ( error: unknown ): string =>
	( error as { message?: string } )?.message ||
	__( 'Network error: try again.', 'blubiq' );











export function useLiveSettings< T extends object, S extends { settings: T } >(
	path: SiteSettingsKey,
	onSaved?: ( state: S ) => void,
	{
		manual = false,
		onDiscard,
	}: { manual?: boolean; onDiscard?: ( state: S ) => void } = {}
) {
	const [ state, setState ] = useState< S | null >( null );
	const [ draft, setDraft ] = useState< T | null >( null );
	const [ loadError, setLoadError ] = useState< string | null >( null );
	const [ status, setStatus ] = useState< LiveStatus >( 'idle' );
	const [ error, setError ] = useState< string | null >( null );
	const pending = useRef< Partial< T > >( {} );
	const timer = useRef< ReturnType< typeof setTimeout > | undefined >(
		undefined
	);
	const untrack = useRef< ( () => void ) | undefined >( undefined );
	const queue = useRef< Promise< void > >( Promise.resolve() );
	const saved = useRef( onSaved );
	saved.current = onSaved;
	const alive = useRef( true );

	useEffect( () => {
		alive.current = true;
		Promise.resolve()
			.then( () => area( 'site' ).settings< S >( path ) )
			.then( ( loaded ) => {
				if ( alive.current ) {
					setState( loaded );
					setDraft( loaded.settings );
				}
			} )
			.catch( ( e ) => alive.current && setLoadError( messageOf( e ) ) );
		return () => {
			alive.current = false;
		};
	}, [ path ] );

	 
	const flush = (): Promise< void > => {
		clearTimeout( timer.current );
		queue.current = queue.current.then( async () => {
			const patch = pending.current;
			if ( ! Object.keys( patch ).length ) {
				return;
			}
			pending.current = {};
			try {
				const next = await area( 'site' ).saveSettings< S >(
					path,
					patch
				);
				const waiting = Object.keys( pending.current ).length > 0;
				if ( alive.current ) {
					setState( next );
					
					setDraft( { ...next.settings, ...pending.current } );
					setStatus( waiting ? 'saving' : 'saved' );
					setError( null );
				}
				saved.current?.( next );
			} catch ( e ) {
				pending.current = { ...patch, ...pending.current };
				if ( alive.current ) {
					setStatus( 'error' );
					setError( messageOf( e ) );
				}
				return;
			}
			if ( ! Object.keys( pending.current ).length ) {
				untrack.current?.();
				untrack.current = undefined;
			}
		} );
		return queue.current;
	};
	const flushRef = useRef( flush );
	flushRef.current = flush;

	
	useEffect(
		() => () => {
			if ( ! manual ) {
				void flushRef.current();
			}
		},
		// eslint-disable-next-line react-hooks/exhaustive-deps -- La modalità non cambia.
		[]
	);

	const dirty =
		manual &&
		!! state &&
		!! draft &&
		JSON.stringify( draft ) !== JSON.stringify( state.settings );
	 
	const save = async (): Promise< boolean > => {
		setStatus( 'saving' );
		await flushRef.current();
		return ! Object.keys( pending.current ).length;
	};
	 
	const discard = () => {
		clearTimeout( timer.current );
		pending.current = {};
		if ( state ) {
			setDraft( state.settings );
			onDiscard?.( state );
		}
		setStatus( 'idle' );
		setError( null );
	};
	
	useEffect( () => {
		if ( manual ) {
			setSiteDraft( dirty ? { save, discard } : null );
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps -- Salva e annulla leggono lo stato di questo giro.
	}, [ manual, dirty, draft, state ] );
	useEffect(
		() => () => {
			if ( manual ) {
				setSiteDraft( null );
			}
		},
		// eslint-disable-next-line react-hooks/exhaustive-deps -- La modalità non cambia.
		[]
	);

	






	const set = ( patch: Partial< T >, now = false ) => {
		setDraft( ( current ) =>
			current ? { ...current, ...patch } : current
		);
		pending.current = { ...pending.current, ...patch };
		if ( manual ) {
			return;
		}
		untrack.current ??= getEditorStore()
			.getState()
			.trackEdit( () => void flushRef.current() );
		setStatus( 'saving' );
		clearTimeout( timer.current );
		timer.current = setTimeout(
			() => void flushRef.current(),
			now ? 0 : LIVE_SAVE_DELAY
		);
	};

	return {
		state,
		draft,
		set,
		status,
		error,
		loadError,
		retry: () => void flush(),
		dirty,
		save,
		discard,
	};
}








export function DraftActions( {
	live,
	label,
}: {
	live: Pick<
		ReturnType< typeof useLiveSettings >,
		'dirty' | 'save' | 'discard' | 'status' | 'error'
	>;
	label?: string;
} ) {
	const saving = live.status === 'saving';
	return (
		<>
			{ live.status === 'error' && live.error && (
				<p className="zz-live__error" role="alert">
					{ live.error }
				</p>
			) }
			<div className="zz-design__actions">
				<Button
					variant="tertiary"
					disabled={ ! live.dirty || saving }
					onClick={ live.discard }
				>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					disabled={ ! live.dirty || saving }
					isBusy={ saving }
					onClick={ () => void live.save() }
				>
					{ label ?? __( 'Save changes', 'blubiq' ) }
				</Button>
			</div>
		</>
	);
}

 
export function SaveStatus( {
	status,
	error,
	onRetry,
}: {
	status: LiveStatus;
	error: string | null;
	onRetry: () => void;
} ) {
	return (
		<div className={ `zz-live__status is-${ status }` }>
			<span role="status" aria-live="polite">
				{ status === 'saving' && __( 'Saving…', 'blubiq' ) }
				{ status === 'saved' && (
					<>
						<Icon name="check" size={ 14 } />
						{ _x( 'Saved', 'masculine', 'blubiq' ) }
					</>
				) }
				{ status === 'error' && ( error ?? '' ) }
			</span>
			{ status === 'error' && (
				<Button variant="link" onClick={ onRetry }>
					{ __( 'Try again', 'blubiq' ) }
				</Button>
			) }
		</div>
	);
}










export function LiveSection( {
	title,
	info,
	children,
}: {
	title: string;
	info?: string;
	children: React.ReactNode;
} ) {
	return (
		<section className="zz-live__section">
			<h3 className="zz-live__title">
				{ title }
				{ info && (
					<InfoTip
						text={ info }
						label={ sprintf(
							/* translators: %s: Option name. */
							__( 'What “%s” is', 'blubiq' ),
							title
						) }
					/>
				) }
			</h3>
			{ children }
		</section>
	);
}
