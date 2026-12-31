import sys,os;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);from lib import *
a=sys.argv[sys.argv.index('--')+1:];mode=a[0];W=int(a[1]);S=int(a[2])
s=reset();s.view_settings.look='AgX - High Contrast'
cols=[(1,.03,.03),(1,.55,.01),(.03,.9,.12),(.05,.25,1),(1,.03,.55)];st=1 if mode.endswith('1') else 0
M=[[mat(f'l{c}{o}',cols[c],.25,emit=(2.7 if o else .1)) for o in(0,1)] for c in range(5)];wire=mat('wi',(0,.05,.02),.5);gold=mat('g',(1,.55,.08),.16,1);chrome=mat('chr',(.85,.87,.9),.08,1);white=mat('w',(.93,.93,.9),.12,coat=1);blk=mat('b',(.008,.008,.012),.1,coat=1)
def link(proto,l,sc=(1,1,1),rot=(0,0,0)):
    o=bpy.data.objects.new('i',proto.data);bpy.context.collection.objects.link(o);o.location=l;o.scale=sc;o.rotation_euler=rot;return o
def lights(P,r=.1,off=0):
    tube(P,.02,wire)
    for i,p in enumerate(P):sph((p[0],p[1]-.03,p[2]-r*1.1),(r*.8,r*.8,r*1.2),M[(i+off)%5][(i+st)%2])
def tiles(m,y=4.6,n=11,h=12):
    for i in range(-n,n+1):
        for j in range(h):box((i*1.42+(.71 if j%2 else 0),y,-.2+j*.95),(1.38,.3,.91),m,bev=.07)
if mode[:3]=='pan':
    world((.12,.05,.02),.5);dirty=mode=='pan1'
    for i in range(-9,10):
        for j in range(-6,7):box((i*1.5+(.75 if j%2 else 0),j*1.0,-.3),(1.45,.95,.3),mat('tq',(.0,.27,.24),.12,coat=1) if False else TQ if 'TQ' in globals() else globals().setdefault('TQ',mat('tq',(.0,.27,.24),.12,coat=1)),bev=.06)
    iron=mat('ir',(.035,.035,.04),.32,.9,bump=('noise',40,.06));rim=mat('rm',(.75,.01,.02),.15,coat=1)
    X=-.0;cyl((X,0,.16),2.75,.3,rim,bev=.08,r2=3.15);cyl((X,0,.30),2.8,.1,iron,bev=.03,r2=2.95);t=tor((X,0,.42),3.05,.13,chrome)
    tube([(3.0,0,.4),(4.2,0,.65),(6.8,0,.75)],.36,rim,[.8,1,1.15]);tor((6.95,0,.75),.3,.09,chrome)
    if dirty:
        random.seed(4);g=mat('grs',(.62,.24,.015),.08,coat=1,sss=.15);bk=mat('bk',(.03,.012,.004),.6,bump=('noise',9,1));ye=mat('ye',(1,.42,0),.12,coat=1,sss=.2);eg=mat('eg',(.95,.93,.87),.25,coat=.9)
        for i in range(70):
            an=random.random()*6.28;r=random.random()**.6*2.45;q=random.uniform(.12,.62);sph((math.cos(an)*r,math.sin(an)*r,.36),(q,q*random.uniform(.6,1),.07),g,(0,0,an))
        for i in range(60):
            an=random.random()*6.28;r=random.random()**.5*2.5;sph((math.cos(an)*r,math.sin(an)*r,.4),(random.uniform(.04,.2),random.uniform(.04,.15),.06),bk)
        sph((-.6,.35,.42),(1.0,.75,.08),eg);sph((-.25,.05,.42),(.7,.6,.07),eg);sph((-.55,.35,.5),(.36,.34,.2),ye)
        for i in range(5):
            y=-.9-i*.22;tube([(.3+i*.1,y,.42),(.9,y+.15,.5),(1.6,y-.12,.42),(2.1-i*.12,y+.05,.42)],.05,mat('nd',(1,.62,.16),.3,coat=.6))
    lights([(-9+i*.6,3.5+.4*math.sin(i*.9),.1) for i in range(31)],.13);lights([(-9+i*.6,-3.55+.3*math.sin(i*1.1+1),.1) for i in range(31)],.13,2)
    foam=mat('fo',(.95,.97,1),.2,coat=.7,sss=.4);random.seed(9)
    for i in range(160):
        c=random.choice(((-5.4,-1.5),(-5.8,1.7),(5.2,-2.0)));sph((c[0]+random.gauss(0,.5),c[1]+random.gauss(0,.45),-.05+random.random()*.2),random.uniform(.05,.28),foam)
    area((-5,4,7),(0,0,0),3,800,(1,.9,.8));area((6,3,6),(0,0,0),2,600,(1,.5,.35));area((0,-7,6),(0,0,0),4,350,(.8,.9,1));cam((0,-3.3,13.2),(0,-.05,0),42)
if mode[:3]=='rum':
    world((.006,.010,.05),1);random.seed(2)
    snow=mat('sn',(.80,.86,1),.6,sss=.3,bump=('noise',2,.4));o=box((0,3,-.6),(60,34,1),snow,bev=.1)
    for i in range(26):sph((random.uniform(-15,15),random.uniform(-3.5,7),-.25),(random.uniform(1.4,3.5),random.uniform(.8,1.7),random.uniform(.2,.5)),snow)
    win=mat('win',(1,.62,.2),.3,emit=3.2);rf=mat('rf',(.75,.82,1),.6)
    def house(x,wall,trim,k):
        w=mat('hw'+k,wall,.6);t=mat('ht'+k,trim,.35,coat=.5);box((x,2,1.9),(6.2,4,4),w,bev=.08)
        me=bpy.data.meshes.new('r');me.from_pydata([(-3.6,-2.5,0),(3.6,-2.5,0),(0,-2.5,2.7),(-3.6,2.5,0),(3.6,2.5,0),(0,2.5,2.7)],[],[(0,1,2),(3,5,4),(0,2,5,3),(1,4,5,2),(0,3,4,1)]);r=bpy.data.objects.new('r',me);bpy.context.collection.objects.link(r);r.location=(x,2,3.85);fin(r,rf,0,.12)
        me2=me.copy();r2=bpy.data.objects.new('r2',me2);bpy.context.collection.objects.link(r2);r2.location=(x,1.93,3.72);r2.scale=(.95,1,.95);r2.data.materials.clear();r2.data.materials.append(t)
        box((x,-.03,.95),(1.2,.16,2.1),t,bev=.05);sph((x+.42,-.16,.95),.07,gold)
        for q in(-1,1):
            box((x+q*2.0,-.02,2.15),(1.35,.1,1.35),win,bev=.04)
            for u in(-.7,0,.7):box((x+q*2.0+u,-.1,2.15),(.09,.1,1.5),white,bev=.02);box((x+q*2.0,-.1,2.15+u),(1.5,.1,.09),white,bev=.02)
        box((x,-.02,3.75),(1.0,.1,.9),win,bev=.04)
        lights([(x-3.55+i*.29,-.68,3.9+i*.29*.75-.05) for i in range(13)],.12);lights([(x+3.55-i*.29,-.68,3.9+i*.29*.75-.05) for i in range(13)],.12,1)
        lights([(x-3.1+i*.4,-.1,3.45+.22*math.cos(i*1.57)) for i in range(16)],.1,3)
        for q in(-1,1):lights([(x+q*3.12,-.12,.2+i*.36) for i in range(9)],.1,q+2)
        lights([(x-.72,-.15,.1+i*.3) for i in range(7)]+[(x-.48+i*.24,-.15,2.12) for i in range(5)]+[(x+.72,-.15,1.9-i*.3) for i in range(7)],.075)
        box((x+1.6,3,6.3),(.8,.8,1.9),t,bev=.05);box((x+1.6,3,7.3),(1,1,.22),rf,bev=.08)
    house(-5.6,(.55,.02,.03),(.0,.30,.12),'a');house(5.6,(.03,.10,.55),(.9,.45,.02),'b')
    # halaman norak: permen, manusia salju piring, ember kado
    red=mat('rd',(.8,.01,.03),.15,coat=1)
    for x in(-1.75,1.75,-9.4,9.4):
        P=[(x,-1.2,-.1),(x,-1.2,1.5),(x,-1.2,2.0),(x+(.35 if x<0 else -.35),-1.2,2.35),(x+(.75 if x<0 else -.75),-1.2,1.9)];tube(P,.15,white)
        for k in range(8):tor((x,-1.2,.05+k*.24),.135,.045,red,(.5,0,0))
    for x,c in((-7.6,(.8,.01,.03)),(7.6,(.02,.1,.8))):
        for z,r in((.55,.72),(1.5,.52),(2.2,.38)):sph((x,-1.9,z),r,snow)
        for q in(-1,1):sph((x+q*.14,-2.25,2.3),.055,blk);tube([(x+q*.4,-1.9,1.6),(x+q*1.1,-2,2.1)],.045,mat('st',(.2,.09,.03),.8))
        t=cyl((x,-2.32,2.17),.075,.5,mat('cr',(1,.3,.01),.5),(1.5,0,0),0,.01);cyl((x,-1.9,2.62),.62,.09,white,(.1,0,0),.03,.75);tor((x,-1.9,1.88),.36,.1,mat('sc'+str(x),c,.9))
    # tiang skor VS
    cyl((0,.2,1.2),.13,3.2,chrome);box((0,.1,3.2),(2.6,.34,1.7),red,bev=.12)
    c=bpy.data.curves.new('v','FONT');c.body='VS';c.font=bpy.data.fonts.load('C:/Windows/Fonts/COOPBL.TTF');c.size=1.6;c.extrude=.1;c.bevel_depth=.03;c.align_x='CENTER';o=bpy.data.objects.new('v',c);bpy.context.collection.objects.link(o);o.location=(0,-.18,2.65);o.rotation_euler=(math.pi/2,0,0);c.materials.append(mat('vs',(1,.7,.25),.3,emit=1.2))
    lights([(-1.3+i*.26,-.1,4.08) for i in range(11)],.075);lights([(-1.3+i*.26,-.1,2.42) for i in range(11)],.075,2)
    star=mat('star',(1,.95,.8),.5,emit=5);fl=mat('fl',(.95,.97,1),.6)
    for i in range(110):sph((random.uniform(-26,26),24,random.uniform(5,22)),random.uniform(.03,.07),star)
    for i in range(170):sph((random.uniform(-10,10),random.uniform(-9,-1),random.uniform(0,9)),random.uniform(.015,.045),fl)
    area((-9,-9,9),(-4,0,2),5,700,(.55,.68,1));area((9,-9,9),(4,0,2),5,700,(.65,.7,1));area((0,-9,2),(0,0,1),5,260,(1,.6,.35));cam((0,-17.5,3.4),(0,0,3.15),31)
if mode[:3]=='pod':
    world((.10,.02,.09),.5);tiles(mat('tw',(.0,.25,.10),.4,coat=.5));box((0,1,-1.0),(30,9,.6),mat('ct',(.03,.02,.02),.15,coat=1),bev=.1)
    pd=mat('pd',(.78,.01,.03),.2,coat=1);crm=mat('crm',(1,.75,.35),.35,coat=.6)
    def num(t,x,z,sz):
        c=bpy.data.curves.new('n','FONT');c.body=t;c.font=bpy.data.fonts.load('C:/Windows/Fonts/COOPBL.TTF');c.size=sz;c.extrude=.08;c.bevel_depth=.03;c.align_x='CENTER';o=bpy.data.objects.new('n',c);bpy.context.collection.objects.link(o);o.location=(x,-1.05,z);o.rotation_euler=(math.pi/2,0,0);c.materials.append(crm)
    for x,h,n in((0,2.8,'1'),(-3.7,1.9,'2'),(3.7,1.0,'3')):
        box((x,.4,-.7+h/2),(3.5,2.6,h),pd,bev=.1);num(n,x,-.7+h*.5-(.55 if h>1.5 else .3),1.7 if h>1.5 else .95);lights([(x-1.6+i*.29,-1.0,-.7+h-.08) for i in range(12)],.085,int(n))
    # piala sikat WC emas
    z=2.1;box((0,.3,z+.3),(1.5,1.1,.55),blk,bev=.07);cyl((0,.3,z+.7),.48,.22,gold);sph((0,.3,z+1.0),.24,gold);cyl((0,.3,z+2.1),.11,2.2,gold);sph((0,.3,z+3.6),(.5,.5,.6),gold)
    for i in range(520):
        q=1-2*(i+.5)/520;r=(1-q*q)**.5;an=i*2.39996;d=Vector((r*math.cos(an),r*math.sin(an),q));p=Vector((0,.3,z+3.6))+d*.56
        if i==0:PB=cyl(p,.024,.44,gold,bev=0,r2=.014);b=PB
        else:b=link(PB,p)
        b.rotation_euler=d.to_track_quat('Z','Y').to_euler()
    for q in(-1,1):tube([(q*.08,.3,z+1.15),(q*1.0,.3,z+1.2),(q*1.05,.3,z+2.2),(q*.08,.3,z+2.5)],.08,gold)
    # juara 2: gunung kaus kaki terlipat; juara 3: tong sampah
    for i,c in enumerate([(.02,.12,.75),(.95,.9,.82),(.9,.05,.08),(1,.55,.02),(.1,.6,.45)]):box((-3.7+random.uniform(-.08,.08),.3,1.42+i*.36),(1.9-i*.08,1.4,.34),mat(f'k{i}',c,.95,bump=('noise',5,.6)),(0,0,random.uniform(-.1,.1)),.14)
    bn=mat('bn',(.02,.025,.03),.3,coat=.6);cyl((3.7,.3,1.3),.75,2.0,mat('tng',(.45,.5,.53),.25,1),bev=.05,r2=.92)
    for k in range(18):
        g=k/18*6.283;tube([(3.7+math.cos(g)*.76,.3+math.sin(g)*.76,.4),(3.7+math.cos(g)*.93,.3+math.sin(g)*.93,2.25)],.035,chrome)
    tor((3.7,.3,2.3),.93,.07,chrome);bag=sph((3.7,.3,2.6),(.9,.85,.7),bn);tx=bpy.data.textures.new('n','CLOUDS');tx.noise_scale=.4;dm=bag.modifiers.new('d','DISPLACE');dm.texture=tx;dm.strength=.35;tube([(3.7,.3,3.15),(3.6,.28,3.45),(3.35,.25,3.6)],.13,bn,[1,.6,1.3]);sph((4.35,-.25,2.75),(.3,.2,.05),mat('ban',(1,.7,.05),.5))
    tube([(3.1,-.5,2.5),(2.8,-.65,2.3),(2.75,-.62,1.9)],.1,mat('ps',(1,.75,.05),.5),[.6,1,.5])
    lights([(-10+i*.5,3.6,7.4-1.0*abs(math.sin(i*.21))) for i in range(41)],.12);lights([(-10+i*.5,3.4,7.9-1.0*abs(math.sin(i*.21+.8))) for i in range(41)],.12,2)
    area((-7,-8,8),(-2,0,2),3.5,900,(1,.88,.72));area((8,-8,7),(2,0,2),3.5,900,(1,.85,.8));area((0,3,8),(0,0,3),3,1300,(1,.6,.2));area((0,-9,2),(0,0,2),6,240);cam((0,-17.5,3.4),(0,0,3.0),38)
render(H+f'/out/a_{mode}_{W}.png',W,W*9//16,S)
