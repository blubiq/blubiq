







import { useEffect, useRef } from 'react';
import {
	type CursorConfig,
	type EffectsConfig,
	type ReadingBarConfig,
	startCursor,
	startReadingBar,
} from '../../../runtime/src/page-effects';
import {
	type GlowConfig,
	type PressConfig,
	startGlow,
	startPress,
} from '../../../runtime/src/page-glow';
import { startLightbox } from '../../../runtime/src/lightbox';
import { playArrival } from '../../../runtime/src/page-transition';
import { canvasDocument, onCanvasLoad } from './canvasLive';
import { colorCss } from './scrollTop';

export type CanvasEffect = 'cursor' | 'readingBar' | 'glow' | 'press';

 
export interface GlowPanelConfig {
	color: string;
	radius: number;
	intensity: number;
	border: boolean;
	target: 'class' | 'cards';
	className: string;
}

type Config =
	| CursorConfig
	| ReadingBarConfig
	| GlowPanelConfig
	| GlowConfig
	| PressConfig;






export function glowRuntime( glow: GlowPanelConfig ): GlowConfig {
	return {
		className: glow.className,
		cards: glow.target === 'cards',
		color: colorCss( glow.color ),
		radius: glow.radius,
		intensity: glow.intensity,
		border: glow.border,
	};
}

const running = new WeakMap<
	Document,
	Partial< Record< CanvasEffect, () => void > >
>();








export function runtimeConfig( kind: CanvasEffect, config: Config ): Config {
	if ( kind === 'cursor' ) {
		const cursor = config as CursorConfig;
		return { ...cursor, color: colorCss( cursor.color ) };
	}
	if ( kind === 'glow' ) {
		return glowRuntime( config as GlowPanelConfig );
	}
	if ( kind === 'press' ) {
		return { scale: ( config as PressConfig ).scale };
	}
	const bar = config as ReadingBarConfig;
	return {
		...bar,
		color: colorCss( bar.color ),
		track: bar.track ? colorCss( bar.track ) : 'transparent',
	};
}








export function showInCanvas(
	doc: Document,
	kind: CanvasEffect,
	config: Config | null
): void {
	const win = doc.defaultView;
	const current = running.get( doc ) ?? {};
	current[ kind ]?.();
	delete current[ kind ];
	if ( config && win ) {
		const runtime = runtimeConfig( kind, config );
		const start = {
			cursor: () => startCursor( win, runtime as CursorConfig ),
			readingBar: () =>
				startReadingBar( win, runtime as ReadingBarConfig ),
			glow: () => startGlow( win, runtime as GlowConfig ),
			press: () => startPress( win, runtime as PressConfig ),
		};
		current[ kind ] = start[ kind ]();
	}
	running.set( doc, current );
}







export function useCanvasEffect(
	kind: CanvasEffect,
	config: Config | null
): void {
	const latest = useRef( config );
	latest.current = config;
	const key = JSON.stringify( config );
	useEffect( () => {
		const doc = canvasDocument();
		if ( doc ) {
			showInCanvas( doc, kind, latest.current );
		}
	}, [ kind, key ] );
	useEffect( () => {
		const stop = onCanvasLoad( ( doc ) =>
			showInCanvas( doc, kind, latest.current )
		);
		return () => {
			stop();
			const doc = canvasDocument();
			if ( doc ) {
				showInCanvas( doc, kind, null );
			}
		};
	}, [ kind ] );
}














export function startPreviewEffects( doc: Document ): () => void {
	const win = doc.defaultView as
		( Window & { blubiqEffectsPreview?: EffectsConfig | null } ) | null;
	const config = win?.blubiqEffectsPreview;
	if ( ! win || ! config ) {
		return () => {};
	}
	const live = running.get( doc ) ?? {};
	const stops: Array< () => void > = [];
	if ( config.cursor && ! live.cursor ) {
		stops.push( startCursor( win, config.cursor ) );
	}
	if ( config.readingBar && ! live.readingBar ) {
		stops.push( startReadingBar( win, config.readingBar ) );
	}
	if ( config.glow && ! live.glow ) {
		stops.push( startGlow( win, config.glow ) );
	}
	if ( config.press && ! live.press ) {
		stops.push( startPress( win, config.press ) );
	}
	if ( config.lightbox ) {
		stops.push( startLightbox( win, config.lightbox ) );
	} else if ( config.lightboxItems ) {
		stops.push( startLightbox( win, config.lightboxItems, true ) );
	}
	if ( config.transition || config.progressBar ) {
		stops.push( playArrival( win, config.transition, config.progressBar ) );
	}
	return () => stops.forEach( ( stop ) => stop() );
}










export function startItemsLightbox( doc: Document ): () => void {
	const win = doc.defaultView as
		( Window & { blubiqEffectsPreview?: EffectsConfig | null } ) | null;
	const config = win?.blubiqEffectsPreview?.lightboxItems;
	return win && config ? startLightbox( win, config, true ) : () => {};
}
