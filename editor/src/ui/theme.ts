


















import { __ } from '../i18n';

const THEME_KEY = 'blubiq:theme';

 
export const THEME_EVENT = 'zz:theme';

 
export function readDarkTheme(): boolean {
	try {
		return window.localStorage.getItem( THEME_KEY ) === 'dark';
	} catch {
		return false;
	}
}

 
export const isDarkTheme = (): boolean =>
	document.body.classList.contains( 'zz-theme-dark' );







export function applyDarkTheme( dark: boolean, remember = true ): void {
	document.documentElement.classList.toggle( 'zz-theme-dark', dark );
	document.body.classList.toggle( 'zz-theme-dark', dark );
	if ( remember ) {
		try {
			window.localStorage.setItem( THEME_KEY, dark ? 'dark' : 'light' );
		} catch {}
	}
	document.dispatchEvent(
		new CustomEvent( THEME_EVENT, { detail: { dark } } )
	);
}

 
let pseudoAnimation: boolean | null = null;
function supportsPseudoAnimation(): boolean {
	if ( pseudoAnimation === null ) {
		try {
			document.documentElement
				.animate( [ { opacity: 1 }, { opacity: 1 } ], {
					duration: 1,
					pseudoElement: '::view-transition-new(root)',
				} )
				.cancel();
			pseudoAnimation = true;
		} catch {
			pseudoAnimation = false;
		}
	}
	return pseudoAnimation;
}

const reducedMotion = (): boolean =>
	!! window.matchMedia?.( '(prefers-reduced-motion: reduce)' ).matches;







export function switchTheme( dark: boolean, update?: () => void ): void {
	const apply = () => {
		applyDarkTheme( dark );
		update?.();
	};
	if (
		reducedMotion() ||
		typeof document.startViewTransition !== 'function'
	) {
		apply();
		return;
	}
	
	const lv = !! window.CSS?.supports?.( 'height', '100lvh' );
	const width = window.innerWidth;
	const height = window.innerHeight;
	const origin = dark
		? { x: lv ? '100lvw' : `${ width }px`, y: '0px' }
		: { x: '0px', y: lv ? '100lvh' : `${ height }px` };
	const radius = lv ? '150lvmax' : `${ Math.hypot( width, height ) }px`;
	const root = document.documentElement;
	root.dataset.zzThemeWipe = dark ? 'dark' : 'light';
	const waapi = supportsPseudoAnimation();
	if ( ! waapi ) {
		root.style.setProperty( '--zz-wipe-x', origin.x );
		root.style.setProperty( '--zz-wipe-y', origin.y );
		root.style.setProperty( '--zz-wipe-r', radius );
		root.dataset.zzThemeWipeCss = '1';
	}
	const cleanup = () => {
		delete root.dataset.zzThemeWipe;
		delete root.dataset.zzThemeWipeCss;
		root.style.removeProperty( '--zz-wipe-x' );
		root.style.removeProperty( '--zz-wipe-y' );
		root.style.removeProperty( '--zz-wipe-r' );
	};
	let transition: ViewTransition;
	try {
		transition = document.startViewTransition( apply );
	} catch {
		apply();
		cleanup();
		return;
	}
	if ( waapi ) {
		transition.ready
			.then( () => {
				root.animate(
					{
						clipPath: [
							`circle(0px at ${ origin.x } ${ origin.y })`,
							`circle(${ radius } at ${ origin.x } ${ origin.y })`,
						],
					},
					{
						duration: 650,
						easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
						pseudoElement: '::view-transition-new(root)',
					}
				);
			} )
			.catch( () => {} );
	}
	transition.finished.catch( () => {} ).finally( cleanup );
}

 
export const THEME_ICONS =
	'<svg class="zz-theme-toggle__sun" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>' +
	'<svg class="zz-theme-toggle__moon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';

 
export const themeToggleLabel = ( dark: boolean ): string =>
	dark
		? __( 'Switch to the light theme', 'blubiq' )
		: __( 'Switch to the dark theme', 'blubiq' );
