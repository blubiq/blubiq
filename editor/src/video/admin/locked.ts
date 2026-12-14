





import { __ } from '../../i18n';

export interface LockedPage {
	key: string;
	label: string;
	icon: string;
	text: string;
}








export function lockedPages(
	pro: boolean,
	added: readonly string[] = []
): LockedPage[] {
	if ( pro ) {
		return [];
	}
	return [
		{
			key: 'stats',
			label: __( 'Statistics', 'blubiq' ),
			icon: 'chart',
			text: __(
				'Views, watch time and the points where viewers stop, for each video, without cookies and without consent.',
				'blubiq'
			),
		},
		{
			key: 'lives',
			label: __( 'Live streams', 'blubiq' ),
			icon: 'tv',
			text: __(
				'Live streams from OBS or ATEM with a countdown, plus joint live streams, and the recording that stays as a video in the library.',
				'blubiq'
			),
		},
		{
			key: 'courses',
			label: __( 'Courses', 'blubiq' ),
			icon: 'book',
			text: __(
				'Courses with sections and lessons from library videos: free enrollment or with WooCommerce, unlocking, quizzes, emails and reports.',
				'blubiq'
			),
		},
	].filter( ( page ) => ! added.includes( page.key ) );
}

 
export function lockedPlayer(): string[] {
	return [
		__( 'your own player styles and icons', 'blubiq' ),
		__( 'resume where you left off', 'blubiq' ),
		__( 'watermark with the viewer’s email', 'blubiq' ),
		__(
			'videos reserved for logged-in users, roles or customers',
			'blubiq'
		),
		__( 'shared links with expiry', 'blubiq' ),
		__( 'DRM with Bunny Stream', 'blubiq' ),
		__( 'subtitles generated with AI', 'blubiq' ),
	];
}
