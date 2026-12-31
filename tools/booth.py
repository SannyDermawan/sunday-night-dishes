"""Commentary booth used to record the demo matches (the server uses lib/booth.js, a port of this file).
Numbers and facts come from code; the model writes the jokes."""
import os,re,sys,json,time,urllib.request
from concurrent.futures import ThreadPoolExecutor,wait,FIRST_COMPLETED
URL='https://api.prod.adaptionlabs.ai/api/v1/chat/completions'
def env(n):
    k=os.environ.get(n)
    if not k and sys.platform=='win32':
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER,'Environment') as h:k=winreg.QueryValueEx(h,n)[0]
        except OSError:pass
    return (k or '').strip()
SYS="""Two TV commentators call a live family chore race. RUDY is a rubber glove: a screamer, always one second from fainting. BAM is a sock: bone dry, says insane things in a calm voice.
They are NEUTRAL about the players. Whoever just did something gets the full scream, whoever slows down gets a gentle tease, everyone gets a turn. Never take a side.
They are RIVALS OF EACH OTHER: they fight over the microphone, steal each other's big moment, finish each other's sentences wrongly, then forget the fight and scream together when it is huge.
Write 3 to 5 very short lines, spoken aloud at breakneck speed, max 11 words each. Every line starts 'RUDY:', 'BAM:' or 'BOTH:'. End a line with ' --' when the other one cuts it off.
The first line must make the news itself clear, with the player's name, so someone who just walked in understands it.
Comedy: treat a tiny chore as the biggest night in sport. Concrete, visual, household. At most ONE comparison using 'like' or 'as' in the whole answer.
FACTS: only numbers, times, names and events in the match log. Never invent one. Jokes are free.
Tease what people do, never bodies, brains, honesty or worth. A nine year old and a grandmother must both laugh.
Normal sentence case, not capitals. No emoji, stage directions or asterisks. Never announce season points. Never reuse a joke, opening or shape from RECENT LINES. Banned words: absolute, unbelievable, squirrel, scandal, hour, liar, cheat."""
SHAPES=["They fight over the microphone.","Bam gives a calm expert analysis of something ridiculous, Rudy cannot take it.","They shout the same news at the same moment and argue about who said it first.","Rudy starts a dramatic slow motion replay, Bam ruins it.","Bam gets emotional for the first time in his career, Rudy is alarmed.","They try to whisper out of respect, and fail.","Rudy asks a serious question, Bam answers a completely different one.","They make a silly bet about the next thing that happens.","Rudy describes a tiny household detail as if it were history.","Bam confesses something about his life as a sock."]
W='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split();W=dict(zip(W,range(21)));W.update(thirty=30,forty=40,fifty=50,sixty=60)
def nums(s):
    s=s.lower();n={int(x) for x in re.findall(r'\d+',s)}
    for a,b in re.findall(r'\b(twenty|thirty|forty|fifty)[- ](one|two|three|four|five|six|seven|eight|nine)\b',s):n.add(W[a]+W[b])
    s=re.sub(r'\b(twenty|thirty|forty|fifty)[- ](one|two|three|four|five|six|seven|eight|nine)\b','',s)
    return n|{v for w,v in W.items() if re.search(r'\b'+w+r'\b',s)}
BAD=re.compile(r'\b(hours?|liar|cheat\w*|stupid|fat|ugly|idiot|dumb|absolute\w*|unbelievable|squirrel|scandal|demons?|sudds|stroke|gods?|kill\w*|dead|die|corpse|drunk|heart attack|shut up)\b',re.I)
def tidy(l,names):
    who,t=l.split(':',1);t=t.strip().replace('—',' --').replace('"','');t=re.sub(r'\s*--\s*$',' --',t)
    if sum(c.isupper() for c in t)>.6*max(1,sum(c.isalpha() for c in t)):t=re.sub(r'(^|[.!?]\s+)([a-z])',lambda m:m[1]+m[2].upper(),t.lower());t=re.sub(r"\bi\b",'I',t).replace('var','VAR')
    for n in names:t=re.sub(r'\b'+re.escape(n)+r'\b',n,t,flags=re.I)
    return who+': '+t
def valid(o,ok,names):
    L=[l.strip() for l in o.splitlines() if l.strip()]
    if not 3<=len(L)<=5 or any(not re.match(r'(RUDY|BAM|BOTH): *\S',l) or len(l)>120 for l in L) or '*' in o:return None,'format'
    if BAD.search(o):return None,'kata '+BAD.search(o)[0]
    b=nums(o)-ok-{0,1,2,3}
    if b:return None,f'angka {b}'
    L=[tidy(l,names) for l in L];L[-1]=re.sub(r' --$','!',L[-1])
    return (None,'huruf') if re.search(r'\b[A-Z]{2,}[a-z]',' '.join(L)) else (L,'')
def call(m,msgs):
    b={'model':m,'max_tokens':200,'temperature':1,'reasoning_effort':'none','messages':msgs}
    r=urllib.request.Request(URL,json.dumps(b).encode(),{'Content-Type':'application/json','Authorization':'Bearer '+env('ADAPTION_API_KEY')})
    return json.load(urllib.request.urlopen(r,timeout=20))['choices'][0]['message']['content'].strip()
ex=ThreadPoolExecutor(24)
def booth(log,now,recent,names,i=0,limit=9):
    """kembalikan (baris, detik, penolakan)"""
    ok=nums(' '.join(log+[now]));u='MATCH LOG SO FAR:\n'+'\n'.join(log or ['(none)'])+'\n\nRECENT LINES (do not repeat):\n'+'\n'.join(recent[-14:] or ['(none)'])+'\n\nBREAKING NOW:\n'+now+'\n\nBIT FOR THIS MOMENT: '+SHAPES[i%len(SHAPES)]
    msgs=[{'role':'system','content':SYS},{'role':'user','content':u}];t=time.time();P={ex.submit(call,'gemma-4-31b-it',msgs)};rej=[];more=4
    while time.time()-t<limit and (P or more):
        d,P=wait(P,timeout=3,return_when=FIRST_COMPLETED)
        for f in d:
            try:
                L,why=valid(f.result(),ok,names)
                if L:return L,time.time()-t,rej
                rej.append(why)
            except Exception as e:
                rej.append(getattr(e,'code',type(e).__name__))
                if rej[-1]==429:time.sleep(2.5)
        if more and (not d or not P):more-=1;P=set(P)|{ex.submit(call,m,msgs) for m in(['gemma-4-31b-it','qwen4-35b-a3b'] if not d else ['gemma-4-31b-it'])}
    return [],time.time()-t,rej
