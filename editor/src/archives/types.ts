





 
export type ArchiveFrom = 'transfer' | 'backup';

 
export type ServiceKind = 's3' | 'oauth' | 'ftp' | 'sftp' | 'webdav';





export interface ArchiveRow {
	id: string;
	name: string;
	 
	provider: string;
	 
	label: string;
	 
	where: string;
	 
	ready: boolean;
	 
	protocol: string;
	folder: string;
	 
	account: string;
	 
	endpoint: string;
	region: string;
	bucket: string;
	accessKey: string;
	secret: boolean;
	token: boolean;
	 
	email: string;
	connectedAt: string;
	 
	connectedText: string;
	 
	error: string;
	 
	host: string;
	port: string;
	user: string;
	password: boolean;
	 
	tls: string;
	 
	passive: string;
	 
	auth: string;
	privateKey: boolean;
	passphrase: boolean;
	 
	fingerprint: string;
	keyType: string;
	 
	lock: string;
	 
	lockDays: string;
}

 
export interface ArchiveService {
	id: string;
	name: string;
	kind: ServiceKind;
	 
	available: boolean;
	 
	reason: string;
	 
	connect: boolean;
	 
	note: string;
	 
	logo: string;
	 
	lock: boolean;
	 
	tls: boolean;
}

 
export type ArchiveLock = 'off' | 'governance' | 'compliance';

 
export interface ArchiveNotice {
	ok: boolean;
	message: string;
}

 
export interface ArchivesState {
	archives: ArchiveRow[];
	services: ArchiveService[];
	max: number;
	notice: ArchiveNotice | null;
}

 
export interface ArchiveFingerprint {
	value: string;
	keyType: string;
	 
	known: string;
	changed: boolean;
}

 
export interface ArchiveTest {
	ok: boolean;
	message: string;
	fingerprint?: ArchiveFingerprint;
}

 
export interface ArchiveDraft {
	id: string;
	name: string;
	provider: string;
	folder: string;
	account: string;
	endpoint: string;
	region: string;
	bucket: string;
	accessKey: string;
	secret: string;
	host: string;
	port: string;
	user: string;
	password: string;
	tls: boolean;
	passive: boolean;
	auth: 'password' | 'key';
	privateKey: string;
	passphrase: string;
	lock: ArchiveLock;
	lockDays: string;
}
