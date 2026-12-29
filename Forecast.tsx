import {starburst} from '@remotion/effects/starburst';
import {BasicCaptions} from './basic-captions.element';
import {Ferrofluid} from './ferrofluid.element';
import {loadFont as loadKaushanScript} from '@remotion/google-fonts/KaushanScript';
import {Audio} from '@remotion/media';
import React from 'react';
import {
 AbsoluteFill,
 staticFile,
 useCurrentFrame,
 Sequence,
 Interactive,
 Solid,
} from 'remotion';
loadKaushanScript('normal', {
 weights: ['400'],
 subsets: ['latin']
});

const words=['신림동에 눈이 내려요.','외출 전, 미끄러운 길을 조심하세요.'];
export type ForecastProps = {
 answer: boolean;
};

export function Forecast({answer}: ForecastProps){
 const f=useCurrentFrame(), t=f/30;
 const caption=t>=1.22&&t<3.1?words[0]:t>=3.64&&t<6.49?words[1]:'';
 return <AbsoluteFill
  style={{
   background: 'linear-gradient(#122859,#487bc1 61%,#cde6ff)',
   color: '#e01366',
   fontFamily: 'Kaushan Script',
   textAlign: 'center',
   fontSize: 0,
   fontStyle: 'italic',
   isolation: 'isolate'
  }}
 >
 {t<3.55&&<div style={{position:'absolute',zIndex:-1,left:120,top:122,width:480,height:200,maskImage:'radial-gradient(closest-side,black 60%,transparent)'}}>
  <Solid width={480} height={200} effects={[starburst({rays:20,colors:['#ffd84d','#fff6cf'],rotation:f*0.6,smoothness:0.1})]}/>
 </div>}
 {/* '빙판길 주의' 제목 뒤 액체 금속: 107프레임부터, 30프레임에 시작하는 내레이션에 반응 */}
 <div style={{position:'absolute',zIndex:-1,left:-20,top:-158,width:760,height:760,transform:'scaleY(0.42)'}}>
  <Ferrofluid
   from={107}
   durationInFrames={133}
   width={760}
   height={760}
   audioSrc={staticFile('voice.mp3')}
   audioOffsetInSeconds={77/30}
   playAudio={false}
   color="#161923"
   shineColor="#9fd4ff"
  />
 </div>
 <div style={{marginTop:100,fontSize:27,letterSpacing:4,color:'#bbdbff'}}>서울  /  신림동</div>
 <div style={{marginTop:20,fontSize:76,fontWeight:900,letterSpacing:-4}}>{t<3.55?'오늘은 눈':'빙판길 주의'}</div>
 <div style={{fontSize:28,color:'#d2edff',marginTop:16}}>{t<3.55?'하얗게 물드는 거리':'천천히 걸어가세요'}</div>
 <svg viewBox="0 0 720 1280" style={{position:'absolute',inset:0}}>
 <circle cx="518" cy="460" r="84" fill="#fff1bd"/>
 <path d="M0 650L165 490L390 710L530 596L720 742V1280H0Z" fill="#628dc9"/>
 <path d="M0 747Q250 600 720 800V1280H0" fill="#e4f1ff"/>
 {Array.from({length:16},(_,i)=><g transform={'translate('+((i*171)%750)+' '+(665+i*14)+') scale('+(0.48+i*.036)+')'} key={i}>
 <path d="M-6 0V-60H6V0" fill="#1a3560"/><path d="M0-180L-69-32H69Z" fill="#183c65"/><path d="M0-186L-42-98L-6-117L20-98L43-98Z" fill="white"/></g>)}
 <path d="M0 880Q300 790 720 920V1280H0" fill="#f8fbff"/>
 {Array.from({length:125},(_,i)=><circle key={i} cx={(i*173)%720+Math.sin(i+f/36)*16} cy={(i*251+f*(1+i%4))%940} r={1+i%5} fill="white" opacity=".76"/>)}</svg>
 <div style={{position:'absolute',bottom:78,width:'100%',fontSize:22,color:'#395789'}}>날씨 릴스 실습용 가상 예보</div>
 <Sequence from={30} name="내레이션">{answer?<Audio src={staticFile('voice.mp3')} durationInFrames={162} />:<CaptionedAudio durationInFrames={162} />}</Sequence>
 {answer&&caption&&<div style={{position:'absolute',bottom:215,width:'100%',fontSize:34,fontWeight:700}}><span style={{background:'#112849',padding:'16px 23px',borderRadius:12}}>{caption}</span></div>}
 </AbsoluteFill>
}
const CaptionedAudioInner = () => {
 return (
  <>
   <Audio src={staticFile('voice.mp3')} />
   <BasicCaptions
    width={640}
    combineTokensWithinMilliseconds={1950}
    captions={[
     {text: '신림동에', startMs: 380, endMs: 1000, timestampMs: 690, confidence: null, pageBreakAfter: true},
     {text: ' 눈이', startMs: 1000, endMs: 1280, timestampMs: 1140, confidence: null, pageBreakAfter: true},
     {text: ' 내려요.', startMs: 1280, endMs: 2420, timestampMs: 1850, confidence: null, pageBreakAfter: true},
     {text: ' 외출 전,', startMs: 2780, endMs: 3760, timestampMs: 3270, confidence: null, pageBreakAfter: true},
     {text: ' 미끄러운', startMs: 3760, endMs: 4320, timestampMs: 4040, confidence: null, pageBreakAfter: true},
     {text: ' 길을', startMs: 4320, endMs: 4680, timestampMs: 4500, confidence: null, pageBreakAfter: true},
     {text: ' 조심하세요.', startMs: 4680, endMs: 6048, timestampMs: 5364, confidence: null, pageBreakAfter: true},
    ]}
   />
  </>
 );
};

export const CaptionedAudio = Interactive.create({
 Component: CaptionedAudioInner,
 layout: 'absolute-fill',
});
