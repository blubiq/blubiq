




 
const DROP = 0.15;







export function biggestDrop( rates: number[] ): number {
	let found = -1;
	let max = DROP;
	for ( let i = 1; i < rates.length; i++ ) {
		const drop = rates[ i - 1 ] - rates[ i ];
		if ( drop >= max ) {
			max = drop;
			found = i;
		}
	}
	return found;
}
