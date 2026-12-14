










import { ApiError, mountEditor } from '../package';
import type {
	Api,
	ApplyResult,
	DocNode,
	Operation,
	TokensState,
	ZzDocument,
} from '../../api/types';
import type { EditorConfig } from '../../config';
import type { EditorHost } from '../types';
import example from '../../../../schema/examples/document.home.json';
import tokens from '../../../../schema/examples/tokens.default.json';

 
function find(
	node: DocNode,
	id: string,
	parent: DocNode | null = null
): { node: DocNode; parent: DocNode | null } | null {
	if ( node.id === id ) {
		return { node, parent };
	}
	for ( const child of node.children ?? [] ) {
		const found = find( child, id, node );
		if ( found ) {
			return found;
		}
	}
	return null;
}








function setPath(
	target: Record< string, unknown >,
	path: string,
	value?: unknown
): void {
	const keys = path.split( '.' );
	let at = target;
	for ( const key of keys.slice( 0, -1 ) ) {
		if ( typeof at[ key ] !== 'object' || at[ key ] === null ) {
			at[ key ] = {};
		}
		at = at[ key ] as Record< string, unknown >;
	}
	const last = keys[ keys.length - 1 ];
	if ( value === undefined ) {
		delete at[ last ];
	} else {
		at[ last ] = value;
	}
}









export function applyLocally(
	doc: ZzDocument,
	operations: Operation[]
): string[] {
	const changed: string[] = [];
	const detach = ( id: string ) => {
		const hit = find( doc.root, id );
		if ( hit?.parent?.children ) {
			hit.parent.children = hit.parent.children.filter(
				( n ) => n !== hit.node
			);
			changed.push( hit.parent.id );
		}
		return hit;
	};
	const attach = ( parentId: string, node: DocNode, index?: number ) => {
		const parent = find( doc.root, parentId )?.node;
		if ( parent ) {
			parent.children ??= [];
			parent.children.splice( index ?? parent.children.length, 0, node );
			changed.push( parent.id );
		}
	};
	for ( const op of operations ) {
		switch ( op.op ) {
			case 'insert':
				attach( op.parentId, op.node, op.index );
				break;
			case 'delete':
				detach( op.nodeId );
				break;
			case 'move': {
				const hit = detach( op.nodeId );
				if ( hit ) {
					attach( op.parentId, hit.node, op.index );
				}
				break;
			}
			case 'update': {
				const node = find( doc.root, op.nodeId )?.node;
				if ( node ) {
					const target = node as unknown as Record< string, unknown >;
					for ( const [ path, value ] of Object.entries(
						op.set ?? {}
					) ) {
						setPath( target, path, value );
					}
					for ( const path of op.unset ?? [] ) {
						setPath( target, path );
					}
					changed.push( node.id );
				}
				break;
			}
			case 'duplicate': {
				const hit = find( doc.root, op.nodeId );
				if ( hit?.parent?.children ) {
					const copy = structuredClone( hit.node );
					copy.id = `${ hit.node.id }_${ Date.now().toString( 36 ) }`;
					hit.parent.children.splice(
						hit.parent.children.indexOf( hit.node ) + 1,
						0,
						copy
					);
					changed.push( hit.parent.id );
				}
				break;
			}
			case 'replace': {
				const hit = find( doc.root, op.nodeId );
				if ( hit?.parent?.children ) {
					hit.parent.children = hit.parent.children.map( ( n ) =>
						n === hit.node ? op.node : n
					);
					changed.push( hit.parent.id );
				}
				break;
			}
		}
	}
	return changed;
}

const doc = structuredClone( example ) as unknown as ZzDocument;
let version = 1;

const known: Partial< Api > = {
	getDocument: async ( postId ) => ( {
		postId,
		documentVersion: version,
		hasUnpublishedChanges: version > 1,
		publishedVersion: 1,
		document: doc,
	} ),
	applyOperations: async (
		_postId,
		_base,
		operations
	): Promise< ApplyResult > => {
		const changed = applyLocally( doc, operations );
		version++;
		return {
			documentVersion: version,
			changed,
			created: {},
			document: doc,
		};
	},
	renderNodes: async ( _postId, ids ) => ( {
		html: Object.fromEntries(
			ids.map( ( id ) => [ id, `<div data-zz-id="${ id }"></div>` ] )
		),
		css: '',
		nodeCss: {},
		components: {},
	} ),
	renderNode: async ( node ) => ( {
		html: { [ node.id ]: `<div data-zz-id="${ node.id }"></div>` },
		css: '',
		nodeCss: {},
		components: {},
	} ),
	publish: async () => ( { publishedVersion: version, url: location.href } ),
	discardDraft: async ( postId ) => ( {
		postId,
		documentVersion: version,
		hasUnpublishedChanges: false,
		publishedVersion: version,
		document: doc,
	} ),
	getTokens: async () => ( {
		tokens: tokens as unknown as TokensState[ 'tokens' ],
		css: '',
	} ),
	
	listIntegrations: async () => [
		{
			id: 'newsletter',
			name: 'Newsletter',
			connected: true,
			verified: true,
			doubleOptIn: 'flag',
			mode: 'contact',
		},
	],
	integrationLists: async () => [
		{ id: 'clienti', name: 'Clienti' },
		{ id: 'eventi', name: 'Eventi' },
	],
	integrationFields: async () => [
		{ key: 'FIRSTNAME', label: 'Nome' },
		{ key: 'COMPANY', label: 'Azienda' },
	],
};







const api = new Proxy( known, {
	get( target, key: string ) {
		if ( key in target ) {
			return target[ key as keyof Api ];
		}
		if ( /^(list|search)[A-Z]/.test( key ) ) {
			return async () => [];
		}
		if ( /^get[A-Z]/.test( key ) ) {
			return async () => {
				throw new ApiError(
					'blubiq_prova',
					`${ key }: non c'è nella pagina di prova.`,
					404
				);
			};
		}
		return undefined;
	},
} ) as Api;

const host: EditorHost = {
	pickMedia: async () => null,
	searchLinks: async () => [],
	exit: () =>
		// eslint-disable-next-line no-alert -- solo nella pagina di prova
		window.alert( 'Uscita: qui il site builder torna ai suoi siti.' ),
	canvasUrl: () => new URL( './canvas.html', location.href ).href,
};

const config = {
	postId: 'prova',
	postTitle: 'Pagina di prova',
	previewUrl: new URL( './canvas.html', location.href ).href,
	draftUrl: '',
	viewUrl: '',
	cssUrl: '',
	exitUrl: '',
	restRoot: '',
	nonce: '',
	
	level: 'design',
	
	forms: { canManage: true, settingsUrl: '', submissionsUrl: '' },
	
	...( new URLSearchParams( location.search ).get( 'mode' ) === 'form'
		? { mode: 'form' }
		: {} ),
	assetsUrl: new URL( '../statici/', location.href ).href,
} as EditorConfig;

const element = document.getElementById( 'editor' );
if ( element ) {
	
	( window as unknown as { blubiqProva?: unknown } ).blubiqProva =
		mountEditor( element, { api, config, host } );
}
