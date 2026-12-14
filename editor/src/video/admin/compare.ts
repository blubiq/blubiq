








 
export const PRICES_DATE = '2026-11-03';

 
export const SCENARIO = {
	 
	libraryHours: 30,
	 
	newHours: 8,
	 
	watchedHours: 1000,
	 
	gbPerLibraryHour: 4.7,
	 
	gbPerWatchedHour: 1.8,
};






export const PRICES = {
	



	servicePlan: 12,
	 
	proLicense: 6,
	bunny: { storageGb: 0.01, deliveryGb: 0.005 },
	stream: { storedPer1000Min: 5, deliveredPer1000Min: 1 },
	aws: {
		 
		mediaconvertMin: 0.0075,
		 
		ladderFactor: 6,
		s3StorageGb: 0.023,
		cloudfrontFreeGb: 1024,
		cloudfrontGb: 0.085,
	},
};

export type CompareId = 'service' | 'bunny' | 'cloudflare-stream' | 'aws';

export interface CompareRow {
	id: CompareId;
	 
	storage: number;
	encoding: number;
	delivery: number;
	 
	total: number;
}

const round = ( value: number ): number => Math.round( value * 100 ) / 100;

 
export interface ListPrices {
	servicePlan: number | null;
	proLicense: number | null;
}









export function withListPrices(
	list: Partial< ListPrices > | undefined,
	p: typeof PRICES = PRICES
): typeof PRICES {
	const pick = ( value: unknown, fallback: number ): number =>
		typeof value === 'number' && Number.isFinite( value ) && value > 0
			? value
			: fallback;
	return {
		...p,
		servicePlan: pick( list?.servicePlan, p.servicePlan ),
		proLicense: pick( list?.proLicense, p.proLicense ),
	};
}







export function compareCosts(
	s: typeof SCENARIO = SCENARIO,
	p: typeof PRICES = PRICES
): CompareRow[] {
	const libraryGb = s.libraryHours * s.gbPerLibraryHour;
	const watchedGb = s.watchedHours * s.gbPerWatchedHour;
	const row = (
		id: CompareId,
		storage: number,
		encoding: number,
		delivery: number,
		license: number
	): CompareRow => ( {
		id,
		storage: round( storage ),
		encoding: round( encoding ),
		delivery: round( delivery ),
		total: round( storage + encoding + delivery + license ),
	} );
	return [
		row( 'service', 0, 0, 0, p.servicePlan ),
		row(
			'bunny',
			libraryGb * p.bunny.storageGb,
			0,
			watchedGb * p.bunny.deliveryGb,
			p.proLicense
		),
		row(
			'cloudflare-stream',
			
			Math.ceil( ( s.libraryHours * 60 ) / 1000 ) *
				p.stream.storedPer1000Min,
			0,
			( ( s.watchedHours * 60 ) / 1000 ) * p.stream.deliveredPer1000Min,
			p.proLicense
		),
		row(
			'aws',
			libraryGb * p.aws.s3StorageGb,
			s.newHours * 60 * p.aws.ladderFactor * p.aws.mediaconvertMin,
			Math.max( 0, watchedGb - p.aws.cloudfrontFreeGb ) *
				p.aws.cloudfrontGb,
			p.proLicense
		),
	];
}
