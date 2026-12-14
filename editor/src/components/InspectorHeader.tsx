





import { useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { NavigableMenu } from '../ui/Menu';
import { Popover } from '../ui/Popover';
import { __ } from '../i18n';
import type { DocNode, ZzDocument } from '../api/types';
import { typeLabel } from '../canvas/nodes';
import { locate } from '../document/tree';
import { nodeKind } from '../library/nodeKinds';
import { useEditorStore } from '../store';
import { CopyTip, useCopied } from '../ui/CopyButton';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { NodeActionsList, useNodeActions } from './NodeActions';
import { tintStyle } from './Category';
import { hostTitle } from '../host/hostWidgets';







export function plainText( html: string ): string {
	const text = html.replace( /<br\s*\/?>/gi, ' ' ).replace( /<[^>]*>/g, '' );
	if ( ! text.includes( '&' ) ) {
		return text;
	}
	const area = window.document.createElement( 'textarea' );
	area.innerHTML = text;
	return area.value;
}







export function excerpt( node: DocNode ): string {
	const props = node.props ?? {};
	let raw = '';
	if ( typeof props.text === 'string' ) {
		raw = props.text;
	} else if ( typeof props.html === 'string' && node.type !== 'html' ) {
		raw = props.html.replace( /<\/(p|h[1-6]|li|blockquote)>/gi, ' ' );
	}
	const text = plainText( raw ).replace( /\s+/g, ' ' ).trim();
	return text.length > 48 ? `${ text.slice( 0, 47 ) }…` : text;
}

 
function ancestors( document: ZzDocument | null, id: string ): DocNode[] {
	const chain: DocNode[] = [];
	let current = locate( document, id );
	while ( current?.parent ) {
		chain.unshift( current.parent );
		current = locate( document, current.parent.id );
	}
	return chain;
}

export function InspectorBar( {
	node,
	title,
	backLabel,
	onBack,
}: {
	node: DocNode;
	title: string;
	backLabel: string;
	onBack: () => void;
} ) {
	const document = useEditorStore( ( s ) => s.document );
	const select = useEditorStore( ( s ) => s.select );
	const components = useEditorStore( ( s ) => s.library.components );
	const nameOf = ( n: DocNode, isRoot: boolean ) => {
		if ( isRoot ) {
			return __( 'Page', 'blubiq' );
		}
		if ( n.label ) {
			return n.label;
		}
		if ( n.type === 'component' ) {
			return (
				hostTitle( n ) ??
				components.find(
					( c ) => `${ c.name }@${ c.version }` === n.component
				)?.title ??
				typeLabel( n.type )
			);
		}
		return typeLabel( n.type );
	};
	const chain = ancestors( document, node.id );
	const kindOf = ( n: DocNode, isRoot: boolean ) =>
		nodeKind( n, components, isRoot ).icon;
	
	const trail = [ ...chain, node ].map( ( n, index ) => ( {
		node: n,
		icon: kindOf( n, index === 0 ),
		name: n === node ? node.label || title : nameOf( n, n === chain[ 0 ] ),
	} ) );
	
	const collapsed = trail.length > 2;
	const shown = collapsed ? [ trail[ 0 ], trail[ trail.length - 1 ] ] : trail;
	const hidden = collapsed ? trail.slice( 1, -1 ) : [];
	const last = shown.length - 1;
	return (
		<div className="zz-inspector__bar">
			{   }
			<Tooltip text={ backLabel }>
				<Button
					className="zz-inspector__back"
					icon={ <Icon name="arrow-left" /> }
					aria-label={ backLabel }
					onClick={ onBack }
				/>
			</Tooltip>
			<nav
				className="zz-crumbs"
				aria-label={ __( 'Element path', 'blubiq' ) }
			>
				<ol>
					{ shown.map( ( crumb, index ) => (
						<li
							key={ crumb.node.id }
							aria-current={
								index === last ? 'location' : undefined
							}
							className={
								index === last
									? 'zz-crumbs__current'
									: undefined
							}
						>
							{ index === last ? (
								<>
									<Icon name={ crumb.icon } size={ 15 } />
									<span className="zz-crumbs__name">
										{ crumb.name }
									</span>
								</>
							) : (
								<button
									type="button"
									className="zz-crumbs__link"
									onClick={ () => select( crumb.node.id ) }
								>
									<Icon name={ crumb.icon } size={ 15 } />
									<span className="zz-crumbs__name">
										{ crumb.name }
									</span>
								</button>
							) }
							{ index === 0 && collapsed && (
								<>
									<Icon name="chevron-right" size={ 14 } />
									<CrumbMenu
										items={ hidden }
										onPick={ ( id ) => select( id ) }
									/>
								</>
							) }
							{ index < last && (
								<Icon name="chevron-right" size={ 14 } />
							) }
						</li>
					) ) }
				</ol>
			</nav>
		</div>
	);
}









function CrumbMenu( {
	items,
	onPick,
}: {
	items: { node: DocNode; icon: string; name: string }[];
	onPick: ( id: string ) => void;
} ) {
	const [ open, setOpen ] = useState( false );
	const anchor = useRef< HTMLButtonElement >( null );
	const label = __( 'Elements in the path', 'blubiq' );
	return (
		<>
			<button
				ref={ anchor }
				type="button"
				className={ `zz-crumbs__gap${ open ? ' is-open' : '' }` }
				aria-label={ label }
				aria-haspopup="menu"
				aria-expanded={ open }
				onClick={ () => setOpen( ! open ) }
			>
				<Icon name="ellipsis" size={ 16 } />
			</button>
			{ open && (
				<Popover
					className="zz-crumbs__popover"
					anchor={ anchor.current }
					placement="bottom-start"
					offset={ 6 }
					focusOnMount="firstElement"
					onClose={ () => setOpen( false ) }
				>
					<NavigableMenu
						className="zz-crumbs__list"
						role="menu"
						aria-label={ label }
						orientation="vertical"
					>
						{ items.map( ( item ) => (
							<button
								key={ item.node.id }
								type="button"
								role="menuitem"
								className="zz-crumbs__option"
								onClick={ () => {
									setOpen( false );
									onPick( item.node.id );
								} }
							>
								<Icon name={ item.icon } size={ 16 } />
								<span>{ item.name }</span>
							</button>
						) ) }
					</NavigableMenu>
				</Popover>
			) }
		</>
	);
}

export function InspectorCard( {
	node,
	title,
	isRoot,
}: {
	node: DocNode;
	title: string;
	isRoot: boolean;
} ) {
	const components = useEditorStore( ( s ) => s.library.components );
	const postTitle = useEditorStore( ( s ) => s.postTitle );
	const { tint, icon } = nodeKind( node, components, isRoot );
	const name = isRoot ? postTitle : node.label || excerpt( node );
	const { copied, failed, copy } = useCopied();
	return (
		<div className="zz-inspector__card" style={ tintStyle( tint ) }>
			<div className="zz-inspector__card-head">
				<span className="zz-inspector__card-icon">
					<Icon name={ icon } size={ 20 } />
				</span>
				<h2 className="zz-inspector__heading">
					<span
						className={ `zz-inspector__title${
							name ? '' : ' is-main'
						}` }
					>
						{ title }
					</span>
					{ name && (
						<span className="zz-inspector__name">{ name }</span>
					) }
				</h2>
			</div>
			<div className="zz-inspector__card-foot">
				<CopyTip
					label={ __( 'Copy the element ID', 'blubiq' ) }
					copied={ copied }
					failed={ failed }
				>
					<button
						type="button"
						className="zz-inspector__id"
						onClick={ () => void copy( node.id ) }
					>
						{ node.id }
					</button>
				</CopyTip>
				<CardMenu id={ node.id } />
			</div>
		</div>
	);
}









function CardMenu( { id }: { id: string } ) {
	const [ open, setOpen ] = useState( false );
	const anchor = useRef< HTMLButtonElement >( null );
	const groups = useNodeActions( id, 'card' );
	if ( ! groups.length ) {
		return null;
	}
	const label = __( 'Element actions', 'blubiq' );
	return (
		<>
			<Tooltip text={ label } side="top">
				<button
					ref={ anchor }
					type="button"
					className={ `zz-inspector__more${
						open ? ' is-open' : ''
					}` }
					aria-label={ label }
					aria-haspopup="menu"
					aria-expanded={ open }
					onClick={ () => setOpen( ! open ) }
				>
					<Icon name="more-vertical" size={ 18 } />
				</button>
			</Tooltip>
			{ open && (
				<Popover
					className="zz-node-menu"
					anchor={ anchor.current }
					placement="bottom-end"
					offset={ 6 }
					focusOnMount="firstElement"
					onClose={ () => setOpen( false ) }
				>
					<NodeActionsList
						groups={ groups }
						label={ label }
						onDone={ () => setOpen( false ) }
					/>
				</Popover>
			) }
		</>
	);
}
