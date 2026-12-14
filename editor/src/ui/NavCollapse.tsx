










import { useCallback, useEffect, useState } from 'react';
import {
	NAV_TOGGLE_ICON,
	navTips,
	navToggleLabel,
	readNavCollapsed,
	saveNavCollapsed,
} from './navCollapseState';

export interface NavCollapse {
	 
	collapsed: boolean;
	 
	toggle: () => void;
	 
	className: string;
	 
	navRef: ( nav: HTMLElement | null ) => void;
}





export function useNavCollapse(): NavCollapse {
	const [ collapsed, setCollapsed ] = useState( readNavCollapsed );
	const [ nav, setNav ] = useState< HTMLElement | null >( null );
	const toggle = useCallback( () => {
		const next = ! collapsed;
		saveNavCollapsed( next );
		setCollapsed( next );
	}, [ collapsed ] );
	useEffect( () => ( nav ? navTips( nav ) : undefined ), [ nav ] );
	return {
		collapsed,
		toggle,
		className: collapsed ? 'zz-navc is-collapsed' : 'zz-navc',
		navRef: setNav,
	};
}









export function NavToggle( {
	collapsed,
	toggle,
	controls,
}: Pick< NavCollapse, 'collapsed' | 'toggle' > & { controls: string } ) {
	return (
		<button
			type="button"
			className="zz-navc__toggle"
			aria-controls={ controls }
			aria-expanded={ ! collapsed }
			aria-label={ navToggleLabel( collapsed ) }
			onClick={ toggle }
		>
			<span
				className="zz-navc__icon"
				aria-hidden="true"
				
				dangerouslySetInnerHTML={ { __html: NAV_TOGGLE_ICON } }
			/>
		</button>
	);
}
