







import { useState } from 'react';
import { Dropdown } from '../ui/Popover';
import { __ } from '../i18n';
import { getConfig } from '../config';
import { getEditorStore } from '../store';
import { zzConfirm } from '../ui/confirm';
import { Icon } from '../ui/Icon';
import { Button } from '../ui/Button';
import { browser } from '../document/actions';
import { abApi, errorText } from './api';
import type { AbEditorConfig } from './types';
import './ab.css';

 
function abConfig(): AbEditorConfig | null {
	try {
		return getConfig().ab ?? null;
	} catch {
		return null;
	}
}

 
export function AbLock() {
	const config = abConfig();
	const [ removed, setRemoved ] = useState( false );
	const [ error, setError ] = useState( '' );
	const test = config?.test;
	if ( ! test || removed ) {
		return null;
	}
	let why = '';
	let upgrade = '';
	try {
		why = getConfig().proTexts?.ab_tests ?? '';
		upgrade = getConfig().upgradeUrl ?? '';
	} catch {}
	const remove = async () => {
		const ok = await zzConfirm( {
			title: __( 'Delete the A/B test?', 'blubiq' ),
			text: __(
				'The test and variant B are deleted permanently; the page stays as it is.',
				'blubiq'
			),
			confirmLabel: __( 'Delete the test', 'blubiq' ),
			tone: 'danger',
		} );
		if ( ! ok ) {
			return;
		}
		setError( '' );
		try {
			await abApi.remove( test.id );
			getEditorStore()
				.getState()
				.showNotice( __( 'A/B test deleted', 'blubiq' ), 3000 );
			if ( test.role === 'variant' ) {
				
				browser.open( test.pageEditUrl );
				return;
			}
			setRemoved( true );
		} catch ( e ) {
			setError(
				errorText( e, __( 'It didn’t work: try again.', 'blubiq' ) )
			);
		}
	};
	return (
		<div
			className="zz-ab-switch is-locked"
			role="group"
			aria-label={ __( 'A/B test', 'blubiq' ) }
		>
			<Dropdown
				popoverProps={ { placement: 'bottom-start', offset: 6 } }
				contentClassName="zz-ab-panel__popover"
				renderToggle={ ( { isOpen, onToggle } ) => (
					<button
						type="button"
						className="zz-ab-state is-locked"
						aria-expanded={ isOpen }
						aria-haspopup="true"
						onClick={ onToggle }
					>
						<Icon name="lock" size={ 14 } />
						<span className="zz-ab-state__text">
							{ __( 'A/B test', 'blubiq' ) }
						</span>
						<Icon name="chevron-down" size={ 14 } />
					</button>
				) }
				renderContent={ () => (
					<div className="zz-ab-panel">
						<p>
							{ why ||
								__(
									'A/B tests are available from bqPlus, with the blubiq Pro extension: the test is paused and everyone sees the original page.',
									'blubiq'
								) }
						</p>
						{ error && (
							<p className="zz-ab-panel__error" role="alert">
								{ error }
							</p>
						) }
						<div className="zz-ab-panel__actions">
							{ upgrade && (
								<a
									className="zz-button zz-button--primary"
									href={ upgrade }
									target="_blank"
									rel="noreferrer"
								>
									{ __( 'Discover bqPlus', 'blubiq' ) }
								</a>
							) }
							<Button
								variant="primary"
								isDestructive
								icon="trash"
								iconSize={ 16 }
								onClick={ () => void remove() }
							>
								{ __( 'Delete the test', 'blubiq' ) }
							</Button>
						</div>
					</div>
				) }
			/>
		</div>
	);
}
