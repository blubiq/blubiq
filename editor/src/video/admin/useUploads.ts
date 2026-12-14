






import { useCallback, useEffect, useRef, useState } from 'react';
import type { UploadMethod, UploadSnapshot, UploadTask, Video } from './types';
import { resumeKey } from './upload/resume';
import { TusUploader } from './upload/TusUploader';
import { Uploader } from './upload/Uploader';

export interface UploadEntry {
	 
	id: string;
	 
	key: string;
	uploader: UploadTask;
	snapshot: UploadSnapshot;
}

 
export const isOpen = ( snapshot: UploadSnapshot ) =>
	'done' !== snapshot.status && 'canceled' !== snapshot.status;

 
const isRunning = ( snapshot: UploadSnapshot ) =>
	'preparing' === snapshot.status ||
	'uploading' === snapshot.status ||
	'completing' === snapshot.status;

let counter = 0;

export function useUploads( {
	onDone,
	methodOf,
}: {
	 
	onDone: ( video: Video ) => void;
	 
	methodOf: ( provider?: string ) => UploadMethod;
} ) {
	const [ entries, setEntries ] = useState< UploadEntry[] >( [] );
	const list = useRef( entries );
	list.current = entries;
	const done = useRef( onDone );
	done.current = onDone;
	const method = useRef( methodOf );
	method.current = methodOf;

	






	const add = useCallback(
		( file: File, videoId?: number, provider?: string ): boolean => {
			const key = resumeKey( file );
			if (
				list.current.some(
					( entry ) => entry.key === key && isOpen( entry.snapshot )
				)
			) {
				return false;
			}
			counter++;
			const id = `bqvideo-upload-${ counter }`;
			const options = {
				file,
				videoId,
				onChange: ( snapshot: UploadSnapshot ) =>
					setEntries( ( current ) =>
						current.map( ( entry ) =>
							entry.id === id ? { ...entry, snapshot } : entry
						)
					),
				onDone: ( video: Video ) => done.current( video ),
			};
			const uploader: UploadTask =
				'tus' === method.current( provider )
					? new TusUploader( options )
					: new Uploader( options );
			setEntries( ( current ) => [
				...current,
				{ id, key, uploader, snapshot: uploader.snapshot() },
			] );
			uploader.start();
			return true;
		},
		[]
	);

	 
	const remove = useCallback(
		( id: string ) =>
			setEntries( ( current ) =>
				current.filter( ( entry ) => entry.id !== id )
			),
		[]
	);

	const running = entries.some( ( entry ) => isRunning( entry.snapshot ) );
	useEffect( () => {
		if ( ! running ) {
			return;
		}
		const warn = ( event: BeforeUnloadEvent ) => event.preventDefault();
		window.addEventListener( 'beforeunload', warn );
		return () => window.removeEventListener( 'beforeunload', warn );
	}, [ running ] );

	return { entries, add, remove };
}

export type Uploads = ReturnType< typeof useUploads >;
