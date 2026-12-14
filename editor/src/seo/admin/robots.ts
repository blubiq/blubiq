





import apiFetch from '@wordpress/api-fetch';
import { __, sprintf } from '../../i18n';

export interface RobotsProblem {
	line: number;
	message: string;
}

export interface RobotsCheck {
	errors: RobotsProblem[];
	warnings: RobotsProblem[];
	 
	blocksAll: string[];
	preview: string;
}






export const problemText = ( problem: RobotsProblem ): string =>
	problem.line
		? sprintf(
				/* translators: 1: Row number, 2: Issue. */
				__( 'Line %1$d: %2$s', 'blubiq' ),
				problem.line,
				problem.message
			)
		: problem.message;






export function blocksAllText( agents: string[] ): string {
	if ( ! agents.length ) {
		return '';
	}
	const names = agents
		.map( ( agent ) =>
			agent === '*' ? __( 'all search engines (*)', 'blubiq' ) : agent
		)
		.join( ', ' );
	return sprintf(
		/* translators: %s: Blocked crawlers. */
		__(
			'Warning: these lines close the whole site to %s. The site would disappear from search results. If that is intended, turn on “it’s intended” below.',
			'blubiq'
		),
		names
	);
}






export function initRobotsExtra( root: HTMLElement ): void {
	const box = root.querySelector< HTMLElement >( '[data-zz-robots]' );
	const field = box?.querySelector< HTMLTextAreaElement >( 'textarea' );
	const result = box?.querySelector< HTMLElement >(
		'[data-zz-robots-check]'
	);
	const preview = box?.querySelector< HTMLElement >(
		'[data-zz-robots-preview]'
	);
	if ( ! box || ! field || ! result ) {
		return;
	}
	let timer = 0;
	let request = 0;

	const show = ( data: RobotsCheck ) => {
		const nodes: HTMLElement[] = [];
		const list = ( tone: string, lines: string[] ) => {
			if ( ! lines.length ) {
				return;
			}
			const notice = document.createElement( 'div' );
			notice.className = `notice notice-${ tone } inline zz-bq-notice`;
			lines.forEach( ( line ) => {
				const p = document.createElement( 'p' );
				p.textContent = line;
				notice.append( p );
			} );
			nodes.push( notice );
		};
		const blocked = blocksAllText( data.blocksAll );
		list( 'error', data.errors.map( problemText ) );
		list( 'warning', [
			...( blocked ? [ blocked ] : [] ),
			...data.warnings.map( problemText ),
		] );
		if ( ! nodes.length && field.value.trim() ) {
			list( 'success', [
				__( 'The lines are written correctly.', 'blubiq' ),
			] );
		}
		result.replaceChildren( ...nodes );
		if ( preview ) {
			preview.textContent = data.preview;
		}
	};

	const check = () => {
		const id = ++request;
		apiFetch< RobotsCheck >( {
			path: '/blubiq/v1/seo/robots/check',
			method: 'POST',
			data: { text: field.value },
		} )
			.then( ( data ) => id === request && show( data ) )
			.catch( () => undefined );
	};

	field.addEventListener( 'input', () => {
		window.clearTimeout( timer );
		timer = window.setTimeout( check, 400 );
	} );
	if ( field.value.trim() ) {
		check();
	}
}
