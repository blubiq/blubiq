







import { useEffect, useRef, useState } from 'react';
import { Button, Modal, Popover } from '@wordpress/components';
import { __, _n, sprintf, _x } from '../i18n';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { flagUrl, languageFlag } from '../ui/flags';
import { emailApi, errorText } from './api';
import { ProSlot } from '../proSlots';
import { AbLock } from './AbLock';
import { abStatusLabel } from './abStatus';
import type { IndexData, TemplateSummary } from './types';

 
const EMAIL_WIDTH = 680;

interface CardActions {
	onOpen: ( id: number ) => void;
	onTest: ( id: number ) => void;
	onRename: ( id: number, title: string ) => void;
	onDuplicate: ( id: number, title: string ) => void;
	onRemove: ( id: number, title: string ) => void;
	notify: ( text: string, status?: 'success' | 'error' ) => void;
	onChanged: () => void;
}








function Flag( { flag, code }: { flag?: string; code: string } ) {
	const src = flagUrl( flag || languageFlag( code ) );
	return src ? (
		<img className="zz-et-card__flag" src={ src } alt="" />
	) : (
		<Icon name="languages" size={ 14 } />
	);
}










function LanguageCorner( {
	t,
	translate,
	notify,
}: {
	t: TemplateSummary;
	translate: IndexData[ 'translate' ];
	notify: CardActions[ 'notify' ];
} ) {
	const [ open, setOpen ] = useState( false );
	const [ busy, setBusy ] = useState( '' );
	const anchor = useRef< HTMLButtonElement >( null );
	const own = t.language ?? {
		code: translate?.locale ?? 'it',
		name: translate?.locale?.toUpperCase() ?? 'IT',
		flag: '',
	};
	const go = async ( code: string, postId: number, editUrl: string ) => {
		if ( postId && editUrl ) {
			window.location.href = editUrl;
			return;
		}
		setBusy( code );
		try {
			const created = await emailApi.translate( t.id, code );
			window.location.href = created.editUrl;
		} catch ( error ) {
			notify( errorText( error ), 'error' );
			setBusy( '' );
		}
	};
	return (
		<>
			<Tooltip
				text={ sprintf(
					/* translators: %s: Template language. */
					__(
						'Template language: %s. Click for the others',
						'blubiq'
					),
					own.name
				) }
			>
				<button
					ref={ anchor }
					type="button"
					className="zz-et-card__lang"
					aria-haspopup="menu"
					aria-expanded={ open }
					onClick={ () => setOpen( ! open ) }
				>
					<Flag flag={ own.flag } code={ own.code } />
					<span>{ own.code.toUpperCase() }</span>
					<Icon name="chevron-down" size={ 12 } />
				</button>
			</Tooltip>
			{ open && (
				<Popover
					anchor={ anchor.current }
					placement="bottom-end"
					offset={ 6 }
					className="zz-et-langs-popover"
					onClose={ () => setOpen( false ) }
				>
					<div className="zz-et-langs" role="menu">
						<p className="zz-et-langs__head">
							{ __( 'Open the template in', 'blubiq' ) }
						</p>
						<span className="zz-et-langs__item is-on">
							<Flag flag={ own.flag } code={ own.code } />
							<span className="zz-et-langs__name">
								{ own.name }
							</span>
							<Icon name="check" size={ 14 } />
						</span>
						{   }
						{ ( t.languages ?? [] )
							.filter(
								( l ) => l.postId > 0 || l.canCreate !== false
							)
							.map( ( l ) => (
								<button
									key={ l.code }
									type="button"
									role="menuitem"
									className="zz-et-langs__item"
									disabled={ !! busy }
									onClick={ () =>
										void go( l.code, l.postId, l.editUrl )
									}
								>
									<Flag flag={ l.flag } code={ l.code } />
									<span className="zz-et-langs__name">
										{ l.name }
									</span>
									<small>
										{ busy === l.code
											? __(
													'Creating the translation…',
													'blubiq'
												)
											: languageState(
													l.postId,
													l.published
												) }
									</small>
								</button>
							) ) }
						{ ! translate?.active && (
							<p className="zz-et-langs__note">
								{ __(
									'Turn on bqTranslate and add the site’s languages to have the template in other languages too.',
									'blubiq'
								) }
							</p>
						) }
						{ translate?.url && (
							<a
								className="zz-et-langs__item is-link"
								role="menuitem"
								href={ translate.url }
							>
								<Icon name="languages" size={ 15 } />
								<span className="zz-et-langs__name">
									{ __( 'Site languages', 'blubiq' ) }
								</span>
								<Icon name="arrow-up-right" size={ 14 } />
							</a>
						) }
					</div>
				</Popover>
			) }
		</>
	);
}







export function languageState( postId: number, published: boolean ): string {
	if ( ! postId ) {
		return __( 'To translate', 'blubiq' );
	}
	return published
		? _x( 'Translated', 'masculine, translation status', 'blubiq' )
		: _x( 'Draft', 'state, in draft', 'blubiq' );
}








function Preview( { url, title }: { url?: string; title: string } ) {
	const box = useRef< HTMLDivElement >( null );
	const [ scale, setScale ] = useState( 0.4 );
	const [ loaded, setLoaded ] = useState( false );
	useEffect( () => {
		const el = box.current;
		if ( ! el ) {
			return;
		}
		const fit = () => setScale( el.clientWidth / EMAIL_WIDTH || 0.4 );
		fit();
		const observer = new ResizeObserver( fit );
		observer.observe( el );
		return () => observer.disconnect();
	}, [] );
	return (
		<div
			ref={ box }
			className={ `zz-et-card__frame${ loaded ? ' is-loaded' : '' }` }
			style={ { '--zz-scale': scale } as React.CSSProperties }
			inert
		>
			{ url && (
				<iframe
					src={ url }
					loading="lazy"
					title={ sprintf(
						/* translators: %s: Template name. */
						__( 'Preview of “%s”', 'blubiq' ),
						title
					) }
					onLoad={ () => setLoaded( true ) }
				/>
			) }
		</div>
	);
}





export function TemplateCards( {
	templates,
	translate,
	userEmail,
	onOpen,
	onTest,
	onRename,
	onDuplicate,
	onRemove,
	notify,
	onChanged,
}: CardActions & {
	templates: TemplateSummary[];
	translate: IndexData[ 'translate' ];
	userEmail: string;
} ) {
	const [ abFor, setAbFor ] = useState< number | null >( null );
	
	const locks = window.blubiqEmailTemplates?.locks;
	const abTemplate = templates.find( ( t ) => t.id === abFor ) ?? null;

	const action = (
		key: string,
		icon: string,
		label: string,
		onClick: () => void,
		tip?: string,
		disabled = false
	) => (
		<Tooltip key={ key } text={ tip ?? label }>
			<Button
				className="zz-et-card__btn"
				size="compact"
				icon={ <Icon name={ icon } size={ 16 } /> }
				aria-label={ tip ?? label }
				disabled={ disabled }
				onClick={ onClick }
			>
				{ label }
			</Button>
		</Tooltip>
	);

	return (
		<>
			<div className="zz-et-cards">
				{ templates.map( ( t ) => {
					const count = t.placeholders.length;
					return (
						<article key={ t.id } className="zz-et-card">
							<div className="zz-et-card__preview">
								<Preview
									url={ t.previewUrl }
									title={ t.title }
								/>
								<button
									type="button"
									className="zz-et-card__cover"
									aria-label={ sprintf(
										/* translators: %s: Template name. */
										__( 'Edit “%s”', 'blubiq' ),
										t.title
									) }
									onClick={ () => onOpen( t.id ) }
								/>
								<div className="zz-et-card__corner">
									<LanguageCorner
										t={ t }
										translate={ translate }
										notify={ notify }
									/>
								</div>
							</div>
							<div className="zz-et-card__body">
								<h3 className="zz-et-card__title">
									<button
										type="button"
										onClick={ () => onOpen( t.id ) }
									>
										{ t.title }
									</button>
								</h3>
								<p className="zz-et-card__meta">
									{ t.content
										? __(
												'Frame: it wraps emails without a template of their own',
												'blubiq'
											)
										: __(
												'Template with its own texts',
												'blubiq'
											) }
									{ count > 0 &&
										' · ' +
											sprintf(
												/* translators: %d: How many attributes the template uses. */
												_n(
													'%d attribute',
													'%d attributes',
													count,
													'blubiq'
												),
												count
											) }
								</p>
								<div className="zz-et-card__chips">
									{ t.draft && (
										<span className="zz-et-chip is-warning">
											{ __(
												'Changes to publish',
												'blubiq'
											) }
										</span>
									) }
									{ t.ab && (
										<button
											type="button"
											className={ `zz-et-chip is-ab is-${ t.ab.status }` }
											onClick={ () => setAbFor( t.id ) }
										>
											{ sprintf(
												/* translators: %s: Test status, e.g. Running. */
												__( 'A/B test: %s', 'blubiq' ),
												abStatusLabel( t.ab.status )
											) }
										</button>
									) }
								</div>
								<div className="zz-et-card__actions">
									{ action(
										'edit',
										'pencil',
										__( 'Edit', 'blubiq' ),
										() => onOpen( t.id ),
										__( 'Open in the builder', 'blubiq' )
									) }
									{ action(
										'test',
										'send',
										__( 'Test', 'blubiq' ),
										() => onTest( t.id ),
										sprintf(
											/* translators: %s: Email address. */
											__( 'Send a test to %s', 'blubiq' ),
											userEmail
										)
									) }
									{ action(
										'rename',
										'type',
										__( 'Rename', 'blubiq' ),
										() => onRename( t.id, t.title )
									) }
									{ action(
										'duplicate',
										'copy-plus',
										__( 'Duplicate', 'blubiq' ),
										() => onDuplicate( t.id, t.title )
									) }
									{ t.ab
										? action(
												'ab',
												'arrow-right-left',
												__( 'A/B test', 'blubiq' ),
												() => setAbFor( t.id ),
												__(
													'A/B test numbers, share and actions',
													'blubiq'
												)
											)
										: action(
												'ab',
												'arrow-right-left',
												__(
													'Create A/B variant',
													'blubiq'
												),
												() => setAbFor( t.id ),
												__(
													'Create variant B to test two versions of the template: each email receives A or B at random',
													'blubiq'
												)
											) }
									<Tooltip text={ __( 'Delete', 'blubiq' ) }>
										<Button
											className="zz-et-card__delete"
											size="compact"
											variant="primary"
											isDestructive
											icon={
												<Icon
													name="trash"
													size={ 16 }
												/>
											}
											aria-label={ sprintf(
												/* translators: %s: Template name. */
												__( 'Delete “%s”', 'blubiq' ),
												t.title
											) }
											onClick={ () =>
												onRemove( t.id, t.title )
											}
										/>
									</Tooltip>
								</div>
							</div>
						</article>
					);
				} ) }
			</div>
			{ abTemplate && (
				<Modal
					title={ sprintf(
						/* translators: %s: Template name. */
						__( 'A/B test of “%s”', 'blubiq' ),
						abTemplate.title
					) }
					size="large"
					className="zz-et-ab-modal"
					onRequestClose={ () => setAbFor( null ) }
				>
					{   }
					<ProSlot
						name="emailTemplates.ab"
						t={ abTemplate }
						locks={ locks }
						notify={ notify }
						onChanged={ onChanged }
						fallback={
							<AbLock
								t={ abTemplate }
								locks={ locks }
								notify={ notify }
								onChanged={ onChanged }
							/>
						}
					/>
				</Modal>
			) }
		</>
	);
}
