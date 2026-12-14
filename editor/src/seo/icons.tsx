



import {
	CircleCheck,
	CircleX,
	ExternalLink,
	FileText,
	Gauge,
	Globe,
	Image as ImageIcon,
	Lightbulb,
	LightbulbOff,
	OctagonAlert,
	Search,
	Share2,
	TriangleAlert,
	Wrench,
} from 'lucide-static';
import { Icon } from '../ui/Icon';

const SEO_ICONS: Record< string, string > = {
	'seo-error': OctagonAlert,
	'seo-warning': TriangleAlert,
	'seo-tip': Lightbulb,
	'seo-ok': CircleCheck,
	'seo-no': CircleX,
	'seo-external': ExternalLink,
	'seo-score': Gauge,
	'seo-badges-on': Lightbulb,
	'seo-badges-off': LightbulbOff,
	'seo-fix': Wrench,
	'seo-image': ImageIcon,
	
	'seo-search': Search,
	'seo-social': Share2,
	'seo-page': FileText,
	'seo-google': Globe,
	'seo-speed': Gauge,
};

export function SeoIcon( {
	name,
	size = 16,
	className,
}: {
	name: string;
	size?: number;
	className?: string;
} ) {
	const svg = SEO_ICONS[ name ];
	if ( ! svg ) {
		return <Icon name={ name } size={ size } className={ className } />;
	}
	return (
		<span
			className={ `zz-icon${ className ? ` ${ className }` : '' }` }
			style={ { '--zz-icon-size': `${ size }px` } as React.CSSProperties }
			aria-hidden="true"
			
			dangerouslySetInnerHTML={ { __html: svg } }
		/>
	);
}
