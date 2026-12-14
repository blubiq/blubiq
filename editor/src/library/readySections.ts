





import type { Api, DocNode, SectionImport } from '../api/types';

 
export interface ReadySection {
	name: string;
	title: string;
	node: DocNode;
}











export async function readySections(
	api: Api,
	names: string[],
	page?: string
): Promise< { sections: ReadySection[]; result: SectionImport | null } > {
	if ( ! api.importSections ) {
		const sections = await Promise.all(
			names.map( ( name ) => api.getSection( name ) )
		);
		return {
			sections: sections.map( ( section ) => ( {
				name: section.name,
				title: section.title,
				node: section.node,
			} ) ),
			result: null,
		};
	}
	const result = await api.importSections( names, page );
	return { sections: result.sections, result };
}
