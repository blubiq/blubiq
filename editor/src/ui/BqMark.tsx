



import './bq-mark.css';









export function BqTitle( {
	name,
	white = false,
}: {
	name: string;
	white?: boolean;
} ) {
	return (
		<span className="zz-bq-title">
			<span
				className={ `zz-bq-mark${ white ? ' zz-bq-mark--white' : '' }` }
				aria-hidden="true"
			/>
			<span className="screen-reader-text">bq</span>
			{ name }
		</span>
	);
}
