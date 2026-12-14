




import { __ } from '../i18n';
import type { PickerText } from '../../../runtime/src/picker';
import { uiLocale } from './locale';

 
export function pickerText(): PickerText {
	return {
		locale: uiLocale(),
		weekStart: 1,
		openDate: __( 'Open the calendar', 'blubiq' ),
		openTime: __( 'Open the time picker', 'blubiq' ),
		dialogDate: __( 'Choose a date', 'blubiq' ),
		dialogTime: __( 'Choose a time', 'blubiq' ),
		previous: __( 'Previous month', 'blubiq' ),
		next: __( 'Next month', 'blubiq' ),
		chooseMonth: __( 'Choose the month', 'blubiq' ),
		chooseYear: __( 'Choose the year', 'blubiq' ),
		hours: __( 'Hours', 'blubiq' ),
		minutes: __( 'Minutes', 'blubiq' ),
		today: __( 'Today', 'blubiq' ),
		unavailable: __( 'unavailable', 'blubiq' ),
		invalidDate: __( 'Invalid date.', 'blubiq' ),
		/* translators: 1: First allowed date, 2: Last allowed date. */
		dateRange: __( 'Choose a date from %1$s to %2$s.', 'blubiq' ),
		/* translators: %1$s: First allowed date. */
		dateFrom: __( 'Choose a date from %1$s onward.', 'blubiq' ),
		/* translators: %1$s: Last allowed date. */
		dateUntil: __( 'Choose a date up to %1$s.', 'blubiq' ),
		/* translators: 1: First allowed time, 2: Last allowed time. */
		timeRange: __( 'Choose a time between %1$s and %2$s.', 'blubiq' ),
	};
}
