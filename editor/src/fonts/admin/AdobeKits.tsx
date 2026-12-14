






import { useId, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../../i18n';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import {
	type AdobeKit,
	errorText,
	type FontsState,
	fontsApi,
	type KitFamily,
} from './api';
import { familyStack, type Notify } from './FamilyCard';
import { FontPreview } from './FontPreview';
import { ConfirmModal, CustomBadge, Pill } from './parts';
import { faceWeights, kitFaces, weightsSummary } from './weights';
import { uiLocale } from '../../ui/locale';






const day = ( time: number ): string =>
	new Intl.DateTimeFormat( uiLocale(), {
		dateStyle: 'medium',
	} ).format( new Date( time * 1000 ) );







export function AdobeKits( {
	kits,
	onState,
	notify,
}: {
	kits: AdobeKit[];
	onState: ( state: FontsState ) => void;
	notify: Notify;
} ) {
	const id = useId();
	const [ code, setCode ] = useState( '' );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState( '' );
	
	const [ fresh, setFresh ] = useState( '' );

	const connect = () => {
		if ( busy ) {
			return;
		}
		if ( ! code.trim() ) {
			setError( __( 'Paste the web project code or its ID.', 'blubiq' ) );
			return;
		}
		setBusy( true );
		setError( '' );
		fontsApi
			.addKit( code.trim() )
			.then( ( result ) => {
				onState( {
					families: result.families,
					kits: result.kits,
					css: result.css,
					limits: result.limits,
					assets: result.assets,
				} );
				setCode( '' );
				setFresh( result.kit );
				notify( __( 'Project connected', 'blubiq' ) );
			} )
			.catch( ( e ) => setError( errorText( e ) ) )
			.finally( () => setBusy( false ) );
	};

	return (
		<section
			className="zz-fonts__section"
			aria-labelledby={ `${ id }-title` }
		>
			<div className="zz-fonts__section-head">
				<h3 id={ `${ id }-title` } className="zz-fonts__title">
					{ __( 'Adobe Fonts', 'blubiq' ) }
				</h3>
				{ kits.length > 0 && (
					<span className="zz-fonts__count">{ kits.length }</span>
				) }
			</div>

			<div className="zz-fonts-card zz-fonts-adobe">
				<p className="zz-fonts__muted">
					{ __(
						'In Adobe Fonts open Web Projects, copy the embed code (the https://use.typekit.net/….css link) and paste it here. blubiq loads your project’s CSS on pages: the license and project stay yours, and if you delete them or the subscription expires, the site uses fallback fonts.',
						'blubiq'
					) }
				</p>
				<div className="zz-fonts-field">
					<label
						className="zz-field__label"
						htmlFor={ `${ id }-code` }
					>
						{ __( 'Web project code', 'blubiq' ) }
					</label>
					<div className="zz-fonts-adobe__row">
						<input
							id={ `${ id }-code` }
							type="text"
							value={ code }
							placeholder="https://use.typekit.net/abc1234.css"
							spellCheck={ false }
							autoComplete="off"
							aria-invalid={ error ? true : undefined }
							aria-describedby={ `${ id }-help` }
							onChange={ ( event ) => {
								setCode( event.target.value );
								setError( '' );
							} }
							onKeyDown={ ( event ) => {
								if ( event.key === 'Enter' ) {
									event.preventDefault();
									connect();
								}
							} }
						/>
						<Button
							variant="primary"
							isBusy={ busy }
							disabled={ busy }
							onClick={ connect }
						>
							{ ! busy && <Icon name="link" size={ 16 } /> }
							{ busy
								? __( 'Connecting…', 'blubiq' )
								: __( 'Connect', 'blubiq' ) }
						</Button>
					</div>
					{ error ? (
						<p
							id={ `${ id }-help` }
							className="zz-fonts__error"
							role="alert"
						>
							{ error }
						</p>
					) : (
						<p id={ `${ id }-help` } className="zz-field__help">
							{ __(
								'The full <link> tag, or just the project ID (e.g. abc1234), also works.',
								'blubiq'
							) }
						</p>
					) }
				</div>
			</div>

			{ kits.map( ( kit, index ) => (
				<KitCard
					key={ kit.id }
					kit={ kit }
					index={ index }
					fresh={ fresh === kit.id }
					onState={ onState }
					notify={ notify }
				/>
			) ) }
		</section>
	);
}











function KitCard( {
	kit,
	index,
	fresh,
	onState,
	notify,
}: {
	kit: AdobeKit;
	index: number;
	fresh: boolean;
	onState: ( state: FontsState ) => void;
	notify: Notify;
} ) {
	const [ refreshing, setRefreshing ] = useState( false );
	const [ confirm, setConfirm ] = useState( false );
	const [ open, setOpen ] = useState(
		fresh ? ( kit.families[ 0 ]?.css ?? '' ) : ''
	);
	const title = kit.name || __( 'Web project', 'blubiq' );

	const refresh = () => {
		setRefreshing( true );
		fontsApi
			.refreshKit( kit.id )
			.then( ( state ) => {
				onState( state );
				notify( __( 'Project updated', 'blubiq' ) );
			} )
			.catch( ( e ) => notify( errorText( e ), 'error' ) )
			.finally( () => setRefreshing( false ) );
	};

	const unlink = () =>
		fontsApi
			.removeKit( kit.id )
			.then( ( state ) => {
				setConfirm( false );
				onState( state );
				notify( __( 'Project disconnected', 'blubiq' ) );
			} )
			.catch( ( e ) => notify( errorText( e ), 'error' ) );

	return (
		<article
			className="zz-fonts-card zz-fonts-kit zz-rise"
			style={ { '--zz-i': Math.min( index, 8 ) } as React.CSSProperties }
		>
			<header className="zz-fonts-kit__head">
				<div className="zz-fonts-kit__title">
					<h4 className="zz-fonts__subtitle">{ title }</h4>
					<p className="zz-fonts__muted">
						<span>
							{ __( 'ID', 'blubiq' ) } <code>{ kit.id }</code>
						</span>
						<span>
							{ sprintf(
								/* translators: %d: Number of families. */
								_n(
									'%d family',
									'%d families',
									kit.families.length,
									'blubiq'
								),
								kit.families.length
							) }
						</span>
						{ kit.updated > 0 && (
							<span>
								{ sprintf(
									/* translators: %s: Date. */
									_x(
										'read on %s',
										'masculine, Adobe kits',
										'blubiq'
									),
									day( kit.updated )
								) }
							</span>
						) }
					</p>
				</div>
				<div className="zz-fonts-kit__actions">
					<Button
						variant="secondary"
						isBusy={ refreshing }
						disabled={ refreshing }
						onClick={ refresh }
					>
						{ ! refreshing && <Icon name="refresh" size={ 16 } /> }
						{ __( 'Refresh', 'blubiq' ) }
					</Button>
					<Button
						variant="secondary"
						isDestructive
						disabled={ refreshing }
						onClick={ () => setConfirm( true ) }
					>
						<Icon name="unlink" size={ 16 } />
						{ __( 'Disconnect', 'blubiq' ) }
					</Button>
				</div>
			</header>

			<ul className="zz-fonts-kit__families">
				{ kit.families.map( ( family ) => (
					<KitFamilyRow
						key={ family.css }
						family={ family }
						open={ open === family.css }
						onToggle={ () =>
							setOpen( ( current ) =>
								current === family.css ? '' : family.css
							)
						}
					/>
				) ) }
			</ul>

			{ confirm && (
				<ConfirmModal
					title={ sprintf(
						/* translators: %s: Adobe Fonts project name. */
						__( 'Disconnect “%s”?', 'blubiq' ),
						title
					) }
					confirmLabel={ __( 'Disconnect', 'blubiq' ) }
					onConfirm={ unlink }
					onClose={ () => setConfirm( false ) }
				>
					<p>
						{ __(
							'This project’s fonts are no longer loaded on the site: texts that use them switch to the fallback font.',
							'blubiq'
						) }
					</p>
					<p>
						{ __(
							'The project on Adobe Fonts stays as it is: you can connect it again whenever you want.',
							'blubiq'
						) }
					</p>
				</ConfirmModal>
			) }
		</article>
	);
}










function KitFamilyRow( {
	family,
	open,
	onToggle,
}: {
	family: KitFamily;
	open: boolean;
	onToggle: () => void;
} ) {
	const panelId = useId();
	const stack = familyStack( family.css, family.category );
	const faces = kitFaces( family.weights, family.italic );
	const weights = faceWeights( faces );
	return (
		<li className={ `zz-fonts-kit__family${ open ? ' is-open' : '' }` }>
			<button
				type="button"
				className="zz-fonts-kit__toggle"
				aria-expanded={ open }
				aria-controls={ panelId }
				onClick={ onToggle }
			>
				<span className="zz-fonts-family__title">
					<span
						className="zz-fonts-kit__name"
						style={ { fontFamily: stack } }
					>
						{ family.name }
					</span>
					<CustomBadge />
				</span>
				<span className="zz-fonts-family__meta">
					<code>{ `font-family: "${ family.css }"` }</code>
					<span>
						{ sprintf(
							/* translators: %s: Weights (e.g. 400, 700 or 100–900). */
							_n(
								'weight %s',
								'weights %s',
								weights.length,
								'blubiq'
							),
							weightsSummary( weights )
						) }
					</span>
					{ family.italic && (
						<Pill tone="info">{ __( 'Italic', 'blubiq' ) }</Pill>
					) }
				</span>
				<Icon
					name="chevron-down"
					className="zz-chevron zz-fonts-family__chevron"
				/>
			</button>
			<Collapse open={ open } id={ panelId }>
				<div className="zz-fonts-kit__preview">
					<FontPreview family={ stack } faces={ faces } />
				</div>
			</Collapse>
		</li>
	);
}
