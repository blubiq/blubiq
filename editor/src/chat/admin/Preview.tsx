











import { useEffect, useMemo, useRef, useState } from 'react';
import { __ } from '../../i18n';
import { Choice } from '../../ui/controls';
import { LoadingPill } from '../../ui/Loader';
import { chatAdminApi } from './api';
import type { ChatSettings, ChatState, WidgetSettings } from './types';

 
const LIVE = [
	'side',
	'offsetX',
	'offsetY',
	'size',
	'background',
	'color',
	'badgeColor',
	'badgeText',
	'shadow',
	'shadowColor',
	'shadowX',
	'shadowY',
	'shadowBlur',
	'shadowSpread',
	'labelColor',
	'labelBg',
	'labels',
	'direction',
	'labelsAt',
	'effect',
	'hover',
	'itemsEffect',
	'windowEffect',
	'ctaMode',
] as const;

 
const LIVE_CLASS =
	/^zz-chat--(left|right|labels-.+|vertical|horizontal|at-.+|fx-.+|flat|in-.+|win-.+)$/;








function colorCss( value: string, colors: ChatState[ 'colors' ] ): string {
	if ( ! value || value.startsWith( '#' ) ) {
		return value;
	}
	const hex = colors.find( ( color ) => color.value === value )?.color;
	return hex
		? `var(--zz-color-${ value }, ${ hex })`
		: `var(--zz-color-${ value })`;
}








function applyLive(
	root: HTMLElement,
	widget: WidgetSettings,
	colors: ChatState[ 'colors' ]
) {
	Array.from( root.classList )
		.filter( ( name ) => LIVE_CLASS.test( name ) )
		.forEach( ( name ) => root.classList.remove( name ) );
	root.classList.add(
		`zz-chat--${ widget.side }`,
		`zz-chat--labels-${ widget.labels }`,
		`zz-chat--${ widget.direction }`,
		`zz-chat--in-${ widget.itemsEffect }`,
		`zz-chat--win-${ widget.windowEffect }`
	);
	if ( widget.direction === 'horizontal' ) {
		root.classList.add( `zz-chat--at-${ widget.labelsAt }` );
	}
	if ( widget.effect !== 'none' ) {
		root.classList.add( `zz-chat--fx-${ widget.effect }` );
	}
	if ( ! widget.shadow ) {
		root.classList.add( 'zz-chat--flat' );
	}
	const vars: Record< string, string > = {
		'--zz-chat-bg': colorCss( widget.background, colors ),
		'--zz-chat-fg': colorCss( widget.color, colors ),
		'--zz-chat-size': `${ widget.size }px`,
		'--zz-chat-x': `${ widget.offsetX }px`,
		'--zz-chat-y': `${ widget.offsetY }px`,
		'--zz-chat-badge': colorCss( widget.badgeColor, colors ),
		'--zz-chat-badge-fg': colorCss( widget.badgeText, colors ),
		'--zz-chat-shadow': `${ widget.shadowX }px ${ widget.shadowY }px ${
			widget.shadowBlur
		}px ${ widget.shadowSpread }px ${ colorCss(
			widget.shadowColor,
			colors
		) }`,
		'--zz-chat-label-fg': colorCss( widget.labelColor, colors ),
		'--zz-chat-label-bg': colorCss( widget.labelBg, colors ),
	};
	Object.entries( vars ).forEach( ( [ name, value ] ) =>
		value
			? root.style.setProperty( name, value )
			: root.style.removeProperty( name )
	);
	root.querySelectorAll< HTMLElement >( '.zz-chat__cta' ).forEach(
		( cta ) => {
			cta.className = `zz-chat__cta zz-chat__cta--${ widget.ctaMode }`;
		}
	);
}

export function Preview( {
	state,
	draft,
}: {
	state: ChatState;
	draft: Partial< ChatSettings > | null;
} ) {
	const [ html, setHtml ] = useState( '' );
	const [ device, setDevice ] = useState( 'desktop' );
	const [ failed, setFailed ] = useState( false );
	const [ loading, setLoading ] = useState( true );
	const screen = useRef< HTMLDivElement >( null );

	const widget: WidgetSettings = draft?.widget ?? state.settings.widget;
	const live = useRef( widget );
	live.current = widget;
	const colors = useRef( state.colors );
	colors.current = state.colors;

	
	const serverDraft = useMemo( () => {
		if ( ! draft?.widget ) {
			return draft ?? {};
		}
		const stable = { ...draft.widget };
		LIVE.forEach( ( key ) => {
			( stable as Record< string, unknown > )[ key ] =
				state.settings.widget[ key ];
		} );
		
		if (
			JSON.stringify( stable ) === JSON.stringify( state.settings.widget )
		) {
			const { widget: _same, ...rest } = draft;
			return rest;
		}
		return { ...draft, widget: stable };
	}, [ draft, state ] );
	const serverKey = JSON.stringify( serverDraft );

	useEffect( () => {
		const controller = new AbortController();
		setLoading( true );
		const timer = window.setTimeout( () => {
			chatAdminApi
				.preview( JSON.parse( serverKey ), controller.signal )
				.then( ( response ) => {
					setHtml( response.html );
					setFailed( false );
					setLoading( false );
				} )
				.catch( () => {
					if ( ! controller.signal.aborted ) {
						setFailed( true );
						setLoading( false );
					}
				} );
		}, 250 );
		return () => {
			window.clearTimeout( timer );
			controller.abort();
		};
	}, [ serverKey ] );

	
	useEffect( () => {
		const root = screen.current?.querySelector< HTMLElement >( '.zz-chat' );
		if ( root ) {
			applyLive( root, widget, state.colors );
		}
	}, [ widget, state.colors, html ] );

	
	const attention = `${ widget.effect }|${ widget.ctaMode }|${ widget.hover }`;
	const lastAttention = useRef( attention );
	useEffect( () => {
		if ( lastAttention.current === attention ) {
			return;
		}
		lastAttention.current = attention;
		const root = screen.current?.querySelector< HTMLElement >( '.zz-chat' );
		if ( root ) {
			root.querySelectorAll< HTMLElement >( '.zz-chat__window' ).forEach(
				( item ) => ( item.hidden = true )
			);
			root.classList.remove( 'is-open', 'is-window' );
		}
	}, [ attention ] );

	
	useEffect( () => {
		const box = screen.current;
		if ( ! box ) {
			return;
		}
		box.innerHTML = html;
		const root = box.querySelector< HTMLElement >( '.zz-chat' );
		if ( ! root ) {
			return;
		}
		applyLive( root, live.current, colors.current );
		const windows = () =>
			root.querySelectorAll< HTMLElement >( '.zz-chat__window' );
		const setOpen = ( open: boolean ) => {
			windows().forEach( ( item ) => ( item.hidden = true ) );
			root.classList.remove( 'is-window' );
			root.classList.toggle( 'is-open', open );
		};
		const click = ( event: MouseEvent ) => {
			const target = event.target as HTMLElement;
			if ( ! target.closest( 'a, button' ) ) {
				return;
			}
			event.preventDefault();
			const opener = target.closest< HTMLElement >( '[data-window]' );
			if ( opener?.dataset.window ) {
				windows().forEach( ( item ) => {
					item.hidden = item.id !== opener.dataset.window;
				} );
				root.classList.add( 'is-open', 'is-window' );
				return;
			}
			if ( target.closest( '[data-zz-chat-close]' ) ) {
				setOpen( false );
				return;
			}
			if ( target.closest( '[data-zz-chat-toggle]' ) ) {
				setOpen(
					! root.classList.contains( 'is-open' ) ||
						root.classList.contains( 'is-window' )
				);
			}
		};
		
		let leave = 0;
		const enter = ( event: MouseEvent ) => {
			window.clearTimeout( leave );
			if (
				live.current.hover &&
				( event.target as HTMLElement ).closest(
					'[data-zz-chat-toggle]'
				) &&
				! root.classList.contains( 'is-open' )
			) {
				setOpen( true );
			}
		};
		const out = () => {
			if (
				live.current.hover &&
				! root.classList.contains( 'is-window' )
			) {
				leave = window.setTimeout( () => setOpen( false ), 350 );
			}
		};
		
		const fx = window.setInterval( () => {
			if ( root.classList.contains( 'is-open' ) ) {
				return;
			}
			root.classList.remove( 'is-fx' );
			window.requestAnimationFrame( () => root.classList.add( 'is-fx' ) );
		}, 2500 );
		root.addEventListener( 'click', click );
		root.addEventListener( 'mouseover', enter );
		root.addEventListener( 'mouseleave', out );
		root.addEventListener( 'submit', ( event ) => event.preventDefault() );
		return () => {
			window.clearInterval( fx );
			window.clearTimeout( leave );
			root.removeEventListener( 'click', click );
			root.removeEventListener( 'mouseover', enter );
			root.removeEventListener( 'mouseleave', out );
		};
	}, [ html ] );

	const empty = ! html;
	const notShown = state.settings.testing
		? __( 'Testing: only you see it on the site.', 'blubiq' )
		: __(
				'The widget is hidden: try it or show it to everyone from the Overview.',
				'blubiq'
			);
	return (
		<aside
			className="zz-chat-preview"
			aria-label={ __( 'Widget preview', 'blubiq' ) }
		>
			<div className="zz-chat-preview__head">
				<h2>{ __( 'Preview', 'blubiq' ) }</h2>
				<Choice
					label={ __( 'Screen', 'blubiq' ) }
					hideLabel
					variant="icons"
					allowUnset={ false }
					value={ device }
					options={ [
						{
							value: 'desktop',
							label: __( 'Desktop', 'blubiq' ),
							icon: 'monitor',
						},
						{
							value: 'tablet',
							label: __( 'Tablet', 'blubiq' ),
							icon: 'tablet',
						},
						{
							value: 'mobile',
							label: __( 'Phone', 'blubiq' ),
							icon: 'smartphone',
						},
					] }
					onChange={ setDevice }
				/>
			</div>
			<div className={ `zz-chat-preview__frame is-${ device }` }>
				<div className="zz-chat-preview__bar" aria-hidden="true">
					<i />
					<i />
					<i />
				</div>
				<div className="zz-chat-preview__page" aria-hidden="true">
					<span className="is-title" />
					<span />
					<span />
					<span className="is-short" />
				</div>
				<div
					ref={ screen }
					className={ `zz-chat-preview__screen${
						device === 'desktop' ? '' : ' is-mobile'
					}` }
				/>
				{ loading && (
					<div className="zz-chat-preview__loading">
						<LoadingPill
							label={ __( 'Updating the preview…', 'blubiq' ) }
						/>
					</div>
				) }
				{ empty && ! loading && (
					<p className="zz-chat-preview__empty">
						{ failed
							? __(
									'The preview didn’t arrive: try again shortly.',
									'blubiq'
								)
							: __(
									'Add a channel to see the widget.',
									'blubiq'
								) }
					</p>
				) }
			</div>
			<p className="zz-px-muted zz-chat-preview__note">
				{ ( draft
					? __( 'With changes not yet saved.', 'blubiq' )
					: __( 'How it looks now on the site.', 'blubiq' ) ) +
					' ' +
					( state.settings.enabled ? '' : notShown ) }
			</p>
		</aside>
	);
}
