




 
export interface OnboardingLibraryCloud {
	ready: boolean;
	consent: boolean;
	switch: boolean;
	isAdmin: boolean;
}








export function cloudSwitchState( config?: OnboardingLibraryCloud ): {
	show: boolean;
	checked: boolean;
	locked: boolean;
} {
	return {
		show: !! config?.ready && !! config.isAdmin,
		checked: !! config?.consent,
		locked: !! config?.consent && ! config.switch,
	};
}
