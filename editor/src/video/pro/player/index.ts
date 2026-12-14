







import './player-pro.css';

import './look.css';

import './live.css';
import { accessPlugin } from './access';
import { drmPlugin } from './drm';
import { livePlugin } from './live';
import { resumePlugin } from './resume';
import { statsPlugin } from './stats';
import { watermarkPlugin } from './watermark';

const settings = window.bqVideoPro;
const api = window.bqVideoPlayer;

if ( settings && typeof api?.use === 'function' ) {
	
	
	api.use( accessPlugin( settings ) );
	
	api.use( drmPlugin( settings ) );
	
	api.use( livePlugin() );
	api.use( resumePlugin( settings ) );
	api.use( watermarkPlugin( settings ) );
	
	api.use( statsPlugin( settings ) );
}
