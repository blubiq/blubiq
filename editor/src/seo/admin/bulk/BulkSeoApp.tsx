





import { useCallback, useEffect, useRef, useState } from 'react';
import { __, _n, sprintf, _x } from '../../../i18n';
import { DataTable } from '../../../ui/DataTable';
import { usePerPage } from '../../../ui/TableTools';
import { Icon } from '../../../ui/Icon';
import { LoadingPill, Skeleton } from '../../../ui/Loader';
import { SearchField } from '../../../ui/controls';
import { Select } from '../../../ui/Select';
import { Switch } from '../../../ui/Switch';
import { FloatingSaveBar, type SaveBarResult } from '../../../ui/SaveBar';
import { errorMessage } from '../rest';
import {
	bulkApi,
	type BulkField,
	type BulkFields,
	type BulkList,
	type BulkRow,
} from './api';
import {
	applyEdit,
	editItems,
	lengthTone,
	savedMessages,
	valueOf,
	type BulkEdits,
} from './rows';

const STATUS: Record< string, string > = {
	publish: _x( 'Published', 'masculine, template', 'blubiq' ),
	draft: __( 'Draft', 'blubiq' ),
	pending: __( 'Pending review', 'blubiq' ),
	future: __( 'Scheduled', 'blubiq' ),
	private: __( 'Private', 'blubiq' ),
};








function Length( {
	field,
	text,
}: {
	field: 'title' | 'description';
	text: string;
} ) {
	const length = [ ...text.trim() ].length;
	return (
		<span
			className={ `zz-seo-bulk__length is-${ lengthTone( field, text ) }` }
		>
			{ sprintf(
				/* translators: %d: Number of characters. */
				_n( '%d character', '%d characters', length, 'blubiq' ),
				length
			) }
		</span>
	);
}

export function BulkSeoApp() {
	const [ list, setList ] = useState< BulkList | null >( null );
	const [ loading, setLoading ] = useState( true );
	const [ failure, setFailure ] = useState( '' );
	const [ search, setSearch ] = useState( '' );
	const [ postType, setPostType ] = useState( '' );
	const [ status, setStatus ] = useState( '' );
	const [ missing, setMissing ] = useState( '' );
	const [ noindex, setNoindex ] = useState( '' );
	const [ page, setPage ] = useState( 1 );
	const [ perPage, setPerPage ] = usePerPage( 'seo-bulk' );
	const [ edits, setEdits ] = useState< BulkEdits >( {} );
	const [ saving, setSaving ] = useState( false );
	const [ result, setResult ] = useState< SaveBarResult | null >( null );
	const request = useRef( 0 );
	const dirty = Object.keys( edits ).length > 0;

	const load = useCallback( () => {
		const id = ++request.current;
		setLoading( true );
		bulkApi
			.list( {
				postType,
				status,
				search,
				missing,
				noindex,
				page,
				perPage,
			} )
			.then( ( data ) => {
				if ( id === request.current ) {
					setList( data );
					setFailure( '' );
				}
			} )
			.catch(
				( error ) =>
					id === request.current &&
					setFailure(
						errorMessage( error ) ||
							__( 'The content did not load.', 'blubiq' )
					)
			)
			.finally( () => id === request.current && setLoading( false ) );
	}, [ postType, status, search, missing, noindex, page, perPage ] );

	useEffect( () => {
		const timer = window.setTimeout( load, search ? 250 : 0 );
		return () => window.clearTimeout( timer );
	}, [ load, search ] );

	const change = < K extends BulkField >(
		row: BulkRow,
		field: K,
		value: BulkFields[ K ]
	) => {
		setResult( null );
		setEdits( ( current ) => applyEdit( current, row, field, value ) );
	};

	const save = async () => {
		setSaving( true );
		setResult( null );
		try {
			const done = await bulkApi.save( editItems( edits ) );
			const saved = new Set(
				done.results
					.filter( ( item ) => item.status !== 'error' )
					.map( ( item ) => item.id )
			);
			setEdits( ( current ) => {
				const next = { ...current };
				saved.forEach( ( id ) => delete next[ id ] );
				return next;
			} );
			const fresh = new Map(
				done.items.map( ( row ) => [ row.id, row ] )
			);
			setList( ( current ) =>
				current
					? {
							...current,
							items: current.items.map(
								( row ) => fresh.get( row.id ) ?? row
							),
						}
					: current
			);
			const errors = done.results.some(
				( item ) => item.status === 'error'
			);
			const drafts = done.results.some(
				( item ) => item.status === 'draft'
			);
			let tone: SaveBarResult[ 'status' ] = 'success';
			if ( errors ) {
				tone = 'error';
			} else if ( drafts ) {
				tone = 'warning';
			}
			setResult( {
				status: tone,
				messages: savedMessages( done.results ),
			} );
		} catch ( error ) {
			setResult( {
				status: 'error',
				messages: [
					errorMessage( error ) || __( 'Saving failed.', 'blubiq' ),
				],
			} );
		}
		setSaving( false );
	};

	const filter =
		( set: ( value: string ) => void ) =>
		( value: string ): void => {
			set( value );
			setPage( 1 );
		};

	const guest = list && list.mode.mode !== 'blubiq';
	const count = Object.keys( edits ).length;

	return (
		<div
			className={ `zz-seo-bulk${ loading && list ? ' is-loading' : '' }` }
		>
			<div className="zz-seo-bulk__bar">
				<SearchField
					label={ __( 'Search content', 'blubiq' ) }
					placeholder={ __( 'Content title', 'blubiq' ) }
					value={ search }
					onChange={ filter( setSearch ) }
				/>
				<Select
					label={ __( 'Content type', 'blubiq' ) }
					hideLabelFromVision
					compact
					value={ postType }
					options={ [
						{ value: '', label: __( 'All types', 'blubiq' ) },
						...Object.entries( list?.types ?? {} ).map(
							( [ value, label ] ) => ( { value, label } )
						),
					] }
					onChange={ filter( setPostType ) }
				/>
				<Select
					label={ __( 'Status', 'blubiq' ) }
					hideLabelFromVision
					compact
					value={ status }
					options={ [
						{ value: '', label: __( 'All statuses', 'blubiq' ) },
						{
							value: 'publish',
							label: _x(
								'Published',
								'masculine plural, items',
								'blubiq'
							),
						},
						{ value: 'draft', label: __( 'Drafts', 'blubiq' ) },
					] }
					onChange={ filter( setStatus ) }
				/>
				<Select
					label={ __( 'Fields', 'blubiq' ) }
					hideLabelFromVision
					compact
					value={ missing }
					options={ [
						{ value: '', label: __( 'All fields', 'blubiq' ) },
						{
							value: 'title',
							label: __( 'Without SEO title', 'blubiq' ),
						},
						{
							value: 'description',
							label: __( 'Without description', 'blubiq' ),
						},
						{
							value: 'keyphrase',
							label: __( 'No focus keyphrase', 'blubiq' ),
						},
					] }
					onChange={ filter( setMissing ) }
				/>
				<Select
					label={ __( 'Indexing', 'blubiq' ) }
					hideLabelFromVision
					compact
					value={ noindex }
					options={ [
						{
							value: '',
							label: __( 'Indexed and not', 'blubiq' ),
						},
						{ value: 'no', label: __( 'Indexed', 'blubiq' ) },
						{
							value: 'yes',
							label: __( 'With noindex', 'blubiq' ),
						},
					] }
					onChange={ filter( setNoindex ) }
				/>
			</div>

			{ guest && (
				<p className="zz-seo-bulk__note">
					<Icon name="info" size={ 16 } />
					{ sprintf(
						/* translators: %s: SEO plugin name. */
						__(
							'SEO is handled by %s: the fields are written in its own, with its variables, and take effect right away.',
							'blubiq'
						),
						list?.mode.pluginName ?? ''
					) }
				</p>
			) }
			{ ! guest && list && (
				<p className="zz-seo-bulk__note">
					<Icon name="info" size={ 16 } />
					{ __(
						'An empty field uses the content type’s template (in gray, as Google shows it). Published pages with no other draft changes update right away; the others keep the SEO in the draft until publishing.',
						'blubiq'
					) }
				</p>
			) }
			{ list?.limited && (
				<p className="zz-seo-notice">
					{ __(
						'With these filters only the 1,000 most recently modified items are read: narrow by type or search by title.',
						'blubiq'
					) }
				</p>
			) }
			{ failure && <p className="zz-seo-notice">{ failure }</p> }

			{ ! list && ! failure && <Skeleton shape="table" count={ 6 } /> }
			{ loading && list && <LoadingPill /> }
			{ list && list.items.length === 0 && (
				<div className="zz-seo-bulk__empty">
					<Icon name="table" size={ 28 } />
					<p>
						{ __( 'No content matches these filters.', 'blubiq' ) }
					</p>
				</div>
			) }
			{ list && list.items.length > 0 && (
				<DataTable
					label={ __( 'Content SEO', 'blubiq' ) }
					className="zz-seo-bulk__table"
					id="seo-bulk"
					rows={ list.items }
					rowKey={ ( row ) => row.id }
					select={ false }
					rowClass={ ( row ) =>
						edits[ row.id ] ? 'is-changed' : ''
					}
					server={ {
						page,
						total: list.total,
						perPage,
						onPage: setPage,
						onPerPage: ( next ) => {
							setPage( 1 );
							setPerPage( next );
						},
					} }
					columns={ [
						{
							key: 'name',
							label: __( 'Content', 'blubiq' ),
							sortable: false,
							value: ( row ) => row.name,
							render: ( row ) => (
								<>
									<a
										className="zz-seo-bulk__name"
										href={ row.editUrl }
									>
										{ row.name ||
											__( '(untitled)', 'blubiq' ) }
									</a>
									<span className="zz-panel__meta">
										{ [
											row.typeLabel,
											STATUS[ row.status ] ?? row.status,
										]
											.filter( Boolean )
											.join( ' · ' ) }
									</span>
									{ row.pending && (
										<span className="zz-seo-bulk__pending">
											{ __(
												'Other changes in draft',
												'blubiq'
											) }
										</span>
									) }
								</>
							),
						},
						{
							key: 'title',
							label: __( 'SEO title', 'blubiq' ),
							sortable: false,
							value: ( row ) => valueOf( edits, row, 'title' ),
							render: ( row ) => {
								const value = valueOf( edits, row, 'title' );
								return (
									<>
										<input
											type="text"
											className="zz-seo-bulk__input"
											aria-label={ sprintf(
												/* translators: %s: Content title. */
												__(
													'SEO title of %s',
													'blubiq'
												),
												row.name
											) }
											value={ value }
											placeholder={
												row.placeholder.title
											}
											onChange={ ( event ) =>
												change(
													row,
													'title',
													event.target.value
												)
											}
										/>
										<Length
											field="title"
											text={
												value || row.placeholder.title
											}
										/>
									</>
								);
							},
						},
						{
							key: 'description',
							label: __( 'Description', 'blubiq' ),
							sortable: false,
							value: ( row ) =>
								valueOf( edits, row, 'description' ),
							render: ( row ) => {
								const value = valueOf(
									edits,
									row,
									'description'
								);
								return (
									<>
										<textarea
											className="zz-seo-bulk__input"
											rows={ 3 }
											aria-label={ sprintf(
												/* translators: %s: Content title. */
												__(
													'SEO description of %s',
													'blubiq'
												),
												row.name
											) }
											value={ value }
											placeholder={
												row.placeholder.description
											}
											onChange={ ( event ) =>
												change(
													row,
													'description',
													event.target.value
												)
											}
										/>
										<Length
											field="description"
											text={
												value ||
												row.placeholder.description
											}
										/>
									</>
								);
							},
						},
						{
							key: 'keyphrase',
							label: __( 'Focus keyphrase', 'blubiq' ),
							sortable: false,
							value: ( row ) =>
								valueOf( edits, row, 'keyphrase' ),
							render: ( row ) => (
								<input
									type="text"
									className="zz-seo-bulk__input"
									aria-label={ sprintf(
										/* translators: %s: Content title. */
										__( 'Focus keyphrase of %s', 'blubiq' ),
										row.name
									) }
									value={ valueOf( edits, row, 'keyphrase' ) }
									onChange={ ( event ) =>
										change(
											row,
											'keyphrase',
											event.target.value
										)
									}
								/>
							),
						},
						{
							key: 'noindex',
							label: __( 'Noindex', 'blubiq' ),
							sortable: false,
							value: ( row ) =>
								valueOf( edits, row, 'noindex' ) ? 1 : 0,
							render: ( row ) => (
								<Switch
									checked={ valueOf( edits, row, 'noindex' ) }
									label={ sprintf(
										/* translators: %s: Content title. */
										__(
											'Hide %s from search engines (noindex)',
											'blubiq'
										),
										row.name
									) }
									onChange={ ( checked ) =>
										change( row, 'noindex', checked )
									}
								/>
							),
						},
					] }
				/>
			) }

			<FloatingSaveBar
				dirty={ dirty }
				busy={ saving }
				result={ result }
				onSave={ () => void save() }
				onReset={ () => {
					setEdits( {} );
					setResult( null );
				} }
				text={ sprintf(
					/* translators: %d: Number of items. */
					_n(
						'%d item modified',
						'%d items modified',
						count,
						'blubiq'
					),
					count
				) }
			/>
		</div>
	);
}
