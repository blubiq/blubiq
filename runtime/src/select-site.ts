




import './styles/select.css';
import { initSelects } from './select';

initSelects( document );


new MutationObserver( ( records ) => {
	if ( records.some( ( record ) => record.addedNodes.length ) ) {
		initSelects( document );
	}
} ).observe( document.body, { childList: true, subtree: true } );
