import { useEffect, useMemo, useRef, useState } from 'react';
import { Popover } from '../ui/Popover';
import { __, sprintf } from '../i18n';
import type { InlineKind } from '../canvas/inline';
import type { Rect } from '../canvas/useNodeRect';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import {
	activeTextFormats,
	around,
	textTool,
	type TextFormat,
	type TextTool,
} from '../ui/textFormat';
import { TextColorMenu, tokenTextColors } from '../ui/TextColorMenu';
import {
	ALIGN_ROW,
	BLOCK_FORMATS,
	FIRST_ROW,
	SECOND_ROW,
	SPECIAL_CHARS,
} from '../ui/RichText';
import { useEditorStore } from '../store';
import { attributeTip, PlaceholderMenu } from '../email/PlaceholderMenu';

type ToolKey = TextTool[ 'key' ];

interface TextToolbarProps {
	rect: Rect | null;
	kind: InlineKind;
	 
	apply: ( key: Exclude< ToolKey, 'link' > ) => void;
	format: ( command: string, value?: string ) => void;
	 
	onLink: () => void;
	doc: Document | null;
	 
	root?: HTMLElement | null;
	 
	scale?: number;
	 
	onColor?: ( color: string, range: Range | null ) => void;
	 
	onHighlight?: ( color: string, range: Range | null ) => void;
	 
	onBlock?: ( tag: string, range: Range | null ) => void;
	 
	onImage?: () => void;
	 
	onHold?: ( on: boolean ) => void;
	 
	onInsert?: ( text: string, range: Range | null ) => void;
}

 
const MORE_KEY = 'zz-richtext-more';

const readMore = (): boolean => {
	try {
		return window.localStorage.getItem( MORE_KEY ) === '1';
	} catch {
		return false;
	}
};

type MenuKey = '' | 'format' | 'color' | 'mark' | 'attr' | 'chars';










export function TextToolbar( props: TextToolbarProps ) {
	const {
		rect,
		kind,
		apply,
		format,
		onLink,
		doc,
		root,
		scale = 1,
		onColor,
		onHighlight,
		onBlock,
		onImage,
		onHold,
		onInsert,
	} = props;
	
	const tokens = useEditorStore( ( st ) => st.library.tokens?.tokens );
	const colors = useMemo( () => tokenTextColors( tokens ), [ tokens ] );
	const [ menu, setMenu ] = useState< MenuKey >( '' );
	const [ more, setMore ] = useState( readMore );
	const [ active, setActive ] = useState<
		Partial< Record< TextFormat, boolean > >
	>( {} );
	const [ block, setBlock ] = useState( 'p' );
	const anchors = useRef< Partial< Record< MenuKey, HTMLElement | null > > >(
		{}
	);
	const range = useRef< Range | null >( null );

	
	useEffect( () => {
		if ( ! doc || ! root ) {
			return;
		}
		const refresh = () => {
			setActive( activeTextFormats( root ) );
			const heading = around( root, 'h2, h3, h4, h5, h6' );
			setBlock( heading ? heading.tagName.toLowerCase() : 'p' );
		};
		refresh();
		doc.addEventListener( 'selectionchange', refresh );
		return () => doc.removeEventListener( 'selectionchange', refresh );
	}, [ doc, root ] );

	if ( ! rect || kind === 'plain' ) {
		return null;
	}
	const isBlock = kind === 'block';

	const remember = () => {
		const selection = doc?.getSelection();
		range.current = selection?.rangeCount
			? selection.getRangeAt( 0 ).cloneRange()
			: null;
	};
	const close = () => {
		setMenu( '' );
		onHold?.( false );
	};
	const open = ( key: MenuKey ) => {
		if ( menu === key ) {
			close();
			return;
		}
		remember();
		onHold?.( true );
		setMenu( key );
	};
	const toggleMore = () => {
		const next = ! more;
		setMore( next );
		try {
			window.localStorage.setItem( MORE_KEY, next ? '1' : '0' );
		} catch {
			
		}
	};
	
	
	const keep = ( event: React.MouseEvent ) => {
		const target = event.target as Element | null;
		if (
			target?.closest(
				'input, textarea, select, [contenteditable], .components-popover'
			)
		) {
			return;
		}
		event.preventDefault();
	};
	const link = () => {
		const inLink = doc
			?.getSelection()
			?.anchorNode?.parentElement?.closest( 'a' );
		if ( inLink ) {
			format( 'unlink' );
			return;
		}
		
		onLink();
	};

	const button = (
		key: string,
		icon: string,
		label: string,
		onClick: () => void,
		pressed?: boolean,
		menuKey?: MenuKey
	) => (
		<Tooltip key={ key } text={ label } side="top">
			<button
				ref={
					menuKey
						? ( el ) => {
								anchors.current[ menuKey ] = el;
							}
						: undefined
				}
				type="button"
				className="zz-text-toolbar__tool"
				aria-label={ label }
				aria-pressed={ pressed }
				aria-haspopup={ menuKey ? 'dialog' : undefined }
				aria-expanded={ menuKey ? menu === menuKey : undefined }
				onClick={ onClick }
			>
				<Icon name={ icon } size={ 16 } />
			</button>
		</Tooltip>
	);

	const sep = ( key: string ) => (
		<span key={ key } className="zz-text-toolbar__sep" aria-hidden="true" />
	);

	const tools = ( row: Array< ToolKey | 'sep' > ) =>
		row
			.map( ( key ) => ( key === 'sep' ? key : textTool( key ) ) )
			.filter(
				( tool ): tool is TextTool | 'sep' =>
					!! tool && ( tool === 'sep' || isBlock || ! tool.block )
			)
			.map( ( tool, i ) =>
				tool === 'sep'
					? sep( `sep-${ i }` )
					: button(
							tool.key,
							tool.icon,
							tool.keys
								? `${ tool.label } (${ tool.keys })`
								: tool.label,
							() =>
								tool.key === 'link'
									? link()
									: apply(
											tool.key as Exclude<
												ToolKey,
												'link'
											>
										),
							tool.key in active
								? !! active[ tool.key as TextFormat ]
								: undefined
						)
			);

	const popover = (
		key: MenuKey,
		className: string,
		body: React.ReactNode
	) =>
		menu === key && (
			<Popover
				anchor={ anchors.current[ key ] ?? undefined }
				placement="bottom-start"
				offset={ 8 }
				className={ className }
				onClose={ close }
			>
				{ body }
			</Popover>
		);

	const current =
		BLOCK_FORMATS.find( ( item ) => item.tag === block ) ??
		BLOCK_FORMATS[ 0 ];
	const height = more ? 84 : 44;

	return (
		<div
			className={ `zz-text-toolbar${ more ? ' is-more' : '' }` }
			style={ {
				top: Math.max( 4, rect.top - height / scale ),
				left: rect.left,
				scale: String( 1 / scale ),
			} }
			onMouseDown={ keep }
			role="toolbar"
			aria-label={ __( 'Text formatting', 'blubiq' ) }
		>
			<div className="zz-text-toolbar__row">
				{ isBlock && onBlock && (
					<>
						<Tooltip
							text={ __( 'Block format', 'blubiq' ) }
							side="top"
						>
							<button
								ref={ ( el ) => {
									anchors.current.format = el;
								} }
								type="button"
								className="zz-text-toolbar__format"
								aria-haspopup="listbox"
								aria-expanded={ menu === 'format' }
								aria-label={ sprintf(
									/* translators: %s: Block format, e.g. Paragraph. */
									__( 'Format: %s', 'blubiq' ),
									current.label
								) }
								onClick={ () => open( 'format' ) }
							>
								<span>{ current.label }</span>
								<Icon name="chevron-down" size={ 14 } />
							</button>
						</Tooltip>
						{ popover(
							'format',
							'zz-text-toolbar__popover',
							<ul
								className="zz-text-toolbar__list"
								role="listbox"
							>
								{ BLOCK_FORMATS.map( ( item ) => (
									<li
										key={ item.tag }
										role="option"
										aria-selected={ item.tag === block }
									>
										<button
											type="button"
											className={ `zz-richtext__option is-${ item.tag }` }
											onMouseDown={ ( event ) =>
												event.preventDefault()
											}
											onClick={ () => {
												setMenu( '' );
												onBlock(
													item.tag,
													range.current
												);
											} }
										>
											<span>{ item.label }</span>
										</button>
									</li>
								) ) }
							</ul>
						) }
						{ sep( 'format-sep' ) }
					</>
				) }
				{ tools( FIRST_ROW ) }
				{ onColor && (
					<>
						{ sep( 'color-sep' ) }
						{ button(
							'color',
							'palette',
							__( 'Text color', 'blubiq' ),
							() => open( 'color' ),
							menu === 'color',
							'color'
						) }
						{ popover(
							'color',
							'zz-textcolor-popover',
							<TextColorMenu
								colors={ colors }
								onPick={ ( value ) => {
									setMenu( '' );
									onColor( value, range.current );
								} }
							/>
						) }
					</>
				) }
				{ onHighlight && (
					<>
						{ button(
							'mark',
							'text-mark',
							__( 'Highlight color', 'blubiq' ),
							() => open( 'mark' ),
							menu === 'mark' || !! active.mark,
							'mark'
						) }
						{ popover(
							'mark',
							'zz-textcolor-popover',
							<TextColorMenu
								colors={ colors }
								initial="#fff3a3"
								remove={ __(
									'Remove the highlight',
									'blubiq'
								) }
								onPick={ ( value ) => {
									setMenu( '' );
									onHighlight( value, range.current );
								} }
							/>
						) }
					</>
				) }
				{ onInsert && (
					<>
						{ button(
							'attr',
							'braces',
							attributeTip(),
							() => open( 'attr' ),
							menu === 'attr',
							'attr'
						) }
						{ popover(
							'attr',
							'zz-placeholder-popover',
							<PlaceholderMenu
								onPick={ ( text ) => {
									setMenu( '' );
									onInsert( text, range.current );
								} }
							/>
						) }
					</>
				) }
				<span className="zz-text-toolbar__end">
					{ button(
						'more',
						'ellipsis',
						more
							? __( 'Collapse the toolbar', 'blubiq' )
							: __( 'Expand the toolbar', 'blubiq' ),
						toggleMore,
						more
					) }
				</span>
			</div>
			{ more && (
				<div className="zz-text-toolbar__row zz-view-in">
					{ isBlock && (
						<>
							{ tools( ALIGN_ROW ) }
							{ onImage &&
								button(
									'image',
									'image',
									__(
										'Image: it’s saved to the media library, then one click adjusts it like in Word',
										'blubiq'
									),
									onImage
								) }
							{ sep( 'align-sep' ) }
						</>
					) }
					{ tools( SECOND_ROW ) }
					{ sep( 'chars-sep' ) }
					{ button(
						'chars',
						'text-special',
						__( 'Special characters', 'blubiq' ),
						() => open( 'chars' ),
						menu === 'chars',
						'chars'
					) }
					{ popover(
						'chars',
						'zz-text-toolbar__popover',
						<div
							className="zz-richtext__chars"
							role="group"
							aria-label={ __( 'Special characters', 'blubiq' ) }
						>
							{ SPECIAL_CHARS.map( ( char ) => (
								<button
									key={ char }
									type="button"
									onMouseDown={ ( event ) =>
										event.preventDefault()
									}
									onClick={ () => {
										close();
										format( 'insertText', char );
									} }
								>
									{ char }
								</button>
							) ) }
						</div>
					) }
					{ tools( [ 'clear', 'sep', 'undo', 'redo' ] ) }
				</div>
			) }
		</div>
	);
}
