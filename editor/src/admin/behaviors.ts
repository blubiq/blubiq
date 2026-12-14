









import { initPageHead, layoutNotice, themeToggleButton } from './pageHead';
import { easeOutCubic, reducedMotion } from '../ui/easing';
import { initConfirms } from './confirms';
import { initTips } from './tips';
import { initCopyFields } from './copyField';
import '../ui/card-head.css';
import { initDetails } from './details';
import { initChoices } from './choices';
import { initPageSwitches, slidingTabs } from './pageSwitch';
import { fillIcons } from './icons';
import { initPages } from './pages';
import { initAdminPickers } from './pickers';
import { initAllSections } from './sections';
import { initSubmitLoaders } from '../ui/loading';
import { initLiveSearch } from './liveSearch';
import { installTruncateTips } from '../ui/truncateTip';
import { initFrameLoaders } from './frameLoader';
import { uiLocale } from '../ui/locale';







function themeToggle( wrap: HTMLElement ): void {
	if ( initPageHead( false ) ) {
		return;
	}
	const tools = document.createElement( 'div' );
	tools.className = 'zz-admin-tools';
	tools.append( themeToggleButton() );
	wrap.prepend( tools );
}







function countUp( el: HTMLElement ): void {
	const target = Number( el.dataset.zzCount );
	const final = el.textContent ?? '';
	if ( ! Number.isFinite( target ) || reducedMotion() || target === 0 ) {
		return;
	}
	const number = new Intl.NumberFormat( uiLocale() );
	const pattern = number.format( target );
	const start = performance.now();
	const step = ( now: number ) => {
		const p = Math.min( 1, ( now - start ) / 900 );
		el.textContent =
			p < 1
				? final.replace(
						pattern,
						number.format(
							Math.round( target * easeOutCubic( p ) )
						)
					)
				: final;
		if ( p < 1 ) {
			window.requestAnimationFrame( step );
		}
	};
	if ( final.includes( pattern ) ) {
		window.requestAnimationFrame( step );
	}
}

 
function entrance( wrap: HTMLElement ): void {
	Array.from( wrap.children )
		.filter(
			( child ) =>
				! child.matches( '.notice, .zz-admin-tools, hr.wp-header-end' )
		)
		.slice( 0, 12 )
		.forEach( ( child, i ) => {
			( child as HTMLElement ).style.setProperty(
				'--zz-i',
				String( Math.min( i, 8 ) )
			);
			child.classList.add( 'zz-rise' );
		} );
}

function init(): void {
	const wrap = document.querySelector< HTMLElement >(
		'#wpbody-content .wrap'
	);
	if ( ! wrap ) {
		return;
	}
	themeToggle( wrap );
	
	wrap.querySelectorAll< HTMLElement >(
		':is(div.notice, div.updated, div.error):not(.zz-page-head > *)'
	).forEach( layoutNotice );
	
	initTips();
	
	installTruncateTips();
	
	initCopyFields();
	
	initConfirms();
	fillIcons( wrap );
	initAllSections( wrap );
	initAdminPickers( wrap );
	initPages( wrap );
	initSubmitLoaders( wrap );
	
	initLiveSearch( wrap );
	
	initFrameLoaders( wrap );
	
	initDetails( wrap );
	
	initChoices( wrap );
	document
		.querySelectorAll< HTMLElement >( '#wpbody-content .nav-tab-wrapper' )
		.forEach( ( group, i ) => slidingTabs( group, i ) );
	
	initPageSwitches();
	document
		.querySelectorAll< HTMLElement >( '[data-zz-count]' )
		.forEach( countUp );
	entrance( wrap );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', init );
} else {
	init();
}
