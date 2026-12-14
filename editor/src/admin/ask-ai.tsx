









import '../api/wordpressPage';
import { Sparkles } from 'lucide-static';
import { openAskAi } from '../ui/AskAi';
import type { AiConfig } from '../ui/askAiChat';
import '../ui/theme.css';

declare global {
	interface Window {
		 
		blubiqAskAi?: { media?: string; ai?: AiConfig | null };
	}
}

document.addEventListener( 'click', ( event ) => {
	const button = ( event.target as Element | null )?.closest?.(
		'[data-zz-ask-ai]'
	) as HTMLElement | null;
	const name = button?.dataset.zzAskAi;
	if ( ! button || ! name ) {
		return;
	}
	event.preventDefault();
	openAskAi(
		{
			name,
			args: { post: button.dataset.zzAskAiPost },
		},
		window.blubiqAskAi?.ai ?? null
	);
} );

 
function mediaButton( label: string ): void {
	const anchor =
		document.querySelector( '.wrap .page-title-action' ) ??
		document.querySelector( '.wrap .wp-heading-inline' );
	if ( ! anchor || document.querySelector( '.zz-ask-ai-media' ) ) {
		return;
	}
	const button = document.createElement( 'button' );
	button.type = 'button';
	
	button.className =
		'page-title-action zz-ask-ai-button zz-ask-ai-media zz-magic-button';
	button.dataset.zzAskAi = 'alt-texts';
	button.setAttribute( 'aria-haspopup', 'dialog' );
	button.innerHTML = Sparkles;
	button.querySelector( 'svg' )?.setAttribute( 'aria-hidden', 'true' );
	const text = document.createElement( 'span' );
	text.textContent = label;
	button.append( text );
	anchor.after( button );
}

const media = window.blubiqAskAi?.media;
if ( media ) {
	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', () =>
			mediaButton( media )
		);
	} else {
		mediaButton( media );
	}
}
