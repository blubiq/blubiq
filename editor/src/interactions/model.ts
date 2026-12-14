





import { __, sprintf, _x } from '../i18n';
import type {
	Action,
	Interaction,
	Target,
	Trigger,
} from '../../../runtime/src/interactions';

export type { Action, Interaction, Target, Trigger };

export interface Option {
	value: string;
	label: string;
	group?: string;
}

 
export function triggerOptions(): Option[] {
	const element = __( 'On the element', 'blubiq' );
	const pageGroup = __( 'On the page', 'blubiq' );
	return [
		{ value: 'click', label: __( 'On click', 'blubiq' ), group: element },
		{
			value: 'dblclick',
			label: __( 'On double click', 'blubiq' ),
			group: element,
		},
		{
			value: 'hover',
			label: __( 'On hover (enter and leave)', 'blubiq' ),
			group: element,
		},
		{
			value: 'mouseenter',
			label: __( 'When the mouse enters', 'blubiq' ),
			group: element,
		},
		{
			value: 'mouseleave',
			label: __( 'When the mouse leaves', 'blubiq' ),
			group: element,
		},
		{
			value: 'focus',
			label: __( 'When it gets focus', 'blubiq' ),
			group: element,
		},
		{
			value: 'blur',
			label: __( 'When it loses focus', 'blubiq' ),
			group: element,
		},
		{
			value: 'enterView',
			label: __( 'When it enters the screen', 'blubiq' ),
			group: element,
		},
		{
			value: 'leaveView',
			label: __( 'When it leaves the screen', 'blubiq' ),
			group: element,
		},
		{
			value: 'scroll',
			label: __( 'While scrolling (progress)', 'blubiq' ),
			group: element,
		},
		{
			value: 'formSubmit',
			label: __( 'When the form is submitted', 'blubiq' ),
			group: element,
		},
		{
			value: 'formSuccess',
			label: __( 'After the form has been submitted', 'blubiq' ),
			group: element,
		},
		{
			value: 'load',
			label: __( 'On page load', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'timer',
			label: __( 'After a few seconds', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'scrollDepth',
			label: __( 'After scrolling part of the page', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'exitIntent',
			label: __( 'When about to leave (desktop)', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'popupOpen',
			label: __( 'When a popup opens', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'popupClose',
			label: __( 'When a popup closes', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'key',
			label: __( 'On a key press', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'media',
			label: __( 'When a media query matches', 'blubiq' ),
			group: pageGroup,
		},
		{
			value: 'custom',
			label: __( 'On a custom event', 'blubiq' ),
			group: pageGroup,
		},
	];
}

 
export function actionOptions(): Option[] {
	const view = __( 'Show and hide', 'blubiq' );
	const style = __( 'Classes, attributes and variables', 'blubiq' );
	const motion = __( 'Movement', 'blubiq' );
	const content = __( 'Content', 'blubiq' );
	const page = __( 'Page', 'blubiq' );
	return [
		{ value: 'show', label: __( 'Show', 'blubiq' ), group: view },
		{ value: 'hide', label: __( 'Hide', 'blubiq' ), group: view },
		{
			value: 'toggle',
			label: __( 'Show / hide', 'blubiq' ),
			group: view,
		},
		{
			value: 'addClass',
			label: __( 'Add a class', 'blubiq' ),
			group: style,
		},
		{
			value: 'removeClass',
			label: __( 'Remove a class', 'blubiq' ),
			group: style,
		},
		{
			value: 'toggleClass',
			label: __( 'Toggle a class', 'blubiq' ),
			group: style,
		},
		{
			value: 'setAttribute',
			label: __( 'Set an attribute', 'blubiq' ),
			group: style,
		},
		{
			value: 'removeAttribute',
			label: __( 'Remove an attribute', 'blubiq' ),
			group: style,
		},
		{
			value: 'toggleAttribute',
			label: __( 'Toggle an attribute', 'blubiq' ),
			group: style,
		},
		{
			value: 'setVar',
			label: __( 'Set a CSS variable', 'blubiq' ),
			group: style,
		},
		{
			value: 'animate',
			label: __( 'Run an animation', 'blubiq' ),
			group: motion,
		},
		{
			value: 'loop',
			label: __( 'Continuous animation (start or stop)', 'blubiq' ),
			group: motion,
		},
		{
			value: 'counter',
			label: __( 'Count up to the number', 'blubiq' ),
			group: motion,
		},
		{
			value: 'scrollTo',
			label: __( 'Scroll to', 'blubiq' ),
			group: motion,
		},
		{
			value: 'setText',
			label: __( 'Change the text', 'blubiq' ),
			group: content,
		},
		{
			value: 'copy',
			label: __( 'Copy to clipboard', 'blubiq' ),
			group: content,
		},
		{
			value: 'media',
			label: __( 'Video or audio', 'blubiq' ),
			group: content,
		},
		{
			value: 'focus',
			label: __( 'Give focus', 'blubiq' ),
			group: content,
		},
		{ value: 'popup', label: __( 'Popup', 'blubiq' ), group: page },
		{
			value: 'scheme',
			label: __( 'Color scheme (dark mode)', 'blubiq' ),
			group: page,
		},
		{
			value: 'navigate',
			label: __( 'Go to an address', 'blubiq' ),
			group: page,
		},
		{
			value: 'emit',
			label: __( 'Send an event', 'blubiq' ),
			group: page,
		},
	];
}

export function targetOptions(): Option[] {
	return [
		{ value: 'self', label: __( 'This element', 'blubiq' ) },
		{ value: 'nodes', label: __( 'Chosen elements', 'blubiq' ) },
		{ value: 'parent', label: __( 'The container', 'blubiq' ) },
		{ value: 'children', label: __( 'The elements inside', 'blubiq' ) },
		{
			value: 'siblings',
			label: __( 'The neighboring elements', 'blubiq' ),
		},
		{
			value: 'closest',
			label: __( 'The closest one that contains it', 'blubiq' ),
		},
		{ value: 'selector', label: __( 'CSS selector', 'blubiq' ) },
		{ value: 'page', label: __( 'The page', 'blubiq' ) },
	];
}

export function effectOptions(): Option[] {
	return [
		{ value: 'fade', label: __( 'Fade', 'blubiq' ) },
		{ value: 'slide', label: __( 'Slide', 'blubiq' ) },
		{ value: 'collapse', label: __( 'Open and close', 'blubiq' ) },
		{ value: 'scale', label: __( 'Zoom', 'blubiq' ) },
		{ value: 'none', label: __( 'None', 'blubiq' ) },
	];
}

 
export function stateOptions( type: string ): Option[] {
	const toggle = { value: 'toggle', label: __( 'Toggle', 'blubiq' ) };
	switch ( type ) {
		case 'popup':
			return [
				{ value: 'open', label: __( 'Open', 'blubiq' ) },
				{ value: 'close', label: __( 'Close', 'blubiq' ) },
				toggle,
			];
		case 'media':
			return [
				{
					value: 'play',
					label: _x( 'Play', 'verb, start live or model', 'blubiq' ),
				},
				{
					value: 'pause',
					label: _x(
						'Pause',
						'verb, imperative, job action',
						'blubiq'
					),
				},
				toggle,
				{
					value: 'mute',
					label: _x( 'Mute', 'model, remove sound', 'blubiq' ),
				},
				{
					value: 'unmute',
					label: _x( 'Unmute', 'model, put sound back', 'blubiq' ),
				},
			];
		case 'loop':
		case 'scheme':
			return [
				{ value: 'on', label: __( 'Turn on', 'blubiq' ) },
				{ value: 'off', label: __( 'Turn off', 'blubiq' ) },
				toggle,
			];
	}
	return [];
}

 
export const PAGE_TRIGGERS = [
	'load',
	'timer',
	'scrollDepth',
	'exitIntent',
	'popupOpen',
	'popupClose',
	'key',
	'media',
	'custom',
];

const labelOf = ( options: Option[], value: string ) =>
	options.find( ( option ) => option.value === value )?.label ?? value;

 
export function targetText(
	target: Target | undefined,
	nodeName: ( id: string ) => string
): string {
	switch ( target?.type ?? 'self' ) {
		case 'self':
			return __( 'this element', 'blubiq' );
		case 'nodes': {
			const names = ( target?.nodes ?? [] ).map( nodeName );
			return names.length
				? names.map( ( name ) => `«${ name }»` ).join( ', ' )
				: __( '(choose the elements)', 'blubiq' );
		}
		case 'selector':
			return target?.selector
				? `«${ target.selector }»`
				: __( '(type the selector)', 'blubiq' );
		default:
			return labelOf( targetOptions(), target!.type ).toLowerCase();
	}
}

 
export function triggerText( trigger: Trigger ): string {
	switch ( trigger.type ) {
		case 'timer':
			return sprintf(
				/* translators: %s: Seconds. */
				__( 'After %s seconds', 'blubiq' ),
				String( trigger.seconds ?? 0 )
			);
		case 'scrollDepth':
			return sprintf(
				/* translators: %d: Page percentage. */
				__( 'At %d%% of the page', 'blubiq' ),
				trigger.percent ?? 50
			);
		case 'key':
			return sprintf(
				/* translators: %s: Key name, e.g. Escape. */
				__( 'On pressing %s', 'blubiq' ),
				trigger.key ?? '…'
			);
		case 'custom':
			return sprintf(
				/* translators: %s: Event name. */
				__( 'On the “%s” event', 'blubiq' ),
				trigger.event ?? '…'
			);
		case 'scroll':
			return trigger.scope === 'page'
				? __( 'While the page scrolls', 'blubiq' )
				: __( 'While the element crosses the screen', 'blubiq' );
	}
	return labelOf( triggerOptions(), trigger.type );
}

 
export function actionText(
	action: Action,
	fallback: Target | undefined,
	nodeName: ( id: string ) => string
): string {
	const where = targetText( action.target ?? fallback, nodeName );
	const verb = labelOf( actionOptions(), action.type ).toLowerCase();
	switch ( action.type ) {
		case 'addClass':
		case 'removeClass':
		case 'toggleClass':
			return `${ verb } .${ action.className ?? '…' } → ${ where }`;
		case 'setVar':
			return `${ action.variable ?? '--…' } → ${ where }`;
		case 'setAttribute':
		case 'removeAttribute':
		case 'toggleAttribute':
			return `${ verb } ${ action.attribute ?? '…' } → ${ where }`;
		case 'popup':
		case 'navigate':
		case 'scheme':
		case 'emit':
			return verb;
	}
	return `${ verb } ${ where }`;
}





export function summary(
	ix: Interaction,
	nodeName: ( id: string ) => string
): string {
	const first = ix.actions[ 0 ];
	const rest = ix.actions.length - 1;
	const actions = first
		? actionText( first, ix.target, nodeName ) +
			( rest > 0
				? ' ' +
					sprintf(
						/* translators: %d: Number of other actions. */
						__( '(+%d)', 'blubiq' ),
						rest
					)
				: '' )
		: __( 'no action', 'blubiq' );
	return `${ triggerText( ix.trigger ) } → ${ actions }`;
}

 
const NEEDS: Record< string, keyof Action > = {
	addClass: 'className',
	removeClass: 'className',
	toggleClass: 'className',
	setAttribute: 'attribute',
	removeAttribute: 'attribute',
	toggleAttribute: 'attribute',
	setVar: 'variable',
	animate: 'animation',
	popup: 'popup',
	setText: 'text',
	scheme: 'scheme',
	navigate: 'url',
	emit: 'event',
};

 
const KEYBOARD_TYPES = [ 'button', 'form' ];









export function warnings(
	ix: Interaction,
	nodeType: string,
	hasLink = false
): string[] {
	const found: string[] = [];
	const trigger = ix.trigger;
	const missing: Partial< Record< string, keyof Trigger > > = {
		key: 'key',
		media: 'query',
		custom: 'event',
	};
	const param = missing[ trigger.type ];
	if ( param && ! trigger[ param ] ) {
		found.push(
			__( 'Complete the trigger: a value is missing.', 'blubiq' )
		);
	}
	if (
		( trigger.type === 'click' || trigger.type === 'dblclick' ) &&
		! KEYBOARD_TYPES.includes( nodeType ) &&
		! hasLink
	) {
		found.push(
			__(
				'This element can’t be reached with the keyboard: people who don’t use a mouse can’t trigger it. A button or a link is better.',
				'blubiq'
			)
		);
	}
	ix.actions.forEach( ( action, index ) => {
		const key = NEEDS[ action.type ];
		const target = action.target ?? ix.target;
		if (
			( key &&
				( action[ key ] === undefined || action[ key ] === '' ) ) ||
			( target?.type === 'nodes' && ! target.nodes?.length ) ||
			( target?.type === 'selector' && ! target.selector )
		) {
			found.push(
				sprintf(
					/* translators: %d: Action number. */
					__(
						'Action %d is incomplete: it is skipped on the site until you complete it.',
						'blubiq'
					),
					index + 1
				)
			);
		}
	} );
	if (
		trigger.type === 'scroll' &&
		ix.actions.some( ( action ) => action.type !== 'setVar' )
	) {
		found.push(
			__(
				'While scrolling, only the “Set a CSS variable” actions count.',
				'blubiq'
			)
		);
	}
	return found;
}

 
export function freshId( list: Interaction[], base = 'ix' ): string {
	const used = new Set( list.map( ( ix ) => ix.id ) );
	for ( let i = list.length + 1; ; i++ ) {
		const id = `${ base }-${ i }`;
		if ( ! used.has( id ) ) {
			return id;
		}
	}
}

 
export function newInteraction( list: Interaction[] ): Interaction {
	return {
		id: freshId( list ),
		trigger: { type: 'click' },
		target: { type: 'nodes' },
		actions: [ { type: 'toggle', effect: 'collapse' } ],
	};
}

 
export function newAction( type: string ): Action {
	switch ( type ) {
		case 'show':
		case 'hide':
		case 'toggle':
			return { type, effect: 'fade' };
		case 'setVar':
			return {
				type,
				variable: '--progress',
				from: 0,
				to: 100,
				unit: '%',
			};
		case 'animate':
			return { type, animation: 'pulse' };
		case 'copy':
			return { type, feedback: __( 'Copied!', 'blubiq' ) };
		case 'popup':
		case 'media':
		case 'loop':
		case 'scheme':
			return {
				type,
				state: stateOptions( type )[ 0 ]?.value,
				...( type === 'scheme' ? { scheme: 'dark' } : {} ),
			};
		case 'counter':
			return { type, duration: 1500 };
	}
	return { type };
}

export interface Preset {
	key: string;
	label: string;
	help: string;
	interaction: ( list: Interaction[] ) => Interaction;
	 
	css?: string;
}

 
export function presets( schemes: string[] = [] ): Preset[] {
	const dark = schemes.includes( 'dark' )
		? 'dark'
		: ( schemes[ 0 ] ?? 'dark' );
	return [
		{
			key: 'menu',
			label: __( 'Show/hide menu', 'blubiq' ),
			help: __(
				'On a button: a click opens and closes the element you choose (e.g. the mobile menu). Set “Hidden at the start” on the element to open.',
				'blubiq'
			),
			interaction: ( list ) => ( {
				id: freshId( list, 'menu' ),
				label: __( 'Open and close the menu', 'blubiq' ),
				trigger: { type: 'click' },
				target: { type: 'nodes' },
				actions: [
					{ type: 'toggle', effect: 'collapse', duration: 260 },
				],
			} ),
		},
		{
			key: 'progress',
			label: __( 'Reading progress bar in the element', 'blubiq' ),
			help: __(
				'A bar at the top of the element fills up as you read it: the --zz-progress variable goes from 0 to 100 percent while scrolling.',
				'blubiq'
			),
			interaction: ( list ) => ( {
				id: freshId( list, 'lettura' ),
				label: __( 'Reading progress', 'blubiq' ),
				trigger: {
					type: 'scroll',
					scope: 'element',
					start: 20,
					end: 80,
				},
				actions: [
					{
						type: 'setVar',
						variable: '--zz-progress',
						from: 0,
						to: 100,
						unit: '%',
					},
				],
			} ),
			css: '& { position: relative; }\n&::before { content: ""; position: sticky; top: 0; display: block; height: 4px; width: var(--zz-progress, 0%); background: var(--zz-color-primary); z-index: 2; }',
		},
		{
			key: 'counter',
			label: __( 'Counter on arrival', 'blubiq' ),
			help: __(
				'On a heading or a text with a number: when it enters the screen it counts from 0 up to that number.',
				'blubiq'
			),
			interaction: ( list ) => ( {
				id: freshId( list, 'contatore' ),
				label: __( 'Counter', 'blubiq' ),
				trigger: { type: 'enterView', threshold: 50 },
				once: true,
				actions: [ { type: 'counter', duration: 1500 } ],
			} ),
		},
		{
			key: 'coupon',
			label: __( 'Copy coupon code', 'blubiq' ),
			help: __(
				'On a button: a click copies the code to the clipboard and for two seconds writes “Copied!”.',
				'blubiq'
			),
			interaction: ( list ) => ( {
				id: freshId( list, 'coupon' ),
				label: __( 'Copy the coupon', 'blubiq' ),
				trigger: { type: 'click' },
				actions: [
					{
						type: 'copy',
						text: 'SCONTO10',
						feedback: __( 'Copied!', 'blubiq' ),
					},
				],
			} ),
		},
		{
			key: 'tabs',
			label: __( 'Tabs from buttons', 'blubiq' ),
			help: __(
				'On each button: hides all the panels, shows its own and marks it as active (class is-active). Choose the panels in the first two actions.',
				'blubiq'
			),
			interaction: ( list ) => ( {
				id: freshId( list, 'tab' ),
				label: __( 'Tabs', 'blubiq' ),
				trigger: { type: 'click' },
				actions: [
					{ type: 'hide', effect: 'none', target: { type: 'nodes' } },
					{ type: 'show', effect: 'fade', target: { type: 'nodes' } },
					{
						type: 'removeClass',
						className: 'is-active',
						target: { type: 'siblings' },
					},
					{ type: 'addClass', className: 'is-active' },
					{
						type: 'setAttribute',
						attribute: 'aria-selected',
						value: 'true',
					},
				],
			} ),
		},
		{
			key: 'dark',
			label: __( 'Dark mode', 'blubiq' ),
			help: __(
				'On a button: turns a color scheme on and off across the whole page and remembers it for later visits.',
				'blubiq'
			),
			interaction: ( list ) => ( {
				id: freshId( list, 'scuro' ),
				label: __( 'Dark mode', 'blubiq' ),
				trigger: { type: 'click' },
				actions: [ { type: 'scheme', scheme: dark, state: 'toggle' } ],
			} ),
		},
		{
			key: 'dismiss',
			label: __( 'Notice that closes and is remembered', 'blubiq' ),
			help: __(
				'On a “×” button inside a notice: a click closes the notice and the visitor doesn’t see it again.',
				'blubiq'
			),
			interaction: ( list ) => ( {
				id: freshId( list, 'chiudi' ),
				label: __( 'Close the notice', 'blubiq' ),
				trigger: { type: 'click' },
				remember: true,
				target: { type: 'closest', nodeType: 'section' },
				actions: [ { type: 'hide', effect: 'collapse' } ],
			} ),
		},
	];
}
