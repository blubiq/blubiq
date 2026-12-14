






import { useState } from 'react';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { __ } from '../i18n';
import type { TokensState } from '../api/types';
import type { StyleKit } from '../config';
import { shownKits, usesKit } from '../design/kits';
import { KitCard } from './KitCard';

type Tokens = TokensState[ 'tokens' ];

export function KitChooser( {
	kits,
	tokens,
	saved,
	onChoose,
	titleClassName,
	customDescription,
	children,
	primary = false,
}: {
	kits: StyleKit[];
	 
	tokens: Tokens;
	 
	saved: Tokens;
	onChoose: ( kit: StyleKit ) => void;
	 
	titleClassName: string;
	 
	customDescription: string;
	 
	children?: React.ReactNode;
	 
	primary?: boolean;
} ) {
	const [ exploring, setExploring ] = useState( false );
	const custom = ! kits.some( ( kit ) => usesKit( tokens, kit.tokens ) );
	const card = ( kit: StyleKit, close = false ) => (
		<KitCard
			key={ kit.name }
			kit={ kit }
			selected={ usesKit( tokens, kit.tokens ) }
			current={ usesKit( saved, kit.tokens ) }
			onSelect={ () => {
				onChoose( kit );
				if ( close ) {
					setExploring( false );
				}
			} }
		/>
	);
	return (
		<>
			<h3 className={ `${ titleClassName } zz-kits__head` }>
				{ __( 'Style kits', 'blubiq' ) }
				{ kits.length > 2 && (
					<Button
						variant={ primary ? 'primary' : 'secondary' }
						size={ primary ? 'compact' : 'small' }
						className="zz-kits__explore"
						onClick={ () => setExploring( true ) }
					>
						{ __( 'Explore kits', 'blubiq' ) }
					</Button>
				) }
			</h3>
			{ children }
			<div className="zz-kits">
				{ shownKits( kits, ( kit ) =>
					usesKit( tokens, kit.tokens )
				).map( ( kit ) => card( kit ) ) }
				{   }
				{ custom && (
					<KitCard
						wide
						kit={ {
							name: 'custom',
							title: __( 'Custom', 'blubiq' ),
							description: customDescription,
							tokens,
						} }
						selected
						current={
							! kits.some( ( kit ) =>
								usesKit( saved, kit.tokens )
							)
						}
						onSelect={ () => undefined }
					/>
				) }
			</div>
			{ exploring && (
				<Modal
					title={ __( 'Style kits', 'blubiq' ) }
					className="zz-kits-modal"
					onRequestClose={ () => setExploring( false ) }
				>
					<div className="zz-kits zz-kits--all">
						{ kits.map( ( kit ) => card( kit, true ) ) }
					</div>
				</Modal>
			) }
		</>
	);
}
