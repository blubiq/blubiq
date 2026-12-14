




import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { Notice } from '../ui/Notice';
import { TextControl } from '../ui/TextControl';
import { __ } from '../i18n';
import {
	type CustomBreakpoint,
	customKeyFor,
	customLabelError,
	customRangeError,
} from '../document/responsive';
import { getEditorStore, useEditorStore } from '../store';

interface Props {
	 
	width: number | null;
	existing: CustomBreakpoint[];
	onClose: () => void;
	 
	onCreated: ( key: string ) => void;
}

 
function pixels( text: string ): number | null {
	const clean = text.trim();
	if ( clean === '' ) {
		return null;
	}
	return /^\d+$/.test( clean ) ? Number( clean ) : Number.NaN;
}

export function NewBreakpointModal( {
	width,
	existing,
	onClose,
	onCreated,
}: Props ) {
	const tokens = useEditorStore( ( s ) => s.library.tokens?.tokens );
	const saveTokens = useEditorStore( ( s ) => s.saveTokens );
	const [ label, setLabel ] = useState( '' );
	const [ from, setFrom ] = useState( width ? String( width ) : '' );
	const [ to, setTo ] = useState( '' );
	const [ saving, setSaving ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );

	const create = async () => {
		const fromValue = pixels( from );
		const toValue = pixels( to );
		const invalid =
			Number.isNaN( fromValue ) || Number.isNaN( toValue )
				? __( 'Widths are whole numbers, in pixels.', 'blubiq' )
				: ( customLabelError( label, existing ) ??
					customRangeError( fromValue, toValue ) );
		if ( invalid || ! tokens ) {
			setError(
				invalid ?? __( 'The tokens aren’t loaded yet.', 'blubiq' )
			);
			return;
		}
		const clean = label.replace( /\s+/g, ' ' ).trim();
		const key = customKeyFor(
			clean,
			existing.map( ( def ) => def.key )
		);
		setSaving( true );
		setError( null );
		const saved = await saveTokens( {
			...tokens,
			breakpoints: {
				...tokens.breakpoints,
				custom: [
					...( tokens.breakpoints?.custom ?? [] ),
					{
						key,
						label: clean,
						from: fromValue as number | null,
						to: toValue as number | null,
					},
				],
			},
		} );
		setSaving( false );
		if ( saved ) {
			onCreated( key );
		} else {
			
			setError(
				getEditorStore().getState().error ??
					__( 'I couldn’t save the breakpoint.', 'blubiq' )
			);
		}
	};

	return (
		<Modal
			title={ __( 'New breakpoint', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-new-breakpoint"
		>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<p className="zz-new-breakpoint__help">
				{ __(
					'Styles written for this breakpoint only apply within the range, without inheriting from the other devices. Specify at least one width.',
					'blubiq'
				) }
			</p>
			<TextControl
				__next40pxDefaultSize
				__nextHasNoMarginBottom
				label={ __( 'Name', 'blubiq' ) }
				value={ label }
				maxLength={ 30 }
				onChange={ setLabel }
			/>
			<div className="zz-new-breakpoint__range">
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'From (px)', 'blubiq' ) }
					type="number"
					min={ 1 }
					max={ 10000 }
					value={ from }
					onChange={ setFrom }
				/>
				<TextControl
					__next40pxDefaultSize
					__nextHasNoMarginBottom
					label={ __( 'To (px)', 'blubiq' ) }
					type="number"
					min={ 1 }
					max={ 10000 }
					value={ to }
					onChange={ setTo }
				/>
			</div>
			<div className="zz-popup-settings__footer">
				<Button variant="tertiary" onClick={ onClose }>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ saving }
					disabled={ saving }
					onClick={ () => void create() }
				>
					{ __( 'Create', 'blubiq' ) }
				</Button>
			</div>
		</Modal>
	);
}
