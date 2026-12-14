







import { Modal } from '@wordpress/components';
import { __, sprintf } from '../i18n';
import { Icon } from '../ui/Icon';
import './share-examples.css';

interface Props {
	siteName: string;
	 
	siteUrl: string;
	description: string;
	image: string | null;
	 
	handle: string;
	onClose: () => void;
}






export function shareDomain( url: string ): string {
	try {
		return new URL( url ).hostname.replace( /^www\./, '' );
	} catch {
		return 'tuosito.it';
	}
}

function Picture( { image }: { image: string | null } ) {
	return image ? (
		<img className="zz-share__img" src={ image } alt="" />
	) : (
		<span className="zz-share__img is-empty" aria-hidden="true">
			<Icon name="image" size={ 28 } />
			<small>1200 × 630</small>
		</span>
	);
}

export function ShareExamples( {
	siteName,
	siteUrl,
	description,
	image,
	handle,
	onClose,
}: Props ) {
	const domain = shareDomain( siteUrl );
	const title = siteName || __( 'Your site', 'blubiq' );
	const text =
		description ||
		__(
			'The page description, the same one that appears on Google.',
			'blubiq'
		);
	const account = handle || '@tuosito';
	return (
		<Modal
			title={ __( 'When someone shares the site', 'blubiq' ) }
			onRequestClose={ onClose }
			className="zz-modal zz-share-modal"
			size="large"
		>
			<p className="zz-share__lead">
				{ __(
					'Whoever pastes a page address into a social network or a chat doesn’t see just the link: a preview appears with image, title, description and domain. blubiq prepares it by itself (Open Graph and X card) with each page’s SEO title and description; here you choose the fallback image, for pages that don’t have their own, and the site’s X account.',
					'blubiq'
				) }
			</p>

			<h3 className="zz-share__title">
				{ __( 'How it looks', 'blubiq' ) }
			</h3>
			<div className="zz-share__grid">
				<figure className="zz-share__example">
					<figcaption>Facebook · LinkedIn</figcaption>
					<div className="zz-share__card is-facebook">
						<Picture image={ image } />
						<div className="zz-share__meta">
							<span className="zz-share__domain">
								{ domain.toUpperCase() }
							</span>
							<strong>{ title }</strong>
							<span className="zz-share__text">{ text }</span>
						</div>
					</div>
				</figure>

				<figure className="zz-share__example">
					<figcaption>WhatsApp · Telegram</figcaption>
					<div className="zz-share__chat">
						<div className="zz-share__bubble">
							<div className="zz-share__card is-chat">
								<Picture image={ image } />
								<div className="zz-share__meta">
									<strong>{ title }</strong>
									<span className="zz-share__text">
										{ text }
									</span>
									<span className="zz-share__domain">
										{ domain }
									</span>
								</div>
							</div>
							<span className="zz-share__link">
								{ `https://${ domain }/` }
							</span>
						</div>
					</div>
				</figure>

				<figure className="zz-share__example is-wide">
					<figcaption>X (Twitter)</figcaption>
					<div className="zz-share__post">
						<div className="zz-share__post-head">
							<span
								className="zz-share__avatar"
								aria-hidden="true"
							/>
							<span>
								<strong>
									{ __( 'One of your customers', 'blubiq' ) }
								</strong>
								<small>@cliente</small>
							</span>
						</div>
						<p className="zz-share__post-text">
							{ __( 'Look here 👇', 'blubiq' ) }
						</p>
						<div className="zz-share__card is-x">
							<Picture image={ image } />
							<span className="zz-share__x-title">{ title }</span>
						</div>
						<span className="zz-share__x-from">
							{ sprintf(
								/* translators: %s: Site domain, e.g. yoursite.com. */
								__( 'From %s', 'blubiq' ),
								domain
							) }
						</span>
						<div
							className={ `zz-share__x-site${
								handle ? '' : ' is-example'
							}` }
						>
							<Icon name="at-sign" size={ 14 } />
							<span>
								{ sprintf(
									/* translators: %s: Site X account, e.g. @yoursite. */
									__( 'Card linked to %s', 'blubiq' ),
									account
								) }
							</span>
						</div>
					</div>
				</figure>
			</div>

			<h3 className="zz-share__title">
				{ __( 'The X account (@yoursite)', 'blubiq' ) }
			</h3>
			<p>
				{ __(
					'By entering the site’s account, every X preview says the site is yours (twitter:site): X can show the account next to the card, whoever sees it finds the profile to follow right away, and the site’s shares count in the account’s statistics. Without the account the preview still appears, just without the link to the profile.',
					'blubiq'
				) }
			</p>
			<ul className="zz-share__notes">
				<li className="is-info">
					<Icon name="info" size={ 16 } />
					<span>
						{ __(
							'Write only the name, with or without the at sign: @yoursite or yoursite, from 1 to 15 letters, numbers or underscores. The profile address, x.com/yoursite, works too.',
							'blubiq'
						) }
					</span>
				</li>
			</ul>

			<h3 className="zz-share__title">
				{ __( 'Good to know', 'blubiq' ) }
			</h3>
			<ul className="zz-share__notes">
				<li className="is-info">
					<Icon name="image" size={ 16 } />
					<span>
						{ __(
							'Image 1200 × 630 pixels (1.91:1 ratio), JPG or PNG under 5 MB. Keep text and logo in the center: WhatsApp and some social networks crop the sides or show it square.',
							'blubiq'
						) }
					</span>
				</li>
				<li className="is-info">
					<Icon name="file-text" size={ 16 } />
					<span>
						{ __(
							'This image applies only to pages without an image of their own: a post with a featured image, or a page with the image chosen in the editor’s SEO tab, uses its own.',
							'blubiq'
						) }
					</span>
				</li>
				<li className="is-warning">
					<Icon name="alert-triangle" size={ 16 } />
					<span>
						{ __(
							'Social networks remember the preview for days: if you change the image of an already shared page, refresh it with Facebook’s Sharing Debugger or LinkedIn’s Post Inspector, otherwise the old one still shows.',
							'blubiq'
						) }
					</span>
				</li>
				<li className="is-danger">
					<Icon name="shield-alert" size={ 16 } />
					<span>
						{ __(
							'Use only your own images or ones you are licensed to use: the preview spreads wherever the link is shared, even outside your control.',
							'blubiq'
						) }
					</span>
				</li>
			</ul>
		</Modal>
	);
}
