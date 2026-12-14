








import apiFetch from '@wordpress/api-fetch';
import { CustomSelectControl, PanelBody } from '@wordpress/components';
import { type ReactNode, type ComponentType, useEffect, useState } from 'react';
import { __ } from '../../../i18n';
import { VIEWS, viewOf } from './views';

interface Attributes {
	view: string;
	course: number;
}

interface WpBlockEditor {
	useBlockProps: (
		props?: Record< string, unknown >
	) => Record< string, unknown >;
	InspectorControls: ComponentType< { children?: ReactNode } >;
}

interface WpGlobals {
	blocks: {
		registerBlockType: ( name: string, settings: unknown ) => void;
	};
	blockEditor: WpBlockEditor;
	serverSideRender: ComponentType< {
		block: string;
		attributes: Attributes;
	} >;
}

interface CourseItem {
	id: number;
	title: { rendered: string };
}

const wp = ( window as unknown as { wp: WpGlobals } ).wp;

function Edit( {
	attributes,
	setAttributes,
}: {
	attributes: Attributes;
	setAttributes: ( next: Partial< Attributes > ) => void;
} ) {
	const { useBlockProps, InspectorControls } = wp.blockEditor;
	const ServerSideRender = wp.serverSideRender;
	const [ courses, setCourses ] = useState< CourseItem[] >( [] );
	const view = viewOf( attributes.view );

	useEffect( () => {
		apiFetch< CourseItem[] >( {
			path: '/wp/v2/bqvideo-courses?per_page=100&context=edit&_fields=id,title',
		} )
			.then( setCourses )
			.catch( () => setCourses( [] ) );
	}, [] );

	const courseOptions = [
		{ key: '0', name: __( 'The page’s course', 'blubiq' ) },
		...courses.map( ( course ) => ( {
			key: String( course.id ),
			name: course.title.rendered || __( '(untitled)', 'blubiq' ),
		} ) ),
	];
	const selectedCourse =
		courseOptions.find(
			( option ) => option.key === String( attributes.course )
		) ?? courseOptions[ 0 ];

	return (
		<div { ...useBlockProps() }>
			<InspectorControls>
				<PanelBody title={ __( 'Courses', 'blubiq' ) }>
					<CustomSelectControl
						__next40pxDefaultSize
						label={ __( 'What to show', 'blubiq' ) }
						options={ VIEWS.map( ( { key, name } ) => ( {
							key,
							name,
						} ) ) }
						value={ { key: view.key, name: view.name } }
						onChange={ ( { selectedItem } ) =>
							setAttributes( {
								view: String( selectedItem.key ),
							} )
						}
					/>
					{ view.course && (
						<CustomSelectControl
							__next40pxDefaultSize
							label={ __( 'Course', 'blubiq' ) }
							options={ courseOptions }
							value={ selectedCourse }
							onChange={ ( { selectedItem } ) =>
								setAttributes( {
									course: Number( selectedItem.key ),
								} )
							}
						/>
					) }
				</PanelBody>
			</InspectorControls>
			<ServerSideRender
				block="bqvideo/courses"
				attributes={ attributes }
			/>
		</div>
	);
}

wp.blocks.registerBlockType( 'bqvideo/courses', {
	edit: Edit,
	save: () => null,
} );
