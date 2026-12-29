import React from 'react';
import {
	Img,
	staticFile,
	Easing,
	Interactive,
	interpolate,
	useCurrentFrame,
	type InteractiveTransformProps,
} from 'remotion';

const YouTubeCommentHighlightInner: React.FC<InteractiveTransformProps> = ({
	style,
}) => {
	const frame = useCurrentFrame();

	return (
		<div
			style={{
				height: 360,
				perspective: 1500,
				perspectiveOrigin: '50% 50%',
				position: 'relative',
				width: 1120,
				...style,
			}}
		>
			<div
				style={{
					backfaceVisibility: 'hidden',
					height: 300,
					left: 0,
					position: 'absolute',
					rotate: interpolate(
						frame,
						[0, 90, 180, 270],
						['y -10deg', 'y 5deg', 'y -5deg', 'y 5deg'],
						{
							easing: Easing.inOut(Easing.sin),
							extrapolateLeft: 'clamp',
							extrapolateRight: 'clamp',
						},
					),
					top: 30,
					transformOrigin: '50% 50%',
					translate: interpolate(
						frame,
						[0, 48],
						['0px 760px', '0px 0px'],
						{
							easing: [
								Easing.spring({
									allowTail: true,
									damping: 14,
									durationRestThreshold: 0.01,
									mass: 0.8,
									overshootClamping: false,
									stiffness: 110,
								}),
							],
							extrapolateLeft: 'clamp',
							extrapolateRight: 'clamp',
						},
					),
					width: 1120,
				}}
			>
				<Interactive.Div
					name="댓글 카드 배경"
					style={{
						alignContent: 'center',
						backgroundColor: '#15161a',
						border: '1px solid rgba(255, 255, 255, 0.09)',
						borderRadius: 26,
						boxShadow: '0 18px 40px rgba(0, 0, 0, 0.26)',
						boxSizing: 'border-box',
						columnGap: 34,
						display: 'grid',
						gridTemplateColumns: '150px minmax(0, 1fr)',
						height: '100%',
						padding: '24px 40px',
						translate: '0px 0px',
						width: '100%',
					}}
				>
					<>
						<div style={{position: 'relative', overflow: 'hidden', boxSizing: 'border-box', width: 150, height: 150, borderRadius: 999, flex: '0 0 auto', border: '4px solid #FFD43B', gridColumn: 1, gridRow: 1}}>
<Img src={staticFile('news.png')} style={{position: 'absolute', maxWidth: 'none', width: 440, left: -139, top: -30}} />
</div>

						<div
							style={{
								gridColumn: 2,
								gridRow: 1,
								minWidth: 0,
							}}
						>
							<div
								style={{
									alignItems: 'baseline',
									display: 'flex',
									gap: 12,
								}}
							>
								<Interactive.Span
									name="댓글 작성자 글자"
									style={{
										color: '#ffffff',
										fontSize: 34,
										fontWeight: 700,
										lineHeight: 1.1,
									}}
								>
									차트 뉴스
								</Interactive.Span>
							</div>

							<Interactive.Div
								name="댓글 내용 글자"
								style={{
									color: '#f4f4f5',
									fontSize: 50,
									fontWeight: 700,
									letterSpacing: -0.35,
									lineHeight: 1.3,
									marginTop: 8,
									wordBreak: 'keep-all',
								}}
							>
								내일도 차트로 뉴스 알려드립니다.
							</Interactive.Div>

							<div
								style={{
									alignItems: 'center',
									color: '#a9abb3',
									display: 'flex',
									fontSize: 22,
									fontWeight: 700,
									gap: 22,
									lineHeight: 1,
									marginTop: 14,
								}}
							>
								<div
									style={{
										alignItems: 'center',
										display: 'flex',
										gap: 8,
									}}
								>
									<svg
										aria-hidden="true"
										height="28"
										viewBox="0 0 24 24"
										width="28"
									>
										<path
											d="M7 10v11H4V10Zm2 11V10l4-7c1.4.2 2.2 1.5 1.8 2.8L14 9h4.5c1.3 0 2.3 1.2 2 2.5l-1.7 7A3.3 3.3 0 0 1 15.6 21Z"
											fill="none"
											stroke="currentColor"
											strokeLinejoin="round"
											strokeWidth="1.8"
										/>
									</svg>
								</div>

								<svg
									aria-hidden="true"
									height="28"
									style={{rotate: '180deg'}}
									viewBox="0 0 24 24"
									width="28"
								>
									<path
										d="M7 10v11H4V10Zm2 11V10l4-7c1.4.2 2.2 1.5 1.8 2.8L14 9h4.5c1.3 0 2.3 1.2 2 2.5l-1.7 7A3.3 3.3 0 0 1 15.6 21Z"
										fill="none"
										stroke="currentColor"
										strokeLinejoin="round"
										strokeWidth="1.8"
									/>
								</svg>
							</div>
						</div>
					</>
				</Interactive.Div>
			</div>
		</div>
	);
};

export const YouTubeCommentHighlight = Interactive.create({
	Component: YouTubeCommentHighlightInner,
	componentName: '<YouTubeCommentHighlight>',
});
