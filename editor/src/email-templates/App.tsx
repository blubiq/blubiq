




import { useCallback, useEffect, useState } from 'react';
import { __ } from '../i18n';
import { Toast, useToast } from '../ui/Toast';
import { Skeleton } from '../ui/Loader';
import { zzPrompt } from '../ui/confirm';
import { emailApi, errorText } from './api';
import { ListView } from './ListView';
import type { EmailTemplatesConfig, IndexData } from './types';

export function EmailTemplatesApp( {
	config,
}: {
	config: EmailTemplatesConfig;
} ) {
	const [ index, setIndex ] = useState< IndexData | null >( null );
	const [ error, setError ] = useState( '' );
	const [ toast, notify, closeToast ] = useToast();

	const load = useCallback( () => {
		emailApi
			.index()
			.then( setIndex )
			.catch( ( e ) => setError( errorText( e ) ) );
	}, [] );

	useEffect( load, [ load ] );

	const open = ( id: number ) => {
		const url = index?.templates.find( ( t ) => t.id === id )?.editUrl;
		if ( url ) {
			window.location.href = url;
		}
	};

	const create = async () => {
		const title = await zzPrompt(
			{
				title: __( 'New template', 'blubiq' ),
				text: __(
					'It starts from the basic frame and opens in the builder.',
					'blubiq'
				),
				confirmLabel: __( 'Create and open', 'blubiq' ),
			},
			{
				label: __( 'Name', 'blubiq' ),
				value: '',
				placeholder: __( 'E.g. Site frame', 'blubiq' ),
			}
		);
		if ( title === null ) {
			return;
		}
		try {
			const created = await emailApi.create(
				title || __( 'New template', 'blubiq' )
			);
			window.location.href = created.editUrl;
		} catch ( e ) {
			notify( errorText( e ), 'error' );
		}
	};

	if ( error ) {
		return <p className="zz-et-error">{ error }</p>;
	}
	if ( ! index ) {
		return <Skeleton shape="page" />;
	}
	return (
		<div className="zz-et-app">
			<ListView
				index={ index }
				onOpen={ open }
				onNew={ () => void create() }
				onChanged={ load }
				notify={ notify }
				userEmail={ config.userEmail }
			/>
			<Toast toast={ toast } onClose={ closeToast } />
		</div>
	);
}
