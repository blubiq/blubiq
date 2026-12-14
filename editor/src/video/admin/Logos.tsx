













export function Logos( {
	logos,
	names,
	size = 24,
}: {
	logos: Record< string, string >;
	names: string[];
	size?: number;
} ) {
	const shown = names.filter( ( name ) => logos[ name ] );
	if ( 0 === shown.length ) {
		return null;
	}
	return (
		<span className="bqvideo-logos">
			{ shown.map( ( name ) => {
				const dark = logos[ `${ name }-dark` ];
				return [
					<img
						key={ name }
						className={ dark ? 'is-light' : undefined }
						src={ logos[ name ] }
						alt=""
						width={ size }
						height={ size }
					/>,
					dark && (
						<img
							key={ `${ name }-dark` }
							className="is-dark"
							src={ dark }
							alt=""
							width={ size }
							height={ size }
						/>
					),
				];
			} ) }
		</span>
	);
}
