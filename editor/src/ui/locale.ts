






export function uiLocale(): string {
	return (
		( window as unknown as { blubiqLocale?: string } ).blubiqLocale ??
		'en-US'
	);
}
