





import { request } from '../api/client';

 
export interface AccessAdminConfig {
	restRoot: string;
	nonce: string;
	 
	reload: string;
}

 
export interface AccessRole {
	key: string;
	 
	name: string;
	 
	custom: boolean;
	 
	originalName: string | null;
	users: number;
	 
	level: string;
	 
	levelChosen: boolean;
	 
	mine: boolean;
	capabilities: string[];
	 
	locked: string[];
}

 
export interface AccessLevel {
	key: string;
	label: string;
	base: boolean;
	abilities: string[];
	 
	roles: string[];
	 
	defaultLabel?: string;
	defaultAbilities?: string[];
	changed?: boolean;
	 
	from?: string;
}

export interface AbilityInfo {
	key: string;
	label: string;
	help: string;
}

 
export interface CapGroup {
	key: string;
	label: string;
	caps: { cap: string; label: string }[];
}

export interface AccessState {
	 
	message: string;
	roles: AccessRole[];
	levels: AccessLevel[];
	abilities: AbilityInfo[];
	groups: CapGroup[];
	 
	grantable: string[];
	 
	defaultRole: { key: string; name: string };
	 
	canRoles: boolean;
	 
	rolesWritable: boolean;
}

export interface LevelChanges {
	label?: string;
	abilities?: string[];
}

export interface RoleChanges {
	name?: string;
	resetName?: boolean;
	capabilities?: Record< string, boolean >;
}

export const loadAccess = (): Promise< AccessState > =>
	request< AccessState >( '/access' );

export const saveLevel = (
	key: string,
	data: LevelChanges
): Promise< AccessState > =>
	request< AccessState >( `/access/levels/${ encodeURIComponent( key ) }`, {
		method: 'POST',
		data,
	} );

export const resetLevel = ( key: string ): Promise< AccessState > =>
	request< AccessState >(
		`/access/levels/${ encodeURIComponent( key ) }/reset`,
		{ method: 'POST' }
	);

export const deleteLevel = ( key: string ): Promise< AccessState > =>
	request< AccessState >( `/access/levels/${ encodeURIComponent( key ) }`, {
		method: 'DELETE',
	} );

export const saveRole = (
	key: string,
	data: RoleChanges
): Promise< AccessState > =>
	request< AccessState >( `/access/roles/${ encodeURIComponent( key ) }`, {
		method: 'POST',
		data,
	} );

export const deleteRole = ( key: string ): Promise< AccessState > =>
	request< AccessState >( `/access/roles/${ encodeURIComponent( key ) }`, {
		method: 'DELETE',
	} );
