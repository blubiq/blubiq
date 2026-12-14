






import { useState } from 'react';
import { Dropdown } from '../ui/Popover';
import { Modal } from '../ui/Modal';
import { __, sprintf, _x } from '../i18n';
import type { EditorConfig, SwitchPage } from '../config';
import { Tooltip } from '../ui/Tooltip';
import { Icon } from '../ui/Icon';
import { SearchField } from '../ui/controls';
import { isTruncated, truncate } from '../ui/truncate';
import { leaveEditorTo } from './leaveEditor';

type Switcher = NonNullable< EditorConfig[ 'switcher' ] >;

type Kind = 'page' | 'post' | 'template';

 
const templateTexts = () => ( {
	current: __( 'Open template', 'blubiq' ),
	all: __( 'All templates', 'blubiq' ),
	search: __( 'Search for a template', 'blubiq' ),
	searchHint: __( 'Search for a template…', 'blubiq' ),
	none: __( 'No templates found.', 'blubiq' ),
	count: ( n: number ) =>
		sprintf(
			/* translators: %d: Number of templates. */
			__( '%d global templates.', 'blubiq' ),
			n
		),
	action: __( 'Switch to another template', 'blubiq' ),
	actionLong: ( title: string ) =>
		sprintf(
			/* translators: %s: Full template title. */
			__( '%s · Switch to another template', 'blubiq' ),
			title
		),
	saved: __(
		'Your work here is saved before you switch template. A header or footer opened from a page stays inside that page.',
		'blubiq'
	),
	showAll: ( n: number ) =>
		sprintf(
			/* translators: %d: Number of templates. */
			__( 'Show all templates (%d)', 'blubiq' ),
			n
		),
	private: __( 'Private', 'blubiq' ),
	future: __( 'Scheduled', 'blubiq' ),
} );

 
const pageTexts = ( kind: Kind ) =>
	kind === 'post'
		? {
				current: __( 'Open post', 'blubiq' ),
				all: __( 'All posts', 'blubiq' ),
				search: __( 'Search for a post', 'blubiq' ),
				searchHint: __( 'Search for a post…', 'blubiq' ),
				none: __( 'No posts found.', 'blubiq' ),
				count: ( n: number ) =>
					sprintf(
						/* translators: %d: Number of posts. */
						__(
							'%d posts that can be edited with the builder.',
							'blubiq'
						),
						n
					),
				action: __( 'Switch to another post', 'blubiq' ),
				actionLong: ( title: string ) =>
					sprintf(
						/* translators: %s: Full post title. */
						__( '%s · Switch to another post', 'blubiq' ),
						title
					),
				saved: __(
					'What you’ve done here is saved before you switch posts.',
					'blubiq'
				),
				showAll: ( n: number ) =>
					sprintf(
						/* translators: %d: Number of posts. */
						__( 'Show all posts (%d)', 'blubiq' ),
						n
					),
				private: __( 'Private', 'blubiq' ),
				future: __( 'Scheduled', 'blubiq' ),
			}
		: {
				current: __( 'Current page', 'blubiq' ),
				all: __( 'All pages', 'blubiq' ),
				search: __( 'Search for a page', 'blubiq' ),
				searchHint: __( 'Search a page…', 'blubiq' ),
				none: __( 'No pages found.', 'blubiq' ),
				count: ( n: number ) =>
					sprintf(
						/* translators: %d: Number of pages. */
						__(
							'%d pages that can be edited with the builder.',
							'blubiq'
						),
						n
					),
				action: __( 'Switch to another page', 'blubiq' ),
				actionLong: ( title: string ) =>
					sprintf(
						/* translators: %s: Full page title. */
						__( '%s · Switch to another page', 'blubiq' ),
						title
					),
				saved: __(
					'What you’ve done here is saved before you switch pages.',
					'blubiq'
				),
				showAll: ( n: number ) =>
					sprintf(
						/* translators: %d: Number of pages. */
						__( 'Show all pages (%d)', 'blubiq' ),
						n
					),
				private: _x( 'Private', 'feminine, page status', 'blubiq' ),
				future: _x( 'Scheduled', 'feminine, live or page', 'blubiq' ),
			};

 
const texts = ( kind: Kind ) =>
	kind === 'template' ? templateTexts() : pageTexts( kind );

const statusLabel = ( status: string, kind: Kind ): string =>
	( {
		draft: __( 'Draft', 'blubiq' ),
		pending: __( 'Pending review', 'blubiq' ),
		private: texts( kind ).private,
		future: texts( kind ).future,
	} )[ status ] ?? '';

 
async function openPage( page: SwitchPage ): Promise< void > {
	if ( page.current ) {
		return;
	}
	await leaveEditorTo( page.url );
}

 
const BAR_CHARS = 20;
const ROW_CHARS = 30;

const titleOf = ( title: string ): string =>
	title || __( '(untitled)', 'blubiq' );

function PageRow( { page, kind }: { page: SwitchPage; kind: Kind } ) {
	const status = statusLabel( page.status, kind );
	const title = titleOf( page.title );
	const long = isTruncated( title, ROW_CHARS );
	const button = (
		<button
			type="button"
			className="zz-page-switch__item"
			aria-current={ page.current ? 'page' : undefined }
			aria-label={ long ? title : undefined }
			onClick={ () => void openPage( page ) }
		>
			<span className="zz-page-switch__icon">
				<Icon
					name={
						kind === 'template' ? 'layout-template' : 'file-text'
					}
					size={ 16 }
				/>
			</span>
			<span className="zz-page-switch__title">
				{ truncate( title, ROW_CHARS ) }
			</span>
			{ page.typeLabel && (
				<span className="zz-page-switch__status is-type">
					{ page.typeLabel }
				</span>
			) }
			{ status && (
				<span
					className={ `zz-page-switch__status is-${ page.status }` }
				>
					{ status }
				</span>
			) }
			{ page.current && (
				<span className="zz-page-switch__current">
					<Icon name="check" size={ 16 } />
					<span className="screen-reader-text">
						{ texts( kind ).current }
					</span>
				</span>
			) }
		</button>
	);
	
	return (
		<li>
			{ long ? (
				<Tooltip text={ title } side="right" wrap contents>
					{ button }
				</Tooltip>
			) : (
				button
			) }
		</li>
	);
}

 
function CurrentPage( { title, kind }: { title: string; kind: Kind } ) {
	return (
		<div className="zz-page-switch__here">
			<span className="zz-page-switch__icon">
				<Icon
					name={
						kind === 'template' ? 'layout-template' : 'file-text'
					}
					size={ 16 }
				/>
			</span>
			<span className="zz-page-switch__here-text">
				<span className="zz-page-switch__here-label">
					{ __( 'You are editing', 'blubiq' ) }
				</span>
				<span className="zz-page-switch__here-title">
					{ titleOf( title ) }
				</span>
			</span>
		</div>
	);
}

 
function BarTitle( { title }: { title: string } ) {
	return (
		<span className="zz-topbar__name">
			{ truncate( titleOf( title ), BAR_CHARS ) }
		</span>
	);
}

function AllPagesModal( {
	pages,
	kind,
	onClose,
}: {
	pages: SwitchPage[];
	kind: Kind;
	onClose: () => void;
} ) {
	const t = texts( kind );
	const [ query, setQuery ] = useState( '' );
	const text = query.trim().toLowerCase();
	const shown = text
		? pages.filter( ( page ) => page.title.toLowerCase().includes( text ) )
		: pages;
	return (
		<Modal
			title={ t.all }
			onRequestClose={ onClose }
			className="zz-modal zz-page-switch__modal"
			size="medium"
		>
			<SearchField
				value={ query }
				onChange={ setQuery }
				label={ t.search }
				placeholder={ t.searchHint }
			/>
			{ shown.length === 0 ? (
				<p className="zz-page-switch__empty">{ t.none }</p>
			) : (
				<ul className="zz-page-switch__list is-all">
					{ shown.map( ( page ) => (
						<PageRow key={ page.id } page={ page } kind={ kind } />
					) ) }
				</ul>
			) }
			<p className="zz-page-switch__note">{ t.count( pages.length ) }</p>
		</Modal>
	);
}

export function PageSwitcher( {
	title,
	switcher,
}: {
	title: string;
	switcher: Switcher | null | undefined;
} ) {
	const [ allOpen, setAllOpen ] = useState( false );
	const long = isTruncated( titleOf( title ), BAR_CHARS );
	
	if ( ! switcher || switcher.all.length < 2 ) {
		return long ? (
			<Tooltip text={ title } wrap contents>
				<BarTitle title={ title } />
			</Tooltip>
		) : (
			<BarTitle title={ title } />
		);
	}
	const kind: Kind =
		switcher.kind === 'post' || switcher.kind === 'template'
			? switcher.kind
			: 'page';
	const t = texts( kind );
	const action = t.action;
	return (
		<>
			<Dropdown
				popoverProps={ { placement: 'bottom-start', offset: 6 } }
				contentClassName="zz-page-switch__popover"
				renderToggle={ ( { isOpen, onToggle } ) => (
					<Tooltip
						text={ long ? t.actionLong( title ) : action }
						wrap={ long }
						contents
					>
						<button
							type="button"
							className="zz-page-switch__toggle"
							aria-expanded={ isOpen }
							aria-haspopup="true"
							aria-label={
								long ? `${ title }: ${ action }` : undefined
							}
							onClick={ onToggle }
						>
							<BarTitle title={ title } />
							<Icon name="chevron-down" size={ 14 } />
						</button>
					</Tooltip>
				) }
				renderContent={ ( { onClose } ) => (
					<div className="zz-page-switch">
						<div className="zz-page-switch__head">
							<h4>{ t.action }</h4>
							<p>{ t.saved }</p>
						</div>
						<CurrentPage title={ title } kind={ kind } />
						<ul className="zz-page-switch__list">
							{ switcher.menu.map( ( page ) => (
								<PageRow
									key={ page.id }
									page={ page }
									kind={ kind }
								/>
							) ) }
						</ul>
						{ switcher.total > 5 && (
							<button
								type="button"
								className="zz-page-switch__all"
								onClick={ () => {
									onClose();
									setAllOpen( true );
								} }
							>
								<span>{ t.showAll( switcher.total ) }</span>
								<Icon name="arrow-right" size={ 16 } />
							</button>
						) }
					</div>
				) }
			/>
			{ allOpen && (
				<AllPagesModal
					pages={ switcher.all }
					kind={ kind }
					onClose={ () => setAllOpen( false ) }
				/>
			) }
		</>
	);
}
