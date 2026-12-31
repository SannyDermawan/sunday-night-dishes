/* Panggung siaran: dipakai landing (laga contoh) dan app (laga sungguhan) */
const $=(s,r=document)=>r.querySelector(s),wait=ms=>new Promise(r=>setTimeout(r,ms));
const mmss=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
class Show{
  constructor(root){
    this.root=root;this.sound=false;this.run=0;this.pl=[];this.th={rudy:0,bam:0};this.nodes=new Set();
    $('#show',root).innerHTML=`<div class="gl"></div><div class="bug"></div><div class="news" role="status"></div>
    <p class="cap rudy" aria-live="polite"></p><p class="cap bam" aria-live="polite"></p><b class="slam" aria-hidden="true"></b>
    <div class="heck"><button data-h="rudy">Throw at Rudy <i>0</i></button><button data-h="bam">Throw at Bam <i>0</i></button><button data-h="crowd">Go wild</button></div>
    <div class="ctl"><small class="lbl" aria-live="polite"></small><button class="snd">Sound off</button><button class="quit">Leave</button></div><div class="over"></div>`;
    this.ready=this.boot();
    $('.snd',root).onclick=()=>this.setSound(!this.sound);
    root.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>this.heckle(b.dataset.h));
    $('.gl',root).addEventListener('pointerdown',e=>{const w=this.a?.poke(e.clientX,e.clientY);if(w)this.count(w)});
  }
  async boot(){try{await Promise.all(['400 40px Caprasimo','800 40px Figtree'].map(f=>document.fonts.load(f)));for(let i=0;!globalThis.Arena&&i<200;i++)await wait(50);const a=await Arena.make($('.gl',this.root));a.onhit=k=>k==='plate'?this.crash():this.thud(k==='thud'?2:.7);this.a=a;if(this.pl.length){a.setPlayers(this.pl);this.push()}this.root.classList.add('live')}catch(e){console.error(e);this.root.classList.add('flat')}}
  count(w){this.th[w]++;$(`[data-h=${w}] i`,this.root).textContent=this.th[w]}
  burst(i,n){this.a?.burstOut(i,n)}
  slam(t,c){const e=$('.slam',this.root);e.className='slam '+(c||'')+(t.length>16?' long':'');e.textContent=t;void e.offsetWidth;e.classList.add('in')}
  tone(f){const a=this.audio(),g=a.createGain();g.connect(a.destination);f(a,g,a.currentTime);return g}
  crash(){if(!this.sound)return;this.tone((a,g,t)=>{const s=a.createBufferSource(),f=a.createBiquadFilter();s.buffer=this.noise;f.type='highpass';f.frequency.value=2600;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.38);s.connect(f).connect(g);s.start(t,Math.random());s.stop(t+.4)});for(let i=0;i<4;i++)this.tone((a,g,t)=>{const o=a.createOscillator(),q=t+i*.045+Math.random()*.03;o.type='triangle';o.frequency.value=1700+Math.random()*3200;g.gain.setValueAtTime(0,t);g.gain.setValueAtTime(.09,q);g.gain.exponentialRampToValueAtTime(.001,q+.22);o.connect(g);o.start(q);o.stop(q+.25)})}
  thud(v=1){if(!this.sound)return;this.tone((a,g,t)=>{const o=a.createOscillator();o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(42,t+.2);g.gain.setValueAtTime(.32*v,t);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);o.start(t);o.stop(t+.32)})}
  /* ocehan kartun per kata, dipakai saat suara asli belum tersambung */
  babble(who,text,ms){const W=text.split(/\s+/),tot=text.length+W.length;let at=0;const run=this.run;W.forEach((w,i)=>{const n=Math.max(1,Math.round(w.replace(/\W/g,'').length/2.6));for(let k=0;k<n;k++)setTimeout(()=>{if(run!==this.run||!this.sound)return;this.tone((a,g,t)=>{const r=who==='rudy',o=a.createOscillator(),f=a.createBiquadFilter(),f2=a.createBiquadFilter(),b=(r?330:98)*(1+Math.random()*.5)*(/[!?]/.test(w)?1.35:1);o.type=r?'square':'sawtooth';o.frequency.setValueAtTime(b,t);o.frequency.linearRampToValueAtTime(b*(/[!?]/.test(w)?1.5:.86),t+.1);f.type=f2.type='bandpass';f.Q.value=5;f2.Q.value=7;f.frequency.value=(r?700:420)+Math.random()*500;f2.frequency.value=(r?1900:1100)+Math.random()*700;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(r?.2:.42,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.125);o.connect(f).connect(g);o.connect(f2).connect(g);o.start(t);o.stop(t+.14)})},at/tot*ms*.93+k*105);at+=w.length+2})}
  /* daftar pemain 1 sampai 4; id = urutan */
  players(L){this.pl=L.map(p=>({...p,pr:0,ah:0}));const cell=(p,i)=>`<div class="side" style="--c:${p.ghost?'#5d8796':['#d10a20','#0b3cff','#d96a00','#7a22dd'][i]}"><h3></h3><small></small><strong><span>0%</span><em></em></strong><div class="bar"><i></i></div></div>`;
    const b=$('.bug',this.root);b.className='bug n'+L.length;b.innerHTML=`<div class="clk"><span>0:00</span></div><div class="cells">${L.map(cell).join('')}</div>`;b.querySelectorAll('.side').forEach((c,i)=>{$('h3',c).textContent=L[i].name;$('small',c).textContent=L[i].ghost?'same chore, last Sunday':L.length>3?L[i].chore:`${L[i].chore}, usual ${mmss(L[i].avg)}`});this.a?.setPlayers(this.pl);this.lead(null);this.push()}
  setSound(v){this.sound=v;$('.snd',this.root).textContent=v?'Sound on':'Sound off';if(v)this.audio();else this.hush()}
  audio(){if(!this.ac){this.ac=new(window.AudioContext||webkitAudioContext)();const n=this.ac.sampleRate*2,b=this.ac.createBuffer(1,n,this.ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1;this.noise=b}this.ac.resume();return this.ac}
  roar(v=.25,t=1.8){if(!this.sound)return;const a=this.audio(),s=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain();s.buffer=this.noise;s.loop=true;f.type='bandpass';f.frequency.value=900;f.Q.value=.6;g.gain.setValueAtTime(0,a.currentTime);g.gain.linearRampToValueAtTime(v,a.currentTime+.25);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+t);s.connect(f).connect(g).connect(a.destination);s.start();s.stop(a.currentTime+t)}
  horn(up){if(!this.sound)return;const a=this.audio();[220,277,330].forEach(h=>{const o=a.createOscillator(),g=a.createGain();o.type='sawtooth';o.frequency.setValueAtTime(h,a.currentTime);if(up)o.frequency.linearRampToValueAtTime(h*1.5,a.currentTime+.7);g.gain.setValueAtTime(.07,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.9);o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+.9)})}
  async crowd(n=3){if(!this.a)return;this.a.hot=true;this.a.shake=Math.max(this.a.shake,.4);for(const p of Object.values(this.a.pu))p.sq.v+=4;await wait(n*420);this.a.hot=false}
  heckle(w){if(!this.a)return;if(w==='crowd'){this.roar(.3,2.4);this.horn();this.a.party();this.crowd(6);return this.pl.forEach((_,i)=>this.burst(i,3))}
    this.count(w);this.a.throw(this.a.from(),w,['Dishes','Laundry','Living room','Bathroom'][Math.random()*4|0],true)}
  /* pr = progres 0..1, ah = detik di depan laju biasanya */
  set(i,pr,ah){const p=this.pl[i];if(!p)return;p.pr=pr;p.ah=ah;this.push(i)}
  push(only){const rel=p=>p.pr?p.ah/p.avg:0,m=Math.max(...this.pl.map(rel));this.pl.forEach((p,i)=>{if(only!=null&&only!==i)return;const c=this.root.querySelectorAll('.side')[i];$('strong span',c).textContent=Math.round(p.pr*100)+'%';$('.bar i',c).style.width=p.pr*100+'%';$('em',c).textContent=!p.pr||p.ghost?'':Math.abs(p.ah)<1?'on pace':mmss(Math.abs(p.ah))+(p.ah>0?' ahead':' behind');this.a?.state(i,p.pr,p.pr>=1?'done':Math.round(p.pr*100)+'%')});
    this.a?.zones(this.pl.map(p=>1+(p.pr?Math.max(-.5,Math.min(1.1,rel(p)*3.4)):-.08)+p.pr*.35));const L=this.pl.filter(p=>p.pr&&!p.ghost&&rel(p)===m);return L.length===1&&m>0?this.pl.indexOf(L[0]):null}
  clock(c){$('.clk span',this.root).textContent=typeof c==='number'?mmss(c):c}
  lead(i){this.root.querySelectorAll('.side').forEach((x,k)=>x.classList.toggle('lead',k===i));this.a?.leader(i)}
  news(t){const n=$('.news',this.root);n.classList.remove('in');void n.offsetWidth;n.textContent=t;n.classList.toggle('in',!!t)}
  over(cls,html){const o=$('.over',this.root);o.className='over '+cls;o.innerHTML=html;void o.offsetWidth;o.classList.add('in');if(this.a)this.a.dark=cls==='var'?1:0;return o}
  unover(){$('.over',this.root).classList.remove('in');if(this.a)this.a.dark=0}
  caption(who,t){const c=$('.cap.'+who,this.root);c.replaceChildren(...t.split(/\s+/).flatMap(w=>{const s=document.createElement('span');s.textContent=w;return[s,' ']}));return c}
  label(t){$('.lbl',this.root).textContent=t}
  /* the browser only names a line the server made; it never sends free text */
  voiceUrl(who,id){let o={};try{o=JSON.parse(localStorage.sndVoices||'{}')}catch{}const v=o[who]||'',st=o.style||'';return '/voice/'+id+'?'+new URLSearchParams({w:who,...(v?{v}:{}),...(st?{s:st}:{})})}
  /* ambil suara lebih dulu supaya antar baris tidak ada jeda */
  fetchVoice(who,id){if(!Show.voice||!id)return Promise.resolve(null);this.vc??=new Map();const u=this.voiceUrl(who,id);if(!this.vc.has(u))this.vc.set(u,fetch(u).then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status)).then(b=>this.audio().decodeAudioData(b)).catch(()=>{this.vc.delete(u);return null}));return this.vc.get(u)}
  /* satu suara; selesai saat kalimatnya habis */
  line(who,t,ms,tg,buf){const c=this.caption(who,t);this.a?.speak(who,t,ms,tg);const S=[...c.children],len=S.map(x=>x.textContent.length+2),tot=len.reduce((a,b)=>a+b,0);let ac=0;S.forEach((x,i)=>{setTimeout(()=>x.classList.add('in'),ac/tot*ms*.9);ac+=len[i]});
    if(buf&&this.sound){const n=this.ac.createBufferSource();n.buffer=buf;n.connect(this.ac.destination);n.start();this.nodes.add(n);n.onended=()=>this.nodes.delete(n);return n}if(this.sound)this.babble(who,t,ms)}
  /* RUDY/BAM/BOTH. ' --' = dipotong: suara berikutnya masuk sebelum yang ini selesai */
  async say(lines,run=this.run,tg=null,ids=[]){const P=lines.map((l,k)=>[l.match(/^(RUDY|BAM|BOTH):\s*(.*)$/),ids[k]]).filter(x=>x[0]).map(([m,id])=>({id,w:m[1]==='BOTH'?['rudy','bam']:[m[1].toLowerCase()],t:m[2].replace(/\s*--$/,'...'),cut:/--$/.test(m[2])}));
    if(this.sound)P.forEach(p=>p.w.forEach(w=>this.fetchVoice(w,p.id)));let prev=null;
    for(const p of P){if(run!==this.run)return;const B=this.sound?await Promise.all(p.w.map(w=>this.fetchVoice(w,p.id))):[];if(run!==this.run)return;
      if(prev)setTimeout((n=>()=>{try{n.stop()}catch{}})(prev),260);prev=null;const est=430+p.t.length*42,ms=Math.max(...p.w.map((_,i)=>B[i]?B[i].duration*1000:est));
      const N=p.w.map((w,i)=>this.line(w,p.t,B[i]?B[i].duration*1000:ms,tg,B[i]));if(p.w.length>1){this.crowd(2);if(p.t.length<34)this.slam(p.t);this.roar(.3,1.6)}
      if(p.cut)prev=N[0]||null;await wait(p.cut?ms*.7:ms*.94)}}
  hush(){this.nodes.forEach(n=>{try{n.stop()}catch{}});this.nodes.clear()}
  stop(){this.run++;this.root.querySelectorAll('.cap').forEach(c=>c.replaceChildren());$('.result',this.root)?.remove();this.a?.hush();this.hush();this.unover()}
}
fetch('/voice-ready').then(r=>r.json()).then(r=>Show.voice=!!(r.ready??r.ok??r)).catch(()=>{});
