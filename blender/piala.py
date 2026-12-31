import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from lib import *
reset();world((.5,.5,.65),.4)
gold=mat('g',(1,.56,.06),.16,1,coat=.5);wood=mat('wd',(.05,.02,.02),.25,coat=1);red=mat('r',(.85,.01,.03),.2,coat=1);blu=mat('b',(.01,.08,.8),.2,coat=1)
box((0,0,.3),(2.1,1.5,.6),wood,bev=.08);box((0,-.77,.3),(1.3,.06,.34),gold,bev=.02);cyl((0,0,.72),.62,.24,gold);cyl((0,0,1.0),.3,.5,gold,r2=.16)
cyl((0,0,2.5),.13,2.8,gold);sph((0,0,1.32),.27,gold);tor((0,0,3.3),.17,.06,gold)
sph((0,0,4.35),(.62,.62,.7),gold)
for i in range(420):
    z=1-2*(i+.5)/420;r=(1-z*z)**.5;an=i*2.39996;d=Vector((r*math.cos(an),r*math.sin(an),z));p=Vector((0,0,4.35))+d*.66
    c=cyl(p,.028,.5,gold,bev=0,r2=.016);c.rotation_euler=d.to_track_quat('Z','Y').to_euler()
for s in(-1,1):tube([(s*.1,0,1.7),(s*1.15,0,1.8),(s*1.2,0,2.9),(s*.1,0,3.1)],.09,gold)
area((-4,-6,6),(0,0,2.5),3,900,(1,.95,.88));area((5,-4,3),(0,0,2),3,500,(.6,.75,1));area((-3,4,5),(0,0,3),2,1300,(1,.4,.6))
cam((0,-13,3.4),(0,0,2.55),70);render(os.path.dirname(os.path.abspath(__file__))+'/out/piala.png',760,900,96,True)
