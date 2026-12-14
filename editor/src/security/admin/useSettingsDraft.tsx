





import { useEffect, useMemo, useState } from 'react';
import { __ } from '../../i18n';
import { FloatingSaveBar, type SaveBarResult } from '../../ui/SaveBar';
import { errorText, securityApi } from './api';
import type { SecuritySettings, SettingsState } from './types';

export type Section = keyof SecuritySettings;

 
export type SetSection = < K extends Section >(
	section: K,
	changes: Partial< SecuritySettings[ K ] >
) => void;







export const changedSections = (
	draft: SecuritySettings,
	saved: SecuritySettings
): Section[] =>
	( Object.keys( draft ) as Section[] ).filter(
		( key ) =>
			JSON.stringify( draft[ key ] ) !== JSON.stringify( saved[ key ] )
	);








export const int = ( raw: string, max: number ): number =>
	Math.min( max, Math.max( 0, parseInt( raw, 10 ) || 0 ) );

 
export const emailProblem = ( value: string ): string | null =>
	/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test( value )
		? null
		: __( 'It is not an email address.', 'blubiq' );











export function useSettingsDraft( {
	state,
	onState,
	onDirty,
	label,
	text,
}: {
	state: SettingsState;
	onState: ( state: SettingsState ) => void;
	onDirty: ( dirty: boolean ) => void;
	label: string;
	text: string;
} ) {
	const saved = state.settings;
	const [ draft, setDraft ] = useState< SecuritySettings >( saved );
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< SaveBarResult | null >( null );
	const sections = useMemo(
		() => changedSections( draft, saved ),
		[ draft, saved ]
	);
	const dirty = sections.length > 0;

	useEffect( () => {
		onDirty( dirty );
	}, [ dirty, onDirty ] );

	const set: SetSection = ( section, changes ) =>
		setDraft( {
			...draft,
			[ section ]: { ...draft[ section ], ...changes },
		} );

	const save = async () => {
		setBusy( true );
		setResult( null );
		try {
			const changes: Record< string, unknown > = {};
			for ( const section of sections ) {
				changes[ section ] = draft[ section ];
			}
			const response = await securityApi.save( changes );
			onState( response.state );
			setDraft( response.state.settings );
			setResult( {
				status: response.warnings.length ? 'warning' : 'success',
				messages: [
					__( 'Security settings saved.', 'blubiq' ),
					...response.warnings,
				],
			} );
		} catch ( error ) {
			setResult( {
				status: 'error',
				messages: [
					errorText(
						error,
						__( 'Could not save: try again.', 'blubiq' )
					),
				],
			} );
		} finally {
			setBusy( false );
		}
	};

	const saveBar = (
		<FloatingSaveBar
			dirty={ dirty }
			busy={ busy }
			result={ result }
			label={ label }
			text={ text }
			onSave={ () => void save() }
			onReset={ () => setDraft( saved ) }
		/>
	);

	return { draft, set, saveBar };
}
