













import { createPortal } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { __, sprintf } from '../i18n';
import { AiOrb } from './AiOrb';
import { CopyBlock, copyText } from './CopyBlock';
import { CopyTip, useCopied } from './CopyButton';
import { Icon } from './Icon';
import { Skeleton } from './Loader';
import { reducedMotion } from './easing';
import {
	MAX_URL_TEXT,
	chatUrl,
	lastProvider,
	orderProviders,
	rememberProvider,
	type AiConfig,
	type AiPrompt,
	type AiProvider,
	type AskAiRequest,
} from './askAiChat';
import { currentHostOrNone } from '../host/current';
import './confirm.css';
import './motion.css';
import './ask-ai.css';

 
const CLOSE_MS = 160;

type PromptResponse = AiPrompt;

 
const providerIcon = ( provider: AiProvider ): string =>
	[ 'sparkles', 'bot' ].includes( provider.icon )
		? provider.icon
		: 'external';









function ProviderLogo( {
	provider,
	done = false,
}: {
	provider: AiProvider;
	done?: boolean;
} ) {
	return (
		<span className="zz-ask-ai__logo" aria-hidden="true">
			{ ! done && provider.logo ? (
				<img src={ provider.logo } alt="" width={ 18 } height={ 18 } />
			) : (
				<Icon
					name={ done ? 'check' : providerIcon( provider ) }
					size={ 16 }
				/>
			) }
		</span>
	);
}












function ProviderButton( {
	provider,
	primary,
	text,
	onSend,
}: {
	provider: AiProvider;
	primary: boolean;
	text: string;
	onSend: ( provider: AiProvider ) => void;
} ) {
	const { copied, failed, copy } = useCopied();
	const button = (
		<button
			type="button"
			className={ `zz-ask-ai__provider${ primary ? ' is-primary' : '' }${
				copied ? ' zz-copied' : ''
			}` }
			onClick={ () => {
				if ( provider.url ) {
					onSend( provider );
					return;
				}
				void copy( text );
				onSend( provider );
			} }
		>
			<ProviderLogo provider={ provider } done={ copied } />
			{ provider.url
				? sprintf(
						/* translators: %s: AI name, for example Claude. */
						__( 'Open in %s', 'blubiq' ),
						provider.name
					)
				: sprintf(
						/* translators: %s: Connected app name. */
						__( 'Copy for %s', 'blubiq' ),
						provider.name
					) }
		</button>
	);
	if ( provider.url ) {
		return button;
	}
	return (
		<CopyTip
			label={ sprintf(
				/* translators: %s: Connected app name. */
				__( 'Copy the text to paste into %s', 'blubiq' ),
				provider.name
			) }
			copied={ copied }
			failed={ failed }
		>
			{ button }
		</CopyTip>
	);
}









function ConnectButton( {
	provider,
	href,
}: {
	provider: AiProvider;
	href: string;
} ) {
	return (
		<a className="zz-ask-ai__provider is-connect" href={ href }>
			<ProviderLogo provider={ provider } />
			{ sprintf(
				/* translators: %s: AI name, for example ChatGPT. */
				__( 'Connect %s', 'blubiq' ),
				provider.name
			) }
			<Icon name="plus" size={ 14 } />
		</a>
	);
}









export function AskAi( {
	request,
	initial,
	onClose,
}: {
	request: AskAiRequest;
	initial?: AiConfig | null;
	onClose: () => void;
} ) {
	const ref = useRef< HTMLDialogElement >( null );
	const opener = useRef< HTMLElement | null >( null );
	const [ closing, setClosing ] = useState( false );
	const [ data, setData ] = useState< PromptResponse | null >( null );
	const [ error, setError ] = useState( '' );
	const [ text, setText ] = useState( '' );
	const [ opened, setOpened ] = useState< string | null >( null );

	useEffect( () => {
		const dialog = ref.current;
		opener.current = ( dialog?.ownerDocument.activeElement ??
			null ) as HTMLElement | null;
		if ( dialog && ! dialog.open ) {
			if ( typeof dialog.showModal === 'function' ) {
				dialog.showModal();
			} else {
				dialog.setAttribute( 'open', '' );
			}
		}
	}, [] );

	
	const locked = Boolean( initial?.locked );

	useEffect( () => {
		if ( locked ) {
			return;
		}
		let alive = true;
		
		const ai = currentHostOrNone()?.ai;
		( ai
			? ai( request )
			: Promise.reject(
					new Error(
						__( 'This feature isn’t available here.', 'blubiq' )
					)
				)
		)
			.then( ( response ) => {
				if ( alive ) {
					setData( response );
					setText( response.text );
				}
			} )
			.catch( ( failure: { message?: string } ) => {
				if ( alive ) {
					setError(
						failure?.message ||
							__( 'The request could not be prepared.', 'blubiq' )
					);
				}
			} );
		return () => {
			alive = false;
		};
	}, [ request, locked ] );

	const close = useCallback( () => {
		if ( closing ) {
			return;
		}
		setClosing( true );
		window.setTimeout(
			() => {
				ref.current?.close();
				if ( opener.current?.isConnected ) {
					opener.current.focus( { preventScroll: true } );
				}
				onClose();
			},
			reducedMotion() ? 0 : CLOSE_MS
		);
	}, [ closing, onClose ] );

	const config: AiConfig | null = data ?? initial ?? null;
	const providers = orderProviders( config?.providers ?? [], lastProvider() );
	const connectUrl = config?.connectUrl ?? '';
	const others = connectUrl ? ( config?.others ?? [] ) : [];
	const tooLong = text.trim().length > MAX_URL_TEXT;
	const title = request.title || data?.title || __( 'Ask AI', 'blubiq' );

	const send = ( provider: AiProvider ) => {
		const target = chatUrl( provider, text );
		
		void copyText( text );
		if ( target.url ) {
			window.open( target.url, '_blank', 'noopener,noreferrer' );
		}
		rememberProvider( provider.id );
		setOpened( provider.id );
	};

	return createPortal(
		
		// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
		<dialog
			ref={ ref }
			className={ `zz-dialog zz-modal zz-ask-ai${
				closing ? ' is-closing' : ''
			}` }
			aria-labelledby="zz-ask-ai-title"
			onCancel={ ( event ) => {
				event.preventDefault();
				close();
			} }
			onClick={ ( event ) => {
				
				const dialog = ref.current;
				if ( ! dialog || event.target !== dialog ) {
					return;
				}
				const box = dialog.getBoundingClientRect();
				if (
					event.clientX < box.left ||
					event.clientX > box.right ||
					event.clientY < box.top ||
					event.clientY > box.bottom
				) {
					close();
				}
			} }
			onKeyDown={ ( event ) => event.stopPropagation() }
		>
			<header className="zz-ask-ai__header">
				<span className="zz-ask-ai__badge" aria-hidden="true">
					<Icon name="sparkles" size={ 22 } />
					<AiOrb active={ ! locked && ! data && ! error } />
				</span>
				<div className="zz-ask-ai__heading">
					<h2 id="zz-ask-ai-title">{ title }</h2>
					<p>
						{ __(
							'blubiq prepares the request, your AI runs it on the site through the connector. No API key, no extra cost.',
							'blubiq'
						) }
					</p>
				</div>
				<button
					type="button"
					className="zz-ask-ai__close"
					aria-label={ __( 'Close', 'blubiq' ) }
					onClick={ close }
				>
					<Icon name="x" size={ 18 } />
				</button>
			</header>
			<div className="zz-ask-ai__body">
				{ locked && (
					<div className="zz-view-in zz-ask-ai__locked">
						<p className="zz-ask-ai__lead">
							<Icon name="lock" size={ 16 } />{ ' ' }
							{ __( 'With blubiq Pro', 'blubiq' ) }
						</p>
						<p>
							{ __(
								'“Ask AI” prepares the request and your AI (Claude, ChatGPT…) carries it out on the site with the MCP tools: it connects with the blubiq Pro extension, from bqPro up.',
								'blubiq'
							) }
						</p>
						{ initial?.upgradeUrl && (
							<a
								className="components-button is-primary"
								href={ initial.upgradeUrl }
								target="_blank"
								rel="noreferrer"
							>
								{ __( 'Discover blubiq Pro', 'blubiq' ) }
							</a>
						) }
					</div>
				) }
				{ error && (
					<p className="zz-ask-ai__error" role="alert">
						{ error }
					</p>
				) }
				{ ! locked && ! data && ! error && (
					<Skeleton
						height={ 160 }
						label={ __( 'Preparing the request…', 'blubiq' ) }
					/>
				) }
				{ data && (
					<div className="zz-view-in">
						<CopyBlock
							label={ __( 'Request for your AI', 'blubiq' ) }
							text={ text }
							onChange={ setText }
						/>
						{ providers.length > 0 ? (
							<section className="zz-ask-ai__send">
								<p className="zz-ask-ai__lead">
									{ __( 'Open in your AI', 'blubiq' ) }
								</p>
								<div className="zz-ask-ai__providers">
									{ providers.map( ( provider, i ) => (
										<ProviderButton
											key={ provider.id }
											provider={ provider }
											primary={ i === 0 }
											text={ text }
											onSend={ send }
										/>
									) ) }
									{ others.map( ( provider ) => (
										<ConnectButton
											key={ provider.id }
											provider={ provider }
											href={ connectUrl }
										/>
									) ) }
								</div>
								<p
									className={ `zz-ask-ai__hint${
										opened ? ' is-done' : ''
									}` }
									aria-live="polite"
								>
									{ opened && (
										<Icon name="check" size={ 14 } />
									) }
									{ tooLong
										? __(
												'The text is long: the chat opens empty. Paste it with Ctrl/Cmd+V.',
												'blubiq'
											)
										: __(
												'The text is also copied: if the chat is empty, paste it (Ctrl/Cmd+V).',
												'blubiq'
											) }
								</p>
							</section>
						) : (
							<section className="zz-ask-ai__send zz-ask-ai__connect">
								<p>
									{ __(
										'To send the request with one click, connect your AI (Claude, ChatGPT…) to the site with OAuth access. If you use blubiq from a desktop app, copy the text and paste it there.',
										'blubiq'
									) }
								</p>
								{ connectUrl ? (
									<div className="zz-ask-ai__providers">
										{ others.length > 0 ? (
											others.map( ( provider ) => (
												<ConnectButton
													key={ provider.id }
													provider={ provider }
													href={ connectUrl }
												/>
											) )
										) : (
											<a
												className="zz-ask-ai__provider is-primary"
												href={ connectUrl }
											>
												<span
													className="zz-ask-ai__logo"
													aria-hidden="true"
												>
													<Icon
														name="link"
														size={ 16 }
													/>
												</span>
												{ __(
													'Connect an AI',
													'blubiq'
												) }
											</a>
										) }
									</div>
								) : (
									<p className="zz-ask-ai__hint">
										{ __(
											'Ask whoever manages the site to connect an AI in blubiq › MCP and bots.',
											'blubiq'
										) }
									</p>
								) }
							</section>
						) }
					</div>
				) }
			</div>
		</dialog>,
		document.body
	);
}

 
let current: ( () => void ) | null = null;







export function openAskAi(
	request: AskAiRequest,
	initial?: AiConfig | null
): void {
	current?.();
	const mount = document.createElement( 'div' );
	document.body.append( mount );
	const root = createRoot( mount );
	const dispose = () => {
		root.unmount();
		mount.remove();
		if ( current === dispose ) {
			current = null;
		}
	};
	current = dispose;
	root.render(
		<AskAi request={ request } initial={ initial } onClose={ dispose } />
	);
}
