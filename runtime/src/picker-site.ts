





import './styles/picker.css';
import { initPickers } from './picker';

initPickers( document );


new MutationObserver( ( records ) => {
	if ( records.some( ( record ) => record.addedNodes.length ) ) {
		initPickers( document );
	}
} ).observe( document.body, { childList: true, subtree: true } );
