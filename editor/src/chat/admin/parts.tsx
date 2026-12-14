




import { type CSSProperties, useEffect, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __ } from '../../i18n';
import { Select } from '../../ui/Select';
import { colorName } from '../../design/colorChoices';
import { errorText } from '../../pixels/admin/ui';
import { chatAdminApi } from './api';
import type { ChatSettings, ChatState, IconInfo, SaveResult } from './types';











export function ChannelIcon( {
	icon,
	size = 36,
	color,
}: {
	icon: IconInfo | undefined;
	size?: number;
	color?: string;
} ) {
	if ( ! icon ) {
		return null;
	}
	const style = {
		width: size,
		height: size,
		...( icon.bg ? { background: icon.bg } : {} ),
		...( icon.fg ? { color: icon.fg } : {} ),
		...( ! icon.bg && color ? { background: color, color: '#fff' } : {} ),
	};
	return (
		<span
			className={ `zz-chat-ico${ icon.brand ? ' is-brand' : '' }${
				icon.bg === '#ffffff' ? ' is-multi' : ''
			}` }
			style={ style }
			aria-hidden="true"

			dangerouslySetInnerHTML={ { __html: icon.svg } }
		/>
	);
}










export function useDraft< K extends keyof ChatSettings >(
	initial: ChatSettings[ K ],
	onDirty: ( dirty: boolean ) => void,
	onPreview: ( draft: Partial< ChatSettings > | null ) => void,
	section: K
) {
	const [ draft, setDraft ] = useState( initial );
	useEffect( () => setDraft( initial ), [ initial ] );
	const dirty = JSON.stringify( draft ) !== JSON.stringify( initial );
	useEffect( () => onDirty( dirty ), [ dirty, onDirty ] );
	useEffect( () => {
		onPreview(
			dirty ? ( { [ section ]: draft } as Partial< ChatSettings > ) : null
		);
	}, [ draft, dirty, onPreview, section ] );
	
	useEffect( () => () => onPreview( null ), [ onPreview ] );
	return [ draft, setDraft, dirty ] as const;
}







export function useSave(
	onState: ( state: ChatState ) => void,
	okText: string
) {
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< SaveResult | null >( null );
	const save = async (
		changes: Partial< ChatSettings >
	): Promise< ChatState | null > => {
		setBusy( true );
		setResult( null );
		try {
			const response = await chatAdminApi.save( changes );
			onState( response.state );
			setResult( {
				status: response.warnings.length ? 'warning' : 'success',
				messages: [ okText, ...response.warnings ],
			} );
			return response.state;
		} catch ( error ) {
			setResult( { status: 'error', messages: [ errorText( error ) ] } );
			return null;
		} finally {
			setBusy( false );
		}
	};
	return { busy, result, save };
}

 
const isHex = ( value: string ) =>
	/^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test( value );











export function widgetColors(
	widget: { background: string; color: string },
	colors: ChatState[ 'colors' ]
): CSSProperties {
	const hex = ( value: string ) =>
		isHex( value )
			? value
			: ( colors.find( ( color ) => color.value === value )?.color ??
				'' );
	const vars: Record< string, string > = {};
	if ( hex( widget.background ) ) {
		vars[ '--zz-chat-w-bg' ] = hex( widget.background );
	}
	if ( hex( widget.color ) ) {
		vars[ '--zz-chat-w-fg' ] = hex( widget.color );
	}
	return vars as CSSProperties;
}












export function ColorField( {
	label,
	value,
	colors,
	onChange,
	empty,
}: {
	label: string;
	value: string;
	colors: ChatState[ 'colors' ];
	onChange: ( value: string ) => void;
	empty?: string;
} ) {
	const custom = isHex( value );
	const [ hex, setHex ] = useState( custom ? value : '' );
	useEffect( () => {
		if ( isHex( value ) ) {
			setHex( value );
		}
	}, [ value ] );
	const options = [
		...( empty !== undefined ? [ { value: '', label: empty } ] : [] ),
		...colors.map( ( color ) => ( {
			value: color.value,
			
			label:
				color.label && color.label !== color.value
					? color.label
					: colorName( color.value ),
			dot: color.color,
		} ) ),
		{
			value: '#custom',
			label: __( 'Custom…', 'blubiq' ),
			dot: custom ? value : undefined,
		},
	];
	return (
		<div className="zz-chat-color">
			<Select
				label={ label }
				value={ custom ? '#custom' : value }
				options={ options }
				onChange={ ( next ) =>
					onChange( next === '#custom' ? hex || '#25d366' : next )
				}
			/>
			{ custom && (
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'Color code', 'blubiq' ) }
					value={ hex }
					placeholder="#25d366"
					onChange={ ( text ) => {
						setHex( text );
						if ( isHex( text ) ) {
							onChange( text.toLowerCase() );
						}
					} }
				/>
			) }
		</div>
	);
}

interface MediaFrame {
	on: ( event: string, callback: () => void ) => void;
	open: () => void;
	state: () => {
		get: ( key: string ) => {
			first: () => { toJSON: () => { url?: string } };
		};
	};
}











export function MediaField( {
	label,
	help,
	value,
	onChange,
}: {
	label: string;
	help?: string;
	value: string;
	onChange: ( value: string ) => void;
} ) {
	const media = (
		window as Window & {
			wp?: {
				media?: ( options: Record< string, unknown > ) => MediaFrame;
			};
		}
	 ).wp?.media;
	const choose = () => {
		if ( ! media ) {
			return;
		}
		const frame = media( {
			title: label,
			library: { type: 'image' },
			multiple: false,
		} );
		frame.on( 'select', () => {
			const url = frame.state().get( 'selection' ).first().toJSON().url;
			if ( url ) {
				onChange( url );
			}
		} );
		frame.open();
	};
	return (
		<div className="zz-chat-media">
			{ value && (
				<img
					className="zz-chat-media__thumb"
					src={ value }
					alt=""
					width={ 44 }
					height={ 44 }
				/>
			) }
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ label }
				help={ help }
				value={ value }
				placeholder="https://"
				onChange={ onChange }
			/>
			<div className="zz-chat-media__actions">
				{ media && (
					<Button variant="secondary" onClick={ choose }>
						{ __( 'Choose', 'blubiq' ) }
					</Button>
				) }
				{ value && (
					<Button variant="tertiary" onClick={ () => onChange( '' ) }>
						{ __( 'Remove', 'blubiq' ) }
					</Button>
				) }
			</div>
		</div>
	);
}








export const whole = ( text: string, min: number, max: number ): number =>
	Math.max( min, Math.min( max, parseInt( text, 10 ) || min ) );
