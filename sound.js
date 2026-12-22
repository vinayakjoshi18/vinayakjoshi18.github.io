// SOUND. Trance at 132 bpm, made live in the browser. Each view changes the arrangement.
// makeTrance(ctx, out) works with a live or an offline audio context.
function makeTrance(x,out){
 const S16=60/132/4,hz=n=>440*Math.pow(2,(n-69)/12),CH=[[54,57,61,66],[50,57,62,66],[57,61,64,69],[52,59,64,68]],RT=[30,26,33,28];
 const MIX={face:{pad:1.25,arp:.62,cut:1500,kick:0,bass:0,hat:0,clap:0,lead:0},line:{pad:.45,arp:.5,cut:2000,kick:1,bass:.7,hat:.25,clap:0,lead:0},curve:{pad:.7,arp:.9,cut:4200,kick:1,bass:1,hat:.8,clap:.7,lead:0},over:{pad:.3,arp:1,cut:7500,kick:0,bass:.5,hat:1,clap:0,lead:0},net:{pad:.9,arp:.9,cut:9500,kick:1,bass:1,hat:1,clap:1,lead:.9}};
 const g=(v,to)=>{const n=x.createGain();n.gain.value=v;if(to)n.connect(to);return n},f=(t,c,qq,to)=>{const n=x.createBiquadFilter();n.type=t;n.frequency.value=c;n.Q.value=qq;n.connect(to);return n};
 const lim=x.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=12;lim.attack.value=.002;lim.release.value=.12;lim.knee.value=6;const post=g(1.12,out);lim.connect(post);const bus=g(.8,lim);
 const nl=x.sampleRate*2,nb=x.createBuffer(1,nl,x.sampleRate),nd=nb.getChannelData(0);let sd=11;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let i=0;i<nl;i++)nd[i]=rn()*2-1;
 const ir=x.createBuffer(2,x.sampleRate*1.7|0,x.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=(rn()*2-1)*Math.pow(1-i/d.length,3.2)}
 const rev=x.createConvolver();rev.buffer=ir;const rvG=g(.5,bus);rev.connect(f('highpass',260,.5,rvG));
 const duck=g(1,bus),dly=x.createDelay(1),dfb=g(.42),dr=x.createStereoPanner?x.createStereoPanner():g(1);dly.delayTime.value=S16*3;if(dr.pan)dr.pan.value=.45;dly.connect(dfb);dfb.connect(dly);dly.connect(dr);dr.connect(duck);dly.connect(g(.5,rev));
 const pan=(v,to)=>{if(!x.createStereoPanner)return g(1,to);const p=x.createStereoPanner();p.pan.value=v;p.connect(to);return p};
 const synth=f('lowpass',900,1.6,duck),sL=pan(-.65,synth),sR=pan(.65,synth);synth.connect(g(.45,rev));synth.connect(g(.32,dly));const padG=f('lowpass',1500,.6,duck),pL=pan(-.9,padG),pR=pan(.9,padG);padG.connect(g(.6,rev));
 let M=MIX.face,mode='face';
 const osc=(type,n,t,len,to,det=0)=>{const o=x.createOscillator();o.type=type;o.frequency.value=hz(n);o.detune.value=det;o.connect(to);o.start(t);o.stop(t+len);return o};
 const env=(to,t,a,v,d)=>{const e=g(0,to);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+a);e.gain.exponentialRampToValueAtTime(.0006,t+a+d);return e};
 const noise=(t,len,to)=>{const n=x.createBufferSource();n.buffer=nb;n.start(t,rn()*1.5,len);n.connect(to)};
 const kick=t=>{const e=env(bus,t,.002,.88,.30),o=osc('sine',30,t,.36,e);o.frequency.setValueAtTime(210,t);o.frequency.exponentialRampToValueAtTime(52,t+.075);o.frequency.exponentialRampToValueAtTime(43,t+.3);noise(t,.012,f('highpass',2500,.5,env(bus,t,.001,.22,.012)));
  duck.gain.cancelScheduledValues(t);duck.gain.setValueAtTime(.22,t);duck.gain.linearRampToValueAtTime(1,t+S16*3.2)};
 const bass=(t,n,v)=>{const e=env(duck,t,.006,.26*v,S16*1.25),l=f('lowpass',420,5,e);l.frequency.setValueAtTime(1100,t);l.frequency.exponentialRampToValueAtTime(190,t+.13);osc('sawtooth',n+12,t,.24,l,-5);osc('square',n+12,t,.24,l,6);osc('sine',n,t,.24,e)};
 let flip=0;const pluck=(t,n,v,len=.2)=>{flip^=1;const e=env(flip?sL:sR,t,.003,.40*v,len),e2=env(flip?sR:sL,t,.003,.24*v,len);osc('sawtooth',n,t,len+.02,e,-9);osc('sawtooth',n+12,t,len+.02,e2,8)};
 const hatP=pan(.25,bus),hat=(t,v,len)=>noise(t,len+.02,f('highpass',8200,.7,env(hatP,t,.001,.62*v,len)));
 const clap=(t,v)=>{for(const o of[0,.011,.022]){const b=f('bandpass',1700,1.1,env(bus,t+o,.001,.62*v,o>.02?.16:.012));noise(t+o,.2,b);if(o>.02){const w=f('bandpass',1700,1.1,env(rev,t+o,.001,.22*v,.12));noise(t+o,.15,w)}}};
 const pad=(t,ch,v,len)=>{ch.forEach((n,i)=>{for(const[sd,b]of[[-1,pL],[1,pR]]){const e=g(0,b);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(.075*v,t+.25);e.gain.setValueAtTime(.075*v,t+len-.12);e.gain.linearRampToValueAtTime(0,t+len+.25);osc('sawtooth',n,t,len+.3,e,sd*(i%2?-12:9))}})};
 const riser=(t,len)=>{const e=g(0,duck),b=f('bandpass',400,1.4,e);e.gain.setValueAtTime(.0001,t);e.gain.exponentialRampToValueAtTime(.26,t+len);e.gain.linearRampToValueAtTime(0,t+len+.03);b.frequency.setValueAtTime(350,t);b.frequency.exponentialRampToValueAtTime(7500,t+len);const n=x.createBufferSource();n.buffer=nb;n.loop=true;n.connect(b);n.start(t);n.stop(t+len+.05)};
 const boom=t=>{const e=env(bus,t,.004,.55,1.5),o=osc('sine',30,t,1.6,e);o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(30,t+1);noise(t,1.8,f('highpass',3800,.5,env(rev,t,.002,.30,1.6)))};
 const LEAD=[73,-1,-1,71,-1,-1,69,-1,71,-1,-1,73,-1,-1,76,-1, 74,-1,-1,73,-1,-1,69,-1,66,-1,-1,69,-1,-1,71,-1, 73,-1,-1,76,-1,-1,81,-1,80,-1,-1,76,-1,-1,73,-1, 71,-1,-1,73,-1,-1,71,-1,68,-1,-1,71,-1,-1,76,-1];
 const UP=[0,2,1,3,2,0,3,1,0,3,2,1,3,2,0,3];
 return{S16,rev:synth,
  set(k,t){if(k===mode)return false;const was=mode;mode=k;M=MIX[k];synth.frequency.cancelScheduledValues(t);synth.frequency.setTargetAtTime(M.cut,t,.35);padG.frequency.setTargetAtTime(900+M.cut*.45,t,.4);if(!M.kick){duck.gain.cancelScheduledValues(t);duck.gain.setTargetAtTime(1,t,.05)}if(k==='net'||(k==='curve'&&was==='line'))boom(t);return true},
  // one sixteenth note; i counts from the start, left = sixteenths since this view began
  tick(i,t,since){if(i%8===0&&mode!=='over')synth.frequency.setTargetAtTime(M.cut*(.62+.62*Math.pow(Math.sin(Math.PI*((i%64)/64)),2)),t,.25);const s=i%16,bar=(i>>4)%4,ch=CH[bar],r=RT[bar];
   if(s===0&&M.pad)pad(t,ch,M.pad,S16*16);
   if(M.kick&&s%4===0)kick(t);
   if(M.bass){if(mode==='over'){if(s%2===0)bass(t,r+(since>>3)%5,M.bass)}else if(s%4!==0)bass(t,r,M.bass*(s%4===2?1:.8))}
   if(mode==='over'){pluck(t,ch[(i*7+(i>>2)*3)%4]+12+(i*5%3===0?12:0),.8+.4*rn(),.09);pluck(t+S16/2,ch[(i*3)%4]+24+(rn()<.3?1:0),.5,.05);if(since===0)riser(t,S16*31)}
   else if(M.arp&&(mode!=='line'||s%2===0))pluck(t,ch[UP[s]]+12,M.arp*(s%4===2?1:.78));
   if(M.lead){const n=LEAD[i%64];if(n>0){pluck(t,n+12,M.lead*1.5,.42);pluck(t,n,M.lead*1.1,.42)}}
   if(M.hat){if(s%4===2)hat(t,M.hat,.09);else if(M.hat>.5)hat(t,M.hat*.4,.025)}
   if(M.clap&&(s===4||s===12))clap(t,M.clap);
   return M.kick&&s%4===0},
  ping(h,t){const sc=[0,2,4,7,9],k=Math.max(0,Math.min(14,Math.round(h*1.4))),n=69+12*(k/5|0)+sc[k%5];pluck(t,n,1.6,.5)}}
}
const SND={on:false,want:'face',onbeat(){},level(){if(!this.an)return[0,0,0];const d=this.fd;this.an.getByteFrequencyData(d);const a=(i,j)=>{let v=0;for(let k=i;k<j;k++)v+=d[k];return v/(j-i)/210};return[a(1,4),a(8,30),a(60,200)]},
 mode(k){this.want=k},
 toggle(){this.on=!this.on;const AC=window.AudioContext||window.webkitAudioContext;if(!AC){this.on=false;return false}
  if(!this.c){this.c=new AC();this.out=this.c.createGain();this.out.gain.value=0;this.an=this.c.createAnalyser();this.an.fftSize=1024;this.fd=new Uint8Array(512);this.out.connect(this.an);this.an.connect(this.c.destination);this.e=makeTrance(this.c,this.out)}
  const c=this.c;c.resume();this.out.gain.cancelScheduledValues(c.currentTime);this.out.gain.setTargetAtTime(this.on?.9:0,c.currentTime,this.on?.05:.08);
  clearInterval(this.id);if(this.on){this.i=0;this.since=0;this.cur=null;this.t=c.currentTime+.09;this.id=setInterval(()=>this.run(),25)}else setTimeout(()=>{if(!this.on)c.suspend()},600);return this.on},
 run(){const c=this.c;if(c.state!=='running')return;if(this.t<c.currentTime-.3)this.t=c.currentTime+.05;while(this.t<c.currentTime+.13){if(this.want!==this.cur&&this.i%4===0){this.cur=this.want;this.e.set(this.cur,this.t);this.since=0}const k=this.e.tick(this.i,this.t,this.since);if(k||(this.i%4===0&&this.cur==='over')){setTimeout(()=>this.onbeat(k?1:.5),Math.max(0,(this.t-c.currentTime)*1000))}this.t+=this.e.S16;this.i++;this.since++}},
 pause(h){if(!this.c||!this.on)return;h?this.c.suspend():this.c.resume()},
 ping(h){if(this.on&&this.e)this.e.ping(h,this.c.currentTime+.01)}};
addEventListener('visibilitychange',()=>{if(SND.on&&SND.c)document.hidden?SND.c.suspend():SND.c.resume()});
