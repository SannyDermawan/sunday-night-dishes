const tv=$('#tv'),show=new Show(tv);let N=3;
/* Angka dan urutan dari naskah laga.js; kalimatnya keluaran asli model. Mode tamu = laga yang sama, tanpa papan skor dan suara. */
async function game(n,quiet=false){show.stop();const run=show.run,G=LAGA[n],id=x=>G.players.findIndex(p=>p.name===x);tv.classList.toggle('attract',quiet);tv.classList.toggle('on',!quiet);$('.gl',tv).dataset.lift=quiet?1:'';show.players(G.players);show.clock(0);if(!quiet)show.setSound(true);await show.ready;if(run!==show.run)return;await wait(quiet?500:900);let ld=null;
  show.label('Recorded lines');for(const[k,e]of G.events.entries()){if(run!==show.run)return;const by=e.by?id(e.by):null;
    if(e.var&&!quiet){await varCall(run,e);if(run!==show.run)return}
    show.news(e.news);show.clock(e.t);let l=ld;for(const k in e.p)show.set(id(k),...e.p[k]);l=show.push();
    if(!quiet&&/done!"$/.test(e.news))show.burst(by,quiet?2:4);else if(quiet&&e.crowd)show.burst(by,3);
    if(e.slam&&!quiet)show.slam(e.slam);if(e.crowd){show.roar();show.crowd()}
    if(l!==ld){ld=l;show.lead(l);if(l!=null&&!quiet&&!e.slam&&!e.end){show.slam(show.pl[l].name+' leads!');show.horn(true)}}
    if(e.end){show.a?.finish(id(e.win));show.lead(null);if(!quiet){show.slam(e.win+' wins!');show.horn(true)}}
    await show.say(e.lines,run,e.end?id(e.win):by,e.lines.map((_,j)=>`d${n}.${k}.${j}`));if(run!==show.run)return;await wait(quiet?700:250)}
  if(quiet){await wait(1500);if(run===show.run)game(n,true)}else end(G.events.at(-1))}
async function varCall(run,e){const[who,what,why]=e.var,o=show.over('var','<img src="img/pan-bulat.webp" alt=""><h2>VAR!</h2><p></p><button class="varbtn">VAR</button>');if(!/pan/.test(what))$('img',o).remove();$('p',o).textContent=`${who} is challenging ${what}: ${why}. Hit the button.`;show.horn(true);await Promise.race([new Promise(r=>$('.varbtn',o).onclick=r),wait(6000)]);if(run===show.run){show.horn();show.unover();await wait(450)}}
function end(e){show.root.querySelectorAll('.cap').forEach(c=>c.replaceChildren());const o=document.createElement('div');o.className='result';o.innerHTML='<h2></h2><p></p><div class="acts"><a class="btn bulbs" href="league.html">Start your league</a><button class="btn">Watch again</button></div>';$('h2',o).textContent=e.win+' wins';$('p',o).textContent=e.res;$('button',o).onclick=()=>game(N);tv.classList.remove('on');tv.append(o);show.news('');show.a?.party()}
document.querySelectorAll('[name=n]').forEach(r=>r.onchange=()=>{N=+r.value;game(N,true)});
$('#play').onclick=()=>game(N);$('#wd').onclick=e=>{e.preventDefault();scrollTo({top:0,behavior:'smooth'});game(N)};$('.quit',tv).onclick=()=>{show.setSound(false);game(N,true)};
/* gosok wajan: lapisan berminyak dihapus lewat canvas */
(()=>{const c=$('#grease'),x=c.getContext('2d',{willReadFrequently:true}),box=$('.stagebox'),sp=$('#sp'),im=new Image();let ok=false,done=false,last=null,base=0,tick=0;
 const inPan=(d)=>{let n=0;for(let i=3;i<d.length;i+=4*97)if(d[i]>40)n++;return n},area=()=>inPan(x.getImageData(c.width*.27,c.height*.12,c.width*.46,c.height*.76).data);
 im.onload=()=>{x.drawImage(im,0,0,c.width,c.height);base=area();ok=true};im.src='img/pan1.webp';
 const wipe=(px,py)=>{const r=c.getBoundingClientRect(),X=(px-r.left)/r.width*c.width,Y=(py-r.top)/r.height*c.height;x.globalCompositeOperation='destination-out';x.lineCap='round';x.lineWidth=118;x.beginPath();x.moveTo(...(last||[X,Y]));x.lineTo(X+.1,Y);x.stroke();last=[X,Y]};
 box.addEventListener('pointermove',e=>{if(!ok)return;const r=box.getBoundingClientRect();sp.style.left=e.clientX-r.left+'px';sp.style.top=e.clientY-r.top+'px';if(done)return;wipe(e.clientX,e.clientY);if(++tick%2)return;const p=Math.round(area()/base*100);$('#left').textContent=p>6?`Grease left: ${p}%`:'Clean. Mom\'s finish stands';$('#bar').style.transform=`scaleX(${p>6?p/100:0})`;if(p<=6){done=true;x.clearRect(0,0,c.width,c.height)}});
 box.addEventListener('pointerleave',()=>last=null);box.addEventListener('pointerdown',()=>last=null)})();
game(N,true);
