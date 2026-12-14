





import { useLayoutEffect, useRef, useState } from 'react';
import { Tooltip } from './Tooltip';
import './card-head.css';







export function TruncatedText( { text }: { text: string } ) {
	const ref = useRef< HTMLSpanElement >( null );
	const [ cut, setCut ] = useState( false );
	useLayoutEffect( () => {
		
		const el = ref.current?.parentElement;
		if ( ! el ) {
			return undefined;
		}
		const check = () => setCut( el.scrollWidth > el.clientWidth + 1 );
		check();
		const observer = new ResizeObserver( check );
		observer.observe( el );
		return () => observer.disconnect();
	}, [ text ] );
	return (
		<Tooltip text={ cut ? text : '' }>
			<span ref={ ref }>{ text }</span>
		</Tooltip>
	);
}

export function CardHead( {
	logo,
	title,
	info,
	state,
	sub,
	level = 3,
}: {
	logo?: React.ReactNode;
	title: string;
	 
	info?: React.ReactNode;
	 
	state?: React.ReactNode;
	 
	sub?: React.ReactNode;
	level?: 2 | 3;
} ) {
	const Title = level === 2 ? 'h2' : 'h3';
	return (
		<div className="zz-card-head">
			{ state && <div className="zz-card-head__state">{ state }</div> }
			<div className="zz-card-head__main">
				{ logo && <span className="zz-card-head__logo">{ logo }</span> }
				<Title className="zz-card-head__title">
					<TruncatedText text={ title } />
				</Title>
				{ info && <span className="zz-card-head__info">{ info }</span> }
			</div>
			{ sub && <p className="zz-card-head__sub">{ sub }</p> }
		</div>
	);
}
