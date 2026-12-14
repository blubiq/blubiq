






import './motion.css';
import { installGlow } from './glow';
import { installPageMotion } from './pages';
import { installPress } from './press';

installPageMotion( window );
installPress( document );
installGlow( document );
