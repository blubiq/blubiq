





import { useEffect, useRef } from 'react';
import { useEditorStore } from '../store';
import { SeoPanel } from './SeoPanel';
import { seoConfig, useSeoStore } from './store';
import { ProSlot } from '../proSlots';
import './seo.css';

export function SeoColumn() {
	const open = useSeoStore( ( s ) => s.open );
	const close = useSeoStore( ( s ) => s.closePanel );
	
	const other = useEditorStore( ( s ) => s.structureOpen || s.statsOpen );
	const before = useRef( other );
	useEffect( () => {
		if ( other && ! before.current ) {
			close();
		}
		before.current = other;
	}, [ other, close ] );

	if ( ! seoConfig() ) {
		return null;
	}
	return (
		<>
			{   }
			<ProSlot name="seo.analyzer" fallback={ null } />
			{ open && <SeoPanel /> }
		</>
	);
}
