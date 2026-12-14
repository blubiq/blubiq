




import {
	CalendarClock,
	Check,
	ChevronDown,
	Copy,
	Crown,
	ExternalLink,
	Eye,
	EyeOff,
	HandCoins,
	Info,
	KeyRound,
	Link2,
	MonitorSmartphone,
	RefreshCw,
	Repeat,
	ShieldCheck,
	Sparkles,
	TriangleAlert,
	Unplug,
	UserRound,
} from 'lucide-static';

const ICONS = {
	calendar: CalendarClock,
	check: Check,
	chevron: ChevronDown,
	copy: Copy,
	crown: Crown,
	external: ExternalLink,
	eye: Eye,
	'eye-off': EyeOff,
	info: Info,
	key: KeyRound,
	link: Link2,
	partner: HandCoins,
	devices: MonitorSmartphone,
	refresh: RefreshCw,
	repeat: Repeat,
	shield: ShieldCheck,
	sparkles: Sparkles,
	alert: TriangleAlert,
	unplug: Unplug,
	user: UserRound,
} as const;

export type LicenseIconName = keyof typeof ICONS;








export function LicenseIcon( {
	name,
	size = 18,
}: {
	name: LicenseIconName;
	size?: number;
} ) {
	return (
		<span
			className="zz-icon"
			style={ { '--zz-icon-size': `${ size }px` } as React.CSSProperties }
			aria-hidden="true"
			
			dangerouslySetInnerHTML={ { __html: ICONS[ name ] } }
		/>
	);
}
