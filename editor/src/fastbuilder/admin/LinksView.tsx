





import { __ } from '../../i18n';
import { Select } from '../../ui/Select';
import { Card } from '../../pixels/admin/ui';
import type { Job } from './types';

export function LinksView( {
	job,
	busy,
	onLink,
}: {
	job: Job;
	busy: boolean;
	 
	onLink: ( tavola: number, post: number ) => void;
} ) {
	const links = job.links ?? [];
	if ( job.built || ! links.length ) {
		return null;
	}
	const options = [
		{ value: '0', label: __( '— No page —', 'blubiq' ) },
		...( job.pageOptions ?? [] ).map( ( page ) => ( {
			value: String( page.id ),
			label:
				page.status === 'publish'
					? page.title
					: `${ page.title } (${ __( 'draft', 'blubiq' ) })`,
		} ) ),
	];
	return (
		<Card
			title={ __( 'Pages built by the AI', 'blubiq' ) }
			sub={ __(
				"To compare them with the design: for each artboard, the page the AI built. By default the one with the same title; the AI tells which ones when it's done.",
				'blubiq'
			) }
		>
			<ul className="zz-fb-links">
				{ links.map( ( link ) => (
					<li key={ link.i }>
						<Select
							label={ link.title }
							help={
								link.auto
									? __( 'Found by matching title.', 'blubiq' )
									: undefined
							}
							disabled={ busy }
							value={ String( link.post ) }
							options={ options }
							onChange={ ( value ) =>
								onLink( link.i, Number( value ) )
							}
						/>
					</li>
				) ) }
			</ul>
		</Card>
	);
}
