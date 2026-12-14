










import { Icon } from './Icon';
import './table.css';











export function Table( {
	className,
	wrapClass,
	label,
	compact,
	children,
}: {
	className?: string;
	wrapClass?: string;
	label?: string;
	compact?: boolean;
	children: React.ReactNode;
} ) {
	return (
		<div
			className={ `zz-table-wrap${ wrapClass ? ` ${ wrapClass }` : '' }` }
		>
			<table
				className={ `zz-table${ compact ? ' is-compact' : '' }${
					className ? ` ${ className }` : ''
				}` }
				aria-label={ label }
			>
				{ children }
			</table>
		</div>
	);
}

 
export interface TableSort< C extends string = string > {
	column: C;
	desc: boolean;
}













export function SortHeader< C extends string >( {
	label,
	column,
	sort,
	onSort,
	numeric,
	descFirst,
	className,
}: {
	label: string;
	column: C;
	sort: TableSort< C >;
	onSort: ( sort: TableSort< C > ) => void;
	numeric?: boolean;
	descFirst?: boolean;
	className?: string;
} ) {
	const active = sort.column === column;
	let ariaSort: 'ascending' | 'descending' | 'none' = 'none';
	if ( active ) {
		ariaSort = sort.desc ? 'descending' : 'ascending';
	}
	return (
		<th
			aria-sort={ ariaSort }
			className={ `${ numeric ? 'is-number' : '' }${
				className ? ` ${ className }` : ''
			}` }
		>
			<button
				type="button"
				className={ `zz-table__sort${ active ? ' is-active' : '' }` }
				onClick={ () =>
					onSort( {
						column,
						
						desc: active
							? ! sort.desc
							: !! ( numeric || descFirst ),
					} )
				}
			>
				{ label }
				<Icon
					name={
						active && ! sort.desc ? 'chevron-up' : 'chevron-down'
					}
					size={ 13 }
				/>
			</button>
		</th>
	);
}
