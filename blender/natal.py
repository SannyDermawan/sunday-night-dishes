import sys,os;H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H);from lib import *
import bmesh,time;T0=time.time()
a=sys.argv[sys.argv.index('--')+1:];mode=a[0];W=int(a[1]);S=int(a[2]);FONT=a[3];P9=mode.endswith('p');mode=mode.rstrip('p');SG=int(mode.split('s')[1]) if mode[:2]=='bg' and 's' in mode else 0;mode=mode.split('s')[0] if mode[:2]=='bg' else mode;NAMA=a[0]
# mode: bg0 bg1 (dua keadaan lampu) | rudy0 rudy1 bam0 bam1 | all
s=reset();world((.10,.02,.09),.5);s.view_settings.look='AgX - Punchy' if False else 'AgX - High Contrast'
def emp(l,rz=0,ry=0,sc=1):
    o=bpy.data.objects.new('e',None);bpy.context.collection.objects.link(o);o.location=l;o.rotation_euler=(0,ry,rz);o.scale=(sc,)*3;return o
class grp:
    def __init__(s,e):s.e=e
    def __enter__(s):s.b=set(bpy.data.objects)
    def __exit__(s,*x):
        for o in set(bpy.data.objects)-s.b:
            if o.parent is None and o is not s.e:o.parent=s.e
def fur(o,n,l,r=.004,kids=12,mi=1):
    m=o.modifiers.new('fur','PARTICLE_SYSTEM');p=o.particle_systems[-1].settings;p.type='HAIR';p.count=n;p.hair_length=l;p.child_type='INTERPOLATED';p.rendered_child_count=kids;p.child_length=1;p.roughness_1=.02;p.roughness_2=.04;p.roughness_endpoint=.03;p.root_radius=r*100;p.tip_radius=r*30;p.radius_scale=.01;p.material=mi
def tinsel(path,n,R,mats,w=.02):
    # helai foil acak sepanjang jalur
    for mi,mt in enumerate(mats):
        v=[];f=[]
        for i in range(n//len(mats)):
            t=random.random()*(len(path)-1);k=int(t);p=Vector(path[k]).lerp(Vector(path[min(k+1,len(path)-1)]),t-k)
            d=Vector((random.gauss(0,1),random.gauss(0,1),random.gauss(0,1))).normalized();q=d.orthogonal().normalized()*w;e=p+d*R*random.uniform(.6,1.15)+Vector((0,0,-.12*R));b=len(v);v+=[p-q,p+q,e+q*.6,e-q*.6];f.append((b,b+1,b+2,b+3))
        me=bpy.data.meshes.new('ti');me.from_pydata(v,[],f);o=bpy.data.objects.new('ti',me);bpy.context.collection.objects.link(o);me.materials.append(mt)
white=mat('w',(.93,.93,.9),.12,coat=1);blk=mat('b',(.008,.008,.012),.1,coat=1);gold=mat('g',(1,.55,.08),.16,1);inside=mat('i',(.05,.004,.01),.6);tongue=mat('t',(.95,.2,.28),.3,coat=.6)
furw=mat('fw',(.93,.92,.9),.8);foilg=mat('fg',(1,.6,.1),.15,1);foilr=mat('fr',(1,.02,.12),.15,1);foils=mat('fs',(.9,.92,1),.12,1);foilgr=mat('fgr',(.02,.75,.18),.15,1)
def eye(l,r,look):
    sph(l,r,white);d=Vector((look[0],-1,look[1])).normalized();p=Vector(l)+d*r*.8;sph(p,r*.45,blk);sph(p+Vector((-.13*r,-.38*r,.18*r)),r*.11,white)
def rudy(op):
    red=mat('red',(.80,.008,.02),.2,coat=.8,sss=.08,bump=('noise',7,.16));P=[sph((0,0,1.45),(1.12,.62,1.2),red)]
    for x,z,dx,r in((-.84,3.55,-.42,.27),(-.3,3.95,-.12,.29),(.27,3.88,.12,.29),(.8,3.4,.42,.26)):
        P.append(tube([(x*.8,0,1.9),(x,0,2.7),(x+dx,-.05,z)],r,red,[1.15,1,1]));P.append(sph((x+dx,-.05,z),r*1.03,red))
    P+=[tube([(.7,0,1.0),(1.5,-.05,1.5),(1.85,-.1,2.2)],.3,red,[1.2,1,1]),sph((1.85,-.1,2.2),.31,red),cyl((0,0,-.6),.85,2.4,red,r2=.8)];_o=join_remesh(P,red,.05 if mode=='glb' else .028,9 if mode!='glb' else 5);_o.name='body@r'
    with tag('eyeL'):eye((-.44,-.66,2.1),.42,(.0,-.0))
    with tag('eyeR'):eye((.44,-.70,2.18),.5,(.0,-.0))
    for q in(-1,1):
        with tag('brow'+('L' if q<0 else 'R')):box((q*.47,-1.05,2.86),(.74,.13,.17),blk,(0,0 if mode=='glb' else q*(-.42 if op else -.2),0),.06)
    with tag('mouth'):sph((0,-.5,1.16),(.72 if op else .52,.34,.62 if op else .1),inside)
    if op:
        with tag('tongue'):sph((.04,-.7,.88),(.42,.2,.22),tongue)
        with tag('teeth'):box((0,-.78,1.6),(.7,.1,.16),white,bev=.05)
    # topi sinterklas miring di jari + boa foil
    _h=tag('hat');_h.__enter__();hat=mat('hat',(.02,.34,.08),.85,bump=('noise',60,.4));c=tube([(-.32,-.02,3.75),(-.36,-.02,4.35),(-.75,-.05,4.8),(-1.3,-.1,4.55)],.5,hat,[1.0,.75,.42,.14])
    b=tor((-.31,-.02,3.72),.5,.17,furw);fur(b,2600,.13);p=sph((-1.36,-.1,4.48),.24,furw);fur(p,1400,.15);_h.__exit__()
    tinsel([(-.98,-.3,.35),(-.5,-.72,.02),(.1,-.85,-.05),(.6,-.72,.08),(1.0,-.3,.4)],5200,.36,[foilgr,foilg]);tinsel([(1.0,-.2,.4),(.6,.6,.3),(-.6,.6,.3),(-.98,-.3,.35)],2500,.34,[foilgr,foilg])
def bam(op):
    blue=mat('blue',(.01,.055,.70),.9,bump=('wave',13,.6));wc=mat('wh',(.92,.9,.85),.9)
    B=tube([(0,.1,-1.8),(0,.1,.3),(0,.12,1.5),(0,0,2.3)],.8,blue,[1.02,1,1,1.05])
    an=.5 if op else .06;up=sph((0,-.28,2.66),(1.12,1.16,.74),blue,(0 if mode=='glb' else -an*.5,0,0));up.name='up@h';lo=sph((0,-.35,2.1 if mode=='glb' else 1.9 if op else 2.12),(1.0,1.04,.34),blue,(0 if mode=='glb' else an*.9,0,0));lo.name='lo@h';fur(up,9000,.055,.003,8);fur(lo,6000,.055,.003,8)
    with tag('mouth'):sph((0,-.42,2.2),(.93,.98,.36 if op else .1),inside)
    if op:
        with tag('lo'):sph((0,-.9,2.27),(.46,.46,.1),tongue)
    for q in(-1,1):
        with tag('eye'+('L' if q<0 else 'R')):eye((q*.46,-.8,3.18),.42,(0,0) if mode=='glb' else (-.6,-.05))
        _u=tag('up');_u.__enter__()
        bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=(q*.46,-.8,3.18));e=bpy.context.object;bm=bmesh.new();bm.from_mesh(e.data);bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.z<.16],context='VERTS');bm.to_mesh(e.data);bm.free();e.scale=(.46,)*3;e.rotation_euler=(.05,q*.14,0);fin(e,blue)
        with tag('brow'+('L' if q<0 else 'R')):box((q*.48,-1.16,3.58),(.72,.14,.17),blk,(0,0 if mode=='glb' else q*-.22+.1,0),.06)
        # tanduk rusa + lampu
        br=mat('br',(.23,.09,.025),.7);tube([(q*.5,.25,3.3),(q*.8,.25,4.0),(q*1.35,.2,4.55)],.11,br,[1.2,1,.7]);tube([(q*.78,.25,3.95),(q*.55,.2,4.55)],.09,br,[1,.7]);tube([(q*1.02,.23,4.25),(q*1.5,.2,4.15)],.08,br,[1,.7])
        for i,(x,z) in enumerate(((.62,3.68),(.58,4.42),(1.0,4.3),(1.42,4.1),(1.34,4.62))):
            c=[(1,.05,.05),(1,.6,.02),(.05,1,.2),(.1,.35,1),(1,.05,.7)][i];sph((q*x,.08,z),.095,mat('lb',c,.2,emit=3.5))
        _u.__exit__()
    with tag('up'):sph((0,-1.42,2.86),.27,mat('nose',(1,.01,.01),.15,coat=1,emit=1.6))
    # sweater jelek: pita warna dan kerah
    for i,(z,c) in enumerate([(-1.5,(.8,.01,.04)),(-1.2,(.9,.87,.8)),(-.9,(.02,.42,.1)),(-.6,(.9,.87,.8)),(-.3,(.8,.01,.04)),(0,(1,.55,.02)),(.3,(.8,.01,.04)),(.6,(.02,.42,.1)),(.88,(.9,.87,.8))]):
        t=tor((0,.1,z),.80,.2,mat(f'sw{i}',c,.95,bump=('wave',26,.9)));t.scale=(1,1,.9);fur(t,1500,.05,.003,6)
        if i in(1,3):
            for k in range(14):
                g=k/14*6.283;sph((math.cos(g)*1.01,.1+math.sin(g)*1.01,z),.075,mat('pm',(1,.1,.45),.8))
    tinsel([(-.8,-.2,1.2),(-.4,-.66,1.02),(.1,-.75,.98),(.5,-.6,1.04),(.82,-.2,1.2)],3600,.3,[foilr,foils]);cyl((0,-1.18,.5),.42,.12,gold,(1.5,0,0),.03);tor((0,-1.25,.5),.32,.035,gold,(1.5,0,0));tube([(-.5,-.85,1.05),(-.2,-1.12,.86),(0,-1.2,.86),(.2,-1.12,.86),(.5,-.85,1.05)],.05,gold)
class tag:
    def __init__(s,n):s.n=n
    def __enter__(s):s.b=set(bpy.data.objects)
    def __exit__(s,*x):
        for o in set(bpy.data.objects)-s.b:
            if '@' not in o.name:o.name=s.n+'@'+o.name
if mode=='glb':
    fur=lambda *a,**k:None
    src=open(__file__,encoding='utf8').read()
    import inspect
    def kirim(f,nm):
        for o in list(bpy.data.objects):bpy.data.objects.remove(o)
        f(True);bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=H+'/out/'+nm+'.glb',export_apply=True,export_yup=True,use_selection=True,export_animations=False)
        print('Saved',nm,len(bpy.data.objects),flush=True)
    kirim(rudy,'rudy');kirim(bam,'bam');sys.exit()
R=emp((-2.35,-3.6,-2.3),.42,.05,1.0) if P9 else emp((-5.0,-1.3,.6),.5,.09,1.06);B=emp((2.45,-3.6,-2.3),-.42,-.04,1.05) if P9 else emp((5.1,-1.3,.6),-.5,-.07,1.12)
if mode in('all','rudy0','rudy1'):
    with grp(R):rudy(mode!='rudy0')
if mode in('all','bam0','bam1'):
    with grp(B):bam(mode=='bam1')
cols=[(1,.03,.03),(1,.55,.01),(.03,.9,.12),(.05,.25,1),(1,.03,.55)];st=1 if mode=='bg1' else 0
if mode in('all','bg0','bg1'):
    random.seed(11)
    # meja dan dinding
    ct=mat('ct',(.045,.012,.02),.18,coat=1);box((0,1,-1.0),(26,9,.6),ct,bev=.12);wl=mat('wl',(.36,.008,.03),.45,coat=.35)
    for i in range(-13,14):
        for j in range(-1 if P9 else 0,15):box((i*1.42+(.71 if j%2 else 0),4.6,-.2+j*.95),(1.38,.3,.91),wl,bev=.07)
    # pohon piring kotor
    plate=mat('pl',(.93,.93,.92),.08,coat=1);gr=mat('gr',(.01,.30,.10),.1,coat=1);sauce=[mat('s1',(.42,.05,.01),.2,coat=1),mat('s2',(.55,.28,.02),.25,coat=1),mat('s3',(.18,.22,.02),.3,coat=1)]
    chrome=mat('chr',(.85,.87,.9),.08,1);NOOD=mat('nd',(1,.62,.16),.3,coat=.6,sss=.15);yolk=mat('yk',(1,.42,.0),.15,coat=1,sss=.2);egg=mat('eg',(.95,.94,.9),.25,coat=.8);z=-.62;N=20;ring=[]
    NP=[20,13,6,0,0,0][SG]
    for i in range(NP):
        r=2.5*(1-i/N)**.9+.34;ox=random.uniform(-.09,.09)*(1+i*.05);tx,ty=random.uniform(-.06,.06),random.uniform(-.05,.05);h=.30
        cyl((ox,1.1,z),r*.55,h*.7,gr if i%3 else plate,(tx,ty,0),.03,r2=r);tor((ox,1.1,z+h*.36),r*.985,.05,plate if i%3 else mat('rd',(.7,.01,.03),.1,coat=1),(tx,ty,0))
        for k in range(3):
            g=random.uniform(3.5,5.9);q=r*random.uniform(.72,.95);m=random.choice(sauce);sph((ox+math.cos(g)*q,1.1+math.sin(g)*q,z+h*.42),(random.uniform(.12,.3),random.uniform(.1,.2),.06),m)
            if random.random()<.75:
                x,y=ox+math.cos(g)*r,1.1+math.sin(g)*r;L=random.uniform(.12,.34);nd=random.random()<.6;w=random.uniform(-.18,.18);tube([(x-math.cos(g)*.25,y+.2,z+h*.44),(x,y-.04,z+h*.46),(x+w*.4,y-.09,z+h*.4-L*.5),(x+w,y-.06,z+h*.4-L)],.032 if nd else .06,NOOD if nd else m)
        ring.append((ox,z+h*.4,r));z+=h*.80+random.uniform(0,.03)
    if NP:sph((-.9,-1.0,ring[2][1]+.03),(.46,.3,.05),egg);sph((-.9,-1.05,ring[2][1]+.1),(.18,.16,.11),yolk)
    top=z
    if SG==3:
        ir=mat('ir',(.035,.035,.04),.3,.9);cyl((0,1.0,-.45),.95,.5,mat('rm',(.75,.01,.02),.15,coat=1),bev=.06,r2=1.2);cyl((0,1.0,-.19),1.08,.04,ir);tube([(1.1,.9,-.25),(1.7,.8,0),(2.6,.7,.12)],.14,mat('rm2',(.75,.01,.02),.15,coat=1));sph((-.2,.7,-.14),(.6,.4,.06),sauce[1]);top=.0
    for lv,g,sp in((3,4.1,0),(6,5.6,1),(9,3.9,1),(11,5.3,0),(1,5.2,1),(14,4.3,0)):
        if lv>=NP:continue
        ox,zz,rr=ring[lv];d=Vector((math.cos(g),math.sin(g),.22));p=Vector((ox,1.1,zz))+Vector((d.x,d.y,0))*rr*.7;tube([p,p+d*.5,p+d*1.0],.045,chrome)
        if sp:o=sph(p+d*1.2,(.2,.13,.05),chrome);o.rotation_euler=d.to_track_quat('X','Z').to_euler()
        else:
            for q in(-1,0,1):tube([p+d*1.0,p+d*1.1+Vector((-d.y,d.x,0))*q*.09,p+d*1.45+Vector((-d.y,d.x,0))*q*.09],.022,chrome)
    for lv,g in((5,4.45),(10,4.9),(13,4.0)):
        if lv>=NP:continue
        ox,zz,rr=ring[lv];c0=(ox+math.cos(g)*rr*.92,1.1+math.sin(g)*rr*.92,zz+.06);e1=sph(c0,(.36,.26,.05),egg);sph((c0[0],c0[1]-.05,c0[2]+.07),(.15,.13,.1),yolk)
    # bintang garpu
    for k in range(5 if SG<3 else 0):
        e=emp((0,1.0,top+.55),0,k*math.tau/5)
        with grp(e):
            tube([(0,0,.1),(0,0,.55)],.06,gold);box((0,0,.62),(.26,.05,.16),gold,bev=.02)
            for q in(-1.5,-.5,.5,1.5):tube([(q*.07,0,.66),(q*.075,0,1.0)],.024,gold)
    if SG<3:sph((0,.95,top+.55),.2,gold)
    # lampu melilit
    M=[[mat(f'l{c}{o}',cols[c],.25,emit=(2.7 if o else .1)) for o in(0,1)] for c in range(5)];wire=mat('wi',(.0,.05,.02),.5);pts=[];K=int(150*NP/20)
    for i in range(K):
        t=i/K;k=min(NP-1,int(t*NP));ox,zz,r=ring[k];g=t*NP*.62*math.tau/2.4+3.2;p=(ox+math.cos(g)*(r+.09),1.1+math.sin(g)*(r+.09),-.45+t*(top+.45)+.05);pts.append(p)
        if math.sin(g)<.35:sph(p,(.085,.085,.115),M[i%5][(i+st)%2])
    if pts:tube(pts,.022,wire)
    # hasil kerja: piring bersih di kiri, lipatan di kanan
    X=1.55 if P9 else 3.15;Y=-1.2 if P9 else -.9;q=.62 if P9 else .85
    for i in range([0,7,14,14,20,0][SG]):cyl((-X,Y,-.62+i*.13),q*.6,.1,plate,(0,0,0),.02,r2=q)
    for i in range([0,2,4,7,9,0][SG]):box((X,Y,-.52+i*.3),(q*1.9,q*1.45,.28),mat(f'cl{i%5}',[(.02,.12,.75),(.95,.9,.82),(.02,.45,.2),(1,.5,.02),(.6,.05,.45)][i%5],.95,bump=('noise',5,.6)),(0,0,random.uniform(-.12,.12)),.11)
    if SG==4:
        z=-.7;y=.6;box((0,y,z+.3),(1.9,1.4,.6),blk,bev=.07);cyl((0,y,z+.75),.6,.28,gold);sph((0,y,z+1.12),.3,gold);cyl((0,y,z+2.6),.14,2.9,gold);sph((0,y,z+4.6),(.66,.66,.78),gold);PB=None
        for i in range(560):
            w=1-2*(i+.5)/560;rr=(1-w*w)**.5;an=i*2.39996;d=Vector((rr*math.cos(an),rr*math.sin(an),w));cyl(Vector((0,y,z+4.6))+d*.72,.03,.56,gold,d.to_track_quat('Z','Y').to_euler(),0,.018)
        for w in(-1,1):tube([(w*.1,y,z+1.3),(w*1.25,y,z+1.4),(w*1.3,y,z+2.7),(w*.1,y,z+3.1)],.1,gold)
    # papan bohlam
    def word(txt,x,z,size,m,y=3.6):
        c=bpy.data.curves.new('tx','FONT');c.body=txt;c.font=bpy.data.fonts.load(FONT);c.size=size;c.extrude=.24;c.bevel_depth=.05;c.bevel_resolution=3;c.align_x='CENTER';o=bpy.data.objects.new('tx',c);bpy.context.collection.objects.link(o);o.location=(x,y,z);o.rotation_euler=(math.pi/2,0,0);c.materials.append(m);return o
    def bulbs(o,step,rad,seed):
        dg=bpy.context.evaluated_depsgraph_get();c2=o.data.copy();c2.extrude=0;c2.bevel_depth=0;c2.offset=-.0;t=bpy.data.objects.new('t',c2);bpy.context.collection.objects.link(t);t.matrix_world=o.matrix_world.copy();bpy.context.view_layer.update();me=bpy.data.meshes.new_from_object(t.evaluated_get(bpy.context.evaluated_depsgraph_get()));mw=o.matrix_world.copy()
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005);E=[e for e in bm.edges if len(e.link_faces)==1];ad={}
        for e in E:
            for q,w in((0,1),(1,0)):ad.setdefault(e.verts[q].index,[]).append(e.verts[w].index)
        co={v.index:v.co.copy() for v in bm.verts};cen={};seen=set();out=[]
        for st0 in list(ad):
            if st0 in seen:continue
            loop=[st0];seen.add(st0);cur=st0
            while True:
                nx=[n for n in ad[cur] if n not in seen]
                if not nx:break
                cur=nx[0];seen.add(cur);loop.append(cur)
            P=[co[i] for i in loop];Ln=sum((P[i]-P[(i+1)%len(P)]).length for i in range(len(P)));n=max(4,int(Ln/step));ar=sum(P[i].x*P[(i+1)%len(P)].y-P[(i+1)%len(P)].x*P[i].y for i in range(len(P)))
            i=0;acc=0
            for k in range(n):
                d=k*Ln/n
                while acc+(P[(i+1)%len(P)]-P[i%len(P)]).length<d:acc+=(P[(i+1)%len(P)]-P[i%len(P)]).length;i+=1
                A,Bv=P[i%len(P)],P[(i+1)%len(P)];q=A.lerp(Bv,(d-acc)/max(1e-6,(Bv-A).length));out.append((q,(Bv-A).normalized(),k))
        bpy.data.objects.remove(t);proto=None
        for q,d,k in out:
            # geser ke dalam huruf
            nrm=Vector((-d.y,d.x,0));best=None
            for sg in(1,-1):
                tt=q+nrm*sg*.13
                hit=any(f.calc_center_median() and bmesh.geometry.intersect_face_point(f,tt) for f in bm.faces)
                if hit:best=tt;break
            if best is None:continue
            w=mw@Vector((best.x,best.y,.31));on=(k+st)%2
            m=BM[on]
            if BP[on] is None:BP[on]=sph(w,rad,m)
            else:
                x=bpy.data.objects.new('bb',BP[on].data);bpy.context.collection.objects.link(x);x.location=w;x.scale=BP[on].scale
    BM=[mat('bo',(.95,.6,.25),.2,emit=.35),mat('bn',(1,.66,.25),.2,emit=9)];BP=[None,None]
    cream=mat('cr',(1,.74,.30),.3,coat=.7);hot=mat('ht',(.0,.33,.13),.25,coat=1)
    A=word('SUNDAY NIGHT',0,*((8.05,1.02) if P9 else (8.0,1.5)),cream);D=word('DISHES',0,*((5.45,3.15) if P9 else (4.35,5.0)),hot,3.7);bpy.context.view_layer.update();bulbs(D,.29*(.75 if P9 else 1),.085*(.72 if P9 else 1),1);bulbs(A,.25*(.75 if P9 else 1),.042*(.75 if P9 else 1),2)
    # piring terbang dan busa di meja
    foam=mat('foam',(.95,.97,1),.2,coat=.7,sss=.4)
    for i in range(0 if SG==5 else 420):sph((random.gauss(0,4.2),-2.0+random.gauss(0,.5),-.66+random.random()*.2),random.uniform(.03,.13)+(.17 if random.random()<.12 else 0),foam)
    # untaian lampu depan dinding
    for q in range(3):
        P=[(-10+i*.5,3.0,10.1-q*.1-1.0*abs(math.sin((i*.5+q*1.7)*.42))) for i in range(41)];P=[(p[0]*1.35,p[1],p[2]+.3) for p in P] if SG==5 else P;tube(P,.02,wire)
        for i,p in enumerate(P):sph((p[0],p[1]-.02,p[2]-.12),(.1,.1,.15),M[(i+q)%5][(i+st)%2])
if mode=='all' or mode[:2]!='bg':pass
area((-7,-8,8),(-3,0,1.5),3.5,900,(1,.86,.7));area((8,-8,7),(3,0,1.5),3.5,850,(.8,.86,1));area((0,-9,2),(0,0,2.5),6,260,(1,.75,.6));area((-8,3.2,5),(-3.6,-1,2.4),2,1500,(1,.45,.12));area((8,3.2,5),(3.6,-1,2.4),2,1500,(.95,.12,.5));area((0,-2,10),(0,2,1),4,700,(1,.8,.6))
c=cam((0,-18.4,3.4),(0,0,2.9),39) if P9 else cam((0,-18.4,3.6),(0,0,4.05),28 if SG==5 else 36);c.data.dof.use_dof=True;c.data.dof.focus_distance=17.3;c.data.dof.aperture_fstop=(9 if SG==5 else 1.4)
print('siap',round(time.time()-T0,1),flush=True);h=W*16//9 if P9 else W*9//16;render(H+f'/out/n_{NAMA}_{W}.png',W,h,S,mode[:2] in('ru','ba'))
