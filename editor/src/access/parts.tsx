



import { __ } from '../i18n';
import { Icon } from '../ui/Icon';

 
export interface Status {
	text: string;
	tone: 'ok' | 'error';
}







export function Facts( { items }: { items: React.ReactNode[] } ) {
	return (
		<ul className="zz-access-facts">
			{ items
				.filter( ( item ) => item !== '' && item !== null )
				.map( ( item, index ) => (
					<li key={ index }>{ item }</li>
				) ) }
		</ul>
	);
}








export function Notice( {
	tone,
	children,
}: {
	tone: 'info' | 'warn';
	children: React.ReactNode;
} ) {
	return (
		<div className={ `zz-access-notice is-${ tone }` }>
			<Icon
				name={ tone === 'warn' ? 'triangle-alert' : 'info' }
				size={ 16 }
			/>
			<p>{ children }</p>
		</div>
	);
}



















export function EditorFooter( {
	status,
	dirty,
	busy,
	readOnly,
	saveLabel,
	onSave,
	onDiscard,
	danger,
	extra,
}: {
	status: Status | null;
	dirty: boolean;
	busy: boolean;
	readOnly: boolean;
	saveLabel: string;
	onSave: () => void;
	onDiscard: () => void;
	danger?: { label: string; onClick: () => void };
	extra?: { label: string; onClick: () => void };
} ) {
	return (
		<div className="zz-access-footer">
			<div className="zz-access-footer__start">
				{ danger && (
					<button
						type="button"
						className="button button-link-delete"
						disabled={ busy }
						onClick={ danger.onClick }
					>
						<Icon name="trash" size={ 16 } />
						{ danger.label }
					</button>
				) }
				{ extra && (
					<button
						type="button"
						className="button"
						disabled={ busy }
						onClick={ extra.onClick }
					>
						<Icon name="refresh" size={ 16 } />
						{ extra.label }
					</button>
				) }
			</div>
			<p
				className={ `zz-access-status${
					status ? ` is-${ status.tone }` : ''
				}` }
				role={ status?.tone === 'error' ? 'alert' : 'status' }
			>
				{ status && (
					<>
						<Icon
							name={
								status.tone === 'ok'
									? 'check'
									: 'triangle-alert'
							}
							size={ 16 }
						/>
						{ status.text }
					</>
				) }
				{ ! status && dirty && __( 'Unsaved changes', 'blubiq' ) }
			</p>
			{ ! readOnly && (
				<div className="zz-access-footer__end">
					<button
						type="button"
						className="button"
						disabled={ ! dirty || busy }
						onClick={ onDiscard }
					>
						{ __( 'Undo changes', 'blubiq' ) }
					</button>
					<button
						type="button"
						className={ `button button-primary${
							busy ? ' zz-is-loading' : ''
						}` }
						aria-busy={ busy || undefined }
						disabled={ ! dirty && ! busy }
						onClick={ onSave }
					>
						{ saveLabel }
					</button>
				</div>
			) }
		</div>
	);
}
