




import { useEffect, useState } from 'react';
import {
	isDarkTheme,
	switchTheme,
	THEME_EVENT,
	THEME_ICONS,
	themeToggleLabel,
} from './theme';
import { Tooltip } from './Tooltip';
import './theme-switch.css';

export function ThemeToggle( {
	className = '',
	tooltip = false,
}: {
	className?: string;
	 
	tooltip?: boolean;
} ) {
	const [ dark, setDark ] = useState( isDarkTheme );
	useEffect( () => {
		const sync = () => setDark( isDarkTheme() );
		document.addEventListener( THEME_EVENT, sync );
		return () => document.removeEventListener( THEME_EVENT, sync );
	}, [] );
	const label = themeToggleLabel( dark );
	const button = (
		<button
			type="button"
			className={ `zz-theme-toggle ${ className }`.trim() }
			aria-label={ label }
			title={ tooltip ? undefined : label }
			onClick={ () => switchTheme( ! dark ) }
			

			dangerouslySetInnerHTML={ { __html: THEME_ICONS } }
		/>
	);
	return tooltip ? <Tooltip text={ label }>{ button }</Tooltip> : button;
}
