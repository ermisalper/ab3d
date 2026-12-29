# Eigener Takt (120 BPM) und Schnittgeräusche, ohne fremde Musik oder Samples. Aufruf: python3 ton.py takt.wav
import math, random, struct, sys, wave
R=48000; N=9*R; o=[0.0]*N; random.seed(7)
def add(t,d,f):
    s=int(t*R)
    for i in range(int(d*R)): o[(s+i)%N]+=f(i/R)
def kick(t,g=.75): add(t,.24,lambda x:g*math.sin(2*math.pi*(48*x+7*(1-math.exp(-28*x))))*math.exp(-13*x))
def clap(t,g=.28): add(t,.14,lambda x:g*random.uniform(-1,1)*math.exp(-30*x))
def hat(t,g=.07): add(t,.04,lambda x:g*random.uniform(-1,1)*math.exp(-110*x))
def bass(t,f,g=.26): add(t,.2,lambda x:g*(math.sin(2*math.pi*f*x)+.35*math.sin(4*math.pi*f*x))*math.exp(-9*x)*min(1,x*200))
def pop(t,f=520,g=.3): add(t,.09,lambda x:g*math.sin(2*math.pi*(f*x+f*4*x*x))*math.exp(-38*x))
def swish(t,g=.2): add(t,.14,lambda x:g*random.uniform(-1,1)*(x/.14)**2)
for b in range(18):
    kick(b*.5); hat(b*.5+.25)
    if b%2: clap(b*.5)
    for k in (0,.375): bass(b*.5+k,[55,55,65.4,49][b//2%4])
for t,f in ((1.5,420),(1.62,560),(4.0,640),(5,480),(5.5,560),(6,640),(6.5,420),(6.62,520),(6.75,660)): pop(t,f)
for t in (1.36,2.86,4.86,5.36,5.86,6.36,8.5): swish(t)
for i in range(12): add(1.86+i*.052,.02,lambda x:.16*random.uniform(-1,1)*math.exp(-260*x))
pop(2.65,900,.35)
w=wave.open(sys.argv[1],"wb"); w.setparams((1,2,R,N,"NONE","")); w.writeframes(b"".join(struct.pack("<h",int(32000*math.tanh(v))) for v in o)); w.close()
