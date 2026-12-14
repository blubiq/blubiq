import { useState } from 'react';
import { Collapse } from '../ui/Collapse';
import { Icon } from '../ui/Icon';










export const GROUP_TINTS = [
	'var(--zz-mint)',
	'var(--zz-violet)',
	'var(--zz-peach)',
	'var(--zz-aqua)',
	'var(--zz-yellow)',
	'var(--zz-lime)',
];









export function tintStyle( tint: string ): React.CSSProperties {
	return {
		'--zz-tint': tint,
		...( tint === 'var(--zz-violet)'
			? {
					'--zz-tint-ink': 'var(--zz-ui-secondary-ink)',
					'--zz-tint-fill': 'var(--zz-violet-deep)',
				}
			: {} ),
	} as React.CSSProperties;
}






export function Category( {
	label,
	open,
	onToggle,
	count,
	tint,
	icon,
	children,
}: {
	label: string;
	open: boolean;
	onToggle: () => void;
	count?: number;
	 
	tint?: string;
	 
	icon?: string | React.ReactNode;
	children: React.ReactNode;
} ) {
	return (
		<section
			className={ `zz-category${ tint ? ' has-tint' : '' }${
				icon ? ' has-icon' : ''
			}` }
			style={ tint ? tintStyle( tint ) : undefined }
		>
			<h3 className="zz-category__heading">
				<button
					type="button"
					className="zz-category__toggle"
					aria-expanded={ open }
					onClick={ onToggle }
				>
					{ icon && (
						<span className="zz-category__icon" aria-hidden="true">
							{ typeof icon === 'string' ? (
								<Icon name={ icon } size={ 16 } />
							) : (
								icon
							) }
						</span>
					) }
					<span className="zz-category__label">{ label }</span>
					{ count !== undefined && (
						<span className="zz-category__count">{ count }</span>
					) }
					<Icon
						name="chevron-right"
						size={ 16 }
						className="zz-category__caret zz-chevron"
					/>
				</button>
			</h3>
			{   }
			<Collapse open={ open }>
				<div className="zz-category__body zz-stagger">{ children }</div>
			</Collapse>
		</section>
	);
}





export function useCollapsed(
	panel: string,
	closedByDefault: ( key: string ) => boolean = () => false
): [ ( key: string ) => boolean, ( key: string ) => void ] {
	const storageKey = `blubiq:groups-${ panel }`;
	const [ state, setState ] = useState< Record< string, boolean > >( () => {
		try {
			const saved = JSON.parse(
				window.localStorage.getItem( storageKey ) ?? '{}'
			);
			return saved &&
				typeof saved === 'object' &&
				! Array.isArray( saved )
				? saved
				: {};
		} catch {
			return {};
		}
	} );
	const isClosed = ( key: string ) => state[ key ] ?? closedByDefault( key );
	const toggle = ( key: string ) =>
		setState( ( previous ) => {
			const next = {
				...previous,
				[ key ]: ! ( previous[ key ] ?? closedByDefault( key ) ),
			};
			try {
				window.localStorage.setItem(
					storageKey,
					JSON.stringify( next )
				);
			} catch {}
			return next;
		} );
	return [ isClosed, toggle ];
}
