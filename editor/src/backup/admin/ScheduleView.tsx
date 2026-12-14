







import { useEffect, useState } from 'react';
import { TextControl } from '@wordpress/components';
import { __, sprintf } from '../../i18n';
import { Choice } from '../../ui/controls';
import { Icon } from '../../ui/Icon';
import { InfoToggle } from '../../ui/InfoTip';
import { FloatingSaveBar, type SaveBarResult } from '../../ui/SaveBar';
import { Select } from '../../ui/Select';
import { TimeField } from '../../ui/DateTimeField';
import { Card } from '../../pixels/admin/ui';
import { errorText } from '../../security/admin/api';
import { backupApi } from './api';
import { useBackup } from './context';
import {
	dateTime,
	FILE_PARTS,
	FREQUENT,
	PRO_FREQUENCIES,
	frequenciesFor,
	frequencyLabel,
	weekdayLabel,
} from './format';
import {
	CronHelp,
	DestinationsPicker,
	PartsPicker,
	TierTag,
	tierOf,
} from './parts';
import type {
	BackupSettings,
	Frequency,
	Part,
	Retention,
	Schedule,
} from './types';

 
const RETENTION: Retention = {
	mode: 'count',
	daily: 7,
	weekly: 4,
	monthly: 12,
	yearly: 0,
};

type Kind = keyof BackupSettings[ 'schedules' ];








const whole = ( raw: string, min: number, max: number ): number =>
	Math.max( min, Math.min( max, parseInt( raw, 10 ) || min ) );










function ScheduleCard( {
	kind,
	value,
	onChange,
	changed,
}: {
	kind: Kind;
	value: Schedule;
	onChange: ( value: Schedule ) => void;
	changed: boolean;
} ) {
	const { status, config } = useBackup();
	const set = ( changes: Partial< Schedule > ) =>
		onChange( { ...value, ...changes } );
	const retention = value.retention ?? RETENTION;
	
	const incrementalTier = tierOf( config.tiers, 'incremental' );
	const retentionTier = tierOf( config.tiers, 'retention' );
	const setRetention = ( changes: Partial< Retention > ) =>
		set( { retention: { ...retention, ...changes } } );
	const on = value.frequency !== 'off';
	const hourly = [ '15m', '1h', '4h', '8h', '12h' ].includes(
		value.frequency
	);
	
	const frequentTier = tierOf( config.tiers, 'frequent' );
	const frequent = FREQUENT.includes( value.frequency );
	const next = status.next[ kind ];
	const ready = status.archives.map( ( archive ) => archive.id );
	const destinations = value.destinations.filter( ( id ) =>
		ready.includes( id )
	);

	const off: Partial< Record< Part, string > > = {};
	if ( ! status.zip ) {
		for ( const part of FILE_PARTS ) {
			off[ part ] = __(
				'The ZipArchive extension is required on the server.',
				'blubiq'
			);
		}
	}

	let nextText: string = __( 'Off: no automatic backups.', 'blubiq' );
	if ( on && changed ) {
		nextText = __(
			'The next backup is calculated when you save.',
			'blubiq'
		);
	} else if ( on && next ) {
		nextText = sprintf(
			/* translators: %s: Date and time. */
			__( 'Next backup: %s', 'blubiq' ),
			dateTime( next, config.timezone )
		);
	} else if ( on ) {
		nextText = __( 'The next backup is not scheduled yet.', 'blubiq' );
	}

	return (
		<Card
			className="zz-bk-schedule"
			status={ on ? 'ok' : 'off' }
			title={
				kind === 'files'
					? __( 'File backup', 'blubiq' )
					: __( 'Database backup', 'blubiq' )
			}
			sub={
				kind === 'files'
					? __(
							'Media, plugins, themes and the other files: they change less often, so once a day or a week is usually enough.',
							'blubiq'
						)
					: __(
							'Pages, posts, orders and settings: they change more often, so it’s worth saving them more frequently.',
							'blubiq'
						)
			}
		>
			<div className="zz-px-fields zz-bk-fields">
				<Select
					label={ __( 'When', 'blubiq' ) }
					value={ value.frequency }
					help={
						frequent
							? __(
									'If the previous backup is still running, the run is skipped. Emails are sent only for failed backups. With WP-Cron, backups start only when someone visits the site: for these times you need the real cron of the hosting.',
									'blubiq'
								)
							: undefined
					}
					options={ frequenciesFor( kind ).map( ( frequency ) => ( {
						value: frequency,
						label:
							PRO_FREQUENCIES.includes( frequency ) &&
							! frequentTier.owned
								? `${ frequencyLabel( frequency ) } · ${
										frequentTier.needed
									}`
								: frequencyLabel( frequency ),
					} ) ) }
					onChange={ ( frequency ) => {
						if (
							PRO_FREQUENCIES.includes(
								frequency as Frequency
							) &&
							! frequentTier.open
						) {
							return;
						}
						set( { frequency: frequency as Frequency } );
					} }
				/>
				{ on && (
					<TimeField
						label={
							hourly
								? __( 'Starting from', 'blubiq' )
								: __( 'Time', 'blubiq' )
						}
						help={ __( 'Site time.', 'blubiq' ) }
						value={ value.time }
						step={ 15 }
						onChange={ ( time ) => time && set( { time } ) }
					/>
				) }
				{ value.frequency === 'weekly' && (
					<Select
						label={ __( 'Day', 'blubiq' ) }
						value={ String( value.weekday ) }
						
						options={ [ 1, 2, 3, 4, 5, 6, 0 ].map( ( day ) => ( {
							value: String( day ),
							label: weekdayLabel( day ),
						} ) ) }
						onChange={ ( day ) =>
							set( { weekday: Number( day ) } )
						}
					/>
				) }
				{ value.frequency === 'monthly' && (
					<Select
						label={ __( 'Day of the month', 'blubiq' ) }
						help={ __(
							'Up to 28, so it exists in every month.',
							'blubiq'
						) }
						value={ String( value.monthday ) }
						options={ Array.from( { length: 28 }, ( _, i ) => ( {
							value: String( i + 1 ),
							label: String( i + 1 ),
						} ) ) }
						onChange={ ( day ) =>
							set( { monthday: Number( day ) } )
						}
					/>
				) }
			</div>
			{ on && kind === 'files' && (
				<PartsPicker
					legend={ __( 'What to save', 'blubiq' ) }
					parts={ FILE_PARTS }
					value={ value.parts }
					onChange={ ( parts ) => set( { parts } ) }
					off={ off }
				/>
			) }
			{ on && (
				<DestinationsPicker
					archives={ status.archives }
					value={ destinations }
					onChange={ ( list ) => set( { destinations: list } ) }
					onlyRemote={ value.onlyRemote }
					onOnlyRemote={ ( onlyRemote ) => set( { onlyRemote } ) }
				/>
			) }
			{ on && kind === 'files' && (
				<div className="zz-bk-incremental">
					<InfoToggle
						label={ __(
							'Changed files only (incremental)',
							'blubiq'
						) }
						info={ __(
							'After a full backup, the following backups save only new or changed files: they are much lighter and faster. To restore one you also need the full backup and the incrementals before it, which bqBackup keeps automatically. Doesn’t apply to encrypted backups.',
							'blubiq'
						) }
						extra={ <TierTag feature="incremental" /> }
						disabled={
							! incrementalTier.open && ! value.incremental
						}
						checked={ !! value.incremental }
						onChange={ ( incremental ) => set( { incremental } ) }
					/>
					{ value.incremental && (
						<Select
							label={ __( 'A full backup every', 'blubiq' ) }
							help={ __(
								'More incrementals in a row mean lighter backups but restores with more pieces.',
								'blubiq'
							) }
							value={ String( value.fullEvery ?? 7 ) }
							options={ [ 3, 5, 7, 10, 14, 30 ].map(
								( every ) => ( {
									value: String( every ),
									label: sprintf(
										/* translators: %d: Number of backups. */
										__( '%d backup', 'blubiq' ),
										every
									),
								} )
							) }
							onChange={ ( every ) =>
								set( { fullEvery: Number( every ) } )
							}
						/>
					) }
				</div>
			) }
			{ on && (
				<div className="zz-bk-retention">
					<Choice
						label={ __( 'Which ones to keep', 'blubiq' ) }
						variant="segmented"
						allowUnset={ false }
						value={ retention.mode }
						options={ [
							{
								value: 'count',
								label: __( 'The latest', 'blubiq' ),
							},
							{
								value: 'gfs',
								label: __( 'Daily, weekly, monthly', 'blubiq' ),
							},
						] }
						onChange={ ( mode ) => {
							
							if ( mode === 'gfs' && ! retentionTier.open ) {
								return;
							}
							setRetention( {
								mode: mode as Retention[ 'mode' ],
							} );
						} }
					/>
					<TierTag feature="retention" />
					{ retention.mode === 'gfs' ? (
						<>
							<div className="zz-px-fields zz-bk-fields zz-bk-gfs">
								{ (
									[
										[ 'daily', __( 'Days', 'blubiq' ), 90 ],
										[
											'weekly',
											__( 'Weeks', 'blubiq' ),
											104,
										],
										[
											'monthly',
											__( 'Months', 'blubiq' ),
											120,
										],
										[
											'yearly',
											__( 'Years', 'blubiq' ),
											30,
										],
									] as const
								 ).map( ( [ key, label, max ] ) => (
									<TextControl
										key={ key }
										__next40pxDefaultSize
										__nextHasNoMarginBottom
										type="number"
										min={ 0 }
										max={ max }
										label={ label }
										value={ String( retention[ key ] ) }
										onChange={ ( raw ) =>
											setRetention( {
												[ key ]: whole( raw, 0, max ),
											} )
										}
									/>
								) ) }
							</div>
							<p className="zz-px-muted zz-bk-gfs__help">
								{ sprintf(
									/* translators: 1: Days, 2: Weeks, 3: Months, 4: Years. */
									__(
										'The most recent backup of each of the last %1$d days, last %2$d weeks, last %3$d months and %4$d years is kept: on the server and in external storage. Those marked to keep forever stay anyway.',
										'blubiq'
									),
									retention.daily,
									retention.weekly,
									retention.monthly,
									retention.yearly
								) }
							</p>
						</>
					) : (
						<div className="zz-px-fields zz-bk-fields">
							<TextControl
								__next40pxDefaultSize
								__nextHasNoMarginBottom
								type="number"
								min={ 1 }
								max={ 100 }
								label={ __(
									'How many to keep on the server',
									'blubiq'
								) }
								help={ __(
									'The oldest are deleted after every successful backup, except those kept forever.',
									'blubiq'
								) }
								value={ String( value.keep ) }
								onChange={ ( raw ) =>
									set( { keep: whole( raw, 1, 100 ) } )
								}
							/>
							{ destinations.length > 0 && (
								<TextControl
									__next40pxDefaultSize
									__nextHasNoMarginBottom
									type="number"
									min={ 1 }
									max={ 100 }
									label={ __(
										'How many to keep in storage',
										'blubiq'
									) }
									value={ String( value.keepRemote ) }
									onChange={ ( raw ) =>
										set( {
											keepRemote: whole( raw, 1, 100 ),
										} )
									}
								/>
							) }
						</div>
					) }
				</div>
			) }
			<p className={ `zz-bk-nextline${ on ? ' is-on' : '' }` }>
				<Icon name="calendar-clock" size={ 16 } />
				{ nextText }
			</p>
		</Card>
	);
}

export function ScheduleView( {
	onDirty,
}: {
	onDirty: ( dirty: boolean ) => void;
} ) {
	const { settings, onSettings, refresh } = useBackup();
	const saved = settings.schedules;
	const [ draft, setDraft ] = useState( saved );
	const [ busy, setBusy ] = useState( false );
	const [ result, setResult ] = useState< SaveBarResult | null >( null );
	const changed = ( kind: Kind ) =>
		JSON.stringify( draft[ kind ] ) !== JSON.stringify( saved[ kind ] );
	const dirty = changed( 'files' ) || changed( 'database' );

	useEffect( () => {
		onDirty( dirty );
	}, [ dirty, onDirty ] );

	const save = async () => {
		if ( draft.files.frequency !== 'off' && ! draft.files.parts.length ) {
			setResult( {
				status: 'error',
				messages: [
					__(
						'Choose at least one part for the file backup, or turn it off.',
						'blubiq'
					),
				],
			} );
			return;
		}
		setBusy( true );
		setResult( null );
		try {
			const response = await backupApi.saveSettings( {
				...settings,
				schedules: {
					files: draft.files,
					
					database: { ...draft.database, parts: [ 'database' ] },
				},
			} );
			onSettings( response.settings );
			setDraft( response.settings.schedules );
			setResult( {
				status: response.warnings.length ? 'warning' : 'success',
				messages: [
					__( 'Schedule saved.', 'blubiq' ),
					...response.warnings,
				],
			} );
			
			await refresh();
		} catch ( error ) {
			setResult( {
				status: 'error',
				messages: [
					errorText(
						error,
						__( 'Could not save: try again.', 'blubiq' )
					),
				],
			} );
		} finally {
			setBusy( false );
		}
	};

	return (
		<div className="zz-px-view zz-bk-schedules">
			<div className="zz-px-card zz-bk-cron">
				<p className="zz-bk-cron__text">
					<Icon name="info" size={ 16 } />
					<span>
						{ __(
							'Scheduled backups start with WP-Cron, which WordPress checks only when someone visits the site: on a low-traffic site they may start late.',
							'blubiq'
						) }
					</span>
				</p>
				<CronHelp />
			</div>
			<div className="zz-px-grid zz-bk-grid">
				<ScheduleCard
					kind="files"
					value={ draft.files }
					changed={ changed( 'files' ) }
					onChange={ ( files ) => setDraft( { ...draft, files } ) }
				/>
				<ScheduleCard
					kind="database"
					value={ draft.database }
					changed={ changed( 'database' ) }
					onChange={ ( database ) =>
						setDraft( { ...draft, database } )
					}
				/>
			</div>
			<FloatingSaveBar
				dirty={ dirty }
				busy={ busy }
				result={ result }
				label={ __( 'Save the schedule', 'blubiq' ) }
				text={ __( 'You changed the schedule.', 'blubiq' ) }
				onSave={ () => void save() }
				onReset={ () => setDraft( saved ) }
			/>
		</div>
	);
}
