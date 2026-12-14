


import { __, _n, sprintf, _x } from '../i18n';

export interface PopupSettings {
	trigger: 'load' | 'scroll' | 'exit' | 'inactivity' | 'click';
	delay: number;
	scroll: number;
	idle: number;
	frequency: 'days' | 'session' | 'once' | 'always';
	days: number;
	position: 'center' | 'top' | 'bottom' | 'bottom-left' | 'bottom-right';
	width: 's' | 'm' | 'l' | 'full';
	animation: 'zoom' | 'fade' | 'slide-up' | 'slide-down' | 'none';
	overlay: boolean;
	closeOnOverlay: boolean;
}

 
export const popupAnchor = ( id: number ) => `zz-popup-${ id }`;
export const CLOSE_ANCHOR = 'zz-popup-close';

 
export function popupOfLink( link: { anchor?: string; url?: string } ) {
	const hash = link.anchor ?? link.url?.split( '#' )[ 1 ] ?? '';
	const match = /^zz-popup-(\d+)$/.exec( hash );
	return match ? Number( match[ 1 ] ) : null;
}

type Options< K extends keyof PopupSettings > = {
	value: PopupSettings[ K ];
	label: string;
}[];

export function triggerOptions(): Options< 'trigger' > {
	return [
		{
			value: 'load',
			label: __( 'After a few seconds', 'blubiq' ),
		},
		{
			value: 'scroll',
			label: __( 'While scrolling the page', 'blubiq' ),
		},
		{
			value: 'exit',
			label: __(
				'When about to leave the page (computer only)',
				'blubiq'
			),
		},
		{
			value: 'inactivity',
			label: __( 'After a while of inactivity', 'blubiq' ),
		},
		{
			value: 'click',
			label: __( 'Only from a button or link', 'blubiq' ),
		},
	];
}

export function frequencyOptions(): Options< 'frequency' > {
	return [
		{
			value: 'days',
			label: __( 'At most once every so many days', 'blubiq' ),
		},
		{
			value: 'session',
			label: __( 'Once per visit', 'blubiq' ),
		},
		{ value: 'once', label: __( 'Only once', 'blubiq' ) },
		{ value: 'always', label: __( 'On every page', 'blubiq' ) },
	];
}

export function positionOptions(): Options< 'position' > {
	return [
		{ value: 'center', label: __( 'Center', 'blubiq' ) },
		{ value: 'top', label: __( 'At the top', 'blubiq' ) },
		{ value: 'bottom', label: __( 'At the bottom', 'blubiq' ) },
		{
			value: 'bottom-left',
			label: __( 'Bottom left', 'blubiq' ),
		},
		{
			value: 'bottom-right',
			label: __( 'Bottom right', 'blubiq' ),
		},
	];
}

export function widthOptions(): Options< 'width' > {
	return [
		{ value: 's', label: __( 'Narrow', 'blubiq' ) },
		{ value: 'm', label: __( 'Normal', 'blubiq' ) },
		{ value: 'l', label: _x( 'Wide', 'popup size, feminine', 'blubiq' ) },
		{ value: 'full', label: _x( 'Full screen', 'popup size', 'blubiq' ) },
	];
}

export function animationOptions(): Options< 'animation' > {
	return [
		{ value: 'zoom', label: __( 'Zoom', 'blubiq' ) },
		{ value: 'fade', label: __( 'Fade', 'blubiq' ) },
		{ value: 'slide-up', label: __( 'From the bottom', 'blubiq' ) },
		{ value: 'slide-down', label: __( 'From the top', 'blubiq' ) },
		{ value: 'none', label: _x( 'None', 'feminine', 'blubiq' ) },
	];
}

 
export function popupSummary( settings: PopupSettings ): string {
	const when: Record< PopupSettings[ 'trigger' ], string > = {
		load: sprintf(
			/* translators: %d: Seconds. */
			_n(
				'After %d second',
				'After %d seconds',
				settings.delay,
				'blubiq'
			),
			settings.delay
		),
		scroll: sprintf(
			/* translators: %d: Page percentage. */
			__( 'At %d%% of the page', 'blubiq' ),
			settings.scroll
		),
		exit: __( 'When leaving the page', 'blubiq' ),
		inactivity: sprintf(
			/* translators: %d: Seconds. */
			__( 'After %d seconds of inactivity', 'blubiq' ),
			settings.idle
		),
		click: __( 'Only from links', 'blubiq' ),
	};
	if ( settings.trigger === 'click' ) {
		return when.click;
	}
	const often: Record< PopupSettings[ 'frequency' ], string > = {
		days:
			settings.days === 1
				? __( 'once a day', 'blubiq' )
				: sprintf(
						/* translators: %d: Days (more than one). */
						__( 'once every %d days', 'blubiq' ),
						settings.days
					),
		session: __( 'once per visit', 'blubiq' ),
		once: __( 'only once', 'blubiq' ),
		always: __( 'on every page', 'blubiq' ),
	};
	return `${ when[ settings.trigger ] } · ${ often[ settings.frequency ] }`;
}
