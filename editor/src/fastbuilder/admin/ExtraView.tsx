






import { useMemo, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { Card } from '../../pixels/admin/ui';
import { extraUrl } from './api';
import type { FastBuilderConfig, Job } from './types';

 
const PAGE = 60;

export function ExtraView( {
	job,
	config,
	busy,
	onAnswer,
}: {
	job: Job;
	config: FastBuilderConfig;
	busy: boolean;
	onAnswer: (
		mode: 'upload' | 'skip',
		names: Record< number, string >
	) => void;
} ) {
	const list = useMemo( () => job.extra ?? [], [ job.extra ] );
	const [ names, setNames ] = useState< Record< number, string > >( {} );
	const [ shown, setShown ] = useState( PAGE );
	const waiting = job.status === 'review';
	if ( ! list.length ) {
		return null;
	}
	const uploaded = list.filter( ( item ) => item.id > 0 ).length;
	return (
		<Card
			title={ __( 'Images without a section', 'blubiq' ) }
			sub={
				waiting
					? sprintf(
							/* translators: %d: Images. */
							_n(
								"%d uploaded image is not in any section of the design. The proposed name is site-name plus the original's name: change it where you like, then upload it with alt and description or leave it out.",
								"%d uploaded images are not in any section of the design. The proposed name is site-name plus the original's name: change it where you like, then upload them with alt and description or leave them out.",
								list.length,
								'blubiq'
							),
							list.length
						)
					: sprintf(
							/* translators: 1: Uploaded images, 2: Total images. */
							__(
								'%1$d of %2$d uploaded to the media library.',
								'blubiq'
							),
							uploaded,
							list.length
						)
			}
		>
			<ul className="zz-fb-extra">
				{ list.slice( 0, shown ).map( ( item, index ) => (
					<li key={ `${ item.name }-${ index }` }>
						<img
							src={ extraUrl(
								config.restRoot,
								config.nonce,
								job.id,
								index
							) }
							alt=""
							loading="lazy"
							width={ 72 }
							height={ 54 }
						/>
						<div className="zz-fb-extra__name">
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								label={ sprintf(
									/* translators: 1: Original name, 2: Width, 3: Height. */
									__( '%1$s · %2$d × %3$d px', 'blubiq' ),
									item.name,
									item.w,
									item.h
								) }
								disabled={ ! waiting || busy }
								value={ names[ index ] ?? item.proposed }
								onChange={ ( value ) =>
									setNames( ( current ) => ( {
										...current,
										[ index ]: value,
									} ) )
								}
							/>
						</div>
						{ item.id > 0 && <Icon name="check" size={ 16 } /> }
					</li>
				) ) }
			</ul>
			{ shown < list.length && (
				<Button
					variant="tertiary"
					onClick={ () => setShown( ( n ) => n + PAGE ) }
				>
					{ sprintf(
						/* translators: %d: Images still to show. */
						_x(
							'Show more (%d)',
							'extra view, with pronoun',
							'blubiq'
						),
						list.length - shown
					) }
				</Button>
			) }
			{ waiting && (
				<div className="zz-fb-actions">
					<Button
						variant="secondary"
						disabled={ busy }
						onClick={ () => onAnswer( 'skip', {} ) }
					>
						{ __( 'Don’t upload them', 'blubiq' ) }
					</Button>
					<Button
						variant="primary"
						isBusy={ busy }
						disabled={ busy }
						onClick={ () => onAnswer( 'upload', names ) }
					>
						<Icon name="upload" size={ 14 } />
						{ __( 'Upload with these names', 'blubiq' ) }
					</Button>
				</div>
			) }
		</Card>
	);
}
