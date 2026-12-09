// NODE_PATH=motion/node_modules node render.js dist/clip.html out/clip.(mp4|mov) [fps, e.g. 30000/1001 | 25 | 60]
// 4 subframes per frame across a 180° shutter, blended with ffmpeg tmix. Alpha clips -> ProRes 4444 .mov
const {chromium}=require('playwright');const {spawn}=require('child_process');const path=require('path');
(async()=>{
 const [html,out,fpsArg]=process.argv.slice(2); const FPS=!fpsArg?30000/1001:(fpsArg.includes('/')?fpsArg.split('/')[0]/fpsArg.split('/')[1]:+fpsArg);
 // explainer-motion: DRAFT=1 renders at half size with no motion blur, for quick review versions
 const DRAFT=process.env.DRAFT==='1';
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:DRAFT?0.5:1});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+path.resolve(html)+'?render');await p.evaluate(()=>document.fonts.ready);
 const info=await p.evaluate(()=>({T:window.DURATION,W:document.getElementById('stage').offsetWidth,H:document.getElementById('stage').offsetHeight,alpha:document.documentElement.classList.contains('alpha'),cap:window.CAPTURE||null}));
 await p.setViewportSize({width:info.W,height:info.H});
 // explainer-motion: a clip that sets window.CAPTURE ({x,y,width,height}) is captured in that box only
 // (compose.py places it with the layer's "pos"); far fewer pixels than the whole 1080x1920 stage.
 const shot=info.cap?{clip:info.cap}:{};
 const N=Math.round(info.T*FPS), K=DRAFT?1:4, sub=1/(FPS*2*K);
 const fr=(fpsArg&&fpsArg.includes('/'))?[fpsArg,`${fpsArg.split('/')[0]*4}/${fpsArg.split('/')[1]}`]:(FPS===30000/1001?['30000/1001','120000/1001']:[String(FPS),String(FPS*4)]);
 const vf=`format=gbrap,tmix=frames=4:weights='1 1 1 1',select='eq(mod(n\\,4)\\,3)',setpts=N/(${fr[0]})/TB`;
 const enc=info.alpha?['-c:v','prores_ks','-profile:v','4','-pix_fmt','yuva444p10le','-vendor','apl0']:['-c:v','libx264','-crf','14','-preset','medium','-pix_fmt','yuv420p','-movflags','+faststart'];
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate',fr[1],'-c:v','png','-i','-','-vf',vf,'-r',fr[0],...enc,out]);
 ff.stderr.on('data',d=>process.stderr.write(d));
 // if ffmpeg dies, stop feeding it instead of waiting forever for 'drain'
 let ffCode=null;const closed=new Promise(r=>ff.on('close',c=>{ffCode=c;r();}));ff.stdin.on('error',()=>{});
 // explainer-motion: motion blur only where something moves. Each frame is first drawn once, at its own time;
 // if that is byte-for-byte the previous frame (a held state), the same picture stands in for all K subframes.
 const put=async(buf)=>{if(!ff.stdin.write(buf)) await Promise.race([new Promise(r=>ff.stdin.once('drain',r)),closed]);};
 let prev=null,held=0;
 for(let f=0;f<N&&ffCode===null;f++){
   await p.evaluate(t=>seek(t),f/FPS);
   const mid=await p.screenshot({type:'png',omitBackground:info.alpha,...shot});
   if(K===1||(prev&&mid.equals(prev))){for(let k=0;k<K;k++) await put(mid);held++;prev=mid;continue;}
   prev=mid;
   for(let k=0;k<K&&ffCode===null;k++){const t=Math.max(0,f/FPS+(k-1.5)*sub);await p.evaluate(t=>seek(t),t);
     await put(await p.screenshot({type:'png',omitBackground:info.alpha,...shot}));}}
 ff.stdin.end();await closed;await b.close();
 if(ffCode!==0){console.error('ffmpeg failed (exit '+ffCode+'), '+out+' is incomplete');process.exit(1);}
 console.log('rendered',out,N,'frames,',held,'held');
 if(errs.length){console.error('page errors while rendering:\n'+errs.join('\n'));process.exit(1);}
})().catch(e=>{console.error(e);process.exit(1);});
