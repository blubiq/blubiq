





 
export const EXPORT_FILE = 'bqvideo-export.tsv';






export const exportLines = (
	files: { key: string; url: string }[]
): string[] => files.map( ( file ) => `${ file.key }\t${ file.url }` );
