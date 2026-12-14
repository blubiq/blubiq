






import { setApi } from './current';
import { wordpressApi } from './client';
import { setHost } from '../host/current';
import { wordpressHost } from '../host/wordpress';

setApi( wordpressApi() );
setHost( wordpressHost() );
