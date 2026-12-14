




import { useId } from 'react';
import { __, _x } from '../i18n';
import { Select } from './Select';
import {
	describeSchedule,
	sanitizeSchedule,
	unitLabel,
	weekdays,
	type ScheduleRule,
	type ScheduleUnit,
} from './schedule';
import './schedule.css';










export function ScheduleField( {
	label,
	value,
	onChange,
	note,
}: {
	label: string;
	value: Partial< ScheduleRule >;
	onChange: ( value: ScheduleRule ) => void;
	note?: React.ReactNode;
} ) {
	const id = useId();
	const rule = sanitizeSchedule( value );
	const set = ( changes: Partial< ScheduleRule > ) =>
		onChange( sanitizeSchedule( { ...rule, ...changes } ) );
	return (
		<div
			className="zz-schedule"
			role="group"
			aria-labelledby={ `${ id }-label` }
		>
			<span className="zz-field__label" id={ `${ id }-label` }>
				{ label }
			</span>
			<div className="zz-schedule__row">
				<span>{ __( 'Every', 'blubiq' ) }</span>
				<input
					type="number"
					className="components-text-control__input zz-schedule__number"
					min={ 1 }
					max={ 90 }
					aria-label={ __( 'How often', 'blubiq' ) }
					value={ rule.every }
					onChange={ ( event ) =>
						set( { every: Number( event.target.value ) || 1 } )
					}
				/>
				<Select
					aria-label={ __( 'Unit', 'blubiq' ) }
					hideLabelFromVision
					search="off"
					value={ rule.unit }
					options={ ( [ 'days', 'weeks', 'months' ] as const ).map(
						( unit ) => ( {
							value: unit,
							label: unitLabel( unit, rule.every ),
						} )
					) }
					onChange={ ( unit ) =>
						set( { unit: unit as ScheduleUnit } )
					}
				/>
				{ rule.unit === 'weeks' && (
					<>
						<span>
							{ _x( 'on', 'schedule field, of', 'blubiq' ) }
						</span>
						<Select
							aria-label={ __( 'Day of the week', 'blubiq' ) }
							hideLabelFromVision
							search="off"
							value={ String( rule.weekday ) }
							options={ weekdays().map( ( day, index ) => ( {
								value: String( index + 1 ),
								label: day,
							} ) ) }
							onChange={ ( day ) =>
								set( { weekday: Number( day ) } )
							}
						/>
					</>
				) }
				{ rule.unit === 'months' && (
					<>
						<span>{ __( 'on day', 'blubiq' ) }</span>
						<input
							type="number"
							className="components-text-control__input zz-schedule__number"
							min={ 1 }
							max={ 28 }
							aria-label={ __( 'Day of the month', 'blubiq' ) }
							value={ rule.monthday }
							onChange={ ( event ) =>
								set( {
									monthday: Number( event.target.value ) || 1,
								} )
							}
						/>
					</>
				) }
			</div>
			<p className="zz-schedule__sum">
				{ describeSchedule( rule ) }
				{ note && <> · { note }</> }
			</p>
		</div>
	);
}
