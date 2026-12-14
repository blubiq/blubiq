





import { __ } from '../i18n';
import { Button } from '@wordpress/components';
import { PIcon } from './icons';


export { LoadingPill, Skeleton } from '../ui/Loader';








export function LoadError( {
	error,
	onRetry,
}: {
	error: string;
	onRetry: () => void;
} ) {
	if ( ! error ) {
		return null;
	}
	return (
		<div className="zz-pv-error" role="alert">
			<PIcon name="alert" size={ 16 } />
			<span className="zz-pv-error__text">{ error }</span>
			<Button
				variant="secondary"
				size="compact"
				icon={ <PIcon name="refresh" size={ 15 } /> }
				onClick={ onRetry }
			>
				{ __( 'Try again', 'blubiq' ) }
			</Button>
		</div>
	);
}
