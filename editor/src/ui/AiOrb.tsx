







import './ai-orb.css';

 
export const AI_ACTIVE_MS = 90_000;







export function aiActive( at: string, now: number = Date.now() ): boolean {
	const time = Date.parse( at );
	return Number.isFinite( time ) && now - time < AI_ACTIVE_MS;
}







export function AiOrb( { active }: { active: boolean } ) {
	return (
		<span
			className={ `zz-ai-orb${ active ? ' is-active' : '' }` }
			aria-hidden="true"
		/>
	);
}
