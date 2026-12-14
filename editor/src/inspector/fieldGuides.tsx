




import { __ } from '../i18n';
import { GuideButton } from '../ui/GuideButton';
import {
	HeadingLevelsGuide,
	TextStylesGuide,
} from '../components/TextStylesGuide';

interface FieldGuide {
	 
	wide?: boolean;
	render: () => React.ReactNode;
}

 
function OverflowGuide() {
	const choices: [ string, string ][] = [
		[
			__( 'Visible', 'blubiq' ),
			__(
				'What overflows shows beyond the edge. This is the normal behavior.',
				'blubiq'
			),
		],
		[
			__( 'Hidden', 'blubiq' ),
			__(
				'What overflows is clipped at the edge. It’s also needed for rounded corners to crop images and backgrounds.',
				'blubiq'
			),
		],
		[
			__( 'Scroll', 'blubiq' ),
			__(
				'A bar appears to scroll the content inside the element.',
				'blubiq'
			),
		],
		[
			__( 'Clipped', 'blubiq' ),
			__(
				'Like Hidden, but the content can’t scroll even with the keyboard or from a script.',
				'blubiq'
			),
		],
		[
			__( 'Truncated (…)', 'blubiq' ),
			__(
				'The text stays on one line and ends with an ellipsis, without leaving the edges.',
				'blubiq'
			),
		],
	];
	return (
		<div className="zz-text-guide">
			<p className="zz-guide-modal__what">
				{ __(
					'Decides what happens to what goes past the element’s edges, sideways or downward: an enlarged image, text that’s too long, an animation that starts from outside.',
					'blubiq'
				) }
			</p>
			<ul className="zz-text-guide__levels zz-text-guide__choices">
				{ choices.map( ( [ name, what ] ) => (
					<li key={ name }>
						<b>{ name }</b>
						<span>{ what }</span>
					</li>
				) ) }
			</ul>
		</div>
	);
}

const GUIDES: Record< string, FieldGuide > = {
	textStyle: { wide: true, render: () => <TextStylesGuide /> },
	headingLevel: { render: () => <HeadingLevelsGuide /> },
	overflow: { render: () => <OverflowGuide /> },
};







export function registerFieldGuide( key: string, guide: FieldGuide ): void {
	GUIDES[ key ] = guide;
}







export function fieldGuide(
	key: string | undefined,
	title: string
): React.ReactNode {
	const guide = key ? GUIDES[ key ] : undefined;
	if ( ! guide ) {
		return undefined;
	}
	return (
		<GuideButton title={ title } wide={ guide.wide }>
			{ guide.render }
		</GuideButton>
	);
}
