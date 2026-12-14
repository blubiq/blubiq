






import { useEffect, useState } from 'react';
import { __, sprintf } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { fileSize } from './api';
import { duration, uploadPace } from './pace';
import type { StartState } from './types';

const STEPS: { key: StartState[ 'phase' ]; label: string }[] = [
	{
		key: 'check',
		label: __( 'Checking the connection with blubiq', 'blubiq' ),
	},
	{ key: 'upload', label: __( 'Sending the files to the site', 'blubiq' ) },
	{
		key: 'prepare',
		label: __( 'Checking the PDFs and images, starting', 'blubiq' ),
	},
];

const ORDER: Record< StartState[ 'phase' ], number > = {
	check: 0,
	upload: 1,
	prepare: 2,
};







function paceText( state: StartState, now: number ): string {
	if ( state.phase === 'check' ) {
		return __(
			'checking that the site is connected to the engine…',
			'blubiq'
		);
	}
	if ( state.phase === 'upload' ) {
		const p = uploadPace( state, now );
		const parts: string[] = [
			state.total > 0
				? sprintf(
						/* translators: 1: Megabytes sent, 2: Total megabytes. */
						__( '%1$s of %2$s', 'blubiq' ),
						fileSize( state.loaded ),
						fileSize( state.total )
					)
				: __( 'getting the upload ready…', 'blubiq' ),
		];
		if ( null !== p.perSecond && null !== p.remaining ) {
			parts.push(
				sprintf(
					/* translators: %s: Speed, for example "3.1 MB". */
					__( '%s per second', 'blubiq' ),
					fileSize( p.perSecond )
				)
			);
			parts.push(
				p.remaining > 0
					? sprintf(
							/* translators: %s: Duration, for example "1 min 20 s". */
							__( 'about %s left', 'blubiq' ),
							duration( p.remaining )
						)
					: __( 'almost done', 'blubiq' )
			);
		} else {
			parts.push( __( 'calculating the time left…', 'blubiq' ) );
		}
		return parts.join( ' · ' );
	}
	return sprintf(
		/* translators: %s: Duration, for example "12 s". */
		__(
			'files received · the site has been checking them for %s (large zips can take a minute)',
			'blubiq'
		),
		duration( ( now - state.sentAt ) / 1000 )
	);
}







export function StartView( { state }: { state: StartState } ) {
	const [ now, setNow ] = useState( () => Date.now() );
	useEffect( () => {
		const timer = setInterval( () => setNow( Date.now() ), 1000 );
		return () => clearInterval( timer );
	}, [] );
	
	const clock = Math.max( now, Date.now() );
	const current = ORDER[ state.phase ];
	const percent =
		state.phase === 'check' ? 0 : uploadPace( state, clock ).percent;
	
	const bars: Record< StartState[ 'phase' ], number > = {
		check: 2,
		upload: percent,
		prepare: 100,
	};
	const bar = bars[ state.phase ];
	return (
		<div className="zz-fb-start" role="status">
			<div
				className="zz-fb-progress"
				role="progressbar"
				aria-valuenow={ bar }
				aria-valuemin={ 0 }
				aria-valuemax={ 100 }
			>
				<span style={ { width: `${ bar }%` } } />
			</div>
			<p className="zz-fb-pace" aria-live="polite">
				<strong>
					{ sprintf(
						/* translators: %d: Percentage. */
						__( '%d%%', 'blubiq' ),
						state.phase === 'prepare' ? 100 : percent
					) }
				</strong>
				<span>{ paceText( state, clock ) }</span>
			</p>
			<ol className="zz-fb-steps">
				{ STEPS.map( ( step, index ) => {
					const done = current > index;
					const active = current === index;
					return (
						<li
							key={ step.key }
							className={ `zz-fb-step${ done ? ' is-done' : '' }${
								active ? ' is-active' : ''
							}` }
						>
							<span className="zz-fb-step__mark">
								{ done && <Icon name="check" size={ 14 } /> }
							</span>
							<span className="zz-fb-step__label">
								{ step.label }
							</span>
						</li>
					);
				} ) }
			</ol>
			<p className="zz-fb-start__note">
				<Icon name="info" size={ 14 } />
				{ sprintf(
					/* translators: %s: Duration, for example "35 s". */
					__(
						'Don’t close or reload the page: the job starts as soon as the files have arrived. In progress for %s.',
						'blubiq'
					),
					duration( ( clock - state.began ) / 1000 )
				) }
			</p>
		</div>
	);
}
