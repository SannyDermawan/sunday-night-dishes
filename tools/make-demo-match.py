"""Builds public/laga.js: the demo matches for 1 to 4 players, with lines written by the live model.
Used during the build. Needs Python 3 and ADAPTION_API_KEY. Not needed to run the app."""
import sys,os,json,time;os.chdir(os.path.dirname(os.path.abspath(__file__)));sys.path.insert(0,'.')
from booth import booth;from concurrent.futures import ThreadPoolExecutor
A=dict(Mom=('Dishes',850),Kai=('Laundry',1110),Dad=('Living room',720),Gran=('Bathroom',960));A['Last week']=('Dishes',850)
def dur(s):
    m,q=divmod(abs(int(s)),60);return ' '.join(x for x in[f'{m} minute'+'s'*(m!=1) if m else '',f'{q} seconds' if q else ''] if x) or 'nothing'
def E(t,news,log,p=None,**k):return dict(t=t,news=news,log=log,p=p or {},**k)
def done(t,n,items,q,**k):
    a=round(A[n][1]*q-t);s='ahead of' if a>=0 else 'behind';it=(', '.join(items[:-1])+' and ' if len(items)>1 else '')+items[-1];it=it.lower()
    fin=f' That is {n} finished.' if q==1 else ''
    return E(t,f'{n}: "{it[0].upper()+it[1:]} done!"',f'Minute {t//60}. {n} shouts: {it} done! {n} is now {dur(a)} {s} the usual pace.'+fin,{n:[q,a]},by=n,**k)
G={
1:(['Mom','Last week'],[E(0,'Mom against last week\'s Mom','Kick-off. Only one player tonight: Mom, on dishes, usual time 14 minutes 10. Her opponent is a ghost: her own run from last week.',slam='Go!'),
 done(180,'Mom',['Glasses'],.25),E(300,'Last week\'s Mom catches up','Minute 5. The ghost of last week is right beside her. Mom has stopped to answer a message.',{'Last week':[.35,0]},by='Last week'),
 done(480,'Mom',['Plates','Cutlery'],.75,crowd=1),E(600,'Mom versus the frying pan','Minute 10. Only the frying pan is left. The ghost is still drying cutlery.',{'Last week':[.7,0]}),done(780,'Mom',['Frying pan'],1,crowd=1),
 E('FT','Full time','Full time. Mom beats last week by 1 minute 10, that is 8% faster than usual.',{'Last week':[1,0]},win='Mom',end=1,res='8% faster than her usual time. Same time next Sunday?')]),
2:(['Mom','Kai'],[E(0,'Mom on dishes, Kai on laundry','Kick-off. Two players. Mom: dishes, usual time 14 minutes 10. Kai: laundry, usual time 18 minutes 30. Everyone races their own usual time.',slam='Go!'),
 done(180,'Mom',['Glasses'],.25),E(360,'Kai: "This sock has no partner"','Minute 6. Kai shouts: this sock has no partner!',by='Kai'),done(480,'Mom',['Plates','Cutlery'],.75,crowd=1),done(540,'Kai',['Shirts','Trousers','Towels'],.75,crowd=1),
 done(660,'Mom',['Frying pan'],1),E(690,'Kai calls VAR on the frying pan','Kai presses the VAR button. He says Mom\'s frying pan is still greasy.',by='Kai',var=['Kai','the frying pan','still greasy']),
 E(720,'Verdict: greasy. Back to the sink','Minute 12. Verdict: Mom admits the pan is greasy. The finish is cancelled and she goes back to the sink.',{'Mom':[.75,-82]},by='Mom',slam='Greasy!',crowd=1),done(840,'Mom',['Frying pan'],1),
 E('FT','Full time','Full time. Kai finishes 1 minute 30 faster than usual, that is 8%. Mom finishes 10 seconds faster than usual, that is 1%. Kai wins.',{'Kai':[1,90]},win='Kai',end=1,res='Kai 8% faster than usual, Mom 1%. Mom takes the bins out.')]),
3:(['Mom','Kai','Dad'],[E(0,'Three players, one messy house','Kick-off. Three players. Mom: dishes, usual time 14 minutes 10. Kai: laundry, usual time 18 minutes 30. Dad: living room, usual time 12 minutes. Everyone races their own usual time.',slam='Go!'),
 done(180,'Mom',['Glasses'],.25),done(240,'Dad',['Pillows','Table'],.5,crowd=1),E(360,'Kai: "This sock has no partner"','Minute 6. Kai shouts: this sock has no partner!',by='Kai'),done(420,'Mom',['Plates','Cutlery'],.75,crowd=1),
 done(480,'Kai',['Shirts','Trousers'],.5),done(540,'Dad',['Shelves','Floor'],1,crowd=1),E(570,'Kai calls VAR on Dad','Kai presses the VAR button. He says Dad pushed the whole mess under the sofa.',by='Kai',var=['Kai','the living room','all of it is under the sofa']),
 E(600,'Verdict: it was under the sofa','Minute 10. Verdict: Dad admits everything is under the sofa. His finish is cancelled and he starts pulling it all out.',{'Dad':[.5,-240]},by='Dad',slam='Sofa!',crowd=1),done(780,'Mom',['Frying pan'],1,crowd=1),
 E('FT','Full time','Full time. Mom was 8% faster than usual and wins. Kai was 5% faster. Dad was 6% slower and takes the bins out.',{'Kai':[1,60],'Dad':[1,-40]},win='Mom',end=1,res='Mom 8% faster than usual, Kai 5%. Dad was slower, so Dad takes the bins out.')]),
4:(['Mom','Kai','Dad','Gran'],[E(0,'The whole house is playing','Kick-off. Four players. Mom: dishes, usual time 14 minutes 10. Kai: laundry, usual time 18 minutes 30. Dad: living room, usual time 12 minutes. Gran: bathroom, usual time 16 minutes. Everyone races their own usual time.',slam='Go!'),
 done(120,'Gran',['Mirror'],.25,crowd=1),done(240,'Dad',['Pillows'],.25),done(300,'Mom',['Glasses','Plates'],.5,crowd=1),E(360,'Kai: "This sock has no partner"','Minute 6. Kai shouts: this sock has no partner!',by='Kai'),done(480,'Gran',['Sink','Shower'],.75,crowd=1),
 E(540,'Dad calls VAR on Gran','Dad presses the VAR button. He says nobody cleans a shower that fast.',by='Dad',var=['Dad','the shower','nobody is that fast']),E(570,'Verdict: spotless. Gran was right','Verdict: Gran\'s shower is spotless. Play on.',by='Gran',slam='Spotless!',crowd=1),
 done(780,'Gran',['Toilet'],1,crowd=1),E('FT','Full time','Full time. Gran was 19% faster than usual and wins. Mom 8% faster, Kai 5% faster. Dad was 6% slower and takes the bins out.',{'Mom':[1,70],'Kai':[1,60],'Dad':[1,-40]},win='Gran',end=1,res='Gran 19% faster than usual. Dad was slower, so Dad takes the bins out.')])}
LAMA=json.load(open('demo-match.json',encoding='utf8')) if os.path.exists('demo-match.json') else {}
def run(n):
    P,ev=G[n];log=[];rec=[];names=['Mom','Kai','Dad','Gran','Rudy','Bam'];T=[]
    for i,e in enumerate(ev):
        old=[x for x in LAMA.get(str(n),{}).get('events',[]) if x['log']==e['log'] and x.get('lines')]
        if old:L=old[0]['lines'];log.append(e['log']);rec+=L;e['lines']=L;T.append((0,'simpanan',1));continue
        time.sleep(2.2);L,s,rej=booth(log,e['log'],rec,names,i+n*3,20);log.append(e['log']);rec+=L;e['lines']=L;T.append((s,rej,len(L)))
    return n,T
only=[int(x) for x in sys.argv[1:]] or [1,2,3,4]
with ThreadPoolExecutor(1) as p:R=list(p.map(run,only))
O=json.load(open('demo-match.json',encoding='utf8')) if os.path.exists('demo-match.json') else {}
for n in only:
    for e in G[n][1]:
        e['lines']=[w+': '+t[0].upper()+t[1:].replace(' i ',' I ').replace(' i\'',' I\'') for w,t in(l.split(': ',1) for l in e['lines'])]
for n in only:O[str(n)]=dict(players=[dict(name=x,chore=A[x][0],avg=A[x][1],ghost=x=='Last week') for x in G[n][0]],events=G[n][1])
json.dump(O,open('demo-match.json','w',encoding='utf8'),indent=1,ensure_ascii=False);open('../public/laga.js','w',encoding='utf8').write('/* Demo matches. The lines are real output of the model, recorded during the build. */\nconst LAGA='+json.dumps(O,ensure_ascii=False)+';\n')
for n,T in R:
    print(f'\n===== {n} pemain')
    for e,(s,rej,l) in zip(G[n][1],T):print(f"# {e['news']} ({s:.1f}s {rej or ''})\n   "+'\n   '.join(e['lines'] or ['KOSONG']))
sys.stdout.flush();os._exit(0)
