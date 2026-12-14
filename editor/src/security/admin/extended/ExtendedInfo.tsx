










import { createPortal } from 'react-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@wordpress/components';
import { __, sprintf } from '../../../i18n';
import { Details } from '../../../ui/Collapse';
import { Icon } from '../../../ui/Icon';
import '../../../ui/confirm.css';
import {
	removalFiles,
	waitMinutes,
	type ExtendedStatus,
	type RemovalFile,
} from './state';
import './extended.css';

 
const CLOSE_MS = 160;

 
const fileName = ( file: RemovalFile ): string =>
	file.id === 'user_ini' ? '.user.ini' : '.htaccess';








export function ExtendedInfo( {
	status,
	onClose,
}: {
	status: ExtendedStatus | null;
	onClose: () => void;
} ) {
	const ref = useRef< HTMLDialogElement >( null );
	const opener = useRef< HTMLElement | null >( null );
	const [ closing, setClosing ] = useState( false );

	useEffect( () => {
		const dialog = ref.current;
		opener.current = ( dialog?.ownerDocument.activeElement ??
			null ) as HTMLElement | null;
		if ( dialog && ! dialog.open ) {
			if ( typeof dialog.showModal === 'function' ) {
				dialog.showModal();
			} else {
				dialog.setAttribute( 'open', '' );
			}
		}
	}, [] );

	const close = useCallback( () => {
		if ( closing ) {
			return;
		}
		setClosing( true );
		const reduce = window.matchMedia?.(
			'(prefers-reduced-motion: reduce)'
		).matches;
		window.setTimeout(
			() => {
				ref.current?.close();
				if ( opener.current?.isConnected ) {
					opener.current.focus( { preventScroll: true } );
				}
				onClose();
			},
			reduce ? 0 : CLOSE_MS
		);
	}, [ closing, onClose ] );

	const files = status ? removalFiles( status ) : [];
	const where = files.length
		? files
				.map( ( file ) => `${ fileName( file ) } (${ file.path })` )
				.join( ' · ' )
		: __( '.user.ini or .htaccess in the WordPress folder', 'blubiq' );
	const disable = status?.paths.disable ?? 'wp-content/blubiq-waf/disable';
	const minutes = waitMinutes( status?.ttl ?? 0 );

	return createPortal(
		// eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
		<dialog
			ref={ ref }
			className={ `zz-dialog zz-modal zz-sec-waf-info${
				closing ? ' is-closing' : ''
			}` }
			aria-labelledby="zz-sec-waf-info-title"
			onCancel={ ( event ) => {
				event.preventDefault();
				close();
			} }
			onClick={ ( event ) => {
				
				const dialog = ref.current;
				if ( ! dialog || event.target !== dialog ) {
					return;
				}
				const box = dialog.getBoundingClientRect();
				if (
					event.clientX < box.left ||
					event.clientX > box.right ||
					event.clientY < box.top ||
					event.clientY > box.bottom
				) {
					close();
				}
			} }
			onKeyDown={ ( event ) => event.stopPropagation() }
		>
			<header className="zz-sec-waf-info__header">
				<span className="zz-dialog__icon" aria-hidden="true">
					<Icon name="shield" size={ 22 } />
				</span>
				<h2 id="zz-sec-waf-info-title">
					{ __( 'Extended protection (before WordPress)', 'blubiq' ) }
				</h2>
				<button
					type="button"
					className="zz-sec-waf-info__close"
					aria-label={ __( 'Close', 'blubiq' ) }
					onClick={ close }
				>
					<Icon name="x" size={ 16 } />
				</button>
			</header>
			<div className="zz-sec-waf-info__body">
				<section>
					<h3>{ __( 'What it does', 'blubiq' ) }</h3>
					<p>
						{ __(
							'The request firewall starts with the plugin, so it only sees what goes through WordPress. With extended protection the server loads a small file (wp-content/blubiq-waf.php) before any other PHP code, and every request goes through the same rules, the same allowed IPs and the same blocks as the firewall. Anyone logged in as editor or administrator is not checked: they get a signed technical cookie (blubiq_waf_trust).',
							'blubiq'
						) }
					</p>
				</section>
				<section>
					<h3>{ __( 'What you gain', 'blubiq' ) }</h3>
					<ul>
						<li>
							{ __(
								'It also protects direct requests to plugin PHP files that don’t load WordPress: that is where plugin flaws are usually exploited.',
								'blubiq'
							) }
						</li>
						<li>
							{ __(
								'It blocks earlier and faster: an attack request doesn’t start WordPress, the database or the other plugins.',
								'blubiq'
							) }
						</li>
					</ul>
				</section>
				<section>
					<h3>{ __( 'The risks and what to do', 'blubiq' ) }</h3>
					<ul className="zz-sec-waf-info__risks">
						<li>
							<strong>
								{ __(
									'The site goes down if the file disappears.',
									'blubiq'
								) }
							</strong>
							<span>
								{ sprintf(
									/* translators: 1: Server files, 2: Emergency files. */
									__(
										'The server looks for the file on every request: if wp-content/blubiq-waf.php is deleted or not copied (the plugin removed via FTP, the site moved elsewhere with .user.ini but without the file) while the line is still there, every page gives an error. What to do: remove the line from %1$s. If instead the file is there but blocks too much, create the empty file %2$s: the firewall immediately stops doing anything.',
										'blubiq'
									),
									where,
									disable
								) }
							</span>
						</li>
						<li>
							<strong>
								{ __(
									'Some hosting providers don’t read .user.ini or don’t allow changing it.',
									'blubiq'
								) }
							</strong>
							<span>
								{ __(
									'The protection stays “activating” and after an hour becomes “error”. It does no harm: the plugin firewall remains. Turn it off, or ask your hosting provider to read .user.ini.',
									'blubiq'
								) }
							</span>
						</li>
						<li>
							<strong>
								{ __(
									'Another file is already loaded before WordPress.',
									'blubiq'
								) }
							</strong>
							<span>
								{ __(
									'Wordfence or the hosting provider may already have their own auto_prepend_file, and you can only have one: blubiq doesn’t turn on and tells you so. The plugin firewall remains; to use this one, remove the other.',
									'blubiq'
								) }
							</span>
						</li>
						<li>
							<strong>
								{ sprintf(
									/* translators: %d: Minutes. */
									__(
										'Turning it on and off takes up to %d minutes.',
										'blubiq'
									),
									minutes
								) }
							</strong>
							<span>
								{ __(
									'PHP rereads .user.ini every so often (user_ini.cache_ttl, usually 5 minutes). When you turn it off, the file stays for at least 15 minutes and is then deleted on its own, when the server no longer looks for it: don’t delete it by hand earlier.',
									'blubiq'
								) }
							</span>
						</li>
						<li>
							<strong>
								{ __(
									'BLUBIQ_SECURITY_DISABLE doesn’t apply here.',
									'blubiq'
								) }
							</strong>
							<span>
								{ sprintf(
									/* translators: %s: Emergency files. */
									__(
										'The wp-config.php constant doesn’t stop the file, because it runs before wp-config.php. The emergency switch is the empty file %s, to create via FTP.',
										'blubiq'
									),
									disable
								) }
							</span>
						</li>
					</ul>
				</section>
				<Details
					defaultOpen={ false }
					className="zz-sec-waf-info__details"
					summaryClassName="zz-sec-waf-info__summary"
					summary={ __( 'How to remove it by hand', 'blubiq' ) }
				>
					<div className="zz-sec-waf-info__manual">
						{ ! status && (
							<p>{ __( 'Reading the site paths…', 'blubiq' ) }</p>
						) }
						{ files.map( ( file ) => (
							<div key={ file.id }>
								<p>
									{ sprintf(
										/* translators: %s: File path. */
										__(
											'Open %s and delete the lines between the two markers (included):',
											'blubiq'
										),
										file.path
									) }
								</p>
								<pre className="zz-sec-waf-info__code">
									<code>{ file.block }</code>
								</pre>
							</div>
						) ) }
						{ status && (
							<>
								<p>
									{ __(
										'Or create this empty file, the firewall stops immediately:',
										'blubiq'
									) }
								</p>
								<pre className="zz-sec-waf-info__code">
									<code>{ status.paths.disable }</code>
								</pre>
								<p>
									{ __(
										'Then you can delete wp-content/blubiq-waf.php only when the line is gone and at least 15 minutes have passed.',
										'blubiq'
									) }
								</p>
							</>
						) }
					</div>
				</Details>
			</div>
			<footer className="zz-sec-waf-info__footer">
				<Button variant="secondary" onClick={ close }>
					{ __( 'Close', 'blubiq' ) }
				</Button>
			</footer>
		</dialog>,
		document.body
	);
}
