







import { useState } from 'react';
import { __ } from '../../i18n';
import { Tabs } from '../../ui/controls';
import type { FontsAdminConfig } from '../../fonts/admin/api';
import { FontsApp } from '../../fonts/admin/FontsApp';
import type { CustomAdminConfig, CustomView } from './api';
import { ProSlot } from '../../proSlots';
import { IconsApp } from './IconsApp';
import './custom-admin.css';

 
const VIEW_KEY = 'blubiq:custom-view';

const VIEWS: CustomView[] = [ 'fonts', 'icons', 'code' ];






function startView( asked: CustomView | '' ): CustomView {
	if ( asked ) {
		return asked;
	}
	try {
		const saved = window.sessionStorage.getItem( VIEW_KEY ) as CustomView;
		return VIEWS.includes( saved ) ? saved : 'fonts';
	} catch {
		return 'fonts';
	}
}

export function CustomApp( {
	fonts,
	config,
}: {
	fonts: FontsAdminConfig;
	config: CustomAdminConfig;
} ) {
	const [ view, setView ] = useState< CustomView >( () =>
		startView( config.view )
	);
	
	const [ opened, setOpened ] = useState< CustomView[] >( () => [ view ] );
	const show = ( next: CustomView ) => {
		setView( next );
		setOpened( ( list ) =>
			list.includes( next ) ? list : [ ...list, next ]
		);
		try {
			window.sessionStorage.setItem( VIEW_KEY, next );
		} catch {}
	};

	return (
		<div className="zz-custom">
			<div className="zz-custom__switch">
				<Tabs
					label={ __( 'Custom elements', 'blubiq' ) }
					tabs={ [
						[ 'fonts', __( 'Font', 'blubiq' ) ],
						[ 'icons', __( 'Icons', 'blubiq' ) ],
						[ 'code', __( 'Code', 'blubiq' ) ],
					] }
					value={ view }
					onChange={ show }
				/>
			</div>
			{ opened.includes( 'fonts' ) && (
				<div className="zz-custom__view" hidden={ view !== 'fonts' }>
					<FontsApp config={ fonts } />
				</div>
			) }
			{ opened.includes( 'icons' ) && (
				<div className="zz-custom__view" hidden={ view !== 'icons' }>
					<IconsApp config={ config } />
				</div>
			) }
			{ opened.includes( 'code' ) && (
				<div className="zz-custom__view" hidden={ view !== 'code' }>
					{   }
					<ProSlot< { config: CustomAdminConfig } >
						name="custom.code"
						config={ config }
						fallback={
							<section className="zz-pro-locked">
								<h2>{ __( 'Custom code', 'blubiq' ) }</h2>
								<p className="zz-pro-locked__text">
									{ __(
										'Pieces of code in head, body and footer, by page, device and consent category.',
										'blubiq'
									) }
								</p>
								{ config.codeLock && (
									<>
										<p className="zz-pro-locked__text">
											{ config.codeLock.text }
										</p>
										<p>
											<a
												className="button button-primary"
												href={ config.codeLock.url }
											>
												{ __(
													'Discover bqPro',
													'blubiq'
												) }
											</a>
										</p>
									</>
								) }
							</section>
						}
					/>
				</div>
			) }
		</div>
	);
}
