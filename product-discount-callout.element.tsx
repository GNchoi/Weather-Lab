import {makeCallout} from '@remotion/shapes';
import React from 'react';
import {
	Easing,
	Interactive,
	interpolate,
	useCurrentFrame,
	type InteractiveTransformProps,
} from 'remotion';

const ProductDiscountCalloutInner: React.FC<
	InteractiveTransformProps & {readonly discount: number; readonly color?: string}
> = ({style, discount, color = '#8F5F1E'}) => {
	const frame = useCurrentFrame();
	const discountCallout = makeCallout({
		width: 620,
		height: 190,
		pointerLength: 48,
		pointerBaseWidth: 84,
		pointerPosition: 0.24,
		pointerDirection: 'down',
		cornerRadius: 40,
	});

	return (
		<Interactive.Div
			name="Container"
			showInTimeline={false}
			style={{
				WebkitFontSmoothing: 'antialiased',
				height: 238,
				isolation: 'isolate',
				position: 'relative',
				width: 620,
				...style,
			}}
		>
			<Interactive.Div
				name="Discount callout"
				style={{
					height: 238,
					left: 0,
					position: 'absolute',
					rotate: interpolate(
						frame,
						[2, 9, 16, 22, 28, 48, 54, 60, 66, 72],
						['0deg', '10deg', '-7deg', '3deg', '0deg', '0deg', '7deg', '-5deg', '2deg', '0deg'],
						{
							easing: Easing.inOut(Easing.quad),
							extrapolateLeft: 'clamp',
							extrapolateRight: 'clamp',
						},
					),
					top: 0,
					transformOrigin: '24% 100%',
					width: 620,
					willChange: 'transform',
				}}
			>
				<svg
					style={{
						height: '100%',
						overflow: 'visible',
						position: 'absolute',
						width: '100%',
					}}
					viewBox={`0 0 ${discountCallout.width} ${discountCallout.height}`}
					xmlns="http://www.w3.org/2000/svg"
				>
					<path d={discountCallout.path} fill={color} />
				</svg>
				<Interactive.Div
					name="Discount text"
					style={{
						alignItems: 'center',
						color: '#ffffff',
						display: 'flex',
						fontSize: 116,
						fontWeight: 900,
						height: 190,
						justifyContent: 'center',
						letterSpacing: -3,
						lineHeight: 1,
						position: 'relative',
						fontVariantNumeric: 'tabular-nums',
						whiteSpace: 'nowrap',
					}}
				>
					{Math.round(interpolate(frame, [2, 22], [0, discount], {easing: Easing.out(Easing.cubic), extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))}% 할인
				</Interactive.Div>
			</Interactive.Div>
		</Interactive.Div>
	);
};

export const ProductDiscountCallout = Interactive.create({
	Component: ProductDiscountCalloutInner,
	componentName: '<ProductDiscountCallout>',
	schema: {
		discount: {type: 'number', default: 30, min: 0, max: 99, step: 1, description: '할인율', hiddenFromList: false},
		color: {type: 'color', default: '#8F5F1E', description: '말풍선 색'},
	},
});
