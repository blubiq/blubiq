







import { type CSSProperties, useId, useRef, useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { __, sprintf, _x } from '../i18n';
import { pageEnd } from '../document/pageEnd';
import { isEmailMode } from '../email/mode';
import { importTemplateFile, type ImportResult } from '../library/importFile';
import {
	type Structure,
	structureNode,
	structures,
} from '../library/structures';
import { aiRequest } from '../library/aiRequest';
import { getEditorStore, useEditorStore } from '../store';
import { CopyBlock } from '../ui/CopyBlock';
import { Icon } from '../ui/Icon';
import { InfoTip } from '../ui/InfoTip';
import { Tooltip } from '../ui/Tooltip';
import { TemplateBrowser } from './TemplateBrowser';
import { editorConfig } from '../config';

type Choice = 'structure' | 'template' | 'ai';

 
function insertIndex(): number {
	const { addIndex, document } = getEditorStore().getState();
	return addIndex ?? ( document ? pageEnd( document ) : 0 );
}

 
async function insertStructure(
	structure: Structure,
	index: number
): Promise< void > {
	const { apply, select, document } = getEditorStore().getState();
	if ( ! document ) {
		return;
	}
	const outcome = await apply(
		[
			{
				op: 'insert',
				parentId: document.root.id,
				index,
				node: structureNode( structure ),
				regenerateIds: true,
			},
		],
		sprintf(
			/* translators: %s: Layout name, e.g. "Two columns". */
			__( 'Structure "%s" added', 'blubiq' ),
			structure.label
		)
	);
	const id = outcome.created[ 0 ]?.[ 0 ];
	if ( id ) {
		select( id );
	}
}

 
function StructureDiagram( { structure }: { structure: Structure } ) {
	if ( structure.rows ) {
		return (
			<span className="zz-add__diagram is-rows">
				{ structure.rows.map( ( count, r ) => (
					<span key={ r } className="zz-add__diagram-row">
						{ Array.from( { length: count }, ( _, i ) => (
							<span key={ i } />
						) ) }
					</span>
				) ) }
			</span>
		);
	}
	return (
		<span className="zz-add__diagram">
			{ ( structure.widths ?? [] ).map( ( width, i ) => (
				<span key={ i } style={ { flexGrow: width } } />
			) ) }
		</span>
	);
}

const importStatus = ( status: string ): string =>
	( {
		created: __( 'Created as draft', 'blubiq' ),
		updated: __( 'Updated', 'blubiq' ),
		reused: __( 'Already present', 'blubiq' ),
		skipped: __( 'Skipped', 'blubiq' ),
	} )[ status ] ?? status;

 
function ImportFilePanel() {
	const input = useRef< HTMLInputElement >( null );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const [ result, setResult ] = useState< ImportResult | null >( null );
	const pick = async ( file: File | undefined ) => {
		if ( ! file ) {
			return;
		}
		setBusy( true );
		setError( null );
		setResult( null );
		try {
			setResult( await importTemplateFile( file ) );
		} catch ( e ) {
			setError( ( e as Error ).message );
		} finally {
			setBusy( false );
			if ( input.current ) {
				input.current.value = '';
			}
		}
	};
	return (
		<>
			<p className="zz-add__text">
				{ __(
					'Import an external template in .json or .zip: a blubiq export or an Elementor template. Pages and templates are created as drafts and open from the list below.',
					'blubiq'
				) }
			</p>
			<input
				ref={ input }
				type="file"
				accept=".json,.zip,application/json,application/zip"
				hidden
				onChange={ ( event ) => void pick( event.target.files?.[ 0 ] ) }
			/>
			<Button
				variant="primary"
				className="zz-add__action"
				icon={ <Icon name="upload" size={ 16 } /> }
				isBusy={ busy }
				disabled={ busy }
				onClick={ () => input.current?.click() }
			>
				{ busy
					? _x( 'Importing…', 'add modal, noun form', 'blubiq' )
					: __( 'Choose a file…', 'blubiq' ) }
			</Button>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			{ result && (
				<div className="zz-add__import-result" role="status">
					{ result.items.length === 0 && (
						<p className="zz-add__text">
							{ __(
								'There’s nothing to import in the file.',
								'blubiq'
							) }
						</p>
					) }
					<ul className="zz-add__blocks">
						{ result.items.map( ( item, i ) => (
							<li key={ i } className="zz-add__import-item">
								<strong>
									{ item.title ||
										__( '(untitled)', 'blubiq' ) }
								</strong>{ ' ' }
								<span>{ importStatus( item.status ) }</span>
								{ item.message && (
									<small> · { item.message }</small>
								) }
								{ item.editUrl && (
									<>
										{ ' ' }
										<a
											href={ item.editUrl }
											target="_blank"
											rel="noreferrer"
										>
											{ __( 'Open', 'blubiq' ) }
										</a>
									</>
								) }
							</li>
						) ) }
					</ul>
					{ result.warnings.length > 0 && (
						<ul className="zz-add__import-warnings">
							{ result.warnings.map( ( warning, i ) => (
								<li key={ i }>{ warning }</li>
							) ) }
						</ul>
					) }
				</div>
			) }
		</>
	);
}

function TemplatePanel( {
	onDone,
	onClose,
	at,
}: {
	onDone: () => void;
	 
	onClose: () => void;
	at: number;
} ) {
	const openLeftTab = useEditorStore( ( s ) => s.openLeftTab );
	
	return (
		<TemplateBrowser
			at={ at }
			onDone={ onDone }
			fileImport={
				editorConfig()?.canImport ? (
					<div className="zz-add__panel">
						<ImportFilePanel />
					</div>
				) : undefined
			}
			footer={
				<p className="zz-add__more">
					<span>
						{ __(
							'Looking for a section? Hero, services, pricing, contacts and many more, with a preview.',
							'blubiq'
						) }
					</span>
					<Button
						variant="secondary"
						size="compact"
						icon={ <Icon name="layout-template" size={ 16 } /> }
						onClick={ () => {
							
							onClose();
							openLeftTab( 'sections' );
						} }
					>
						{ __( 'Open sections', 'blubiq' ) }
					</Button>
				</p>
			}
		/>
	);
}

function AiPanel( { at }: { at: number } ) {
	const mcp = editorConfig()?.mcp;
	const postId = useEditorStore( ( s ) => s.postId );
	const document = useEditorStore( ( s ) => s.document );
	const title = editorConfig()?.postTitle ?? '';
	
	const [ request, setRequest ] = useState( () =>
		aiRequest( title, postId, document, at )
	);
	if ( ! mcp ) {
		return null;
	}
	
	if ( mcp.status === 'pro' ) {
		return (
			<div className="zz-add__panel">
				<p className="zz-add__text">
					<Icon name="lock" size={ 16 } />{ ' ' }
					{ __(
						'With blubiq Pro you connect Claude, ChatGPT or another AI to the site with MCP: it builds and edits the page in draft, and you see its changes here.',
						'blubiq'
					) }
				</p>
				{ mcp.upgradeUrl && (
					<a
						className="components-button is-primary"
						href={ mcp.upgradeUrl }
						target="_blank"
						rel="noreferrer"
					>
						{ __( 'Discover blubiq Pro', 'blubiq' ) }
					</a>
				) }
			</div>
		);
	}
	const desktop = JSON.stringify(
		{
			mcpServers: {
				blubiq: {
					command: 'npx',
					args: [ '-y', '@automattic/mcp-wordpress-remote' ],
					env: {
						WP_API_URL: mcp.url,
						WP_API_USERNAME: 'claude',
						WP_API_PASSWORD: __( 'application-password', 'blubiq' ),
					},
				},
			},
		},
		null,
		2
	);
	
	const missing =
		mcp.status === 'adapter'
			? __(
					'The MCP Adapter plugin is missing: install and activate it, then follow the steps below.',
					'blubiq'
				)
			: mcp.status === 'passwords' &&
				__(
					'Application passwords aren’t available: they require HTTPS and no security plugin turning them off.',
					'blubiq'
				);
	return (
		<div className="zz-add__panel">
			{ missing && (
				<Notice status="warning" isDismissible={ false }>
					{ missing }
					{ mcp.statusUrl && (
						<>
							{ ' ' }
							<a
								href={ mcp.statusUrl }
								target="_blank"
								rel="noreferrer"
							>
								{ __( 'Check in System status', 'blubiq' ) }
							</a>
						</>
					) }
				</Notice>
			) }
			<ol className="zz-add__steps">
				<li>
					{ __(
						'Create a user for the AI (for example “claude”, Editor role) and an application password for it.',
						'blubiq'
					) }{ ' ' }
					<a href={ mcp.profileUrl } target="_blank" rel="noreferrer">
						{ __( 'Application passwords', 'blubiq' ) }
					</a>
				</li>
				<li>
					{ __(
						'Connect Claude to the site with this address:',
						'blubiq'
					) }
					<CopyBlock
						label={ __( 'MCP address', 'blubiq' ) }
						text={ mcp.url }
					/>
					<CopyBlock
						label={ __(
							'Claude Desktop: Settings › Developer › Edit config',
							'blubiq'
						) }
						text={ desktop }
					/>
				</li>
				<li>
					{ isEmailMode()
						? __(
								'Ask Claude what to do at the point of the email template you chose, for example:',
								'blubiq'
							)
						: __(
								'Ask Claude what to do at the point of the page you chose, for example:',
								'blubiq'
							) }
					<CopyBlock
						label={ __( 'Request', 'blubiq' ) }
						text={ request }
						onChange={ setRequest }
						rows={ 3 }
					/>
				</li>
			</ol>
			<p className="zz-add__text">
				{ __(
					'The AI works on a draft: its changes appear here, in the revisions labeled “AI”, and can be undone like yours.',
					'blubiq'
				) }
			</p>
		</div>
	);
}

export function AddModal( { onClose }: { onClose: () => void } ) {
	const [ choice, setChoice ] = useState< Choice >(
		() => getEditorStore().getState().addChoice
	);
	const id = useId();
	
	const email = isEmailMode();
	const options: {
		key: Choice;
		icon: string;
		title: string;
		info: string;
	}[] = [
		{
			key: 'structure',
			icon: 'columns-2',
			title: __( 'Structure', 'blubiq' ),
			info: __(
				'An empty section, or one with flexbox columns or rows of containers already set up, as in Elementor: then you drag widgets into it. On mobile the columns stack one under the other.',
				'blubiq'
			),
		},
		{
			key: 'template',
			icon: 'layout-template',
			title: __( 'Import template', 'blubiq' ),
			info: email
				? __(
						'Ready-made email sections (headers, hero, products, footers), global blocks or an external template from a .json or .zip file. You add them to the email body and then edit them.',
						'blubiq'
					)
				: __(
						'Whole pages, global blocks and ready-made sections, with the site’s colors and fonts, or an external template from a .json or .zip file. You add them at the end of the page and then edit them.',
						'blubiq'
					),
		},
		...( editorConfig()?.mcp
			? [
					{
						key: 'ai' as const,
						icon: 'sparkles',
						title: __( 'AI (MCP)', 'blubiq' ),
						info: email
							? __(
									'You connect Claude to the site with MCP and ask it in plain language to build or change the email template. It works on a draft and every change can be undone.',
									'blubiq'
								)
							: __(
									'You connect Claude to the site with MCP and ask it in plain language to build or change the page. It works on a draft and every change can be undone.',
									'blubiq'
								),
					},
				]
			: [] ),
	];
	
	const [ at ] = useState( insertIndex );
	const fromSection = useEditorStore( ( s ) => s.addIndex !== null );
	
	
	const done = () => {
		getEditorStore().getState().setAddSlot( null );
		onClose();
	};
	return (
		<Modal
			title={
				email
					? __( 'Add to the email body', 'blubiq' )
					: __( 'Add to the page', 'blubiq' )
			}
			className="zz-modal zz-add"
			size="large"
			onRequestClose={ onClose }
		>
			<div
				className="zz-add__options"
				role="tablist"
				aria-label={ __( 'What to add', 'blubiq' ) }
			>
				{ options.map( ( option ) => (
					<div
						key={ option.key }
						className={ `zz-add__option${
							choice === option.key ? ' is-active' : ''
						}` }
					>
						<button
							type="button"
							role="tab"
							id={ `${ id }-${ option.key }` }
							aria-selected={ choice === option.key }
							aria-controls={ `${ id }-panel` }
							className="zz-add__tab"
							onClick={ () => setChoice( option.key ) }
						>
							<span className="zz-add__icon">
								<Icon name={ option.icon } size={ 20 } />
							</span>
							{ option.title }
						</button>
						<InfoTip
							text={ option.info }
							label={ sprintf(
								/* translators: %s: Option name, e.g. Layout. */
								__( 'What it does: %s', 'blubiq' ),
								option.title
							) }
						/>
					</div>
				) ) }
			</div>
			<div
				
				key={ choice }
				id={ `${ id }-panel` }
				role="tabpanel"
				aria-labelledby={ `${ id }-${ choice }` }
				className="zz-add__body"
			>
				{ choice === 'structure' && (
					<div className="zz-add__panel">
						<p className="zz-add__text">
							{ fromSection
								? __(
										'Choose an empty section, columns or rows: the section is added in the space you opened on the page.',
										'blubiq'
									)
								: __(
										'Choose an empty section, columns or rows: the section is added at the end of the page.',
										'blubiq'
									) }
						</p>
						<ul className="zz-add__structures">
							{ structures().map( ( structure, index ) => (
								<li
									key={ structure.key }
									className="zz-add__rise"
									style={
										{ '--zz-i': index } as CSSProperties
									}
								>
									<Tooltip text={ structure.label }>
										<button
											type="button"
											className="zz-add__structure"
											
											aria-label={ structure.label }
											onClick={ () => {
												done();
												void insertStructure(
													structure,
													at
												).catch( () => {} );
											} }
										>
											<StructureDiagram
												structure={ structure }
											/>
										</button>
									</Tooltip>
								</li>
							) ) }
						</ul>
					</div>
				) }
				{ choice === 'template' && (
					<TemplatePanel
						onDone={ done }
						onClose={ onClose }
						at={ at }
					/>
				) }
				{ choice === 'ai' && <AiPanel at={ at } /> }
			</div>
		</Modal>
	);
}
