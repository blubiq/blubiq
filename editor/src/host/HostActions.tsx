




import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import type { HostAction } from './hostWidgets';

interface Props {
	actions: HostAction[];
}

export function HostActions( { actions }: Props ) {
	if ( ! actions.length ) {
		return null;
	}
	return (
		<div className="zz-inspector__fields zz-host-actions">
			{ actions.map( ( action ) => (
				<div key={ action.name } className="zz-host-actions__item">
					<Button
						variant="link"
						href={ action.href }
						target={ action.target }
						rel={
							action.target === '_blank'
								? 'noopener noreferrer'
								: undefined
						}
						icon={ <Icon name="arrow-up-right" /> }
						iconPosition="right"
						iconSize={ 16 }
						className="zz-host-actions__link"
					>
						{ action.label }
					</Button>
					{ action.help && (
						<p className="zz-panel__hint">{ action.help }</p>
					) }
				</div>
			) ) }
		</div>
	);
}
