





import { useEffect, useState } from 'react';
import { Modal } from './Modal';
import { __, sprintf, _x } from '../i18n';
import type { CodeGuide } from './codeDocs';
import { CopyButton } from './CopyButton';
import { Icon } from './Icon';
import { Skeleton } from './Loader';
import { Tooltip } from './Tooltip';
import './code-help.css';

export function CodeHelp( {
	language,
	onClose,
}: {
	language: string;
	onClose: () => void;
} ) {
	const [ guide, setGuide ] = useState< CodeGuide | null >( null );
	const [ search, setSearch ] = useState<
		typeof import( './codeDocs' ).searchDocs | null
	>( null );
	const [ query, setQuery ] = useState( '' );

	useEffect( () => {
		let alive = true;
		void import(   './codeDocs' ).then(
			( module ) => {
				if ( alive ) {
					setGuide( module.guideFor( language ) );
					setSearch( () => module.searchDocs );
				}
			}
		);
		return () => {
			alive = false;
		};
	}, [ language ] );

	const docs = guide && search ? search( guide.docs, query ) : [];
	const official = guide
		? sprintf(
				/* translators: %s: Documentation site (e.g. MDN Web Docs). */
				__( 'Official documentation (%s), in a new tab', 'blubiq' ),
				guide.source
			)
		: '';
	return (
		<Modal
			title={ guide?.title ?? __( 'Code guide', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-code-help"
			size="medium"
			headerActions={
				guide && (
					<Tooltip text={ official }>
						<a
							className="zz-code-help__official"
							href={ guide.url }
							target="_blank"
							rel="noopener noreferrer"
							aria-label={ official }
						>
							<Icon name="external" size={ 18 } />
						</a>
					</Tooltip>
				)
			}
		>
			<div className="zz-code-help__body">
				<div className="zz-search zz-code-help__search">
					<Icon name="search" size={ 17 } />
					<input
						type="search"
						className="zz-search__input"
						placeholder={ __(
							'Search, e.g. paragraph, line break, color…',
							'blubiq'
						) }
						aria-label={ __( 'Search the guide', 'blubiq' ) }
						value={ query }
						
						// eslint-disable-next-line jsx-a11y/no-autofocus
						autoFocus
						onChange={ ( event ) => setQuery( event.target.value ) }
					/>
				</div>
				{ ! guide && (
					<Skeleton
						shape="lines"
						count={ 6 }
						label={ __( 'Loading the guide…', 'blubiq' ) }
					/>
				) }
				{ guide && ! docs.length && (
					<p className="zz-code-help__empty">
						{ __(
							'Nothing with these words: try another, or open the official documentation.',
							'blubiq'
						) }
					</p>
				) }
				<ul className="zz-code-help__list">
					{ docs.map( ( doc ) => (
						<li key={ doc.name } className="zz-code-help__item">
							<div className="zz-code-help__head">
								<strong>{ doc.name }</strong>
								{ doc.url && (
									<a
										href={ doc.url }
										target="_blank"
										rel="noopener noreferrer"
									>
										{ _x(
											'Learn more',
											'verb, imperative, help link',
											'blubiq'
										) }
									</a>
								) }
							</div>
							<p>{ doc.text }</p>
							<div className="zz-code-help__code">
								<pre>
									<code>{ doc.code }</code>
								</pre>
								<CopyButton
									value={ doc.code }
									label={ __( 'Copy the code', 'blubiq' ) }
								/>
							</div>
						</li>
					) ) }
				</ul>
			</div>
		</Modal>
	);
}
