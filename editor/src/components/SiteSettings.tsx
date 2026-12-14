







import { useEffect, useState } from 'react';
import { area } from '../api/current';
import type { SiteIdentity } from '../api/types';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __, _x } from '../i18n';
import { chooseMedia } from '../inspector/media';
import { useEditorStore } from '../store';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import { DesignPanel, type DesignSection } from './DesignPanel';
import { ScrollTopSettings } from './ScrollTopSettings';
import { SmoothScrollSettings } from './SmoothScrollSettings';
import {
	CursorSettings,
	GlowSettings,
	PressSettings,
	ReadingBarSettings,
} from './EffectsSettings';
import { CustomCodeSettings } from './CustomCodeSettings';
import { ClassManager } from '../classes/ClassManager';
import { LabelWithHelp } from '../ui/InfoTip';
import { SlideViews } from '../ui/SlideViews';
import { canIdentity, editorConfig } from '../config';

interface SitePage {
	key: string;
	icon: string;
	title: string;
	 
	sections?: DesignSection[];
}

const groups = (): { title: string; pages: SitePage[] }[] => [
	{
		title: _x( 'Design system', 'site settings wording', 'blubiq' ),
		pages: [
			{
				key: 'colors',
				icon: 'palette',
				title: __( 'Global colors', 'blubiq' ),
				sections: [ 'colors' ],
			},
			{
				key: 'fonts',
				icon: 'type',
				title: __( 'Global fonts', 'blubiq' ),
				
				sections: [ 'fonts' ],
			},
			{
				key: 'kits',
				icon: 'sparkles',
				title: __( 'Style kits', 'blubiq' ),
				sections: [ 'kits' ],
			},
			
			...( editorConfig()?.canTheme
				? [
						{
							key: 'classes',
							icon: 'layers',
							title: __( 'Global classes', 'blubiq' ),
						},
						{
							key: 'variables',
							icon: 'sliders',
							title: __( 'Variables', 'blubiq' ),
							sections: [ 'variables' as const ],
						},
					]
				: [] ),
		],
	},
	{
		title: __( 'Theme style', 'blubiq' ),
		pages: [
			{
				key: 'typography',
				icon: 'heading',
				
				
				title: __( 'Typography', 'blubiq' ),
				sections: [ 'body', 'links', 'scale' ],
			},
			{
				key: 'buttons',
				icon: 'mouse-pointer-click',
				title: __( 'Buttons', 'blubiq' ),
				sections: [ 'buttons' ],
			},
			{
				key: 'images',
				icon: 'image',
				title: __( 'Images', 'blubiq' ),
				sections: [ 'images' ],
			},
			{
				key: 'fields',
				icon: 'text-cursor-input',
				title: __( 'Form fields', 'blubiq' ),
				sections: [ 'fields' ],
			},
		],
	},
	
	
	...( editorConfig()?.canTheme
		? [
				{
					title: __( 'Global effects', 'blubiq' ),
					pages: [
						{
							key: 'scroll-top',
							icon: 'chevron-up',
							title: __( 'Back to top', 'blubiq' ),
						},
						{
							key: 'smooth-scroll',
							icon: 'move-vertical',
							title: __( 'Scroll effect', 'blubiq' ),
						},
						{
							key: 'cursor',
							icon: 'cursor',
							title: __( 'Custom cursor', 'blubiq' ),
						},
						{
							key: 'reading-bar',
							icon: 'book',
							title: __( 'Reading progress bar', 'blubiq' ),
						},
						
						{
							key: 'glow',
							icon: 'sparkles',
							title: __( 'Light on cards', 'blubiq' ),
						},
						{
							key: 'press',
							icon: 'pointer',
							title: __( 'Press on click', 'blubiq' ),
						},
						
						{
							key: 'page-transition',
							icon: 'arrow-right-left',
							title: __( 'Page transitions', 'blubiq' ),
							
							sections: [ 'transition' as const ],
						},
					],
				},
			]
		: [] ),
	{
		title: __( 'Settings', 'blubiq' ),
		pages: [
			
			...( canIdentity()
				? [
						{
							key: 'identity',
							icon: 'globe',
							title: __( 'Site identity', 'blubiq' ),
						},
					]
				: [] ),
			{
				key: 'layout',
				icon: 'layout-template',
				title: _x( 'Layout', 'site settings, English term', 'blubiq' ),
				sections: [ 'layout' ],
			},
			
			{
				key: 'background',
				icon: 'paint-bucket',
				title: __( 'Background', 'blubiq' ),
				sections: [ 'background' ],
			},
			{
				key: 'breakpoints',
				icon: 'monitor',
				title: __( 'Responsiveness', 'blubiq' ),
				sections: [ 'breakpoints' ],
			},
			
			...( editorConfig()?.canTheme
				? [
						
						{
							key: 'lightbox',
							icon: 'scan-eye',
							title: __( 'Lightbox', 'blubiq' ),
							sections: [ 'lightbox' as const ],
						},
						
						{
							key: 'custom-code',
							icon: 'code',
							title: __( 'Custom code', 'blubiq' ),
						},
					]
				: [] ),
		],
	},
];

type WpSettings = SiteIdentity;

 
function useMediaUrl( id: number | null | undefined ): string {
	const [ url, setUrl ] = useState( '' );
	useEffect( () => {
		if ( ! id ) {
			setUrl( '' );
			return;
		}
		let active = true;
		Promise.resolve()
			.then( () => area( 'media' ).url( id ) )
			.then( ( found ) => active && setUrl( found ) )
			.catch( () => active && setUrl( '' ) );
		return () => {
			active = false;
		};
	}, [ id ] );
	return url;
}

function ImagePick( {
	label,
	help,
	id,
	onChange,
}: {
	label: string;
	help: string;
	id: number | null | undefined;
	onChange: ( id: number | null ) => void;
} ) {
	const url = useMediaUrl( id );
	return (
		<div className="zz-site__image">
			<span className="zz-field__label">
				<LabelWithHelp label={ label } help={ help } />
			</span>
			<div className="zz-site__image-row">
				<span className="zz-site__thumb">
					{ url ? (
						<img src={ url } alt="" />
					) : (
						<Icon name="image" size={ 20 } />
					) }
				</span>
				<Button
					variant="secondary"
					size="compact"
					onClick={ () =>
						void chooseMedia( label ).then(
							( picked ) => picked && onChange( picked.id )
						)
					}
				>
					{ id ? __( 'Change', 'blubiq' ) : __( 'Choose', 'blubiq' ) }
				</Button>
				{ !! id && (
					<Button
						variant="tertiary"
						size="compact"
						isDestructive
						onClick={ () => onChange( null ) }
					>
						{ __( 'Remove', 'blubiq' ) }
					</Button>
				) }
			</div>
		</div>
	);
}

 
function SiteIdentity() {
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const [ saved, setSaved ] = useState< WpSettings | null >( null );
	const [ draft, setDraft ] = useState< WpSettings | null >( null );
	const [ error, setError ] = useState< string | null >( null );
	const [ saving, setSaving ] = useState( false );
	useEffect( () => {
		Promise.resolve()
			.then( () => area( 'site' ).identity() )
			.then( ( settings ) => {
				setSaved( settings );
				setDraft( settings );
			} )
			.catch( ( e: { message?: string } ) =>
				setError( e.message ?? __( 'Network error.', 'blubiq' ) )
			);
	}, [] );
	if ( error ) {
		return (
			<Notice status="error" isDismissible={ false }>
				{ error }
			</Notice>
		);
	}
	if ( ! draft || ! saved ) {
		return null;
	}
	const dirty = JSON.stringify( draft ) !== JSON.stringify( saved );
	const change = ( patch: Partial< WpSettings > ) =>
		setDraft( { ...draft, ...patch } );
	return (
		<div className="zz-design">
			<section className="zz-style__group">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Site name', 'blubiq' ) }
					value={ draft.title }
					onChange={ ( title ) => change( { title } ) }
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={
						
						<LabelWithHelp
							label={ __( 'Tagline', 'blubiq' ) }
							help={ __(
								'A short sentence about what the site does; some themes show it under the name.',
								'blubiq'
							) }
						/>
					}
					value={ draft.description }
					onChange={ ( description ) => change( { description } ) }
				/>
				{ 'site_logo' in saved && (
					<ImagePick
						label={ __( 'Logo', 'blubiq' ) }
						help={ __(
							'The site logo, used by the Logo widget and the header.',
							'blubiq'
						) }
						id={ draft.site_logo }
						onChange={ ( id ) => change( { site_logo: id ?? 0 } ) }
					/>
				) }
				{ 'site_icon' in saved && (
					<ImagePick
						label={ __( 'Site icon', 'blubiq' ) }
						help={ __(
							'The icon in the browser tab and on phones: square, at least 512 × 512 px.',
							'blubiq'
						) }
						id={ draft.site_icon }
						onChange={ ( id ) => change( { site_icon: id ?? 0 } ) }
					/>
				) }
			</section>
			<div className="zz-design__actions">
				<Button
					variant="tertiary"
					disabled={ ! dirty || saving }
					onClick={ () => setDraft( saved ) }
				>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					disabled={ ! dirty || saving }
					isBusy={ saving }
					onClick={ async () => {
						setSaving( true );
						try {
							const next =
								await area( 'site' ).saveIdentity( draft );
							setSaved( next );
							setDraft( next );
							showNotice(
								__( 'Site identity saved.', 'blubiq' ),
								3000
							);
						} catch ( e ) {
							setError(
								( e as { message?: string } ).message ??
									__( 'Network error.', 'blubiq' )
							);
						} finally {
							setSaving( false );
						}
					} }
				>
					{ __( 'Save', 'blubiq' ) }
				</Button>
			</div>
		</div>
	);
}





export function SiteSettings() {
	const page = useEditorStore( ( s ) => s.siteSettings );
	const all = groups();
	const pages = all.flatMap( ( group ) => group.pages );
	const current = pages.find( ( item ) => item.key === page );
	return (
		<SlideViews
			className="zz-site-slide"
			view={ current?.key ?? 'menu' }
			order={ [ 'menu', ...pages.map( ( item ) => item.key ) ] }
		>
			<SiteSettingsView current={ current } all={ all } />
		</SlideViews>
	);
}

function SiteSettingsView( {
	current,
	all,
}: {
	current: SitePage | undefined;
	all: ReturnType< typeof groups >;
} ) {
	const open = useEditorStore( ( s ) => s.openSiteSettings );
	if ( current ) {
		return (
			<div className="zz-site">
				<div className="zz-inspector__bar">
					<Tooltip text={ __( 'Back to site settings', 'blubiq' ) }>
						<Button
							className="zz-inspector__back"
							icon={ <Icon name="arrow-left" /> }
							aria-label={ __(
								'Back to site settings',
								'blubiq'
							) }
							onClick={ () => open( '' ) }
						/>
					</Tooltip>
					<h2 className="zz-site__heading">{ current.title }</h2>
				</div>
				<div className="zz-site__body">
					{ current.sections && (
						<DesignPanel only={ current.sections } />
					) }
					{ current.key === 'scroll-top' && <ScrollTopSettings /> }
					{ current.key === 'smooth-scroll' && (
						<SmoothScrollSettings />
					) }
					{ current.key === 'cursor' && <CursorSettings /> }
					{ current.key === 'reading-bar' && <ReadingBarSettings /> }
					{ current.key === 'glow' && <GlowSettings /> }
					{ current.key === 'press' && <PressSettings /> }
					{ current.key === 'identity' && <SiteIdentity /> }
					{ current.key === 'custom-code' && <CustomCodeSettings /> }
					{ current.key === 'classes' && <ClassManager /> }
				</div>
			</div>
		);
	}
	return (
		<div className="zz-site">
			<div className="zz-inspector__bar">
				<Tooltip text={ __( 'Close site settings', 'blubiq' ) }>
					<Button
						className="zz-inspector__back"
						icon={ <Icon name="arrow-left" /> }
						aria-label={ __( 'Close site settings', 'blubiq' ) }
						onClick={ () => open( null ) }
					/>
				</Tooltip>
				<h2 className="zz-site__heading">
					{ __( 'Site settings', 'blubiq' ) }
				</h2>
			</div>
			<div className="zz-site__body">
				{ all.map( ( group ) => (
					<section key={ group.title } className="zz-site__group">
						<h3 className="zz-site__group-title">
							{ group.title }
						</h3>
						<ul className="zz-site__menu">
							{ group.pages.map( ( item ) => (
								<li key={ item.key }>
									<button
										type="button"
										className="zz-site__item"
										onClick={ () => open( item.key ) }
									>
										<span className="zz-site__icon">
											<Icon
												name={ item.icon }
												size={ 18 }
											/>
										</span>
										<span className="zz-site__label">
											{ item.title }
										</span>
										<Icon
											name="chevron-right"
											size={ 16 }
										/>
									</button>
								</li>
							) ) }
						</ul>
					</section>
				) ) }
			</div>
		</div>
	);
}
