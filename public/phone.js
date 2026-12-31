/* Phone: one player's buttons. It holds its own player key; the server decides
   whether a press counts. Speech becomes text in the browser, only text is sent. */
const $=s=>document.querySelector(s),Q=new URLSearchParams(location.search),COL=['#d10a20','#0b3cff','#c25a00','#7a22dd'];
const CH=['Dishes','Laundry','Living room','Bathroom'];
const code=(Q.get('l')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8),dock=Q.has('dock');
const store=k=>{try{return localStorage[k]}catch{return null}},put=(k,v)=>{try{localStorage[k]=v}catch{}};
let key=Q.get('k')||(code&&store('snd.k.'+code))||'',st=null,sig='',ws=null,retry=0,stopped=false,hideT=0,me=null,pend=null;
const main=$('#hp'),body=main.innerHTML;
const mm=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const el=(t,s,c)=>{const e=document.createElement(t);if(s!=null)e.textContent=s;if(c)e.className=c;return e};
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))};
const paint=i=>{const c=i==null?'#d10a20':COL[i];main.style.background=document.body.style.background=c};

/* ---------- no key yet: join form (or ask for the code) ---------- */
function joinForm(msg){main.replaceChildren();const f=el('form',null,'joinf'),h=el('header');h.append(el('h1',code?'Join the match':'Got a code?'),el('p',code?'Pick a short nickname, your chore and your usual time.':'Type the code from the TV.'));f.append(h);
  const L=(t,x)=>{const l=el('label',t);l.append(x);return l},err=el('p',msg||'','err');err.setAttribute('role','alert');
  if(!code){const c=el('input');Object.assign(c,{name:'code',maxLength:8,required:true,autocomplete:'off',autocapitalize:'characters'});f.append(L('Code',c),err);const b=el('button','Next','btn bulbs');f.append(b);f.onsubmit=e=>{e.preventDefault();location.href='phone.html?l='+encodeURIComponent(c.value.trim().toUpperCase())};main.append(f);return}
  const n=el('input'),c=el('select'),a=el('input');Object.assign(n,{name:'name',maxLength:10,required:true,autocomplete:'nickname',placeholder:'Nickname'});CH.forEach(k=>c.add(new Option(k,k)));Object.assign(a,{name:'usual',type:'number',min:1,max:90,value:15,required:true,inputMode:'numeric'});
  f.append(L('Nickname',n),L('Chore',c),L('Usual minutes',a),err);const b=el('button','Join','btn bulbs');f.append(b);main.append(f);
  f.onsubmit=async e=>{e.preventDefault();b.disabled=true;err.textContent='';try{const r=await fetch('/api/league/'+code+'/join',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:n.value,chore:c.value,usual:+a.value})});const j=await r.json().catch(()=>({}));
    if(r.ok&&j.key){key=j.key;put('snd.k.'+code,key);main.innerHTML=body;wire();connect();return}
    err.textContent={code:'That code does not exist. Check the TV.',full:'This match is full: four players already.',started:'The match has already started. Join the next one.',taken:'That name is already playing. Pick another.',bad:'Fill in a nickname and a usual time from 1 to 90 minutes.'}[j.error]||'The arena is waking up. Try again in a second.'}catch{err.textContent='The arena is waking up. Try again in a second.'}b.disabled=false}}

/* ---------- connected ---------- */
function connect(){if(ws&&ws.readyState<2)return;stopped=false;
  ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/ws?l='+code+'&k='+encodeURIComponent(key));
  ws.onopen=()=>{retry=0};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.k==='state')return state(m);if(m.k==='ask')return ask(m);if(m.k==='error'&&(m.error==='key'||m.error==='code')){stopped=true;try{localStorage.removeItem('snd.k.'+code)}catch{}key='';joinForm(m.error==='code'?'That code does not exist. Check the TV.':'')}};
  ws.onclose=()=>{ws=null;if(stopped)return;$('#ch')&&($('#ch').textContent='Reconnecting...');setTimeout(connect,Math.min(8000,600*2**retry++))}}
function hang(){stopped=true;try{ws?.close()}catch{}ws=null}
document.addEventListener('visibilitychange',()=>{clearTimeout(hideT);if(document.hidden)hideT=setTimeout(hang,5*60e3);else if(!ws&&key&&!(st?.phase==='over'))connect()});

function state(s){st=s;me=s.me;paint(me);
  if(s.phase==='lobby'){const x=s.seats[me];if(!x)return;$('#nm').textContent=x.name;$('#ch').textContent=`${x.chore}, usual ${mm(x.avg)}`;$('#pc').textContent='Ready';$('#ck').textContent='0:00';$('#items').replaceChildren();$('#var').disabled=true;$('#own').hidden=$('#deny').hidden=true;$('#var').hidden=false;$('#heard').textContent='Waiting for kick-off on the TV.';sig='';return}
  const p=s.P[me];if(!p)return;$('#nm').textContent=p.name;$('#ck').textContent=mm(p.end??s.clock);
  if(s.phase==='over'){$('#ch').textContent='Full time';$('#pc').textContent=s.result?.title||'Full time';$('#heard').textContent=s.result?.text||'Look at the TV.';$('#items').querySelectorAll('button').forEach(b=>b.disabled=true);$('#var').disabled=true;$('#own').hidden=$('#deny').hidden=true;stopMic();if(!dock)setTimeout(()=>{if(st?.phase==='over'){hang();$('#ch').textContent='Full time. See you next match.'}},3000);return}
  $('#ch').textContent=`${p.chore}, usual ${mm(p.avg)}`;$('#pc').textContent=p.end!=null?'Finished':`${p.ok.length} of 4 done`;
  const O=s.P.map((q,i)=>[q,i]).filter(([q,i])=>i!==me&&!q.ghost&&q.ok.length);$('#var').disabled=s.rev!=null||!O.length||p.used;$('#var').parentElement.classList.toggle('solo',s.P.length<2||s.P.some(q=>q.ghost));$('#own').hidden=$('#deny').hidden=s.rev!==me;$('#var').hidden=s.rev===me;if(s.rev!=null)$('#who').hidden=true;
  const k=JSON.stringify([p.items,p.ok,s.rev,p.end]);if(k===sig)return;sig=k;$('#items').replaceChildren(...p.items.map((t,i)=>{const l=el('li'),b=el('button',t);const d=p.ok.includes(i);b.classList.toggle('done',d);b.disabled=d||s.rev!=null||p.end!=null;b.onclick=()=>send({t:'done',i});l.append(b);return l}))}

/* a question back from the server: plain text, or a yes/no before anything counts */
function ask(m){$('.ask')?.remove();const a=el('div',null,'ask');a.setAttribute('role','alert');a.append(el('p',m.text));if(m.confirm){const r=el('div'),y=el('button','Yes','btn bulbs'),n=el('button','No','btn');y.onclick=()=>{send({t:'answer',yes:true});a.remove()};n.onclick=()=>{send({t:'answer',yes:false});a.remove()};r.append(y,n);a.append(r)}$('#heard').after(a);setTimeout(()=>a.remove(),m.confirm?25000:9000)}

function callVar(){const O=(st?.P||[]).map((q,i)=>[q,i]).filter(([q,i])=>i!==me&&!q.ghost&&q.ok.length);if(O.length===1)return send({t:'var',o:O[0][1]});const w=$('#who');w.replaceChildren(...O.map(([q,i])=>{const b=el('button',q.name,'btn');b.onclick=()=>{w.hidden=true;send({t:'var',o:i})};return b}));w.hidden=!w.hidden}

const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec,on=false;
function stopMic(){if(!on)return;on=false;$('#mic').classList.remove('on');$('#mic').textContent='Turn on the mic';try{rec?.stop()}catch{}}
function wire(){
  $('#var').onclick=callVar;$('#own').onclick=()=>send({t:'own'});$('#deny').onclick=()=>send({t:'deny'});
  $('#mic').onclick=()=>{if(!SR){$('#heard').textContent='This browser cannot listen. Tap what you finished.';return}if(!isSecureContext){$('#heard').textContent='The mic needs a secure link. Tap what you finished.';return}if(on)return stopMic();on=true;$('#mic').classList.add('on');$('#mic').textContent='Listening';
    rec=new SR();rec.lang='en-US';rec.continuous=true;rec.onresult=e=>{const t=e.results[e.results.length-1][0].transcript.trim();if(!t)return;$('#heard').textContent='Heard: '+t;if(st?.phase==='match')send({t:'heard',text:t.slice(0,80)})};
    rec.onerror=e=>{if(e.error==='not-allowed'||e.error==='service-not-allowed'){stopMic();$('#heard').textContent='The mic is blocked. Tap what you finished.'}};rec.onend=()=>{if(on)try{rec.start()}catch{}};try{rec.start()}catch{stopMic()}}}

if(!code||!key)joinForm();else{wire();connect()}
