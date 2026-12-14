







import { useState } from 'react';
import { Button } from '../ui/Button';
import { __, _x } from '../i18n';
import type { PageMeta } from '../api/types';
import { chooseMedia } from '../inspector/media';
import { useEditorStore } from '../store';
import { CopyTip, useCopied } from '../ui/CopyButton';
import { Icon } from '../ui/Icon';
import { FieldLabel } from '../ui/InfoTip';
import { LoadingPill, Skeleton } from '../ui/Loader';
import { messageOf, usePageMeta } from './pageMeta';

 
export function slugify( value: string ): string {
	return value
		.normalize( 'NFD' )
		.replace( /[̀-ͯ]/g, '' )
		.toLowerCase()
		.replace( /[^a-z0-9_-]+/g, '-' )
		.replace( /-{2,}/g, '-' );
}

 
export function addressParts( meta: PageMeta ): [ string, string ] {
	if ( meta.permalinkTemplate.includes( '%' ) ) {
		const [ before, ...rest ] = meta.permalinkTemplate.split( /%[a-z_]+%/ );
		return [ before, rest.join( '' ) ];
	}
	const marker = `/${ meta.slug }`;
	if ( meta.slug && meta.link.includes( marker ) ) {
		const at = meta.link.lastIndexOf( marker );
		return [
			meta.link.slice( 0, at + 1 ),
			meta.link.slice( at + marker.length ),
		];
	}
	return [ `${ window.location.origin }/`, '/' ];
}

export function Loading( { error }: { error: boolean } ) {
	return error ? (
		<p className="zz-page-field__status" role="status">
			{ __( 'Couldn’t read the page settings.', 'blubiq' ) }
		</p>
	) : (
		<Skeleton shape="form" count={ 2 } />
	);
}






export function PageSlugField( { restPath }: { restPath: string } ) {
	const { meta, loadError, save } = usePageMeta( restPath );
	const refreshCanvas = useEditorStore( ( s ) => s.refreshCanvas );
	const [ draft, setDraft ] = useState< string | null >( null );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const { copied, failed, copy } = useCopied();

	if ( ! meta ) {
		return <Loading error={ loadError } />;
	}
	const [ prefix, suffix ] = addressParts( meta );
	const value = draft ?? meta.slug;
	const clean = value.replace( /^[-_]+|[-_]+$/g, '' );
	const published = [ 'publish', 'private', 'future' ].includes(
		meta.status
	);
	const changed = clean !== meta.slug;

	const commit = async () => {
		if ( draft === null ) {
			return;
		}
		
		if ( ! clean ) {
			setDraft( null );
			setError( null );
			return;
		}
		if ( ! changed ) {
			setDraft( null );
			setError( null );
			return;
		}
		setSaving( true );
		setError( null );
		try {
			await save( { slug: clean } );
			setDraft( null );
			refreshCanvas();
		} catch ( e ) {
			setError( messageOf( e ) );
		} finally {
			setSaving( false );
		}
	};

	return (
		<div className="zz-page-field">
			<label className="zz-field__label" htmlFor="zz-page-slug">
				{ __( 'Address (slug)', 'blubiq' ) }
			</label>
			<div className={ `zz-page-slug${ error ? ' is-invalid' : '' }` }>
				<span className="zz-page-slug__prefix">{ prefix }</span>
				<input
					id="zz-page-slug"
					type="text"
					className="zz-page-slug__input"
					value={ value }
					disabled={ saving }
					spellCheck={ false }
					autoCapitalize="off"
					aria-invalid={ !! error }
					onChange={ ( event ) => {
						setError( null );
						setDraft( slugify( event.target.value ) );
					} }
					placeholder={ meta.slug }
					onBlur={ () => void commit() }
					onKeyDown={ ( event ) => {
						if ( event.key === 'Enter' ) {
							event.currentTarget.blur();
						} else if ( event.key === 'Escape' ) {
							setDraft( null );
							setError( null );
						}
					} }
				/>
				{ suffix && (
					<span className="zz-page-slug__prefix">{ suffix }</span>
				) }
				{ saving && (
					<LoadingPill
						inline
						label={ _x(
							'Saving…',
							'first person, page settings',
							'blubiq'
						) }
					/>
				) }
				{   }
				<CopyTip
					label={ __( 'Copy the address', 'blubiq' ) }
					copied={ copied }
					failed={ failed }
				>
					<button
						type="button"
						className={ `zz-page-slug__copy${
							copied ? ' zz-copied' : ''
						}` }
						aria-label={
							copied
								? __( 'Copied', 'blubiq' )
								: __( 'Copy the address', 'blubiq' )
						}
						onMouseDown={ ( event ) => event.preventDefault() }
						onClick={ () =>
							void copy( `${ prefix }${ meta.slug }${ suffix }` )
						}
					>
						<Icon name={ copied ? 'check' : 'copy' } size={ 15 } />
					</button>
				</CopyTip>
			</div>
			{ error && (
				<p className="zz-field__help zz-page-field__error" role="alert">
					{ error }
				</p>
			) }
			{ published && changed && ! error && (
				<p className="zz-field__help zz-page-field__warn">
					<Icon name="triangle-alert" size={ 14 } />
					{ __(
						'Changing the address of a published page can break existing links.',
						'blubiq'
					) }
				</p>
			) }
		</div>
	);
}






export function PageFeaturedImage( { restPath }: { restPath: string } ) {
	const { meta, loadError, save } = usePageMeta( restPath );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );

	if ( ! meta ) {
		return <Loading error={ loadError } />;
	}

	const change = async ( id: number ) => {
		setSaving( true );
		setError( null );
		try {
			await save( { featuredMedia: id } );
		} catch ( e ) {
			setError( messageOf( e ) );
		} finally {
			setSaving( false );
		}
	};
	const label = __( 'Featured image', 'blubiq' );
	const has = meta.featuredMedia > 0;
	const pick = () =>
		void chooseMedia( label ).then(
			( picked ) => picked && change( picked.id )
		);

	return (
		<div className="zz-page-field zz-field--image zz-page-image">
			{   }
			<FieldLabel
				label={ label }
				info={ __(
					'It shows in page previews, on social networks and in content lists.',
					'blubiq'
				) }
			/>
			<button
				type="button"
				className={ `zz-field__image zz-page-image__box${
					has ? ' has-image' : ''
				}` }
				disabled={ saving }
				aria-busy={ saving }
				aria-label={
					has
						? __( 'Change the featured image', 'blubiq' )
						: __( 'Choose the featured image', 'blubiq' )
				}
				onClick={ pick }
			>
				{ meta.featuredUrl ? (
					<img src={ meta.featuredUrl } alt="" />
				) : (
					<span className="zz-page-image__empty">
						<Icon name="image" size={ 22 } />
						{ __( 'Choose an image', 'blubiq' ) }
					</span>
				) }
				{ has && ! saving && (
					<span className="zz-page-image__change" aria-hidden="true">
						{ __( 'Change image', 'blubiq' ) }
					</span>
				) }
				{ saving && (
					<span className="zz-page-image__busy">
						<LoadingPill
							inline
							label={ _x(
								'Saving…',
								'first person, page settings',
								'blubiq'
							) }
						/>
					</span>
				) }
			</button>
			{ has && (
				<Button
					variant="link"
					isDestructive
					className="zz-page-image__remove"
					disabled={ saving }
					onClick={ () => void change( 0 ) }
				>
					{ _x( 'Remove', 'verb, imperative formal', 'blubiq' ) }
				</Button>
			) }
			{ error && (
				<p className="zz-field__help zz-page-field__error" role="alert">
					{ error }
				</p>
			) }
		</div>
	);
}
