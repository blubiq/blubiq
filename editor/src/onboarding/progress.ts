




import apiFetch from '@wordpress/api-fetch';

export type StepKey =
	'style' | 'colors' | 'seo' | 'security' | 'cache' | 'page';

export interface FirstPageChoice {
	 
	template?: string;
	title?: string;
	layout?: string;
	front?: boolean;
}

export interface OnboardingProgress {
	 
	step?: StepKey;
	 
	done?: StepKey[];
	 
	seo?: boolean;
	 
	finished?: boolean;
	page?: FirstPageChoice;
}

 
export function startStep(
	steps: StepKey[],
	progress: OnboardingProgress
): number {
	const index = progress.step ? steps.indexOf( progress.step ) : -1;
	return index >= 0 ? index : 0;
}





export function reachableSteps( steps: StepKey[], done: StepKey[] ): StepKey[] {
	const frontier = steps.find( ( step ) => ! done.includes( step ) );
	return steps.filter(
		( step ) => done.includes( step ) || step === frontier
	);
}

 
export function withDone(
	steps: StepKey[],
	done: StepKey[],
	step: StepKey
): StepKey[] {
	return steps.filter( ( key ) => key === step || done.includes( key ) );
}

 
export async function saveProgress(
	progress: OnboardingProgress,
	fetch: typeof apiFetch = apiFetch
): Promise< void > {
	await fetch( {
		path: '/wp/v2/settings',
		method: 'POST',
		data: { blubiq_onboarding_progress: progress },
	} );
}
