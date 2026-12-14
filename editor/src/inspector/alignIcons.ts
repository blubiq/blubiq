





 
const ROW: Record< string, string > = {
	start: 'justify-start-h',
	'flex-start': 'justify-start-h',
	center: 'justify-center-h',
	end: 'justify-end-h',
	'flex-end': 'justify-end-h',
	stretch: 'align-stretch-v',
	between: 'justify-between-h',
	'space-between': 'justify-between-h',
	around: 'justify-around-h',
	'space-around': 'justify-around-h',
	evenly: 'justify-evenly-h',
	'space-evenly': 'justify-evenly-h',
};

 
const COLUMN: Record< string, string > = {
	start: 'justify-start-v',
	'flex-start': 'justify-start-v',
	center: 'justify-center-v',
	end: 'justify-end-v',
	'flex-end': 'justify-end-v',
	stretch: 'align-stretch-h',
};

 
const TEXT: Record< string, string > = {
	left: 'text-align-start',
	start: 'text-align-start',
	center: 'text-align-center',
	right: 'text-align-end',
	end: 'text-align-end',
	justify: 'text-align-justify',
};








export function alignIcons(
	name: string,
	options: { value: unknown }[] | undefined
): Record< string, string > | undefined {
	if ( ! /align/i.test( name ) || ! options?.length ) {
		return undefined;
	}
	const values = options
		.map( ( option ) => String( option.value ) )
		.filter( ( value ) => value !== '' );
	let map = ROW;
	if ( /^valign$|vertical/i.test( name ) ) {
		map = COLUMN;
	} else if ( /text/i.test( name ) || values.includes( 'left' ) ) {
		map = TEXT;
	}
	if ( ! values.length || ! values.every( ( value ) => value in map ) ) {
		return undefined;
	}
	return Object.fromEntries(
		values.map( ( value ) => [ value, map[ value ] ] )
	);
}
