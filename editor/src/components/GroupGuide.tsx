





import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { __, sprintf, _x } from '../i18n';
import { Icon } from '../ui/Icon';
import { Tooltip } from '../ui/Tooltip';
import './group-guide.css';
import './site-guide.css';

interface Guide {
	 
	what: string;
	 
	manage: string[];
	 
	demo: string;
	 
	caption: string;
	 
	choose?: { title: string; text: string }[];
}

 
function guides(): Record< string, Guide > {
	return {
		[ __( 'Widget size', 'blubiq' ) ]: {
			what: __(
				'How wide and tall the element is. With no values, it takes the space the container leaves it.',
				'blubiq'
			),
			manage: [
				__(
					'Width in px, percent, vw, em or rem, per device.',
					'blubiq'
				),
				__(
					'Minimum height: the element doesn’t go below this size.',
					'blubiq'
				),
				__(
					'Width and height together with the chain, in every widget.',
					'blubiq'
				),
			],
			demo: 'size',
			caption: __( 'The same card, narrow and then wide.', 'blubiq' ),
		},
		[ __( 'Text', 'blubiq' ) ]: {
			what: __(
				'Text alignment and color, normal and on hover, and the text effect when it enters the screen.',
				'blubiq'
			),
			manage: [
				__( 'Left, center or right alignment, per device.', 'blubiq' ),
				__( 'Text color: from the site or custom.', 'blubiq' ),
				__(
					'Text effect (typewriter, letters, words, highlighter…) with its duration.',
					'blubiq'
				),
				__(
					'Hover: another color and an effect (underline, fade, letters that widen, shadow).',
					'blubiq'
				),
			],
			demo: 'text',
			caption: __(
				'Hover over the heading: it changes color and gets underlined.',
				'blubiq'
			),
		},
		[ __( 'Typography', 'blubiq' ) ]: {
			what: __(
				'The typeface of the text: font, size, weight, line height and letter spacing.',
				'blubiq'
			),
			manage: [
				__(
					'Site style (Heading 1, Paragraph…) or manual values.',
					'blubiq'
				),
				__(
					'Font from the site’s fonts, Google Fonts or custom ones.',
					'blubiq'
				),
				__(
					'Size per device, weight, line height, spacing, uppercase and italic.',
					'blubiq'
				),
			],
			demo: 'type',
			caption: __(
				'The same text with different weights and sizes.',
				'blubiq'
			),
		},
		[ __( 'Background', 'blubiq' ) ]: {
			what: __(
				'What’s behind the content: color, image, gradient, video or an image slideshow, and how it changes on hover.',
				'blubiq'
			),
			manage: [
				__(
					'Color and image with resolution, position (even X and Y by hand), attachment, repeat and size.',
					'blubiq'
				),
				__( 'Linear or radial gradient with its colors.', 'blubiq' ),
				__(
					'In sections and containers: video and slideshow with fade and slow zoom.',
					'blubiq'
				),
				__(
					'Hover: another color that comes in from a side, from the center or as a circle.',
					'blubiq'
				),
			],
			demo: 'background',
			caption: __( 'The hover color comes in from the left.', 'blubiq' ),
		},
		[ __( 'Overlay', 'blubiq' ) ]: {
			what: __(
				'A veil of color or gradient above the background image or video, below the content: it makes the text readable.',
				'blubiq'
			),
			manage: [
				__( 'Color or gradient of the veil.', 'blubiq' ),
				__( 'Opacity: how much it covers.', 'blubiq' ),
			],
			demo: 'overlay',
			caption: __( 'An image with a half-dark veil.', 'blubiq' ),
		},
		[ __( 'Borders and effects', 'blubiq' ) ]: {
			what: __(
				'The outline of the element: border side by side with its opacity, rounded corners, shadow and clipped content, normal and on hover.',
				'blubiq'
			),
			manage: [
				__( 'Corners one by one or all together.', 'blubiq' ),
				__( 'Border type, width and color.', 'blubiq' ),
				__(
					'Site shadow or hand-written, opacity, overflow (what to do with content that goes past the edges).',
					'blubiq'
				),
				__(
					'Hover: border color and width, and shadow (color, offsets, blur, spread).',
					'blubiq'
				),
			],
			demo: 'border',
			caption: __(
				'Hover: the border changes color and the shadow grows.',
				'blubiq'
			),
		},
		[ __( 'Spacing', 'blubiq' ) ]: {
			what: __(
				'The space outside (margin) and inside (padding) the element, side by side.',
				'blubiq'
			),
			manage: [
				__(
					'Margin: moves the element away from its neighbors.',
					'blubiq'
				),
				__(
					'Padding: moves the content away from the border.',
					'blubiq'
				),
				__(
					'Site values or manual sizes, per device, with the chain for equal sides.',
					'blubiq'
				),
			],
			demo: 'spacing',
			caption: __(
				'Margin (outside) and padding (inside) of the element.',
				'blubiq'
			),
		},
		[ __( 'Inner space', 'blubiq' ) ]: {
			what: __(
				'The button’s padding: the space between the text and the border.',
				'blubiq'
			),
			manage: [
				__(
					'Four sides, per device; with no values, the S, M or L size applies.',
					'blubiq'
				),
			],
			demo: 'spacing',
			caption: __( 'More padding, bigger button.', 'blubiq' ),
		},
		[ __( 'Layout', 'blubiq' ) ]: {
			what: __(
				'How elements are arranged inside a section or container: in a row, in a column or in a grid.',
				'blubiq'
			),
			manage: [
				__( 'Direction, distribution and alignment.', 'blubiq' ),
				__( 'Space between elements and wrapping.', 'blubiq' ),
				__( 'Grid with its columns, content width.', 'blubiq' ),
			],
			demo: 'layout',
			caption: __(
				'The same three elements in a row and then in a column.',
				'blubiq'
			),
			choose: [
				{
					title: __( 'Flexbox', 'blubiq' ),
					text: __(
						'Puts elements in a line, in a row or column, and makes them grow or shrink according to their content. Use it for a row of buttons, an icon next to some text, a menu, a column of text, a header with the logo on the left and the menu on the right: anything that follows a single direction.',
						'blubiq'
					),
				},
				{
					title: __( 'Grid', 'blubiq' ),
					text: __(
						'Divides the space into equal columns (and rows), decided by you, and puts each element in its cell: columns stay aligned even if the contents differ. Use it for service cards, products, a gallery, client logos: all-equal elements to arrange over several rows.',
						'blubiq'
					),
				},
				{
					title: __( 'In short', 'blubiq' ),
					text: __(
						'A line that adapts to its contents: flexbox. An orderly table of similar elements: grid. On mobile and tablet you can change the grid columns or the flexbox direction.',
						'blubiq'
					),
				},
			],
		},
		[ __( 'In the container', 'blubiq' ) ]: {
			what: __(
				'How the element behaves inside its container: its own alignment, order and how much it grows or shrinks.',
				'blubiq'
			),
			manage: [
				__( 'Alignment for this element only.', 'blubiq' ),
				__(
					'Order: before or after the others, even per device.',
					'blubiq'
				),
				__( 'Growing and shrinking in the free space.', 'blubiq' ),
			],
			demo: 'item',
			caption: __(
				'The middle element aligns itself to the bottom.',
				'blubiq'
			),
		},
		
		[ __( 'Grid', 'blubiq' ) ]: {
			what: __(
				'Divides the section or container into columns and rows, and each element takes its cell. In the canvas you see the numbered grid lines and move elements by dragging them.',
				'blubiq'
			),
			manage: [
				__(
					'Ready-made templates: equal columns, 2:1, sidebar, bento with colored areas.',
					'blubiq'
				),
				__(
					'Equal columns and rows, custom (fr, px, auto) or automatic, per device.',
					'blubiq'
				),
				__(
					'Space between columns and rows, alignment in cells, masonry and cell proportions.',
					'blubiq'
				),
				__(
					'Named areas: you draw a rectangle over the cells and put an element in it.',
					'blubiq'
				),
			],
			demo: 'grid',
			caption: __(
				'Four elements in three columns: the first spans two.',
				'blubiq'
			),
			choose: [
				{
					title: __( 'When to use it', 'blubiq' ),
					text: __(
						'When elements need to line up in rows and columns: a services page, a gallery, a bento with one large card and three small ones, a text next to a photo that stays as tall as the photo.',
						'blubiq'
					),
				},
				{
					title: __( 'When not to use it', 'blubiq' ),
					text: __(
						'For elements one under the other (heading, text, button), flexbox in a column is enough: a grid with a single column does the same thing.',
						'blubiq'
					),
				},
			],
		},
		[ __( 'In the grid', 'blubiq' ) ]: {
			what: __(
				'Where this element sits in its container’s grid: which column and row it starts from and how many it takes up. You can do the same in the canvas by dragging its edges.',
				'blubiq'
			),
			manage: [
				__( 'The full width of the grid, with a switch.', 'blubiq' ),
				__(
					'Start column and row (0 = wherever), columns and rows taken.',
					'blubiq'
				),
				__(
					'Named area, if the container has one; its own alignment in the cell.',
					'blubiq'
				),
				__(
					'All per device: on mobile it can take the whole row.',
					'blubiq'
				),
			],
			demo: 'griditem',
			caption: __(
				'The green element goes from one column to two.',
				'blubiq'
			),
		},
		[ __( 'Loop and query', 'blubiq' ) ]: {
			what: __(
				'Repeats the container’s children for each piece of content found: you design a card once and the site fills it with posts, products or people, and updates it by itself when you add more.',
				'blubiq'
			),
			manage: [
				__(
					'What to repeat: posts and pages, products, users, categories, rows of a field.',
					'blubiq'
				),
				__(
					'Filters: categories, custom fields, dates, words, IDs to keep or remove.',
					'blubiq'
				),
				__(
					'Order, how many per page, pagination; a container to show if nothing is found.',
					'blubiq'
				),
				__(
					'Inside the card, texts and images take their data from dynamic tags; the “Loop filter” widget filters it without reloading.',
					'blubiq'
				),
			],
			demo: 'loop',
			caption: __(
				'A card designed once, repeated for every post.',
				'blubiq'
			),
		},
		[ __( 'Links and popups', 'blubiq' ) ]: {
			what: __(
				'What happens when the element is clicked: it goes to a page, an anchor or an address, or opens a popup. On a container, it makes the whole card clickable.',
				'blubiq'
			),
			manage: [
				__(
					'Link to a page on the site, an address, an email or a phone number.',
					'blubiq'
				),
				__( 'New tab and link attributes.', 'blubiq' ),
				__( 'Opens a popup from the page or the site.', 'blubiq' ),
			],
			demo: 'link',
			caption: __(
				'The whole card becomes a link, not just the heading.',
				'blubiq'
			),
		},
		[ __( 'Global classes', 'blubiq' ) ]: {
			what: __(
				'A class is a named style you give to several elements: change it once and it changes everywhere, even on other pages.',
				'blubiq'
			),
			manage: [
				__(
					'“+” adds an existing class or creates a new one, even from this element’s style.',
					'blubiq'
				),
				__(
					'Classes are in Advanced. To change a class’s style, click its name (or choose “The class …” in “You’re editing”): from there the Style and Advanced tabs change the class, not the element; Style reminds you at the top.',
					'blubiq'
				),
				__(
					'States like focus or first among siblings; list, groups and renaming in Site settings › Global classes.',
					'blubiq'
				),
			],
			demo: 'classes',
			caption: __(
				'Three cards with the same class change color together.',
				'blubiq'
			),
			choose: [
				{
					title: __( 'What about custom CSS?', 'blubiq' ),
					text: __(
						'With custom CSS you write the code yourself and only test it by publishing. A class is edited with the same fields as Style, shows up right away in the canvas, uses the site’s colors and sizes, and the AI can use it too. CSS stays for what the fields can’t do.',
						'blubiq'
					),
				},
			],
		},
		[ __( 'Position', 'blubiq' ) ]: {
			what: __(
				'Takes the element out of the page flow and puts it in an exact spot.',
				'blubiq'
			),
			manage: [
				__(
					'Relative, absolute, fixed while scrolling or fixed in the window.',
					'blubiq'
				),
				__( 'Distance from each edge.', 'blubiq' ),
				__( 'Layer (z-index): what sits on top of what.', 'blubiq' ),
			],
			demo: 'position',
			caption: __( 'A label at the top right of the card.', 'blubiq' ),
		},
		[ __( 'Animation', 'blubiq' ) ]: {
			what: __(
				'How the element enters when it reaches the screen, how it reacts to the mouse, and parallax.',
				'blubiq'
			),
			manage: [
				__(
					'Entrance among dozens of effects, with duration, delay and children in sequence.',
					'blubiq'
				),
				__(
					'Repeat when it becomes visible again or every so many seconds.',
					'blubiq'
				),
				__(
					'Hover effect, parallax in px, vh, percent or rem and, at the bottom, the continuous animation.',
					'blubiq'
				),
				__(
					'The triangle warns you if the container is already animated.',
					'blubiq'
				),
			],
			demo: 'entrance',
			caption: __( '“Rises from blurred” entrance, repeated.', 'blubiq' ),
		},
		[ __( 'On scroll', 'blubiq' ) ]: {
			what: __(
				'Effects that follow the page scroll while the element crosses the screen.',
				'blubiq'
			),
			manage: [
				__( 'Vertical and horizontal movement, rotation.', 'blubiq' ),
				__( 'Opacity, scale and blur that grow or shrink.', 'blubiq' ),
				__(
					'The range of the screen where they act, and the pin point.',
					'blubiq'
				),
				__(
					'At the bottom, Pinned while scrolling: edge and distance.',
					'blubiq'
				),
			],
			demo: 'scroll',
			caption: __( 'The element rises faster than the page.', 'blubiq' ),
		},
		[ __( 'With the mouse', 'blubiq' ) ]: {
			what: __(
				'The element follows the mouse on the page or tilts in 3D under the mouse.',
				'blubiq'
			),
			manage: [
				__(
					'How much it follows the mouse, even in reverse.',
					'blubiq'
				),
				__( '3D tilt and direction.', 'blubiq' ),
			],
			demo: 'tilt',
			caption: __( 'The card tilts toward the mouse.', 'blubiq' ),
		},
		[ __( 'Image effect', 'blubiq' ) ]: {
			what: __(
				'The image assembles when it reaches the screen and reacts to hover.',
				'blubiq'
			),
			manage: [
				__(
					'Pixel, puzzle, mosaic, blinds, curtain, circle, zoom that settles.',
					'blubiq'
				),
				__(
					'Hover: zoom, black and white, blur, darken; duration and curtain color.',
					'blubiq'
				),
			],
			demo: 'pixel',
			caption: __( '“Mosaic” effect.', 'blubiq' ),
		},
		[ __( 'Shaped dividers', 'blubiq' ) ]: {
			what: __(
				'A shape (wave, curve, triangle…) on the top or bottom edge of the section.',
				'blubiq'
			),
			manage: [
				__( 'Shape, color, width and height, per side.', 'blubiq' ),
				__( 'Flipped, inverted, in front of the content.', 'blubiq' ),
			],
			demo: 'shape',
			caption: __( 'A wave on the bottom edge.', 'blubiq' ),
		},
		
		[ __( 'Interactions', 'blubiq' ) ]: {
			what: __(
				'When something happens, run actions on this or other elements, without code.',
				'blubiq'
			),
			manage: [
				__(
					'When: click, mouse, focus, screen, scroll, form, popup, keys, media query, time.',
					'blubiq'
				),
				__(
					'Actions in sequence: show and hide, classes, CSS variables, animations, counter, copy, popup, dark mode.',
					'blubiq'
				),
				__(
					'Conditions, “Remember”, ready-made templates and “Try” on the page.',
					'blubiq'
				),
			],
			demo: 'pbar',
			caption: __( 'A bar that fills as you read.', 'blubiq' ),
		},
		[ __( 'Visibility', 'blubiq' ) ]: {
			what: __( 'On which devices the element is visible.', 'blubiq' ),
			manage: [
				__(
					'Desktop, tablet, mobile and any added devices, one by one.',
					'blubiq'
				),
			],
			demo: 'devices',
			caption: __( 'Visible on desktop, hidden on mobile.', 'blubiq' ),
		},
		
		[ __( 'Custom code', 'blubiq' ) ]: {
			what: __(
				'Hand-written CSS and JavaScript that only apply to this element: for what the Style fields can’t do.',
				'blubiq'
			),
			manage: [
				__( '“&” is the element itself: & h2, &:hover…', 'blubiq' ),
				__(
					'JavaScript with the element variable; it runs on the site, not in the editor preview.',
					'blubiq'
				),
				__(
					'For a style to use on several elements, a global class is better: you change it once and see it right away in the canvas.',
					'blubiq'
				),
			],
			demo: 'code',
			caption: __( '& { … } changes only this element.', 'blubiq' ),
		},
		[ __( 'Icon', 'blubiq' ) ]: {
			what: __( 'Icon color and size.', 'blubiq' ),
			manage: [
				__( 'Site color or custom.', 'blubiq' ),
				__(
					'Size with the unit; without it, as big as the text.',
					'blubiq'
				),
			],
			demo: 'icon',
			caption: __( 'The same icon in three sizes.', 'blubiq' ),
		},
		[ __( 'Image', 'blubiq' ) ]: {
			what: __(
				'The image’s size and how it fills the space.',
				'blubiq'
			),
			manage: [
				__( 'Width, maximum width and height.', 'blubiq' ),
				__( 'Object fit (cover, contain…) and position.', 'blubiq' ),
				__(
					'Opacity and CSS filters, normal and on hover, with the change duration.',
					'blubiq'
				),
			],
			demo: 'size',
			caption: __(
				'The image fills the box, cropping the edges.',
				'blubiq'
			),
		},
		
		[ __( 'Form layout', 'blubiq' ) ]: {
			what: __(
				'The distances between form fields and between label and field.',
				'blubiq'
			),
			manage: [
				__( 'Space between columns and between rows.', 'blubiq' ),
				__( 'Space below the label, per device.', 'blubiq' ),
			],
			demo: 'form',
			caption: __( 'More widely spaced fields.', 'blubiq' ),
		},
		[ __( 'Labels', 'blubiq' ) ]: {
			what: __( 'The text above each form field.', 'blubiq' ),
			manage: [ __( 'Color and typography.', 'blubiq' ) ],
			demo: 'form',
			caption: __( 'Uppercase labels.', 'blubiq' ),
		},
		[ __( 'Fields', 'blubiq' ) ]: {
			what: __(
				'The boxes you type in, normal and focused (while typing).',
				'blubiq'
			),
			manage: [
				__(
					'Text, background, border side by side, corners, padding, shadow and typography.',
					'blubiq'
				),
				__(
					'Focus: text color, background, border and shadow.',
					'blubiq'
				),
			],
			demo: 'form',
			caption: __( 'Fields with rounded borders.', 'blubiq' ),
		},
		[ __( 'Submit button', 'blubiq' ) ]: {
			what: __(
				'The button that submits the form, normal and on hover.',
				'blubiq'
			),
			manage: [
				__(
					'Colors, border, corners, padding, width, shadow and typography.',
					'blubiq'
				),
			],
			demo: 'form',
			caption: __( 'Button as wide as the form.', 'blubiq' ),
		},
		[ __( 'Step buttons', 'blubiq' ) ]: {
			what: __(
				'“Back” and “Next” of forms split into steps.',
				'blubiq'
			),
			manage: [
				__(
					'The same values as the submit button, normal and on hover.',
					'blubiq'
				),
			],
			demo: 'form',
			caption: __( 'Back on the left, Next on the right.', 'blubiq' ),
		},
		[ __( 'Messages', 'blubiq' ) ]: {
			what: __(
				'The message after a successful submission and the error messages.',
				'blubiq'
			),
			manage: [
				__(
					'Success and error: text, background, border, corners, padding and typography.',
					'blubiq'
				),
			],
			demo: 'form',
			caption: __( 'Confirmation message in green.', 'blubiq' ),
		},
		
		[ __( 'Container widths', 'blubiq' ) ]: {
			what: __(
				'How wide the content of sections can get at most. Beyond this size it stays centered, with empty space at the sides: lines don’t become extremely long on large screens.',
				'blubiq'
			),
			manage: [
				__(
					'Narrow (text and posts), Content (the normal width) and Wide (galleries and grids): each section chooses which to use.',
					'blubiq'
				),
				__(
					'Size in px, %, vw or rem, or hand-written (clamp(), min()…).',
					'blubiq'
				),
				__(
					'A different size per device: choose the device at the top and change the value; without it, the largest device’s value applies.',
					'blubiq'
				),
			],
			demo: 'containers',
			caption: __(
				'The three widths: narrow, normal and wide.',
				'blubiq'
			),
		},
		[ __( 'Spacing scale', 'blubiq' ) ]: {
			what: __(
				'The site’s spaces, from the smallest (2XS) to the largest (3XL). Padding, margins and spaces between elements pick from here: changing one size changes all the spaces that use it, on all pages.',
				'blubiq'
			),
			manage: [
				__(
					'Each step with its size in px, rem, em or vw, or hand-written.',
					'blubiq'
				),
				__(
					'One size per device: for example tighter spacing on mobile.',
					'blubiq'
				),
				__(
					'Under each step, a bar as long as the space, to compare them.',
					'blubiq'
				),
			],
			demo: 'scale',
			caption: __( 'Spaces grow step by step.', 'blubiq' ),
		},
		[ __( 'Rounded corners', 'blubiq' ) ]: {
			what: __(
				'How round the corners of buttons, images, cards and fields are: Small, Medium, Large and Round. Widgets pick one of these.',
				'blubiq'
			),
			manage: [
				__(
					'Each corner in px, rem, em or percent, even per device.',
					'blubiq'
				),
				__( 'Under each size, a box with the real corner.', 'blubiq' ),
			],
			demo: 'radius',
			caption: __( 'From square to round.', 'blubiq' ),
		},
		[ __( 'Site shadows', 'blubiq' ) ]: {
			what: __(
				'The three shadows widgets can pick: small, medium and large. Changing one changes every element that uses it.',
				'blubiq'
			),
			manage: [
				__(
					'With the pencil: color, horizontal and vertical offset, blur, spread and inner shadow.',
					'blubiq'
				),
				__( 'Restore removes the shadow.', 'blubiq' ),
			],
			demo: 'shadow',
			caption: __( 'The card stands out from the page.', 'blubiq' ),
		},
		
		[ __( 'Browser bar', 'blubiq' ) ]: {
			what: __(
				'On phones, the top bar with the address can take one of the site’s colors, so the page seems to continue to the edge of the screen.',
				'blubiq'
			),
			manage: [
				__(
					'A site color or custom; empty, the browser’s color stays.',
					'blubiq'
				),
				__(
					'Used by Chrome on Android and Safari; nothing changes on computers.',
					'blubiq'
				),
			],
			demo: 'browser',
			caption: __( 'The phone with the colored bar.', 'blubiq' ),
		},
		
		[ __( 'Which images', 'blubiq' ) ]: {
			what: __(
				'Which clicks open the lightbox and whether you can browse the other images inside it.',
				'blubiq'
			),
			manage: [
				__(
					'Links that lead to an image file (WordPress galleries, an image with a link to the file), or also the Image widget’s images with no link.',
					'blubiq'
				),
				__(
					'Browse the other images: the arrows move through the images of the same gallery or of the page.',
					'blubiq'
				),
			],
			demo: 'lightbox',
			caption: __( 'One click and the image opens large.', 'blubiq' ),
		},
		[ __( 'Buttons and caption', 'blubiq' ) ]: {
			what: __(
				'What’s in the lightbox besides the image and how it opens.',
				'blubiq'
			),
			manage: [
				__(
					'Counter (“3 of 8”), zoom, full screen and Download, each one on or off.',
					'blubiq'
				),
				__(
					'Caption: the image’s caption, the alt text or none.',
					'blubiq'
				),
				__(
					'Opening: scales up, fade, rises from the bottom or no animation.',
					'blubiq'
				),
			],
			demo: 'lightbox',
			caption: __( 'The counter and buttons at the top.', 'blubiq' ),
		},
		[ __( 'Lightbox colors', 'blubiq' ) ]: {
			what: __(
				'The window’s colors: the background behind the image, the buttons (normal and on mouse over) and the text.',
				'blubiq'
			),
			manage: [
				__(
					'Background with its opacity: at 100% the page underneath is not visible.',
					'blubiq'
				),
				__(
					'Button and text colors, from the site or custom.',
					'blubiq'
				),
				__( 'Icon size.', 'blubiq' ),
			],
			demo: 'lightbox',
			caption: __( 'Dark background, light buttons.', 'blubiq' ),
		},
		
		[ _x( 'Cover', 'transition panel, covering layer', 'blubiq' ) ]: {
			what: __(
				'The veil that covers the page while another one opens: it comes in when a link is clicked and leaves when the new page is ready.',
				'blubiq'
			),
			manage: [
				__(
					'When: on clicking a link, on arriving at the page, or both.',
					'blubiq'
				),
				__(
					'Animation: fade, slide from a side, curtain, circle from the click point or zoom, with the duration.',
					'blubiq'
				),
				__( 'Background: a color or a gradient.', 'blubiq' ),
			],
			demo: 'cover',
			caption: __( 'The cover slides over the page.', 'blubiq' ),
		},
		[ __( 'Loader', 'blubiq' ) ]: {
			what: __(
				'The sign saying “loading” in the middle of the cover.',
				'blubiq'
			),
			manage: [
				__(
					'Spinning circle, three dots, bars, wave, the site logo or your own SVG (SVG uploads must be turned on in Settings › Media and SVG).',
					'blubiq'
				),
				__(
					'Color, size, logo or SVG motion and a caption below.',
					'blubiq'
				),
				__(
					'Stay at least: the minimum time it is visible, even if the page is already ready.',
					'blubiq'
				),
			],
			demo: 'loader',
			caption: __( 'Three bouncing dots.', 'blubiq' ),
		},
		[ __( 'Loading bar', 'blubiq' ) ]: {
			what: __(
				'The thin line web apps use, which advances while the new page loads and reaches the end when it’s ready. It also works on its own, without a cover or loader.',
				'blubiq'
			),
			manage: [
				__( 'At the top or bottom, with its height.', 'blubiq' ),
				__(
					'One color or two (gradient) and the glow around it.',
					'blubiq'
				),
			],
			demo: 'pbar',
			caption: __( 'The bar runs along the top of the page.', 'blubiq' ),
		},
		[ __( 'Preloading', 'blubiq' ) ]: {
			what: __(
				'The browser downloads a link’s page in advance, before the click: when you open it, it’s already ready and the page change is almost instant.',
				'blubiq'
			),
			manage: [
				__(
					'When: like WordPress (on click), on mouse over, as soon as the link is pressed or right away for visible links.',
					'blubiq'
				),
				__(
					'Prepares the whole page: the browser already renders it, even faster but using more network and battery.',
					'blubiq'
				),
				__(
					'It doesn’t apply to people logged in to WordPress, to admin links and to files.',
					'blubiq'
				),
			],
			demo: 'preload',
			caption: __(
				'The mouse over the link and the page is already ready.',
				'blubiq'
			),
		},
	};
}





function Demo( { kind }: { kind: string } ) {
	const blocks = ( count: number ) =>
		Array.from( { length: count }, ( _, i ) => <i key={ i } /> );
	return (
		<div
			className={ `zz-guide-demo zz-guide-demo--${ kind }` }
			aria-hidden="true"
		>
			{ kind === 'text' && <b>{ __( 'Title', 'blubiq' ) }</b> }
			{ kind === 'type' && (
				<>
					<b>Aa</b>
					<b>Aa</b>
					<b>Aa</b>
				</>
			) }
			{ kind === 'typewriter' && (
				<b>{ __( 'Hello, welcome', 'blubiq' ) }</b>
			) }
			{ kind === 'code' && <code>{ '& { gap: 2rem; }' }</code> }
			{ [ 'layout', 'item', 'devices', 'containers', 'scale' ].includes(
				kind
			) && blocks( kind === 'scale' ? 5 : 3 ) }
			{ kind === 'loader' && (
				<span className="zz-guide-demo__dots">{ blocks( 3 ) }</span>
			) }
			{ kind === 'pixel' && blocks( 16 ) }
			{ [ 'grid', 'classes' ].includes( kind ) &&
				blocks( kind === 'grid' ? 4 : 3 ) }
			{ kind === 'griditem' && blocks( 5 ) }
			{ kind === 'loop' &&
				Array.from( { length: 3 }, ( _, i ) => (
					<span key={ i }>
						<i />
					</span>
				) ) }
			{ kind === 'link' && (
				<span>
					<i />
					<Icon name="pointer" size={ 22 } />
				</span>
			) }
			{ [
				'size',
				'background',
				'overlay',
				'border',
				'spacing',
				'position',
				'entrance',
				'scroll',
				'tilt',
				'sticky',
				'float',
				'shape',
				'icon',
				'form',
				'radius',
				'shadow',
				'browser',
				'lightbox',
				'cover',
				'pbar',
				'preload',
			].includes( kind ) && (
				<span>
					<i />
				</span>
			) }
		</div>
	);
}








export function GroupGuide( { title }: { title: string } ) {
	const [ open, setOpen ] = useState( false );
	
	const guide = open ? guides()[ title ] : null;
	if ( ! guideTitles().has( title ) ) {
		return null;
	}
	const label = sprintf(
		/* translators: %s: Group name, e.g. Background. */
		__( 'What “%s” does', 'blubiq' ),
		title
	);
	return (
		<>
			<Tooltip text={ label } side="top">
				<button
					type="button"
					className="zz-cache-info zz-help-tip zz-group-guide"
					aria-label={ label }
					onClick={ ( event ) => {
						event.preventDefault();
						event.stopPropagation();
						setOpen( true );
					} }
				>
					<Icon name="info" size={ 14 } />
				</button>
			</Tooltip>
			{   }
			{ guide && (
				<span
					className="zz-group-guide__host"
					onClick={ ( event ) => event.stopPropagation() }
					onKeyDown={ ( event ) => event.stopPropagation() }
					role="presentation"
				>
					<Modal
						title={ title }
						className="zz-guide-modal"
						onRequestClose={ () => setOpen( false ) }
					>
						<Demo kind={ guide.demo } />
						<p className="zz-guide-modal__caption">
							{ guide.caption }
						</p>
						<p className="zz-guide-modal__what">{ guide.what }</p>
						<h3>{ __( 'What you can manage', 'blubiq' ) }</h3>
						<ul>
							{ guide.manage.map( ( line ) => (
								<li key={ line }>{ line }</li>
							) ) }
						</ul>
						{ guide.choose && (
							<>
								<h3>
									{ __( 'Which one to choose', 'blubiq' ) }
								</h3>
								<dl className="zz-guide-modal__choose">
									{ guide.choose.map( ( item ) => (
										<div key={ item.title }>
											<dt>{ item.title }</dt>
											<dd>{ item.text }</dd>
										</div>
									) ) }
								</dl>
							</>
						) }
					</Modal>
				</span>
			) }
		</>
	);
}

let titles: Set< string > | null = null;

 
function guideTitles(): Set< string > {
	titles ??= new Set( Object.keys( guides() ) );
	return titles;
}
