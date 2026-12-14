





import '../api/wordpressPage';
import apiFetch from '@wordpress/api-fetch';
import { Button } from '@wordpress/components';
import { createRoot } from 'react-dom/client';
import { useRef, useState } from 'react';
import { __ } from '../i18n';
import { ArchivesPanel } from './ArchivesPanel';
import type { ArchiveRow } from './types';

declare global {
	interface Window {
		blubiqArchivesAdmin?: { restRoot: string; nonce: string };
	}
}






const usable = ( archives: ArchiveRow[] ): string =>
	archives
		.filter( ( row ) => row.ready )
		.map( ( row ) => `${ row.id }:${ row.label }` )
		.join( '|' );






function TransferArchives() {
	const first = useRef< string | null >( null );
	const [ stale, setStale ] = useState( false );
	const reload = () => {
		const url = new URL( window.location.href );
		url.searchParams.set( 'tab', 'archives' );
		window.location.assign( url.toString() );
	};
	return (
		<>
			<ArchivesPanel
				from="transfer"
				onChange={ ( archives ) => {
					const now = usable( archives );
					if ( first.current === null ) {
						first.current = now;
						return;
					}
					setStale( now !== first.current );
				} }
			/>
			{ stale && (
				<p className="zz-arch-note zz-arch-reload" role="status">
					<span>
						{ __(
							'The storage locations have changed: reload the page to choose them in Export, Import and Media library too.',
							'blubiq'
						) }
					</span>
					<Button variant="secondary" onClick={ reload }>
						{ __( 'Reload the page', 'blubiq' ) }
					</Button>
				</p>
			) }
		</>
	);
}

const root = document.getElementById( 'zz-archives-root' );
const config = window.blubiqArchivesAdmin;

if ( root && config ) {
	apiFetch.use( apiFetch.createRootURLMiddleware( config.restRoot ) );
	apiFetch.use( apiFetch.createNonceMiddleware( config.nonce ) );
	createRoot( root ).render( <TransferArchives /> );
}
