



import { TimeField } from '../../ui/DateTimeField';
import { useEffect, useMemo, useState } from 'react';
import { Button, TextControl } from '@wordpress/components';
import { __, sprintf, _x } from '../../i18n';
import { Choice } from '../../ui/controls';
import { Collapse } from '../../ui/Collapse';
import { Icon } from '../../ui/Icon';
import { InfoToggle } from '../../ui/InfoTip';
import { Select } from '../../ui/Select';
import { PathPicker } from '../../cache/admin/ui';
import { Card, SaveBar } from '../../pixels/admin/ui';
import { useSave, whole } from './parts';
import type {
	ChatSettings,
	PageRule,
	PageSettings,
	ScheduleSettings,
	TriggerSettings,
	ViewProps,
} from './types';

type Rules = Pick< ChatSettings, 'triggers' | 'schedule' | 'pages' >;

const DAYS: [ string, string ][] = [
	[ 'mon', __( 'Monday', 'blubiq' ) ],
	[ 'tue', __( 'Tuesday', 'blubiq' ) ],
	[ 'wed', __( 'Wednesday', 'blubiq' ) ],
	[ 'thu', __( 'Thursday', 'blubiq' ) ],
	[ 'fri', __( 'Friday', 'blubiq' ) ],
	[ 'sat', __( 'Saturday', 'blubiq' ) ],
	[ 'sun', __( 'Sunday', 'blubiq' ) ],
];

export function RulesView( { state, onState, onDirty, onPreview }: ViewProps ) {
	const initial = useMemo< Rules >(
		() => ( {
			triggers: state.settings.triggers,
			schedule: state.settings.schedule,
			pages: state.settings.pages,
		} ),
		[ state ]
	);
	const [ draft, setDraft ] = useState< Rules >( initial );
	useEffect( () => setDraft( initial ), [ initial ] );
	const dirty = JSON.stringify( draft ) !== JSON.stringify( initial );
	useEffect( () => onDirty( dirty ), [ dirty, onDirty ] );
	useEffect(
		() => onPreview( dirty ? draft : null ),
		[ draft, dirty, onPreview ]
	);
	useEffect( () => () => onPreview( null ), [ onPreview ] );
	const { busy, result, save } = useSave(
		onState,
		__( 'Rules saved.', 'blubiq' )
	);

	const triggers = ( changes: Partial< TriggerSettings > ) =>
		setDraft( { ...draft, triggers: { ...draft.triggers, ...changes } } );
	const schedule = ( changes: Partial< ScheduleSettings > ) =>
		setDraft( { ...draft, schedule: { ...draft.schedule, ...changes } } );
	const pages = ( changes: Partial< PageSettings > ) =>
		setDraft( { ...draft, pages: { ...draft.pages, ...changes } } );
	const day = (
		key: string,
		changes: Partial< ScheduleSettings[ 'days' ][ string ] >
	) =>
		schedule( {
			days: {
				...draft.schedule.days,
				[ key ]: { ...draft.schedule.days[ key ], ...changes },
			},
		} );
	const rule = ( index: number, changes: Partial< PageRule > ) =>
		pages( {
			rules: draft.pages.rules.map( ( item, position ) =>
				position === index ? { ...item, ...changes } : item
			),
		} );
	const seconds = (
		key: 'delay' | 'autoOpen',
		label: string,
		help: string
	) => (
		<TextControl
			__next40pxDefaultSize
			__nextHasNoMarginBottom
			type="number"
			min={ 0 }
			max={ 300 }
			label={ label }
			help={ help }
			value={ String( draft.triggers[ key ] ) }
			onChange={ ( text ) =>
				triggers( { [ key ]: whole( text, 0, 300 ) } )
			}
		/>
	);

	return (
		<div className="zz-px-view">
			<Card
				title={ __( 'When it appears', 'blubiq' ) }
				sub={ __(
					'All at zero: it appears immediately. With several conditions, the first one that happens is enough.',
					'blubiq'
				) }
			>
				<div className="zz-px-fields">
					{ seconds(
						'delay',
						__( 'After (seconds)', 'blubiq' ),
						__( 'Seconds on the page before it appears.', 'blubiq' )
					) }
					<TextControl
						__next40pxDefaultSize
						__nextHasNoMarginBottom
						type="number"
						min={ 0 }
						max={ 100 }
						label={ __( 'After scrolling (%)', 'blubiq' ) }
						help={ __(
							'Part of the page seen by scrolling.',
							'blubiq'
						) }
						value={ String( draft.triggers.scroll ) }
						onChange={ ( text ) =>
							triggers( { scroll: whole( text, 0, 100 ) } )
						}
					/>
				</div>
				<InfoToggle
					label={ __(
						'When the visitor is about to leave',
						'blubiq'
					) }
					info={ __(
						'On computer when the mouse moves toward the tabs or the address bar; on mobile when scrolling back up fast after halfway down the page.',
						'blubiq'
					) }
					checked={ draft.triggers.exit }
					onChange={ ( exit ) => triggers( { exit } ) }
				/>
				{ seconds(
					'autoOpen',
					__( 'Opens by itself after (seconds)', 'blubiq' ),
					__(
						'Once per visit, after it has appeared. 0: never.',
						'blubiq'
					)
				) }
				<div className="zz-px-toggles">
					<InfoToggle
						label={ __( 'On computer', 'blubiq' ) }
						checked={ draft.triggers.desktop }
						onChange={ ( desktop ) => triggers( { desktop } ) }
					/>
					<InfoToggle
						label={ __( 'On mobile', 'blubiq' ) }
						checked={ draft.triggers.mobile }
						onChange={ ( mobile ) => triggers( { mobile } ) }
					/>
				</div>
			</Card>

			<Card
				title={ __( 'Days and hours', 'blubiq' ) }
				sub={ sprintf(
					/* translators: %s: Site time zone. */
					__(
						'In the site’s time zone (%s, in Settings › General). A time that ends before it starts, like 22:00–02:00, crosses midnight.',
						'blubiq'
					),
					state.timezone
				) }
			>
				<InfoToggle
					label={ __( 'Only during opening hours', 'blubiq' ) }
					checked={ draft.schedule.enabled }
					onChange={ ( enabled ) => schedule( { enabled } ) }
				/>
				<Collapse open={ draft.schedule.enabled }>
					<div className="zz-chat-days">
						{ DAYS.map( ( [ key, label ] ) => {
							const item = draft.schedule.days[ key ];
							return (
								<div
									key={ key }
									className={ `zz-chat-day${ item.on ? '' : ' is-off' }` }
								>
									<InfoToggle
										label={ label }
										checked={ item.on }
										onChange={ ( on ) =>
											day( key, { on } )
										}
									/>
									<TimeField
										label={ _x(
											'From',
											'time start, feminine plural',
											'blubiq'
										) }
										disabled={ ! item.on }
										value={ item.from }
										onChange={ ( from ) =>
											day( key, { from: from ?? '' } )
										}
									/>
									<TimeField
										label={ _x(
											'To',
											'time end, feminine plural',
											'blubiq'
										) }
										disabled={ ! item.on }
										value={
											item.to === '24:00'
												? '23:59'
												: item.to
										}
										onChange={ ( to ) =>
											day( key, { to: to ?? '' } )
										}
									/>
								</div>
							);
						} ) }
					</div>
					<Choice
						label={ __( 'Outside hours', 'blubiq' ) }
						variant="segmented"
						allowUnset={ false }
						value={ draft.schedule.outside }
						options={ [
							{
								value: 'hide',
								label: __(
									'The widget doesn’t appear',
									'blubiq'
								),
							},
							{
								value: 'offline',
								label: __( 'Appears with a notice', 'blubiq' ),
							},
						] }
						onChange={ ( outside ) =>
							schedule( {
								outside:
									outside as ScheduleSettings[ 'outside' ],
							} )
						}
					/>
					{ draft.schedule.outside === 'offline' && (
						<TextControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Notice', 'blubiq' ) }
							placeholder={ __(
								'We are closed now: write to us, we will reply as soon as possible.',
								'blubiq'
							) }
							value={ draft.schedule.message }
							onChange={ ( message ) => schedule( { message } ) }
						/>
					) }
				</Collapse>
			</Card>

			<Card
				title={ __( 'Pages', 'blubiq' ) }
				sub={ __(
					'Type part of the address, like /shop or /contact, or a full address.',
					'blubiq'
				) }
			>
				<Choice
					label={ __( 'Where it appears', 'blubiq' ) }
					variant="segmented"
					allowUnset={ false }
					value={ draft.pages.mode }
					options={ [
						{
							value: 'all',
							label: __( 'All pages', 'blubiq' ),
						},
						{
							value: 'only',
							label: __( 'Only these', 'blubiq' ),
						},
						{
							value: 'except',
							label: __( 'Except these', 'blubiq' ),
						},
					] }
					onChange={ ( mode ) =>
						pages( { mode: mode as PageSettings[ 'mode' ] } )
					}
				/>
				<Collapse open={ draft.pages.mode !== 'all' }>
					<ul className="zz-chat-rules">
						{ draft.pages.rules.map( ( item, index ) => (
							<li key={ index }>
								<Select
									label={ __( 'Comparison', 'blubiq' ) }
									hideLabelFromVision
									value={ item.match }
									options={ [
										{
											value: 'contains',
											label: __( 'Contains', 'blubiq' ),
										},
										{
											value: 'start',
											label: __(
												'Starts with',
												'blubiq'
											),
										},
										{
											value: 'exact',
											label: __(
												'Is equal to',
												'blubiq'
											),
										},
									] }
									onChange={ ( match ) =>
										rule( index, {
											match: match as PageRule[ 'match' ],
										} )
									}
								/>
								<PathPicker
									label={ __( 'Page or address', 'blubiq' ) }
									placeholder={ __(
										'Search a page or type /contact',
										'blubiq'
									) }
									value={ item.value }
									onChange={ ( value ) =>
										rule( index, { value } )
									}
								/>
								<Button
									isDestructive
									icon={ <Icon name="trash" size={ 16 } /> }
									label={ __( 'Remove the rule', 'blubiq' ) }
									onClick={ () =>
										pages( {
											rules: draft.pages.rules.filter(
												( _item, position ) =>
													position !== index
											),
										} )
									}
								/>
							</li>
						) ) }
					</ul>
					<Button
						variant="secondary"
						icon={ <Icon name="plus" size={ 16 } /> }
						disabled={ draft.pages.rules.length >= 50 }
						onClick={ () =>
							pages( {
								rules: [
									...draft.pages.rules,
									{ match: 'contains', value: '' },
								],
							} )
						}
					>
						{ __( 'Add a rule', 'blubiq' ) }
					</Button>
				</Collapse>
			</Card>

			<SaveBar
				label={ __( 'Save the rules', 'blubiq' ) }
				busy={ busy }
				dirty={ dirty }
				result={ result }
				onSave={ () => void save( draft ) }
				onReset={ () => setDraft( initial ) }
			/>
		</div>
	);
}
