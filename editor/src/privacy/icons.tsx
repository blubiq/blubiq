



import {
	Accessibility,
	ArrowDown,
	Bot,
	Building2,
	ChartColumn,
	CircleCheck,
	Cookie,
	Download,
	ExternalLink,
	FileText,
	Inbox,
	Info,
	ListChecks,
	Mail,
	Printer,
	Radar,
	RefreshCw,
	Scale,
	Server,
	Settings,
	ShieldCheck,
	Store,
	Table,
	TriangleAlert,
	WandSparkles,
} from 'lucide-static';
import { iconSvg } from '../ui/Icon';

const PRIVACY_ICONS: Record< string, string > = {
	accessibility: Accessibility,
	'arrow-down': ArrowDown,
	bot: Bot,
	building: Building2,
	chart: ChartColumn,
	'circle-check': CircleCheck,
	cookie: Cookie,
	download: Download,
	external: ExternalLink,
	file: FileText,
	inbox: Inbox,
	info: Info,
	checklist: ListChecks,
	mail: Mail,
	printer: Printer,
	radar: Radar,
	refresh: RefreshCw,
	scale: Scale,
	server: Server,
	settings: Settings,
	shield: ShieldCheck,
	store: Store,
	table: Table,
	alert: TriangleAlert,
	wand: WandSparkles,
};

 
export function PIcon( {
	name,
	size = 18,
	className,
}: {
	name: string;
	size?: number;
	className?: string;
} ) {
	return (
		<span
			className={ `zz-icon${ className ? ` ${ className }` : '' }` }
			style={ { '--zz-icon-size': `${ size }px` } as React.CSSProperties }
			aria-hidden="true"
			
			dangerouslySetInnerHTML={ {
				__html: PRIVACY_ICONS[ name ] ?? iconSvg( name ),
			} }
		/>
	);
}
