




import { useState } from 'react';
import { Button } from '../ui/Button';
import { __, _n, sprintf } from '../i18n';
import type { UserPage } from '../config';
import type { PageMode } from '../library/insertPage';
import { insertUserPage, useUserPages } from '../templates/pageTemplates';
import { Icon } from '../ui/Icon';
import { Category } from './Category';
import './page-templates.css';

const sectionsLabel = ( page: UserPage ) =>
	sprintf(
		/* translators: %d: Number of sections. */
		_n( '%d section', '%d sections', page.sections, 'blubiq' ),
		page.sections
	);

 
function Choice( { onApply }: { onApply: ( mode: PageMode ) => void } ) {
	return (
		<>
			<Button
				variant="primary"
				size="compact"
				onClick={ () => onApply( 'append' ) }
			>
				{ __( 'Add at the end', 'blubiq' ) }
			</Button>
			<Button
				variant="secondary"
				size="compact"
				isDestructive
				onClick={ () => onApply( 'replace' ) }
			>
				{ __( 'Replace the page', 'blubiq' ) }
			</Button>
		</>
	);
}










export function UserPagesCategory( {
	query,
	open,
	onToggle,
	hasSections,
}: {
	query: string;
	open: boolean;
	onToggle: () => void;
	hasSections: boolean;
} ) {
	const pages = useUserPages( query );
	const [ chosen, setChosen ] = useState< number | null >( null );
	if ( ! pages.length ) {
		return null;
	}
	const apply = ( page: UserPage, mode: PageMode ) => {
		setChosen( null );
		void insertUserPage( page, mode ).catch( () => {} );
	};
	return (
		<Category
			label={ __( 'Your templates', 'blubiq' ) }
			count={ pages.length }
			open={ open }
			onToggle={ onToggle }
		>
			{ pages.map( ( page ) => (
				<div key={ page.id } className="zz-sections__page">
					<button
						type="button"
						className="zz-sections__item zz-sections__row"
						aria-expanded={ chosen === page.id }
						onClick={ () =>
							hasSections
								? setChosen(
										chosen === page.id ? null : page.id
									)
								: apply( page, 'append' )
						}
					>
						<span className="zz-sections__row-icon is-page">
							<Icon name="layout-template" size={ 17 } />
						</span>
						<span className="zz-sections__row-name">
							{ page.title }
						</span>
						<span className="zz-sections__count">
							{ sectionsLabel( page ) }
						</span>
					</button>
					{ chosen === page.id && (
						<div className="zz-sections__choice">
							<Choice
								onApply={ ( mode ) => apply( page, mode ) }
							/>
							<p className="zz-sections__note">
								{ __(
									'When replacing, the current sections are removed: you can recover them with Undo or from the revisions.',
									'blubiq'
								) }
							</p>
						</div>
					) }
				</div>
			) ) }
		</Category>
	);
}
