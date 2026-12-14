




import { Crown } from 'lucide-static';








export function ProCrown( { level, text }: { level: string; text: string } ) {
	return (
		<span className="zz-2fa__crown">
			<span className="zz-2fa__crown-badge">
				<span
					className="zz-2fa__crown-icon"
					aria-hidden="true"
					
					dangerouslySetInnerHTML={ { __html: Crown } }
				/>
				{ level }
			</span>
			<span className="description">{ text }</span>
		</span>
	);
}
