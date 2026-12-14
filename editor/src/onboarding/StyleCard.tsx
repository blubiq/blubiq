









import { useMemo, useState } from 'react';
import { Button, Notice } from '@wordpress/components';
import { __, sprintf } from '../i18n';
import type { Api, TokensState } from '../api/types';
import type { StyleKit } from '../config';
import { KitChooser } from '../components/KitChooser';
import { withKit } from '../design/kits';
import type { FontCategory, FontChoice } from '../design/fonts';
import { withCoreFonts } from '../design/palette';
import { Toast, useToast } from '../ui/Toast';
import { StyleEditor } from './StyleEditor';

type Tokens = TokensState[ 'tokens' ];

export function StyleCard( {
	tokens: initial,
	fonts,
	kits = [],
	api,
}: {
	tokens: Tokens;
	fonts: { family: string; category: string }[];
	kits?: StyleKit[];
	api: Api;
} ) {
	const start = useMemo( () => withCoreFonts( initial ), [ initial ] );
	const [ saved, setSaved ] = useState< Tokens >( start );
	const [ tokens, setTokens ] = useState< Tokens >( start );
	const [ busy, setBusy ] = useState( false );
	const [ error, setError ] = useState< string | null >( null );
	const [ toast, showToast, closeToast ] = useToast();
	const dirty = JSON.stringify( tokens ) !== JSON.stringify( saved );
	const bundled = fonts.map( ( font ): FontChoice => ( {
		family: font.family,
		category: font.category as FontCategory,
		source: 'local',
	} ) );

	const save = async () => {
		setBusy( true );
		setError( null );
		try {
			await api.saveTokens( tokens );
			setSaved( tokens );
			showToast(
				__(
					'Style saved: it applies right away to the whole site.',
					'blubiq'
				)
			);
		} catch ( e ) {
			setError(
				e instanceof Error
					? e.message
					: __( 'Something went wrong: try again.', 'blubiq' )
			);
		} finally {
			setBusy( false );
		}
	};

	return (
		<div className="zz-style-card">
			{ kits.length > 0 && (
				<div className="zz-style-card__kits">
					<KitChooser
						kits={ kits }
						tokens={ tokens }
						saved={ saved }
						onChoose={ ( kit ) =>
							setTokens( withKit( tokens, kit.tokens ) )
						}
						titleClassName="zz-style-card__title"
						primary
						customDescription={ __(
							'Your colors and fonts: you changed or added them compared to the kits. Choosing a kit brings back its values.',
							'blubiq'
						) }
					/>
				</div>
			) }
			<StyleEditor
				tokens={ tokens }
				onChange={ setTokens }
				bundled={ bundled }
				onFontInstalled={ ( family ) =>
					showToast(
						sprintf(
							/* translators: %s: Font name. */
							__(
								'%s imported to the site: you will see it as soon as you save.',
								'blubiq'
							),
							family
						)
					)
				}
			/>
			{ error && (
				<Notice status="error" isDismissible={ false }>
					{ error }
				</Notice>
			) }
			<div className="zz-style-card__actions">
				<Button
					variant="tertiary"
					disabled={ ! dirty || busy }
					onClick={ () => setTokens( saved ) }
				>
					{ __( 'Cancel', 'blubiq' ) }
				</Button>
				<Button
					variant="primary"
					isBusy={ busy }
					disabled={ ! dirty || busy }
					onClick={ () => void save() }
				>
					{ __( 'Save the style', 'blubiq' ) }
				</Button>
			</div>
			<Toast toast={ toast } onClose={ closeToast } />
		</div>
	);
}
