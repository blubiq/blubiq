import { __ } from '../i18n';
import { useEditorStore } from '../store';

export function ErrorBanner() {
	const error = useEditorStore( ( s ) => s.error );
	const canRetry = useEditorStore( ( s ) => s.canRetry );
	const retry = useEditorStore( ( s ) => s.retry );
	const dismiss = useEditorStore( ( s ) => s.dismissError );
	if ( ! error ) {
		return null;
	}
	return (
		<div className="zz-error" role="alert">
			<span>
				{ error }
				{ canRetry &&
					' ' +
						__(
							'Your latest changes are not saved yet.',
							'blubiq'
						) }
			</span>
			{ canRetry && (
				<button className="zz-button" onClick={ retry }>
					{ __( 'Try again', 'blubiq' ) }
				</button>
			) }
			<button className="zz-button" onClick={ dismiss }>
				{ __( 'Close', 'blubiq' ) }
			</button>
		</div>
	);
}
