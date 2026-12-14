






import { __ } from '../../i18n';
import { Icon } from '../../ui/Icon';
import { lockedPlayer } from './locked';
import { Card } from '../../pixels/admin/ui';
import { adminKit } from './kit';
import { useSections } from './sections';
import type { PlayerSettings, VideoAdminConfig } from './types';

export function PlayerView( {
	config,
	settings,
	onChange,
}: {
	config: VideoAdminConfig;
	settings: PlayerSettings;
	onChange: ( key: string, value: unknown ) => void;
} ) {
	const sections = useSections( 'player' );
	return (
		<div className="zz-px-view bqvideo-player-view">
			{ sections.length ? (
				sections.map( ( { key, Component } ) => (
					<Component
						key={ key }
						config={ config }
						settings={ settings }
						onChange={ onChange }
						ui={ adminKit }
					/>
				) )
			) : (
				<Card
					title={ __( 'Player settings', 'blubiq' ) }
					sub={ __(
						'Here you choose how the player behaves across the whole site. The settings come with bqVideo Pro.',
						'blubiq'
					) }
				>
					{   }
					<ul className="bqvideo-locked__list">
						{ lockedPlayer().map( ( item ) => (
							<li key={ item }>
								<Icon name="lock" size={ 14 } />
								<span>{ item }</span>
							</li>
						) ) }
					</ul>
				</Card>
			) }
		</div>
	);
}
