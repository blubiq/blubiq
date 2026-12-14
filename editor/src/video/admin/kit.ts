

















import { Card, Pill } from '../../pixels/admin/ui';
import { CardHead } from '../../ui/CardHead';
import { Collapse, Details } from '../../ui/Collapse';
import { ColorDots, ColorFree } from '../../ui/ColorPickerParts';
import { Choice, SearchField, Tabs } from '../../ui/controls';
import { CopyBlock, CopyField } from '../../ui/CopyBlock';
import { DataTable, downloadCsv } from '../../ui/DataTable';
import { DateField, TimeField } from '../../ui/DateTimeField';
import { FilterBar } from '../../ui/FilterBar';
import { Icon } from '../../ui/Icon';
import { InfoTextControl } from '../../ui/InfoTextControl';
import { Select } from '../../ui/Select';
import { useSortable } from '../../ui/Sortable';
import { Switch, ToggleControl } from '../../ui/Switch';
import { Tooltip } from '../../ui/Tooltip';
import { zzConfirm } from '../../ui/confirm';
import { CountUp } from '../../ui/motion';
import { TrendChart } from '../../stats/TrendChart';
import { nearestIndex, niceScale } from '../../stats/chart';
import { Skeleton } from '../../ui/Loader';
import { FloatingSaveBar } from '../../ui/SaveBar';
import { EmptyState } from './EmptyState';
import { Logos } from './Logos';
import { Notice } from './Notice';
import { errorText } from './api';

export const adminKit = {
	Card,
	CardHead,
	Choice,
	Collapse,
	ColorDots,
	ColorFree,
	CopyBlock,
	CopyField,
	CountUp,
	DataTable,
	DateField,
	Details,
	 
	EmptyState,
	FilterBar,
	Icon,
	InfoTextControl,
	 
	Logos,
	 
	Notice,
	Pill,
	 
	SaveBar: FloatingSaveBar,
	 
	SearchField,
	Select,
	 
	Switch,
	 
	Tabs,
	 
	Skeleton,
	TimeField,
	ToggleControl,
	Tooltip,
	TrendChart,
	 
	useSortable,
	 
	downloadCsv,
	 
	chart: { niceScale, nearestIndex },
	 
	confirm: zzConfirm,
	 
	errorText,
};

export type AdminKit = typeof adminKit;
