







import { __ } from '../i18n';
import type { NodeConditions, Operation } from '../api/types';
import type { ConditionRule } from '../config';

 
export const PLACEHOLDER_RULE = 'placeholder';

 
export const MAX_EMAIL_RULES = 30;

 
export const VALUE_MAX = 200;

export type PlaceholderOp = NonNullable< ConditionRule[ 'op' ] >;

 
export const placeholderOps = (): {
	value: PlaceholderOp;
	label: string;
}[] => [
	{ value: 'filled', label: __( 'is not empty', 'blubiq' ) },
	{ value: 'empty', label: __( 'is empty', 'blubiq' ) },
	{ value: 'equals', label: __( 'is equal to', 'blubiq' ) },
	{ value: 'not_equals', label: __( 'is different from', 'blubiq' ) },
	{ value: 'contains', label: __( 'contains', 'blubiq' ) },
	{ value: 'not_contains', label: __( 'does not contain', 'blubiq' ) },
];

 
export const opNeedsValue = ( op: PlaceholderOp | undefined ): boolean =>
	op !== undefined && op !== 'filled' && op !== 'empty';






export const emailRules = (
	conditions: NodeConditions | null | undefined
): ConditionRule[] =>
	( conditions?.rules ?? [] ).filter(
		( rule ) => rule.type === PLACEHOLDER_RULE
	);

 
export const CLIENT_RULE = 'mail_client';

 
export type ClientChoice = 'all' | 'only' | 'except';






export function clientChoice(
	conditions: NodeConditions | null | undefined
): ClientChoice {
	const rule = ( conditions?.rules ?? [] ).find(
		( item ) => item.type === CLIENT_RULE && item.value === 'outlook'
	);
	if ( ! rule ) {
		return 'all';
	}
	return rule.op === 'not_equals' ? 'except' : 'only';
}






export const blankEmailRule = ( name: string ): ConditionRule => ( {
	type: PLACEHOLDER_RULE,
	name,
	op: 'filled',
} );








export function emailConditions(
	rules: ConditionRule[],
	client: ClientChoice = 'all'
): NodeConditions | null {
	const clean: ConditionRule[] = [];
	for ( const rule of rules ) {
		const name = ( rule.name ?? '' ).replace( /[^A-Za-z0-9_]/g, '' );
		if ( ! name || clean.length >= MAX_EMAIL_RULES ) {
			continue;
		}
		const op: PlaceholderOp = placeholderOps().some(
			( item ) => item.value === rule.op
		)
			? ( rule.op as PlaceholderOp )
			: 'filled';
		const out: ConditionRule = { type: PLACEHOLDER_RULE, name, op };
		if ( opNeedsValue( op ) ) {
			out.value = String( rule.value ?? '' )
				.trim()
				.slice( 0, VALUE_MAX );
		}
		if ( clean.length > 0 && rule.or ) {
			out.or = true;
		}
		clean.push( out );
	}
	
	if ( client !== 'all' ) {
		clean.push( {
			type: CLIENT_RULE,
			value: 'outlook',
			op: client === 'only' ? 'equals' : 'not_equals',
		} );
	}
	return clean.length ? { rules: clean } : null;
}








export function emailConditionsOperation(
	nodeId: string,
	rules: ConditionRule[],
	client: ClientChoice = 'all'
): Operation {
	const conditions = emailConditions( rules, client );
	return conditions
		? { op: 'update', nodeId, set: { conditions } }
		: { op: 'update', nodeId, unset: [ 'conditions' ] };
}
