





import { useEffect, useId, useState } from 'react';
import { __, _n, sprintf, _x } from '../i18n';
import { NativeDialog } from '../access/Dialog';
import { Icon } from '../ui/Icon';
import { elementsApi, errorText, type UsageData, type UsageItem } from './api';
import type { ElementRow } from './model';
import { WidgetTile } from './parts';
import { Skeleton } from '../ui/Loader';






function times( item: UsageItem ): string {
	const published = sprintf(
		/* translators: %d: How many times the widget is used. */
		_n( '%d time', '%d times', item.published, 'blubiq' ),
		item.published
	);
	if ( item.draft === null ) {
		return published;
	}
	const draft = sprintf(
		/* translators: %d: How many times the widget is used in the draft. */
		_n(
			'%d in the draft to publish',
			'%d in the draft to publish',
			item.draft,
			'blubiq'
		),
		item.draft
	);
	return item.published ? `${ published } · ${ draft }` : draft;
}

export function UsageDialog( {
	row,
	onClose,
}: {
	row: ElementRow;
	onClose: () => void;
} ) {
	const titleId = useId();
	const [ data, setData ] = useState< UsageData | null >( null );
	const [ failed, setFailed ] = useState( '' );

	useEffect( () => {
		let live = true;
		elementsApi
			.usage( row.key )
			.then( ( result ) => live && setData( result ) )
			.catch( ( error ) => live && setFailed( errorText( error ) ) );
		return () => {
			live = false;
		};
	}, [ row.key ] );

	let intro: string = __( 'Searching…', 'blubiq' );
	if ( failed ) {
		intro = failed;
	} else if ( data ) {
		const uses = data.items.reduce( ( sum, item ) => sum + item.uses, 0 );
		intro = data.items.length
			? sprintf(
					/* translators: 1: "Used N times", 2: "in N places". */
					__( '%1$s %2$s.', 'blubiq' ),
					sprintf(
						/* translators: %d: Total times. */
						_n( 'Used %d time', 'Used %d times', uses, 'blubiq' ),
						uses
					),
					sprintf(
						/* translators: %d: Number of items. */
						_n(
							'in %d place',
							'in %d places',
							data.items.length,
							'blubiq'
						),
						data.items.length
					)
				)
			: __(
					'It isn’t used in any page, post, template, popup or global block that you can see.',
					'blubiq'
				);
	}

	return (
		<NativeDialog
			
			
			className="zz-el-dialog zz-el-usage-dialog"
			labelledBy={ titleId }
			onCancel={ onClose }
		>
			<div className="zz-el-dialog__head">
				<WidgetTile row={ row } />
				<div className="zz-el-dialog__title">
					<h2 id={ titleId }>
						{ sprintf(
							/* translators: %s: Widget name. */
							__( 'Where “%s” is used', 'blubiq' ),
							row.title
						) }
					</h2>
					<p role="status">{ intro }</p>
				</div>
				<button
					type="button"
					className="zz-el-dialog__close"
					aria-label={ __( 'Close', 'blubiq' ) }
					onClick={ onClose }
				>
					<Icon name="x" size={ 18 } />
				</button>
			</div>

			<div className="zz-el-dialog__body">
				{ ! data && ! failed && <Skeleton shape="table" count={ 3 } /> }
				{ !! data?.items.length && (
					<ul className="zz-el-places">
						{ data.items.map( ( item ) => (
							<li key={ item.id } className="zz-el-place">
								<div className="zz-el-place__main">
									<span className="zz-el-place__title">
										{ item.title }
									</span>
									<span className="zz-el-place__meta">
										<span className="zz-el-pill">
											{ item.typeLabel }
										</span>
										{ item.status !== 'publish' && (
											<span className="zz-el-pill is-status">
												{ item.statusLabel }
											</span>
										) }
										<span className="zz-el-place__times">
											{ times( item ) }
										</span>
									</span>
								</div>
								<div className="zz-el-place__links">
									{ item.editUrl && (
										<a
											className="button"
											href={ item.editUrl }
										>
											{ __(
												'Edit with blubiq',
												'blubiq'
											) }
										</a>
									) }
									{ item.viewUrl && (
										<a
											className="button button-link"
											href={ item.viewUrl }
											target="_blank"
											rel="noopener noreferrer"
										>
											{ __( 'View', 'blubiq' ) }
											<span className="screen-reader-text">
												{ _x(
													'(opens in a new tab)',
													'link hint, other tab',
													'blubiq'
												) }
											</span>
										</a>
									) }
								</div>
							</li>
						) ) }
					</ul>
				) }
				{ data && data.index.status !== 'done' && (
					<p className="zz-el-note">
						<Icon name="info" size={ 16 } />
						<span>
							{ sprintf(
								/* translators: %d: Count percentage. */
								__(
									'blubiq is still counting widgets across the whole site (%d%%): the list may not be complete.',
									'blubiq'
								),
								data.index.percent
							) }
						</span>
					</p>
				) }
				{ data?.more && (
					<p className="zz-el-note">
						<Icon name="info" size={ 16 } />
						<span>
							{ __(
								'The widget is used in a great many places: here are the first ones.',
								'blubiq'
							) }
						</span>
					</p>
				) }
				<p className="zz-el-note">
					<Icon name="info" size={ 16 } />
					<span>
						{ __(
							'A widget in a header, footer, popup or global block counts there, just once, even if it shows on many pages.',
							'blubiq'
						) }
					</span>
				</p>
			</div>

			<div className="zz-el-dialog__foot">
				<button
					type="button"
					className="button button-primary"
					onClick={ onClose }
				>
					{ __( 'Close', 'blubiq' ) }
				</button>
			</div>
		</NativeDialog>
	);
}
