






import { __ } from '../i18n';
import type { DocNode, NodeConditions, Operation } from '../api/types';
import type {
	ConditionRule,
	EditorConfig,
	TemplateConditions,
} from '../config';
import {
	addRule,
	groupRules,
	removeRule,
	replaceRule,
	ruleKinds,
	ruleLabel,
	setJoin,
	tidyRule,
	type RuleKind,
	type RuleNames,
} from './conditions';
import { editorConfig } from '../config';

 
export const TEXT_MAX = 300;
 
export const LINK_TEXT_MAX = 80;

 
export interface ConditionChoices {
	roles: { name: string; label: string }[];
	 
	plans: Record< string, string >;
	 
	courses: Record< string, string >;
}

 
const record = ( value: unknown ): Record< string, string > =>
	value && typeof value === 'object' && ! Array.isArray( value )
		? ( value as Record< string, string > )
		: {};






export function conditionChoices(
	config: Pick< EditorConfig, 'conditions' > | undefined = editorConfig()
): ConditionChoices {
	const source = config?.conditions;
	return {
		roles: Array.isArray( source?.roles ) ? source.roles : [],
		plans: record( source?.plans ),
		courses: record( source?.courses ),
	};
}

 
export const conditionNames = ( choices: ConditionChoices ): RuleNames => ( {
	roles: choices.roles,
	plans: choices.plans,
	courses: choices.courses,
} );





export function elementRuleKinds( choices: ConditionChoices ): RuleKind[] {
	return ruleKinds( 'require', {
		postTypes: [],
		memberships: Object.keys( choices.plans ).length > 0,
		courses: Object.keys( choices.courses ).length > 0,
	} );
}

 
const asTemplate = ( rules: ConditionRule[] ): TemplateConditions => ( {
	include: [],
	exclude: [],
	require: rules,
} );

 
function withRules(
	conditions: NodeConditions | null | undefined,
	change: ( template: TemplateConditions ) => TemplateConditions
): NodeConditions | null {
	const rules = groupRules(
		change( asTemplate( conditions?.rules ?? [] ) ),
		'require'
	);
	return rules.length ? { ...conditions, rules } : null;
}

 
export const addElementRule = (
	conditions: NodeConditions | null | undefined,
	rule: ConditionRule
): NodeConditions | null =>
	withRules( conditions, ( t ) => addRule( t, 'require', tidyRule( rule ) ) );

 
export const replaceElementRule = (
	conditions: NodeConditions | null | undefined,
	index: number,
	rule: ConditionRule
): NodeConditions | null =>
	withRules( conditions, ( t ) =>
		replaceRule( t, 'require', index, tidyRule( rule ) )
	);

 
export const removeElementRule = (
	conditions: NodeConditions | null | undefined,
	index: number
): NodeConditions | null =>
	withRules( conditions, ( t ) => removeRule( t, 'require', index ) );

 
export const joinElementRule = (
	conditions: NodeConditions | null | undefined,
	index: number,
	or: boolean
): NodeConditions | null =>
	withRules( conditions, ( t ) => setJoin( t, index, or ) );







export function cleanConditions(
	conditions: NodeConditions | null | undefined
): NodeConditions | null {
	const rules = ( conditions?.rules ?? [] ).map( tidyRule );
	if ( ! conditions || ! rules.length ) {
		return null;
	}
	const out: NodeConditions = { rules };
	if ( conditions.fallback === 'text' ) {
		out.fallback = 'text';
	}
	const text = ( conditions.text ?? '' ).trim().slice( 0, TEXT_MAX );
	const linkText = ( conditions.linkText ?? '' )
		.trim()
		.slice( 0, LINK_TEXT_MAX );
	const linkUrl = ( conditions.linkUrl ?? '' ).trim();
	if ( text ) {
		out.text = text;
	}
	if ( linkText ) {
		out.linkText = linkText;
	}
	if ( linkUrl && ! linkUrlProblem( linkUrl ) ) {
		out.linkUrl = linkUrl;
	}
	return out;
}








export function conditionsOperation(
	nodeId: string,
	conditions: NodeConditions | null | undefined
): Operation {
	const clean = cleanConditions( conditions );
	return clean
		? { op: 'update', nodeId, set: { conditions: clean } }
		: { op: 'update', nodeId, unset: [ 'conditions' ] };
}

 
export function linkUrlProblem( url: string ): string {
	const value = url.trim();
	if ( ! value || /^(https?:\/\/[^\s/]|\/(?!\/))\S*$/i.test( value ) ) {
		return '';
	}
	return __(
		'Write an address that starts with https:// or a site path that starts with /.',
		'blubiq'
	);
}








export function conditionsSummary(
	conditions: NodeConditions | null | undefined,
	names: RuleNames = {}
): string {
	return ( conditions?.rules ?? [] )
		.map( ( rule, index ) => {
			const label = ruleLabel( rule, [], {}, undefined, names );
			if ( ! index ) {
				return label;
			}
			return `${
				rule.or ? __( 'or', 'blubiq' ) : __( 'and', 'blubiq' )
			} ${ label }`;
		} )
		.join( ' ' );
}

 
export const nodeHasConditions = ( node: DocNode | null | undefined ) =>
	!! node?.conditions?.rules?.length;

 
export function treeHasConditions( node: DocNode | null | undefined ): boolean {
	if ( ! node ) {
		return false;
	}
	return (
		nodeHasConditions( node ) ||
		( node.children ?? [] ).some( treeHasConditions )
	);
}
