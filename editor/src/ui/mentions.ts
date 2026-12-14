





export interface MentionUser {
	id: number;
	name: string;
	 
	slug: string;
	avatar: string;
}






export function mentionQuery( before: string ): string | null {
	const found = /(?:^|[\s(])@([\p{L}\d._-]{0,40})$/u.exec( before );
	return found ? found[ 1 ] : null;
}

const fold = ( text: string ) =>
	text.normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' ).toLowerCase();







export function matchUsers(
	users: MentionUser[],
	query: string
): MentionUser[] {
	const wanted = fold( query );
	return users
		.filter(
			( user ) =>
				fold( user.name ).includes( wanted ) ||
				fold( user.slug ).includes( wanted )
		)
		.slice( 0, 8 );
}








export function highlightMentions(
	html: string,
	users: MentionUser[]
): string {
	if ( ! users.length || ! html.includes( '@' ) ) {
		return html;
	}
	const bySlug = new Map(
		users.map( ( user ) => [ user.slug.toLowerCase(), user ] )
	);
	const escape = ( text: string ) =>
		text
			.replace( /&/g, '&amp;' )
			.replace( /</g, '&lt;' )
			.replace( />/g, '&gt;' )
			.replace( /"/g, '&quot;' );
	
	return html.replace(
		/(^|>)([^<]+)/g,
		( whole, open: string, text: string ) =>
			open +
			text.replace(
				/(^|[\s(])@([a-z0-9][a-z0-9._-]{0,59})/gi,
				( match, space: string, slug: string ) => {
					const user = bySlug.get(
						slug.replace( /\.$/, '' ).toLowerCase()
					);
					return user
						? `${ space }<span class="zz-mention" data-zz-tip="${ escape(
								user.name
							) }">@${ escape( slug ) }</span>`
						: match;
				}
			)
	);
}
