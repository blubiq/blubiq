







import { Component } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';
import { __ } from '../i18n';

interface Props {
	 
	name: string;
	 
	onClose: () => void;
	children: React.ReactNode;
}

interface State {
	message: string | null;
}

export class ErrorBoundary extends Component< Props, State > {
	state: State = { message: null };

	static getDerivedStateFromError( error: unknown ): State {
		return {
			message:
				error instanceof Error && error.message
					? error.message
					: String( error ),
		};
	}

	componentDidCatch( error: unknown, info: { componentStack?: string } ) {
		// eslint-disable-next-line no-console -- Il dettaglio per chi deve correggere l'errore.
		console.error(
			`blubiq: errore in «${ this.props.name }»`,
			error,
			info?.componentStack ?? ''
		);
	}

	render() {
		if ( this.state.message === null ) {
			return this.props.children;
		}
		const close = () => {
			this.setState( { message: null } );
			this.props.onClose();
		};
		return (
			<Modal
				title={ __( 'Something went wrong', 'blubiq' ) }
				className="zz-modal zz-error-boundary"
				onRequestClose={ close }
			>
				<p>
					{ __(
						'This window stopped because of an error. The page and your changes are untouched: close it and try again.',
						'blubiq'
					) }
				</p>
				<pre className="zz-error-boundary__message">
					{ this.state.message }
				</pre>
				<Button variant="primary" onClick={ close }>
					{ __( 'Close', 'blubiq' ) }
				</Button>
			</Modal>
		);
	}
}
