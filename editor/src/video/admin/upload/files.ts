




export const VIDEO_EXTENSIONS = [
	'mp4',
	'm4v',
	'mov',
	'mkv',
	'webm',
	'avi',
	'mpg',
	'mpeg',
	'wmv',
	'flv',
	'3gp',
	'mts',
	'm2ts',
	'ts',
	'ogv',
];

 
export const VIDEO_ACCEPT = [
	'video/*',
	...VIDEO_EXTENSIONS.map( ( extension ) => `.${ extension }` ),
].join( ',' );






export function isVideoFile( file: File ): boolean {
	const extension = file.name.split( '.' ).pop()?.toLowerCase() ?? '';
	return (
		file.type.startsWith( 'video/' ) ||
		VIDEO_EXTENSIONS.includes( extension )
	);
}
