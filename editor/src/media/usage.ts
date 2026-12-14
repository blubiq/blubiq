















import { __, sprintf } from '../i18n';
import { setLoading } from '../ui/loading';
import { MultiSelect, type MultiOption } from './multiselect';
import {
	forgetUsage,
	getPosts,
	getUsage,
	request,
	type MediaUsageConfig,
	type UsageData,
	type UsageIndexState,
} from './usage-api';
import { openUsageDialog, usageLink } from './usage-dialog';
import './usage.css';

 
const UNUSED = 'none';

 
const QUERY_VAR = 'blubiq_used_in';

 
const GRID_DELAY = 400;

 
interface BackboneModel {
	get: ( key: string ) => unknown;
	set: ( data: Record< string, unknown > ) => unknown;
	unset: ( key: string ) => unknown;
}

 
interface DetailsView {
	model?: BackboneModel;
	el?: HTMLElement;
}

interface DetailsPrototype {
	render: ( this: DetailsView, ...args: unknown[] ) => unknown;
	zzUsage?: boolean;
}

 
interface BrowserCollection {
	props?: BackboneModel;
	 
	_requery?: ( refresh: boolean ) => void;
}

 
interface BrowserView {
	toolbar?: { set: ( id: string, view: unknown ) => unknown };
	collection?: BrowserCollection;
	controller?: { isModeActive?: ( mode: string ) => boolean };
}

interface BrowserPrototype {
	createToolbar: ( this: BrowserView, ...args: unknown[] ) => unknown;
	zzUsage?: boolean;
}

interface MediaGlobals {
	media?: {
		View?: new ( options: Record< string, unknown > ) => {
			el: HTMLElement;
		};
		view?: {
			Attachment?: { Details?: { prototype: DetailsPrototype } };
			AttachmentsBrowser?: { prototype: BrowserPrototype };
		};
	};
}

const wp = (): MediaGlobals | undefined =>
	( window as unknown as { wp?: MediaGlobals } ).wp;

 






class IndexStatus {
	private state: UsageIndexState;
	private readonly config: MediaUsageConfig;
	private readonly listeners = new Set<
		( state: UsageIndexState, finished: boolean ) => void
	>();
	private running = false;
	private finishedHere = false;

	


	constructor( config: MediaUsageConfig ) {
		this.config = config;
		this.state = config.index;
	}

	 
	get(): UsageIndexState {
		return this.state;
	}

	




	on(
		listener: ( state: UsageIndexState, finished: boolean ) => void
	): void {
		this.listeners.add( listener );
		listener( this.state, this.finishedHere );
	}

	




	private set( state: UsageIndexState ): void {
		const was = this.state.status;
		this.state = state;
		if ( was === 'running' && state.status === 'done' ) {
			this.finishedHere = true;
			forgetUsage();
		}
		this.listeners.forEach( ( listener ) =>
			listener( this.state, this.finishedHere )
		);
	}

	 
	async drive(): Promise< void > {
		if ( this.running || this.state.status !== 'running' ) {
			return;
		}
		this.running = true;
		try {
			while ( this.state.status === 'running' ) {
				const before = this.state.done;
				const path = this.config.canRebuild
					? 'media/usage/step'
					: 'media/usage/status';
				const data = await request< { index: UsageIndexState } >(
					this.config,
					path,
					this.config.canRebuild ? 'POST' : 'GET'
				);
				this.set( data.index );
				
				let wait = data.index.done > before ? 600 : 5000;
				if ( ! this.config.canRebuild ) {
					wait = 20000;
				}
				await new Promise( ( resolve ) =>
					window.setTimeout( resolve, wait )
				);
			}
		} catch {
			
		} finally {
			this.running = false;
		}
	}

	 
	async rebuild(): Promise< void > {
		const data = await request< { index: UsageIndexState } >(
			this.config,
			'media/usage/rebuild',
			'POST'
		);
		this.finishedHere = false;
		this.set( data.index );
		forgetUsage();
		void this.drive();
	}
}









function indexFooter(
	config: MediaUsageConfig,
	status: IndexStatus,
	after: () => void
): { pill: HTMLElement; footer: HTMLElement } {
	const pill = document.createElement( 'span' );
	pill.className = 'zz-usage-index';
	pill.setAttribute( 'role', 'status' );
	const footer = document.createElement( 'div' );
	footer.className = 'zz-usage-index__footer';
	let button: HTMLButtonElement | null = null;
	if ( config.canRebuild ) {
		button = document.createElement( 'button' );
		button.type = 'button';
		button.className = 'zz-usage-index__rebuild';
		button.textContent = __( 'Recount', 'blubiq' );
		button.title = __(
			'Search the whole site again for where files are used',
			'blubiq'
		);
		const rebuild = button;
		rebuild.addEventListener( 'click', () => {
			setLoading( rebuild, true );
			status
				.rebuild()
				.catch( () => undefined )
				.finally( () => setLoading( rebuild, false ) );
		} );
		footer.append( rebuild );
	}
	let notified = false;
	status.on( ( state, finished ) => {
		const running = state.status !== 'done';
		pill.hidden = ! running && ! finished;
		pill.classList.toggle( 'is-done', ! running );
		pill.textContent = running
			? sprintf(
					/* translators: %d: Calculation percentage. */
					__( 'Searching for where files are used… %d%%', 'blubiq' ),
					state.percent
				)
			: __( 'Search finished', 'blubiq' );
		if ( button ) {
			button.disabled = running;
		}
		if ( running ) {
			notified = false;
		} else if ( finished && ! notified ) {
			notified = true;
			after();
		}
	} );
	return { pill, footer };
}

 







async function loadOptions(
	config: MediaUsageConfig,
	search: string
): Promise< MultiOption[] > {
	const posts = await getPosts( config, search );
	return posts.map( ( post ) => ( {
		value: String( post.id ),
		label: post.title,
		meta: [
			post.typeLabel,
			post.statusLabel,
			sprintf(
				/* translators: %d: Number of files used on the page. */
				__( '%d file', 'blubiq' ),
				post.media
			),
		]
			.filter( Boolean )
			.join( ' · ' ),
	} ) );
}

 
const unusedOption = (): MultiOption => ( {
	value: UNUSED,
	label: __( 'Not used anywhere', 'blubiq' ),
} );









function mountGridFilter(
	host: HTMLElement,
	collection: BrowserCollection,
	config: MediaUsageConfig,
	status: IndexStatus
): void {
	const props = collection.props as BackboneModel;
	let timer = 0;
	const apply = ( values: MultiOption[] ) => {
		window.clearTimeout( timer );
		timer = window.setTimeout( () => {
			if ( values.length ) {
				props.set( {
					[ QUERY_VAR ]: values
						.map( ( item ) => item.value )
						.join( ',' ),
				} );
			} else {
				props.unset( QUERY_VAR );
			}
		}, GRID_DELAY );
	};
	const { pill, footer } = indexFooter( config, status, () => {
		
		if ( props.get( QUERY_VAR ) ) {
			collection._requery?.( true );
		}
	} );
	new MultiSelect( host, {
		label: __( 'Filter by page', 'blubiq' ),
		placeholder: __( 'Pages', 'blubiq' ),
		fixed: [ unusedOption() ],
		load: ( search ) => loadOptions( config, search ),
		onChange: apply,
		footer,
	} );
	host.append( pill );
}









function mountListFilter(
	select: HTMLSelectElement,
	config: MediaUsageConfig,
	status: IndexStatus
): void {
	const host = document.createElement( 'div' );
	host.className = 'zz-usage-filter is-list';
	select.before( host );
	select.hidden = true;
	const value = Array.from( select.options )
		.filter( ( option ) => option.selected )
		.map( ( option ) =>
			option.value === UNUSED
				? unusedOption()
				: { value: option.value, label: option.text }
		);
	const { pill, footer } = indexFooter( config, status, () => {
		
		const reload = document.createElement( 'button' );
		reload.type = 'button';
		reload.className = 'zz-usage-index__reload';
		reload.textContent = __( 'Refresh the page', 'blubiq' );
		reload.addEventListener( 'click', () => window.location.reload() );
		pill.append( ' ', reload );
	} );
	new MultiSelect( host, {
		label: __( 'Filter by page', 'blubiq' ),
		placeholder: __( 'Pages', 'blubiq' ),
		fixed: [ unusedOption() ],
		load: ( search ) => loadOptions( config, search ),
		value,
		native: select,
		footer,
	} );
	host.append( pill );
}

 







function badgeButton(
	config: MediaUsageConfig,
	data: UsageData
): HTMLButtonElement {
	const button = document.createElement( 'button' );
	button.type = 'button';
	button.className = 'zz-usage-badge';
	button.textContent = `+${ data.items.length - 1 }`;
	button.setAttribute( 'aria-label', data.badge );
	button.title = data.badge;
	button.addEventListener( 'click', ( event ) => {
		event.preventDefault();
		event.stopPropagation();
		openUsageDialog( config, data.id, button );
	} );
	return button;
}








function fillSummary(
	body: HTMLElement,
	data: UsageData,
	config: MediaUsageConfig
): void {
	body.textContent = '';
	const first = data.items[ 0 ];
	if ( ! first ) {
		body.classList.add( 'is-muted' );
		body.textContent =
			data.index.status === 'done'
				? __( 'Not used', 'blubiq' )
				: __( 'Still to be calculated', 'blubiq' );
		return;
	}
	const link = first.editUrl || first.viewUrl;
	body.append(
		link
			? usageLink( config, link, first.title, 'zz-usage-first' )
			: Object.assign( document.createElement( 'span' ), {
					className: 'zz-usage-first',
					textContent: first.title,
				} )
	);
	const type = document.createElement( 'span' );
	type.className = 'zz-usage-type';
	type.textContent = first.typeLabel;
	type.title = first.where;
	body.append( ' ', type );
	if ( data.items.length > 1 ) {
		body.append( ' ', badgeButton( config, data ) );
	}
}







function addDetails( view: DetailsView, config: MediaUsageConfig ): void {
	const { model, el } = view;
	if ( ! model || ! el || model.get( 'uploading' ) ) {
		return;
	}
	const id = Number( model.get( 'id' ) );
	const details = el.querySelector< HTMLElement >( '.details' );
	if ( ! id || ! details ) {
		return;
	}
	details.querySelector( '.zz-usage-detail' )?.remove();
	const box = document.createElement( 'div' );
	box.className = 'zz-usage-detail';
	const label = document.createElement( 'strong' );
	label.textContent = __( 'Used in:', 'blubiq' );
	const body = document.createElement( 'span' );
	body.className = 'zz-usage-detail__body is-muted';
	body.textContent = __( 'Searching…', 'blubiq' );
	box.append( label, ' ', body );
	const after = [
		'.uploaded-to',
		'.dimensions',
		'.file-size',
		'.filename',
		'.uploaded',
	]
		.map( ( selector ) => details.querySelector( selector ) )
		.find( Boolean );
	if ( after ) {
		after.after( box );
	} else {
		details.append( box );
	}
	getUsage( config, id )
		.then( ( data ) => {
			if ( box.isConnected ) {
				body.classList.remove( 'is-muted' );
				fillSummary( body, data, config );
			}
		} )
		.catch( () => {
			body.textContent = __(
				'I couldn’t read where it is used.',
				'blubiq'
			);
		} );
}







function patchDetails( config: MediaUsageConfig ): void {
	const details = wp()?.media?.view?.Attachment?.Details;
	if ( ! details || details.prototype.zzUsage ) {
		return;
	}
	const proto = details.prototype;
	const render = proto.render;
	proto.render = function ( this: DetailsView, ...args: unknown[] ) {
		const out = render.apply( this, args );
		addDetails( this, config );
		return out;
	};
	proto.zzUsage = true;
}







function patchBrowser( config: MediaUsageConfig, status: IndexStatus ): void {
	const media = wp()?.media;
	const browser = media?.view?.AttachmentsBrowser;
	const View = media?.View;
	if ( ! browser || ! View || browser.prototype.zzUsage ) {
		return;
	}
	const proto = browser.prototype;
	const createToolbar = proto.createToolbar;
	proto.createToolbar = function ( this: BrowserView, ...args: unknown[] ) {
		const out = createToolbar.apply( this, args );
		const collection = this.collection;
		if (
			config.library &&
			this.toolbar &&
			collection?.props &&
			this.controller?.isModeActive?.( 'grid' )
		) {
			
			const view = new View( {
				className: 'zz-usage-filter',
				priority: -74,
			} );
			mountGridFilter( view.el, collection, config, status );
			this.toolbar.set( 'zzUsageFilter', view );
		}
		return out;
	};
	proto.zzUsage = true;
}







function initList( config: MediaUsageConfig, status: IndexStatus ): void {
	document
		.getElementById( 'the-list' )
		?.addEventListener( 'click', ( event ) => {
			const button = ( event.target as Element ).closest< HTMLElement >(
				'.zz-usage-badge[data-zz-usage]'
			);
			if ( button ) {
				event.preventDefault();
				openUsageDialog(
					config,
					Number( button.dataset.zzUsage ),
					button
				);
			}
		} );
	const select = document.querySelector< HTMLSelectElement >(
		'select[data-zz-media-pages]'
	);
	if ( select && ! select.hidden ) {
		mountListFilter( select, config, status );
	}
}

const settings = window.blubiqMediaUsage;
if ( settings ) {
	const status = new IndexStatus( settings );
	patchDetails( settings );
	patchBrowser( settings, status );
	const ready = () => {
		
		patchDetails( settings );
		patchBrowser( settings, status );
		initList( settings, status );
		if ( settings.library ) {
			void status.drive();
		}
	};
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', ready );
	} else {
		ready();
	}
}
