





import { useState } from 'react';
import { __, sprintf, _x } from '../i18n';
import type { EmailFields } from '../api/types';
import { DebouncedText } from '../inspector/DebouncedText';
import { useEditorStore } from '../store';
import { CopyButton } from '../ui/CopyButton';
import { emailMode } from './mode';
import './email-page.css';






export const placeholder = ( key: string ): string => `{{${ key }}}`;

export function EmailPageFields() {
	const postId = useEditorStore( ( s ) => s.postId );
	const api = useEditorStore( ( s ) => s.api );
	const title = useEditorStore( ( s ) => s.postTitle );
	const setPostTitle = useEditorStore( ( s ) => s.setPostTitle );
	const showNotice = useEditorStore( ( s ) => s.showNotice );
	const mode = emailMode();
	const [ preheader, setPreheader ] = useState( mode?.preheader ?? '' );
	const [ subject, setSubject ] = useState( mode?.subject ?? '' );

	const save = async ( data: EmailFields ) => {
		
		if ( ! api.saveEmailFields ) {
			return;
		}
		try {
			await api.saveEmailFields( postId, data );
			if ( data.title !== undefined ) {
				setPostTitle( data.title );
			}
			if ( data.preheader !== undefined && mode ) {
				mode.preheader = data.preheader;
			}
			if ( data.subject !== undefined && mode ) {
				mode.subject = data.subject;
			}
		} catch {
			showNotice( __( 'Not saved: try again.', 'blubiq' ) );
		}
	};

	return (
		<div className="zz-inspector__fields zz-email-page">
			{ mode?.variantOf && (
				<p className="zz-email-page__help zz-email-page__variant">
					{ sprintf(
						/* translators: %s: Original template name. */
						__(
							'This is variant B of the A/B test of “%s”: changes only apply to emails that receive B. Publish it before turning on the test.',
							'blubiq'
						),
						mode.variantOf.title
					) }
				</p>
			) }
			<DebouncedText
				label={ __( 'Template name', 'blubiq' ) }
				value={ title }
				onChange={ ( next ) => void save( { title: next } ) }
			/>
			<DebouncedText
				label={ _x(
					'Preview text',
					'email page fields, preheader',
					'blubiq'
				) }
				help={ __(
					'Mailboxes show it next to the subject, in the inbox. Empty: the start of the email text. Accepts placeholders.',
					'blubiq'
				) }
				value={ preheader }
				multiline
				onChange={ ( next ) => {
					setPreheader( next );
					void save( { preheader: next } );
				} }
			/>
			{ mode?.translation && (
				<DebouncedText
					label={ __( 'Subject in this language', 'blubiq' ) }
					help={ __(
						'In place of the subject chosen in Email templates, for emails sent in this language. Empty: the one chosen there, or the email’s own. Accepts placeholders.',
						'blubiq'
					) }
					value={ subject }
					onChange={ ( next ) => {
						setSubject( next );
						void save( { subject: next } );
					} }
				/>
			) }
			<div className="zz-email-page__placeholders">
				<span className="zz-email-page__label">
					{ __( 'Placeholders', 'blubiq' ) }
				</span>
				<p className="zz-email-page__help">
					{ __(
						'They’re written in texts and become the real values on sending. These apply in all emails; those of a single email are chosen from the text bar.',
						'blubiq'
					) }
				</p>
				<div className="zz-email-page__chips">
					{ Object.entries( mode?.placeholders ?? {} ).map(
						( [ key, label ] ) => (
							<CopyButton
								key={ key }
								value={ placeholder( key ) }
								label={ label }
								className="zz-email-page__chip"
							>
								{ placeholder( key ) }
							</CopyButton>
						)
					) }
				</div>
			</div>
		</div>
	);
}
