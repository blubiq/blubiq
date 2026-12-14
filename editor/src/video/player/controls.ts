















import { __, _x } from '../../i18n';
import type { Segment } from './chapters';
import { icon, type IconDraw, type IconName } from './icons';

 
export interface SegmentView {
	segment: Segment;
	played: HTMLElement;
	loaded: HTMLElement;
}

export interface Controls {
	 
	nodes: HTMLElement[];
	captions: HTMLElement;
	 
	layer: HTMLElement;
	big: HTMLButtonElement;
	spinner: HTMLElement;
	preview: HTMLElement;
	previewImage: HTMLElement;
	previewSprite: HTMLElement;
	previewChapter: HTMLElement;
	previewTime: HTMLElement;
	bar: HTMLElement;
	progress: HTMLElement;
	rail: HTMLElement;
	knob: HTMLElement;
	play: HTMLButtonElement;
	 
	rewind: HTMLButtonElement | null;
	forward: HTMLButtonElement | null;
	mute: HTMLButtonElement;
	volume: HTMLElement;
	volumeFill: HTMLElement;
	volumeKnob: HTMLElement;
	time: HTMLElement;
	chapter: HTMLButtonElement;
	cc: HTMLButtonElement | null;
	settings: HTMLButtonElement;
	pip: HTMLButtonElement | null;
	fullscreen: HTMLButtonElement | null;
	 
	download: HTMLButtonElement | null;
	menu: HTMLElement;
	error: HTMLElement;
	errorText: HTMLElement;
	retry: HTMLButtonElement;
	live: HTMLElement;
}

export interface ControlsOptions {
	captions: boolean;
	pip: boolean;
	fullscreen: boolean;
	 
	skip: boolean;
	 
	download?: boolean;
	 
	draw: IconDraw;
}

 
export const LABEL = {
	play: __( 'Play', 'blubiq' ),
	subtitles: __( 'Subheadings', 'blubiq' ),
	chapters: __( 'Chapters', 'blubiq' ),
	speed: __( 'Speed', 'blubiq' ),
	quality: __( 'Quality', 'blubiq' ),
	fullscreen: __( 'Full screen', 'blubiq' ),
	pip: __( 'Picture-in-Picture', 'blubiq' ),
	settings: __( 'Settings', 'blubiq' ),
	off: __( 'Disabled', 'blubiq' ),
	mute: __( 'Mute', 'blubiq' ),
	muted: __( 'Muted', 'blubiq' ),
	volume: __( 'Volume', 'blubiq' ),
	auto: _x( 'Automatic', 'feminine', 'blubiq' ),
	download: __( 'Download the video', 'blubiq' ),
};

 
export function attr( target: Element, name: string, value: string ): void {
	target.setAttribute( name, value );
}

let menus = 0;

 
export function el< K extends keyof HTMLElementTagNameMap >(
	tag: K,
	names = '',
	parent?: Node
): HTMLElementTagNameMap[ K ] {
	const node = document.createElement( tag );
	if ( names ) {
		node.className = names
			.split( ' ' )
			.map( ( name ) => `bqvideo-player__${ name }` )
			.join( ' ' );
	}
	parent?.appendChild( node );
	return node;
}

 
export function setButton(
	target: HTMLButtonElement,
	name: IconName,
	label: string,
	draw: IconDraw = icon
): void {
	if ( target.dataset.icon !== name ) {
		target.dataset.icon = name;
		target.innerHTML = draw( name );
	}
	attr( target, 'aria-label', label );
	target.dataset.tip = label;
}

function button(
	names: string,
	parent: Node,
	name: IconName,
	label: string,
	draw: IconDraw,
	keys = ''
): HTMLButtonElement {
	const node = el( 'button', `btn ${ names }`, parent );
	node.type = 'button';
	if ( keys ) {
		attr( node, 'aria-keyshortcuts', keys );
	}
	setButton( node, name, label, draw );
	return node;
}

function slider( names: string, parent: Node, label: string ): HTMLElement {
	const node = el( 'div', names, parent );
	attr( node, 'role', 'slider' );
	node.tabIndex = 0;
	attr( node, 'aria-label', label );
	attr( node, 'aria-valuemin', '0' );
	return node;
}

 
export function buildControls(
	figure: HTMLElement,
	options: ControlsOptions
): Controls {
	const { draw } = options;
	
	const captions = el( 'div', 'captions' );
	attr( captions, 'aria-hidden', 'true' );

	
	const layer = el( 'div', 'layer' );

	const big = button( 'big', figure, 'play', LABEL.play, draw );
	const spinner = el( 'div', 'spinner' );
	attr( spinner, 'aria-hidden', 'true' );

	const preview = el( 'div', 'preview' );
	attr( preview, 'aria-hidden', 'true' );
	const previewImage = el( 'div', 'preview-image', preview );
	const previewSprite = el( 'span', '', previewImage );
	const previewChapter = el( 'div', 'preview-chapter', preview );
	const previewTime = el( 'div', 'preview-time', preview );

	const bar = el( 'div', 'controls' );
	attr( bar, 'role', 'group' );
	attr( bar, 'aria-label', __( 'Video controls', 'blubiq' ) );

	const progress = slider( 'progress', bar, __( 'Progress', 'blubiq' ) );
	const rail = el( 'div', 'rail', progress );
	const knob = el( 'div', 'knob', progress );

	const row = el( 'div', 'row', bar );
	const start = el( 'div', 'start', row );
	const rewind = options.skip
		? button(
				'rewind',
				start,
				'rewind',
				__( 'Back 10 seconds', 'blubiq' ),
				draw,
				'j'
			)
		: null;
	const play = button( 'play', start, 'play', LABEL.play, draw, 'k' );
	const forward = options.skip
		? button(
				'forward',
				start,
				'forward',
				__( 'Forward 10 seconds', 'blubiq' ),
				draw,
				'l'
			)
		: null;

	const sound = el( 'div', 'sound', start );
	const mute = button( 'mute', sound, 'volume-high', LABEL.mute, draw, 'm' );
	const volume = slider( 'volume', sound, LABEL.volume );
	attr( volume, 'aria-valuemax', '100' );
	const volumeRail = el( 'span', 'volume-rail', volume );
	const volumeFill = el( 'span', 'volume-fill', volumeRail );
	const volumeKnob = el( 'span', 'volume-knob', volume );

	const time = el( 'div', 'time', start );
	const chapter = el( 'button', 'btn chapter', start );
	chapter.type = 'button';
	chapter.dataset.tip = LABEL.chapters;

	const end = el( 'div', 'end', row );
	const cc = options.captions
		? button( 'cc', end, 'captions', LABEL.subtitles, draw, 'c' )
		: null;
	cc?.setAttribute( 'aria-pressed', 'false' );
	const download = options.download
		? button( 'download', end, 'download', LABEL.download, draw )
		: null;
	const settings = button(
		'settings',
		end,
		'settings',
		LABEL.settings,
		draw
	);
	const menu = el( 'div', 'menu' );
	menu.id = `bqvideo-menu-${ ++menus }`;
	attr( menu, 'role', 'menu' );
	attr( settings, 'aria-haspopup', 'menu' );
	attr( settings, 'aria-expanded', 'false' );
	attr( settings, 'aria-controls', menu.id );
	const pip = options.pip
		? button( 'pip', end, 'pip', LABEL.pip, draw )
		: null;
	const fullscreen = options.fullscreen
		? button( 'fullscreen', end, 'maximize', LABEL.fullscreen, draw, 'f' )
		: null;

	const error = el( 'div', 'error' );
	attr( error, 'role', 'alert' );
	const errorText = el( 'div', 'error-text', error );
	const retry = el( 'button', 'btn retry', error );
	retry.type = 'button';
	retry.innerHTML = draw( 'replay' );
	el( 'span', '', retry ).textContent = __( 'Try again', 'blubiq' );

	const live = el( 'div', 'sr' );
	attr( live, 'role', 'status' );
	attr( live, 'aria-live', 'polite' );

	
	const nodes = [
		captions,
		layer,
		big,
		spinner,
		preview,
		bar,
		menu,
		error,
		live,
	];
	figure.append( ...nodes );

	return {
		nodes,
		captions,
		layer,
		big,
		spinner,
		preview,
		previewImage,
		previewSprite,
		previewChapter,
		previewTime,
		bar,
		progress,
		rail,
		knob,
		play,
		rewind,
		forward,
		mute,
		volume,
		volumeFill,
		volumeKnob,
		time,
		chapter,
		cc,
		settings,
		pip,
		fullscreen,
		download,
		menu,
		error,
		errorText,
		retry,
		live,
	};
}

 
export function renderSegments(
	rail: HTMLElement,
	segments: Segment[],
	duration: number
): SegmentView[] {
	rail.textContent = '';
	return segments.map( ( segment, i ) => {
		const box = el( 'div', 'segment', rail );
		const left = duration > 0 ? ( segment.start / duration ) * 100 : 0;
		const width =
			duration > 0
				? ( ( segment.end - segment.start ) / duration ) * 100
				: 100;
		box.style.left = `${ left }%`;
		box.style.width =
			i < segments.length - 1
				? `calc(${ width }% - var(--bqvideo-gap))`
				: `${ width }%`;
		return {
			segment,
			loaded: el( 'span', 'loaded', box ),
			played: el( 'span', 'played', box ),
		};
	} );
}





export function drag(
	target: HTMLElement,
	signal: AbortSignal,
	handle: ( clientX: number, phase: 'start' | 'move' | 'end' ) => void
): void {
	let active = false;
	let lastX = 0;
	target.addEventListener(
		'pointerdown',
		( e ) => {
			if ( e.button !== 0 ) {
				return;
			}
			active = true;
			lastX = e.clientX;
			target.setPointerCapture?.( e.pointerId );
			handle( lastX, 'start' );
		},
		{ signal }
	);
	target.addEventListener(
		'pointermove',
		( e ) => {
			if ( active ) {
				lastX = e.clientX;
				handle( lastX, 'move' );
			}
		},
		{ signal }
	);
	const stop = ( e: PointerEvent ) => {
		if ( ! active ) {
			return;
		}
		active = false;
		if ( e.type === 'pointerup' ) {
			lastX = e.clientX;
		}
		handle( lastX, 'end' );
	};
	target.addEventListener( 'pointerup', stop, { signal } );
	target.addEventListener( 'pointercancel', stop, { signal } );
}
