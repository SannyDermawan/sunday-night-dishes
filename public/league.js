/* TV: the league lives on the server. This page holds the host key, shows the
   lobby, and plays whatever the server says happened. No scoring happens here. */
const tv=$('#tv'),F=$('#lobby');
const CH={Dishes:['Glasses','Plates','Cutlery','Frying pan'],Laundry:['Shirts','Trousers','Towels','Socks'],'Living room':['Pillows','Table','Shelves','Floor'],Bathroom:['Mirror','Sink','Shower','Toilet']};
const COL=['#d10a20','#0b3cff','#d96a00','#7a22dd'],DEF=[['Mom','Dishes',14],['Kai','Laundry',18],['Dad','Living room',12],['Gran','Bathroom',16]];
const read=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch{return d}};
const el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const show=new Show(tv);
let fresh=false,wantNext=false,home=read('sndHome',null),ws=null,S=null,T=[],sig='',inMatch=false,ended=false,sayQ=Promise.resolve(),hideT=0,retry=0,sent='';

/* ---------- join panel, Full time button, AI label ---------- */
const join=el('div',null,'join');join.innerHTML='<canvas width="148" height="148" aria-label="QR code to join from a phone"></canvas><div><h2>Join from a phone</h2><p>Scan the code or open <a id="jl" target="_blank" rel="noopener"></a></p><p class="st" id="jst" role="status">Waking up the arena...</p></div>';
F.querySelector('.go').before(join);
const chal=el('button','Challenge another home','forget');chal.type='button';const forget=el('button','Forget everything','forget');forget.type='button';const sm=el('div',null,'smalls');sm.append(chal,forget);F.querySelector('.season').append(sm);
chal.onclick=()=>{if(!ws||ws.readyState!==1)return status('Still connecting to the arena. One second.');cmd({t:'challenge'})};
const vs=new URLSearchParams(location.search).get('vs');if(vs)history.replaceState(null,'',location.pathname);let vsSent=false;
forget.onclick=()=>{if(confirm('Forget the season table, the usual times and everything Rudy and Bam remember about this home?'))cmd({t:'forget'})};
const ft=el('button','Full time','ft');ft.hidden=true;$('.ctl',tv).prepend(ft);ft.onclick=()=>cmd({t:'fulltime'});

function qr(url){const c=$('canvas',join),x=c.getContext('2d'),q=qrcode(0,'M');q.addData(url);q.make();const n=q.getModuleCount(),m=2,s=c.width/(n+m*2);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#1c0208';for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect(Math.floor((k+m)*s),Math.floor((r+m)*s),Math.ceil(s),Math.ceil(s))}
const status=t=>$('#jst').textContent=t;

/* ---------- talking to the server ---------- */
function cmd(m){if(ws?.readyState===1)ws.send(JSON.stringify(m))}
async function ensureHome(){
  for(let i=0;i<6;i++){try{
    if(home){const r=await fetch('/api/league/'+home.code);if(r.ok)return true;if(r.status===404)home=null}
    if(!home){const r=await fetch('/api/league',{method:'POST'});if(r.status===429){status('Too many new leagues from here right now. Try again in a minute.');return false}if(r.ok){home=await r.json();localStorage.sndHome=JSON.stringify(home);return true}}
  }catch{}status('Waking up the arena...');await wait(1500*(i+1))}status('The arena is not answering. Reload the page to try again.');return false}
async function connect(){
  if(ws&&ws.readyState<2)return;
  if(!await ensureHome())return;
  const url=location.origin+'/j/'+home.code;$('#jl').href=url;$('#jl').textContent=url.replace(/^https?:\/\//,'');qr(url);
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?l='+home.code+'&k='+encodeURIComponent(home.host));
  ws.onopen=()=>{retry=0;if(vs&&!vsSent){vsSent=true;ws.send(JSON.stringify({t:'accept',token:vs}))}if(wantNext){wantNext=false;ws.send(JSON.stringify({t:'next'}))}status('Code '+home.code+'. Phones that join show up here.'+(S?.duel?' Linked with another home.':''));sent=''};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}on(m)};
  ws.onclose=e=>{ws=null;if(e.code===4004||e.code===4003){home=null;localStorage.removeItem('sndHome');return connect()}if(ended||document.hidden&&hideT===-1)return;status('Reconnecting...');setTimeout(connect,Math.min(8000,700*2**retry++))};
}
function hangUp(){hideT=-1;try{ws?.close()}catch{}ws=null}
document.addEventListener('visibilitychange',()=>{clearTimeout(hideT);if(document.hidden)hideT=setTimeout(hangUp,5*60e3);else{if(hideT===-1||!ws){hideT=0;if(!ended)connect()}hideT=0}});

function on(m){
  if(m.k==='state')return state(m);
  if(m.k==='ev')return ev(m);
  if(m.k==='say')return say(m);
  if(m.k==='challenge'){navigator.clipboard?.writeText(m.url).catch(()=>{});status('');const p=$('#jst');p.textContent='Send this link to the other home (copied): ';const a=el('a',m.url);a.href=m.url;a.target='_blank';a.rel='noopener';p.append(a);return}
  if(m.k==='duel')return status(m.ok?'Challenge on. Play a match: the home with the best average wins.':({peer:'That link points to a server we do not talk to.',self:'That is your own challenge link. Send it to another home.',away:'The other home is not answering right now. Try again in a minute.'})[m.error]||'That challenge link does not work.');
  if(m.k==='error'&&m.text)status(m.text);
}

/* ---------- lobby ---------- */
function table(season){const r=Object.entries(season||{}).sort((a,b)=>b[1]-a[1]).slice(0,4);$('#tb').replaceChildren(...r.map(([n,p],i)=>{const bin=i===r.length-1&&r.length>1,t=el('tr',null,bin?'bin':'');t.append(el('td',i+1),el('td',n+(bin?' (bin duty)':'')),el('td',p+' pts'));return t}));if(!r.length){const t=el('tr');t.append(el('td','No matches yet. The first one counts.'));$('#tb').replaceChildren(t)}forget.hidden=!r.length&&!S?.notes}
const keep=()=>{const fs=[...F.querySelectorAll('.team fieldset')];T=fs.map((f,i)=>({...T[i],name:$('[name=n]',f).value,chore:$('[name=c]',f).value,mins:+$('[name=a]',f).value}))};
let push=0;const sendTeam=()=>{clearTimeout(push);push=setTimeout(()=>{const m=JSON.stringify({t:'team',players:T.map(x=>({id:x.id,name:x.name.trim(),chore:x.chore,mins:x.mins})),fast:F.elements.fast.checked});if(m!==sent){sent=m;cmd(JSON.parse(m))}},250)};
function lobby(){const B=T.map((s,i)=>{const f=el('fieldset');f.style.setProperty('--c',COL[i]);const L=(t,x)=>{const l=el('label',t);l.append(x);return l},A=el('input'),C=el('select'),M=el('input');Object.assign(A,{name:'n',value:s.name,maxLength:10,required:true});C.name='c';for(const k in CH)C.add(new Option(k,k,false,k===s.chore));Object.assign(M,{name:'a',type:'number',min:1,max:90,value:s.mins,required:true});
    if(s.phone){f.classList.add('joined');f.append(el('p',s.online?'Joined from a phone':'Phone not connected','tag'+(s.online?'':' off')));[A,C,M].forEach(x=>x.disabled=true)}
    f.append(L('Player',A),L('Chore',C),L('Usual minutes',M));if(T.length>1){const x=el('button','Remove','rm');x.type='button';x.setAttribute('aria-label','Remove '+s.name);x.onclick=()=>{keep();T.splice(i,1);lobby();sendTeam()};f.append(x)}else f.append(el('p','You will race the ghost of your last Sunday.','note'));return f});
  if(T.length<4){const b=el('button','Add a player','plus');b.type='button';b.onclick=()=>{keep();const d=DEF.find(d=>!T.some(t=>t.name===d[0]))||['Guest','Dishes',14];T.push({name:d[0],chore:d[1],mins:d[2]});lobby();sendTeam()};B.push(b)}$('#team').replaceChildren(...B);show.players(T.map(s=>({name:s.name,chore:s.chore,avg:s.mins*60})))}
F.addEventListener('input',()=>{keep();sendTeam()});
F.addEventListener('change',e=>{keep();if(e.target.closest('.team'))show.players(T.map(s=>({name:s.name,chore:s.chore,avg:s.mins*60})));sendTeam()});

function state(s){S=s;table(s.season);
  if(s.phase==='lobby'){
    const k=JSON.stringify(s.seats.map(x=>[x.id,x.phone,x.online,x.phone?x.name+x.chore+x.avg:'']));
    if(k!==sig||!T.length){sig=k;const mine=new Map(T.filter(t=>t.id).map(t=>[t.id,t]));T=s.seats.map(x=>x.phone||!mine.has(x.id)?{id:x.id,name:x.name,chore:x.chore,mins:Math.round(x.avg/60),phone:x.phone,online:x.online,key:x.key}:{...mine.get(x.id),key:x.key,phone:false});lobby()}
    else T.forEach(t=>{const x=s.seats.find(q=>q.id===t.id);if(x)t.key=x.key});
    if(inMatch&&!ended)back(true);
    return}
  if(s.phase==='over'&&!inMatch){cmd({t:'next'});return}
  if(!inMatch){enter(s,fresh);fresh=false}
  show.clock(s.clock);s.P.forEach((p,i)=>show.set(i,p.ok.length/4,ahead(p)));show.push();
  ft.hidden=s.phase!=='match';ft.disabled=!s.P.some(p=>!p.ghost&&p.end!=null);
  if(s.phase==='over'&&s.result?.abandoned&&!ended){ended=true;result({title:'Match abandoned',text:'Nobody was left in the kitchen for ten minutes, so no points this time.'})}
}
const ahead=p=>p.end!=null?p.avg-p.end:p.ok.length?Math.round(p.avg*p.ok.length/4-p.at):0;

/* ---------- match ---------- */
F.onsubmit=e=>{e.preventDefault();keep();const I=[...F.querySelectorAll('[name=n]')];for(const[i,x]of I.entries()){x.setCustomValidity(I.findIndex(y=>y.value.trim().toLowerCase()===x.value.trim().toLowerCase())<i?'Pick a different name':'');x.oninput=()=>x.setCustomValidity('');if(!x.reportValidity())return}
  if(!ws||ws.readyState!==1){status('Still connecting to the arena. One second.');connect();return}
  show.setSound(true);clearTimeout(push);sent='';cmd({t:'team',players:T.map(x=>({id:x.id,name:x.name.trim(),chore:x.chore,mins:x.mins})),fast:F.elements.fast.checked});cmd({t:'start',fast:F.elements.fast.checked})};
function enter(s,fresh){inMatch=true;ended=false;show.stop();$('.result',tv)?.remove();tv.classList.remove('lobbying');tv.classList.add('on','match');show.a?.resize();show.players(s.P);tabs(s);
  if(fresh){show.slam('Aprons on!');show.horn(true);show.roar();show.news('Shout or tap on the phone when something is done')}else show.news(s.phase==='over'?'':'Back in the match')}
/* docked phones: one page per player, loaded once, so switching is instant */
function tabs(s){const box=$('.tabs'),dock=$('#phones'),L=s.P.map((p,i)=>({p,i,seat:s.seats.find(x=>x.name===p.name)})).filter(x=>!x.p.ghost&&x.seat&&!x.seat.phone&&x.seat.key);
  dock.querySelectorAll('iframe').forEach(f=>f.remove());
  const F=L.map(x=>{const f=document.createElement('iframe');f.title=x.p.name+"'s phone";f.src='phone.html?l='+home.code+'&k='+encodeURIComponent(x.seat.key)+'&dock=1';f.style.display='none';dock.append(f);return f});
  const pick=k=>{if(!F[k])return;F.forEach((f,j)=>{f.style.display=j===k?'':'none';f.classList.toggle('on',j===k)});[...box.children].forEach((b,j)=>b.setAttribute('aria-selected',j===k))};
  box.replaceChildren(...L.map((x,k)=>{const b=el('button',x.p.name);b.type='button';b.setAttribute('role','tab');b.dataset.i=x.i;b.style.setProperty('--c',COL[x.i]);b.onclick=()=>pick(k);return b}));box.hidden=L.length<2;
  dock.hidden=!L.length;if(L.length){$('.gl',tv).dataset.near=1;pick(0)}else delete $('.gl',tv).dataset.near;show.a?.resize()}
function ev(m){const s=S;if(m.e==='start'){fresh=true;return}
  if(!s?.P)return;const P=s.P;
  if(m.e==='done'){const x=P[m.p];show.news(`${x.name}: "${m.item} done!"`);show.roar();show.burst(m.p,4);show.crowd()}
  if(m.e==='ghost')show.news(`Last week finished ${m.item.toLowerCase()} right now`);
  if(m.e==='lead'){show.lead(m.l);if(m.l!=null&&P.length>1&&s.rev==null){show.slam(P[m.l].name+' leads!');show.horn(true)}}
  if(m.e==='var'){const x=P[m.p],o=P[m.o];show.horn();const v=show.over('var','<h2>VAR!</h2><p></p>');$('p',v).textContent=`${x.name} is challenging ${o.name}'s ${m.item.toLowerCase()}. ${o.name}, answer on your phone.`;[...$('.tabs').children].find(b=>+b.dataset.i===m.o)?.click()}
  if(m.e==='own'||m.e==='deny'){const x=P[m.p],own=m.e==='own';show.unover();show.crowd();if(own)show.slam('Again!');show.news(own?`${x.name} admits it. ${m.item} goes again`:`${x.name} swears it is done. Play on`)}
  if(m.e==='duel'){if(m.result){const p=$('.result p',tv);if(p)p.textContent=m.result.text+' '+(m.result.duel||'');if(S)S.result=m.result}else show.news(m.text);return}
  if(m.e==='end'){const r=m.result;ft.hidden=true;show.unover();show.lead(null);if(r.idx!=null)show.a?.finish(r.idx);show.slam(r.win?r.win+' wins!':'Dead heat!');show.horn(true);show.roar(.35,3);$('#phones').hidden=true;delete $('.gl',tv).dataset.near;show.a?.resize();show.run++;show.a?.hush();show.hush();sayQ=Promise.resolve();ended=true;
    clearTimeout(ev.t);ev.t=setTimeout(()=>result(r),16000)}}
function say(m){const run=show.run;sayQ=sayQ.then(async()=>{if(run!==show.run&&!m.final)return;show.label(m.ai?'Live AI':'Recorded lines');await show.say(m.lines,show.run,m.tg,m.ids);cmd({t:'said',n:m.n});if(m.final&&S?.result){clearTimeout(ev.t);result(S.result)}}).catch(()=>{})}
function result(r){if($('.result',tv))return;tv.classList.remove('on');show.news('');const o=el('div',null,'result');o.append(el('h2',r.title),el('p',r.text+(r.duel?' '+r.duel:'')));const A=el('div',null,'acts'),b=el('button','Next match','btn bulbs');b.onclick=()=>{ended=false;if(ws?.readyState===1)cmd({t:'next'});else wantNext=true;back()};A.append(b);o.append(A);tv.append(o);show.a?.party();
  setTimeout(()=>{if(ended)hangUp()},4000)}
function back(keepSocket){inMatch=false;ended=false;show.stop();show.setSound(false);delete $('.gl',tv).dataset.near;show.a?.resize();tv.classList.add('lobbying');tv.classList.remove('on','match');$('#phones').hidden=true;$('#phones').querySelectorAll('iframe').forEach(f=>f.remove());ft.hidden=true;sig='';if(!ws)connect();if(S)state({...S,phase:'lobby'});else lobby()}
$('.quit',tv).onclick=()=>{cmd({t:'leave'});back()};
$('.gl',tv).dataset.lift=1;
T=DEF.slice(0,3).map(([name,chore,mins])=>({name,chore,mins}));
table({});lobby();connect();
