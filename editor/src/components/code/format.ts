





import type { Language } from './codemirror';

export interface FormatError {
	message: string;
	 
	line?: number;
}

 
const PARSERS: Record< Language, string > = {
	html: 'html',
	twig: 'html',
	css: 'css',
	javascript: 'babel',
	json: 'json',
};








export async function formatCode(
	code: string,
	language: Language
): Promise< string > {
	const [ prettier, html, babel, estree, postcss ] = await Promise.all( [
		import(   'prettier/standalone' ),
		import(   'prettier/plugins/html' ),
		import(   'prettier/plugins/babel' ),
		import(   'prettier/plugins/estree' ),
		import(   'prettier/plugins/postcss' ),
	] );
	try {
		const formatted = await prettier.format( code, {
			parser: PARSERS[ language ],
			plugins: [ html, babel, estree, postcss ],
			useTabs: true,
			printWidth: 100,
			
			htmlWhitespaceSensitivity: 'ignore',
		} );
		return formatted.trimEnd() + '\n';
	} catch ( error ) {
		const { message = '', loc } = error as {
			message?: string;
			loc?: { start?: { line?: number } };
		};
		throw {
			message: message.split( '\n' )[ 0 ],
			line: loc?.start?.line,
		} satisfies FormatError;
	}
}







export const formatHtml = ( code: string ): Promise< string > =>
	formatCode( code, 'html' );
