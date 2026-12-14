














import { __ } from '../i18n';
import './loader.css';

 
export type SkeletonShape =
	| 'block'
	| 'lines'
	| 'tiles'
	| 'cards'
	| 'table'
	| 'form'
	| 'chart'
	| 'panel'
	| 'report'
	| 'page'
	| 'page-tabs';











export function Skeleton( {
	shape = 'block',
	count,
	height,
	label,
	className = '',
}: {
	shape?: SkeletonShape;
	count?: number;
	height?: number | string;
	label?: string;
	className?: string;
} ) {
	const n = count ?? DEFAULT_COUNT[ shape ];
	return (
		<div
			className={ `zz-skeleton zz-skeleton--${ shape } ${ className }`.trim() }
			role="status"
			aria-busy="true"
			style={
				height !== undefined
					? ( {
							'--zz-skeleton-h': toCss( height ),
						} as React.CSSProperties )
					: undefined
			}
		>
			<span className="screen-reader-text">
				{ label ?? __( 'Loading…', 'blubiq' ) }
			</span>
			{ shapeParts( shape, n ) }
		</div>
	);
}

const DEFAULT_COUNT: Record< SkeletonShape, number > = {
	block: 1,
	lines: 4,
	tiles: 4,
	cards: 3,
	table: 5,
	form: 4,
	chart: 1,
	panel: 3,
	report: 4,
	page: 6,
	'page-tabs': 6,
};







function shapeParts( shape: SkeletonShape, n: number ) {
	const times = ( render: ( i: number ) => React.ReactNode ) =>
		Array.from( { length: Math.max( 1, n ) }, ( _, i ) => render( i ) );
	switch ( shape ) {
		case 'lines':
			return times( ( i ) => (
				<i
					key={ i }
					className={ `zz-skeleton__line${
						i === n - 1 ? ' is-short' : ''
					}` }
				/>
			) );
		case 'tiles':
		case 'cards':
			return (
				<span className="zz-skeleton__grid">
					{ times( ( i ) => (
						<span key={ i } className="zz-skeleton__card">
							<i className="zz-skeleton__line is-title" />
							<i className="zz-skeleton__line is-big" />
							{ shape === 'cards' && (
								<i className="zz-skeleton__line is-short" />
							) }
						</span>
					) ) }
				</span>
			);
		case 'table':
			return times( ( i ) => (
				<span key={ i } className="zz-skeleton__row">
					<i className="zz-skeleton__dot" />
					<i className="zz-skeleton__line" />
					<i className="zz-skeleton__line is-short" />
				</span>
			) );
		case 'form':
			return times( ( i ) => (
				<span key={ i } className="zz-skeleton__field">
					<i className="zz-skeleton__line is-label" />
					<i className="zz-skeleton__input" />
				</span>
			) );
		case 'panel':
			return (
				<>
					<i className="zz-skeleton__line is-title" />
					{ times( ( i ) => (
						<i
							key={ i }
							className={ `zz-skeleton__line${
								i === n - 1 ? ' is-short' : ''
							}` }
						/>
					) ) }
				</>
			);
		case 'report':
			
			return (
				<>
					<span className="zz-skeleton__grid">
						{ times( ( i ) => (
							<span key={ i } className="zz-skeleton__card">
								<i className="zz-skeleton__line is-title" />
								<i className="zz-skeleton__line is-big" />
							</span>
						) ) }
					</span>
					<i className="zz-skeleton__block" />
					<span className="zz-skeleton__grid">
						{ [ 0, 1, 2, 3 ].map( ( i ) => (
							<span key={ i } className="zz-skeleton__card">
								<i className="zz-skeleton__line is-title" />
								<i className="zz-skeleton__line" />
								<i className="zz-skeleton__line is-short" />
							</span>
						) ) }
					</span>
				</>
			);
		case 'page':
		case 'page-tabs':
			
			return (
				<>
					{ shape === 'page-tabs' && (
						<span className="zz-skeleton__tabs">
							<i />
							<i />
							<i />
						</span>
					) }
					<span className="zz-skeleton__layout">
						<span className="zz-skeleton__nav">
							{ times( ( i ) => (
								<span
									key={ i }
									className="zz-skeleton__navitem"
								>
									<i className="zz-skeleton__dot" />
									<i
										className={ `zz-skeleton__line${
											i % 3 === 0 ? '' : ' is-short'
										}` }
									/>
								</span>
							) ) }
						</span>
						<span className="zz-skeleton__main">
							{ [ 4, 3 ].map( ( lines ) => (
								<span
									key={ lines }
									className="zz-skeleton__card"
								>
									<i className="zz-skeleton__line is-title" />
									{ Array.from(
										{ length: lines },
										( _, i ) => (
											<i
												key={ i }
												className={ `zz-skeleton__line${
													i === lines - 1
														? ' is-short'
														: ''
												}` }
											/>
										)
									) }
								</span>
							) ) }
						</span>
					</span>
				</>
			);
		default:
			return <i className="zz-skeleton__block" />;
	}
}






function toCss( value: number | string ): string {
	return typeof value === 'number' ? `${ value }px` : value;
}












export function LoadingPill( {
	label,
	center = false,
	inline = false,
}: {
	label?: string;
	center?: boolean;
	inline?: boolean;
} ) {
	return (
		<div
			className={ `zz-loader${ center ? ' zz-loader--center' : '' }${
				inline ? ' zz-loader--inline' : ''
			}` }
			role="status"
		>
			<span className="zz-loader__pill">
				<span className="zz-loader__spin" aria-hidden="true" />
				{ label ?? __( 'Loading…', 'blubiq' ) }
			</span>
		</div>
	);
}













export function LoadingFrame( {
	loading,
	ready = true,
	skeleton,
	label,
	className = '',
	children,
}: {
	loading: boolean;
	ready?: boolean;
	skeleton?: React.ReactNode;
	label?: string;
	className?: string;
	children?: React.ReactNode;
} ) {
	if ( ! ready ) {
		return <>{ skeleton ?? <Skeleton /> }</>;
	}
	return (
		<div
			className={ `zz-loading-frame${ loading ? ' is-loading' : '' } ${ className }`.trim() }
			aria-busy={ loading }
		>
			{ loading && <LoadingPill label={ label } /> }
			{ children }
		</div>
	);
}
