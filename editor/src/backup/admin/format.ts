



import { __, _n, sprintf, _x } from '../../i18n';
import { bytes, ago } from '../../cache/admin/common';
import { dateTime, number, timeLeft } from '../../security/admin/format';
import type {
	BackupJob,
	BackupSet,
	Frequency,
	ImportFile,
	Part,
	SetType,
} from './types';
import { uiLocale } from '../../ui/locale';

export { bytes, ago, dateTime, number, timeLeft };

 
export type Tone = 'ok' | 'warn' | 'error' | 'off';

 
export const PARTS: Part[] = [
	'database',
	'uploads',
	'plugins',
	'themes',
	'mu-plugins',
	'others',
	'core',
];

 
export const FILE_PARTS: Part[] = PARTS.filter(
	( part ) => part !== 'database'
);

 
export const DEFAULT_PARTS: Part[] = PARTS.filter(
	( part ) => part !== 'core'
);






export const partLabel = ( part: Part ): string =>
	( {
		database: __( 'Database', 'blubiq' ),
		uploads: __( 'Media', 'blubiq' ),
		plugins: __( 'Plugin', 'blubiq' ),
		themes: __( 'Themes', 'blubiq' ),
		'mu-plugins': __( 'Must-use plugins', 'blubiq' ),
		others: __( 'Other files', 'blubiq' ),
		core: __( 'WordPress', 'blubiq' ),
	} )[ part ] ?? part;






export const partHelp = ( part: Part ): string =>
	( {
		database: __(
			'Pages, posts, settings, users and orders: all the site’s tables.',
			'blubiq'
		),
		uploads: __(
			'Uploaded images and files (wp-content/uploads).',
			'blubiq'
		),
		plugins: __( 'Installed plugins (wp-content/plugins).', 'blubiq' ),
		themes: __( 'Installed themes (wp-content/themes).', 'blubiq' ),
		'mu-plugins': __(
			'Plugins that always run, often added by the host (wp-content/mu-plugins).',
			'blubiq'
		),
		others: __(
			'The rest of wp-content, for example translations.',
			'blubiq'
		),
		core: __(
			'wp-admin, wp-includes and the root files. Usually not needed: WordPress reinstalls in a minute. Turn it on only if someone changed its files.',
			'blubiq'
		),
	} )[ part ] ?? '';






export const partIcon = ( part: Part ): string =>
	( {
		database: 'database',
		uploads: 'images',
		plugins: 'puzzle',
		themes: 'palette',
		'mu-plugins': 'puzzle',
		others: 'layers',
		core: 'code',
	} )[ part ] ?? 'layers';






export const setTypeLabel = ( type: SetType ): string =>
	( {
		manual: _x( 'Manual', 'mode, adjective', 'blubiq' ),
		scheduled: _x( 'Scheduled', 'overview and format, planned', 'blubiq' ),
		update: __( 'Before an update', 'blubiq' ),
		'restore-point': __( 'Restore point', 'blubiq' ),
		imported: _x( 'Imported', 'masculine, single item status', 'blubiq' ),
		migration: __( 'Migration', 'blubiq' ),
		ai: __( 'Before an AI change', 'blubiq' ),
	} )[ type ] ?? type;






export const sourceLabel = ( source: BackupSet[ 'source' ] ): string =>
	( {
		blubiq: '',
		updraftplus: 'UpdraftPlus',
		'all-in-one': 'All-in-One WP Migration',
		duplicator: 'Duplicator',
	} )[ source ] ?? source;






export const importKindLabel = ( kind: ImportFile[ 'kind' ] ): string =>
	( {
		bqbackup: __( 'bqBackup backup', 'blubiq' ),
		updraftplus: 'UpdraftPlus',
		'all-in-one': 'All-in-One WP Migration',
		duplicator: 'Duplicator',
		unknown: _x( 'Not recognized', 'masculine singular, format', 'blubiq' ),
	} )[ kind ] ?? kind;






export const jobTypeLabel = ( type: BackupJob[ 'type' ] ): string =>
	( {
		backup: __( 'Backup', 'blubiq' ),
		send: __( 'Sending to a storage', 'blubiq' ),
		fetch: __( 'Downloading from a storage', 'blubiq' ),
		restore: __( 'Restore', 'blubiq' ),
		import: __( 'Reading a file', 'blubiq' ),
		push: __( 'Sending to another site', 'blubiq' ),
		verify: __( 'Restore test', 'blubiq' ),
		pick: __( 'Selected files of a backup', 'blubiq' ),
		staging: __( 'Staging copy', 'blubiq' ),
		publish: __( 'Publishing the staging copy', 'blubiq' ),
		replace: __( 'Search and replace', 'blubiq' ),
		recover: __( 'Reading a backup’s pages', 'blubiq' ),
		replay: __( 'Real-time orders', 'blubiq' ),
	} )[ type ] ?? type;






export const jobStatusInfo = (
	status: BackupJob[ 'status' ]
): { label: string; tone: Tone } =>
	( {
		running: { label: __( 'Running', 'blubiq' ), tone: 'warn' as Tone },
		done: {
			label: _x( 'Succeeded', 'masculine, result', 'blubiq' ),
			tone: 'ok' as Tone,
		},
		error: {
			label: _x( 'Failed', 'masculine, result', 'blubiq' ),
			tone: 'error' as Tone,
		},
		stopped: { label: __( 'Stopped', 'blubiq' ), tone: 'off' as Tone },
	} )[ status ] ?? { label: status, tone: 'off' as Tone };






export const viaLabel = ( via: string ): string =>
	( {
		page: __( 'From the page', 'blubiq' ),
		cron: __( 'Schedule', 'blubiq' ),
		cli: 'WP-CLI',
		mcp: __( 'AI (MCP)', 'blubiq' ),
		update: __( 'Update', 'blubiq' ),
		gestionale: _x(
			'blubiq service',
			'capitalized, format label',
			'blubiq'
		),
	} )[ via ] ?? via;






export const frequencyLabel = ( frequency: Frequency ): string =>
	( {
		off: __( 'Off', 'blubiq' ),
		'15m': __( 'Every 15 minutes', 'blubiq' ),
		'1h': __( 'Every hour', 'blubiq' ),
		'4h': __( 'Every 4 hours', 'blubiq' ),
		'8h': __( 'Every 8 hours', 'blubiq' ),
		'12h': __( 'Every 12 hours', 'blubiq' ),
		daily: __( 'Every day', 'blubiq' ),
		weekly: __( 'Every week', 'blubiq' ),
		monthly: __( 'Every month', 'blubiq' ),
	} )[ frequency ] ?? frequency;

 
export const FREQUENCIES: Frequency[] = [
	'off',
	'15m',
	'1h',
	'4h',
	'8h',
	'12h',
	'daily',
	'weekly',
	'monthly',
];

 
const locale = (): string => uiLocale();






export function weekdayLabel( day: number ): string {
	
	return new Intl.DateTimeFormat( locale(), {
		weekday: 'long',
		timeZone: 'UTC',
	} ).format( new Date( Date.UTC( 2023, 0, 1 + day ) ) );
}






export const providerLabel = ( provider: string ): string =>
	( {
		r2: 'Cloudflare R2',
		aws: 'Amazon S3',
		other: __( 'S3-compatible', 'blubiq' ),
		drive: 'Google Drive',
		dropbox: 'Dropbox',
		onedrive: 'OneDrive',
		pcloud: 'pCloud',
		ftp: 'FTP',
		ftps: 'FTPS',
		sftp: 'SFTP',
		webdav: 'WebDAV',
		bqcloud: 'bqBackup Cloud',
	} )[ provider ] ?? provider;






export function elapsed( seconds: number ): string {
	const total = Math.max( 0, Math.round( seconds ) );
	if ( total < 60 ) {
		return sprintf(
			/* translators: %d: Seconds. */
			__( '%d s', 'blubiq' ),
			total
		);
	}
	const minutes = Math.round( total / 60 );
	if ( minutes < 60 ) {
		return sprintf(
			/* translators: %d: Minutes. */
			__( '%d min', 'blubiq' ),
			minutes
		);
	}
	return sprintf(
		/* translators: 1: Hours, 2: Minutes. */
		__( '%1$d h %2$d min', 'blubiq' ),
		Math.floor( minutes / 60 ),
		minutes % 60
	);
}






export const filesCount = ( count: number ): string =>
	sprintf(
		/* translators: %s: Number of files. */
		_n( '%s file', '%s files', count, 'blubiq' ),
		number( count )
	);








export const fileUrl = ( base: string, set: string, file: string ): string =>
	`${ base }&set=${ encodeURIComponent( set ) }&file=${ encodeURIComponent(
		file
	) }`;







export const logUrl = ( base: string, job: string ): string =>
	`${ base }&log=${ encodeURIComponent( job ) }`;






export function loginUrl( given?: string ): string {
	if ( given ) {
		return given;
	}
	const here = window.location.href;
	const base = here.split( '/wp-admin/' )[ 0 ];
	return `${ base }/wp-login.php?redirect_to=${ encodeURIComponent( here ) }`;
}

 
export const FREQUENT: Frequency[] = [ '15m', '1h' ];

 
export const PRO_FREQUENCIES: Frequency[] = [
	'15m',
	'1h',
	'4h',
	'8h',
	'12h',
	'monthly',
];






export const frequenciesFor = ( kind: 'files' | 'database' ): Frequency[] =>
	FREQUENCIES.filter(
		( frequency ) => kind === 'database' || frequency !== '15m'
	);
