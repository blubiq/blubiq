















import { useId, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, _x } from '../../i18n';
import { CardHead } from '../../ui/CardHead';
import { Collapse } from '../../ui/Collapse';
import { CopyBlock } from '../../ui/CopyBlock';
import { Icon } from '../../ui/Icon';
import { InfoTextControl } from '../../ui/InfoTextControl';
import { ToggleControl } from '../../ui/Switch';
import { zzConfirm } from '../../ui/confirm';
import { radioKeyDown } from '../../ui/controls';
import { Card, Pill } from '../../pixels/admin/ui';
import { errorText, videoApi } from './api';
import { AdoptCard } from './AdoptCard';
import { CompareCard } from './CompareCard';
import { adminKit } from './kit';
import { useSections } from './sections';
import { Logos } from './Logos';
import { Notice } from './Notice';
import { withClear, withValue, type Draft } from './draft';
import type {
	CorsResult,
	Field,
	Provider,
	ProviderSetup,
	SetupNotice,
	TestResult,
	VideoAdminConfig,
	VideoSettings,
} from './types';

 
const WIDE_PLACEHOLDER = 30;

 
const BUCKET_PROVIDERS = [ 'aws' ];






const corsRule = ( origins: string[] ): string =>
	JSON.stringify(
		[
			{
				AllowedOrigins: origins,
				AllowedMethods: [ 'GET', 'HEAD', 'PUT' ],
				AllowedHeaders: [ '*' ],
				ExposeHeaders: [ 'ETag' ],
				MaxAgeSeconds: 3600,
			},
		],
		null,
		2
	);

 
interface TestState {
	result: TestResult;
	fresh: boolean;
}








const isRequired = (
	field: Field,
	values: Record< string, string >
): boolean =>
	field.required &&
	! ( field.requiredUnless && '1' === values[ field.requiredUnless ] );







const fieldLabel = ( field: Field, required = field.required ): string =>
	required ? `${ field.label } *` : field.label;

export function ConnectionView( {
	config,
	providers,
	settings,
	draft,
	onDraft,
}: {
	config: VideoAdminConfig;
	providers: Provider[];
	settings: VideoSettings;
	draft: Draft;
	onDraft: ( draft: Draft ) => void;
} ) {
	const [ tests, setTests ] = useState< Record< string, TestState > >( {} );
	const [ testing, setTesting ] = useState( '' );
	const sections = useSections( 'connection' );
	const service = providers.filter( ( p ) => 'service' === p.kind );
	const own = providers.filter( ( p ) => 'service' !== p.kind );
	
	const ordered = [ ...service, ...own ];
	
	const focusable = ordered.some( ( p ) => p.id === draft.provider )
		? draft.provider
		: ordered[ 0 ]?.id;

	const choose = ( id: string ) => {
		if ( id !== draft.provider ) {
			onDraft( { ...draft, provider: id } );
		}
	};

	
	const stale = ( id: string ) => {
		if ( tests[ id ]?.fresh ) {
			setTests( { ...tests, [ id ]: { ...tests[ id ], fresh: false } } );
		}
	};

	const test = async ( provider: Provider ) => {
		setTesting( provider.id );
		let result: TestResult;
		try {
			result = await videoApi.test( {
				provider: provider.id,
				values: draft.values[ provider.id ] ?? {},
			} );
		} catch ( error ) {
			result = {
				ok: false,
				message: errorText(
					error,
					__( 'The test failed: try again.', 'blubiq' )
				),
			};
		}
		setTests( ( list ) => ( {
			...list,
			[ provider.id ]: { result, fresh: true },
		} ) );
		setTesting( '' );
	};

	const card = ( provider: Provider ) => {
		const index = ordered.indexOf( provider );
		return (
			<ProviderCard
				key={ provider.id }
				config={ config }
				provider={ provider }
				chosen={ draft.provider === provider.id }
				active={ settings.provider === provider.id }
				focusable={ focusable === provider.id }
				onChoose={ () => choose( provider.id ) }
				onKeyDown={ ( event ) =>
					radioKeyDown( event, index, ordered.length, ( next ) =>
						choose( ordered[ next ].id )
					)
				}
			/>
		);
	};

	return (
		<div className="zz-px-view bqvideo-connection">
			<Collapse open={ !! settings.retired && '' === draft.provider }>
				<Notice>
					{ __(
						'R2 + Fly.io is no longer among your tools: transcoding and live streams on Fly.io are only available with the bqVideo service. Videos uploaded with that connection can no longer be seen from here: choose the bqVideo service, Bunny Stream, Cloudflare Stream or AWS below and upload them again.',
						'blubiq'
					) }
				</Notice>
			</Collapse>
			<div
				className="bqvideo-providers"
				role="radiogroup"
				aria-label={ __( 'Video connection', 'blubiq' ) }
			>
				{ service.length > 0 && (
					<section className="bqvideo-group">
						<h2 className="bqvideo-group__title">
							{ __( 'bqVideo service', 'blubiq' ) }
						</h2>
						<div className="bqvideo-group__grid">
							{ service.map( card ) }
						</div>
					</section>
				) }
				{ own.length > 0 && (
					<section className="bqvideo-group">
						<h2 className="bqvideo-group__title">
							{ __( 'Your own tools', 'blubiq' ) }
						</h2>
						<div className="bqvideo-group__grid">
							{ own.map( card ) }
						</div>
					</section>
				) }
			</div>

			{   }
			{ ordered.map( ( provider ) => (
				<Collapse
					key={ provider.id }
					open={ draft.provider === provider.id }
				>
					<ProviderFields
						provider={ provider }
						settings={ settings }
						draft={ draft }
						test={ tests[ provider.id ] }
						testing={ testing === provider.id }
						onDraft={ ( next ) => {
							stale( provider.id );
							onDraft( next );
						} }
						onTest={ () => void test( provider ) }
					/>
				</Collapse>
			) ) }

			<Card title={ __( 'After transcoding', 'blubiq' ) }>
				<ToggleControl
					label={ __(
						'Keep the original after transcoding',
						'blubiq'
					) }
					help={ __(
						'By default the original is deleted and the video stays visible in all qualities. Keep it if you want the full-quality download or to transcode again: it takes up space.',
						'blubiq'
					) }
					checked={ draft.keepOriginal }
					onChange={ ( keepOriginal ) =>
						onDraft( { ...draft, keepOriginal } )
					}
				/>
			</Card>

			{ 'aws' === settings.provider && <AdoptCard /> }

			{ sections.map( ( { key, Component } ) => (
				<Component key={ key } config={ config } ui={ adminKit } />
			) ) }

			<CompareCard config={ config } providers={ providers } />
		</div>
	);
}














function ProviderCard( {
	config,
	provider,
	chosen,
	active,
	focusable,
	onChoose,
	onKeyDown,
}: {
	config: VideoAdminConfig;
	provider: Provider;
	chosen: boolean;
	active: boolean;
	focusable: boolean;
	onChoose: () => void;
	onKeyDown: ( event: React.KeyboardEvent< HTMLElement > ) => void;
} ) {
	const subId = useId();
	const logos = provider.logos.filter( ( name ) => config.logos[ name ] );
	const sub =
		'service' === provider.kind
			? __(
					'Nothing to configure besides the license: storage and transcoding included, unlimited bandwidth.',
					'blubiq'
				)
			: '';
	return (
		<div
			role="radio"
			aria-checked={ chosen }
			aria-label={ provider.label }
			aria-describedby={ sub ? subId : undefined }
			tabIndex={ focusable ? 0 : -1 }
			className={ `bqvideo-provider${ chosen ? ' is-chosen' : '' }` }
			onClick={ onChoose }
			onKeyDown={ ( event ) => {
				if ( ' ' === event.key || 'Enter' === event.key ) {
					event.preventDefault();
					onChoose();
					return;
				}
				onKeyDown( event );
			} }
		>
			<CardHead
				logo={
					logos.length > 0 ? (
						<Logos logos={ config.logos } names={ logos } />
					) : undefined
				}
				title={ provider.label }
				state={
					active ? (
						<Pill tone="ok">{ __( 'Active', 'blubiq' ) }</Pill>
					) : (
						
						<span className="bqvideo-provider__nostate" />
					)
				}
				sub={ sub ? <span id={ subId }>{ sub }</span> : undefined }
			/>
		</div>
	);
}













function ProviderFields( {
	provider,
	settings,
	draft,
	test,
	testing,
	onDraft,
	onTest,
}: {
	provider: Provider;
	settings: VideoSettings;
	draft: Draft;
	test?: TestState;
	testing: boolean;
	onDraft: ( draft: Draft ) => void;
	onTest: () => void;
} ) {
	const values = draft.values[ provider.id ] ?? {};
	const cleared = draft.clear[ provider.id ] ?? [];
	const required = provider.fields.some( ( field ) => field.required );
	return (
		<Card
			className="bqvideo-fields"
			title={ provider.label }
			sub={
				required
					? __( 'Fields with * are required.', 'blubiq' )
					: undefined
			}
		>
			{ provider.fields.length > 0 ? (
				<div className="zz-px-fields">
					{ provider.fields.map( ( field ) => (
						<FieldControl
							key={ field.key }
							field={ field }
							required={ isRequired( field, values ) }
							value={ values[ field.key ] ?? '' }
							saved={
								!! settings.saved[ provider.id ]?.[ field.key ]
							}
							cleared={ cleared.includes( field.key ) }
							onChange={ ( value ) =>
								onDraft(
									withValue(
										draft,
										provider.id,
										field.key,
										value
									)
								)
							}
							onClear={ ( wipe ) =>
								onDraft(
									withClear(
										draft,
										provider.id,
										field.key,
										wipe
									)
								)
							}
						/>
					) ) }
				</div>
			) : (
				<p className="zz-px-muted bqvideo-fields__none">
					{ __( 'Nothing to fill in.', 'blubiq' ) }
				</p>
			) }
			<div className="bqvideo-test">
				<Button
					variant="secondary"
					isBusy={ testing }
					disabled={ testing }
					onClick={ onTest }
					icon={ <Icon name="refresh" /> }
				>
					{ testing
						? __( 'Testing…', 'blubiq' )
						: _x(
								'Test the connection',
								'backup and machine views',
								'blubiq'
							) }
				</Button>
			</div>
			<Collapse open={ !! test?.fresh }>
				{ test && <TestOutcome result={ test.result } /> }
			</Collapse>
			{ settings.provider === provider.id &&
				BUCKET_PROVIDERS.includes( provider.id ) && <BucketSetup /> }
			{ !! provider.setup?.notice && (
				<NoticeAction notice={ provider.setup.notice } />
			) }
			{ !! provider.setup?.steps?.length && (
				<SetupSteps setup={ provider.setup } />
			) }
		</Card>
	);
}










function SetupSteps( { setup }: { setup: ProviderSetup } ) {
	return (
		<div className="bqvideo-setup">
			{ setup.title && (
				<h3 className="bqvideo-setup__title">{ setup.title }</h3>
			) }
			<ol className="bqvideo-setup__steps">
				{ ( setup.steps ?? [] ).map( ( step ) => (
					<li key={ step }>{ step }</li>
				) ) }
			</ol>
			{ ( setup.copy ?? [] ).map( ( item ) => (
				<div key={ item.label } className="bqvideo-setup__copy">
					{   }
					<CopyBlock label={ item.label } text={ item.text } />
				</div>
			) ) }
		</div>
	);
}










function NoticeAction( { notice }: { notice: SetupNotice } ) {
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< TestResult | null >( null );
	const action = notice.action;

	const run = async () => {
		if ( ! action ) {
			return;
		}
		if ( action.confirm ) {
			const yes = await zzConfirm( {
				title: action.label,
				text: action.confirm,
				confirmLabel: action.label,
				cancelLabel: __( 'Back', 'blubiq' ),
				tone: 'warning',
			} );
			if ( ! yes ) {
				return;
			}
		}
		setBusy( true );
		try {
			setResult( await videoApi.setupAction( action.path ) );
		} catch ( error ) {
			setResult( {
				ok: false,
				message: errorText(
					error,
					__( 'It didn’t work: try again.', 'blubiq' )
				),
			} );
		} finally {
			setBusy( false );
		}
	};

	return (
		<>
			<Collapse open={ ! result?.ok }>
				<Notice
					action={
						action && (
							<Button
								variant="secondary"
								isBusy={ busy }
								disabled={ busy }
								onClick={ () => void run() }
							>
								{ action.label }
							</Button>
						)
					}
				>
					{ notice.text }
				</Notice>
			</Collapse>
			<Collapse open={ !! result }>
				{ result && <TestOutcome result={ result } /> }
			</Collapse>
		</>
	);
}





function BucketSetup() {
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< CorsResult | null >( null );

	const run = async () => {
		setBusy( true );
		try {
			setResult( await videoApi.cors() );
		} catch ( error ) {
			setResult( {
				ok: false,
				message: errorText(
					error,
					__( 'The CORS rules were not set.', 'blubiq' )
				),
				origins: [],
			} );
		} finally {
			setBusy( false );
		}
	};

	
	const origins = result?.origins.length
		? result.origins
		: [ window.location.origin ];
	return (
		<div className="bqvideo-bucket">
			<div className="bqvideo-bucket__row">
				<p className="zz-px-muted">
					{ __(
						'Adds the CORS rules to the bucket to upload and watch videos from this site.',
						'blubiq'
					) }
				</p>
				<Button
					variant="secondary"
					isBusy={ busy }
					disabled={ busy }
					onClick={ () => void run() }
					icon={ <Icon name="database" /> }
				>
					{ busy
						? __( 'Preparing…', 'blubiq' )
						: __( 'Prepare the bucket', 'blubiq' ) }
				</Button>
			</div>
			<Collapse open={ !! result }>
				{ result && (
					<>
						<TestOutcome result={ result } />
						{ ! result.ok && (
							<div className="bqvideo-bucket__rule">
								<CopyBlock
									label={ __(
										'CORS rule to add by hand',
										'blubiq'
									) }
									text={ corsRule( origins ) }
								/>
							</div>
						) }
					</>
				) }
			</Collapse>
		</div>
	);
}







function TestOutcome( { result }: { result: TestResult } ) {
	const fallback = result.ok
		? __( 'The connection works.', 'blubiq' )
		: __( 'The connection does not work.', 'blubiq' );
	return (
		<Notice tone={ result.ok ? 'success' : 'error' }>
			{ result.message || fallback }
		</Notice>
	);
}














function FieldControl( {
	field,
	required,
	value,
	saved,
	cleared,
	onChange,
	onClear,
}: {
	field: Field;
	required: boolean;
	value: string;
	saved: boolean;
	cleared: boolean;
	onChange: ( value: string ) => void;
	onClear: ( wipe: boolean ) => void;
} ) {
	if ( 'switch' === field.type ) {
		
		return (
			<div className="bqvideo-field--wide">
				<ToggleControl
					label={ field.label }
					help={ field.help }
					checked={ '1' === value }
					onChange={ ( on ) => onChange( on ? '1' : '' ) }
				/>
			</div>
		);
	}
	if ( 'secret' !== field.type ) {
		const placeholder = field.placeholder ?? field.default ?? '';
		return (
			<InfoTextControl
				
				className={
					placeholder.length > WIDE_PLACEHOLDER
						? 'bqvideo-field--wide'
						: undefined
				}
				type={ 'url' === field.type ? 'url' : 'text' }
				autoComplete="off"
				spellCheck={ false }
				label={ fieldLabel( field, required ) }
				info={ field.help }
				placeholder={ placeholder }
				value={ value }
				onChange={ onChange }
			/>
		);
	}
	let placeholder = field.placeholder ?? '';
	if ( saved && cleared ) {
		placeholder = __( 'It is deleted when you save', 'blubiq' );
	} else if ( saved ) {
		placeholder = __( 'Saved: type to change it', 'blubiq' );
	}
	return (
		<div className="bqvideo-secret">
			<InfoTextControl
				type="password"
				autoComplete="new-password"
				spellCheck={ false }
				label={ fieldLabel( field, required ) }
				info={ field.help }
				placeholder={ placeholder }
				value={ value }
				onChange={ ( next ) => onChange( next.trim() ) }
			/>
			{ saved && '' === value && (
				<Button
					variant={ cleared ? 'secondary' : 'primary' }
					size="compact"
					isDestructive={ ! cleared }
					className="bqvideo-secret__clear"
					onClick={ () => onClear( ! cleared ) }
				>
					{ cleared
						? __( 'Do not delete', 'blubiq' )
						: _x( 'Delete', 'verb, erase data', 'blubiq' ) }
				</Button>
			) }
		</div>
	);
}
