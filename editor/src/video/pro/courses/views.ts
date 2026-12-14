



import { __ } from '../../../i18n';

export interface CourseView {
	key: string;
	name: string;
	 
	course: boolean;
}

export const VIEWS: CourseView[] = [
	{ key: 'my-courses', name: __( 'My courses', 'blubiq' ), course: false },
	{ key: 'outline', name: __( 'Course outline', 'blubiq' ), course: true },
	{ key: 'progress', name: __( 'Progress', 'blubiq' ), course: true },
	{
		key: 'enroll',
		name: __( 'Enroll or buy', 'blubiq' ),
		course: true,
	},
	{
		key: 'nav',
		name: __( 'Previous and next lesson', 'blubiq' ),
		course: false,
	},
	{ key: 'quiz', name: __( 'Lesson quiz', 'blubiq' ), course: false },
];






export function viewOf( key: string ): CourseView {
	return VIEWS.find( ( view ) => view.key === key ) ?? VIEWS[ 0 ];
}
