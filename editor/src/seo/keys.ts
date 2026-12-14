




export function keepKeys( event: {
	key: string;
	metaKey: boolean;
	ctrlKey: boolean;
	stopPropagation: () => void;
} ): void {
	const key = event.key.toLowerCase();
	if ( ! (
		( event.metaKey || event.ctrlKey ) &&
		( key === 'z' || key === 'y' )
	) ) {
		event.stopPropagation();
	}
}
