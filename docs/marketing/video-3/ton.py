# Eigene Musik (Klavierklang, 100 BPM) und Bediengeräusche, ohne fremde Musik oder Samples. Aufruf: python3 ton.py x|b takt.wav
import math, random, struct, sys, wave
R=48000; N=12*R; o=[0.0]*N; random.seed(5); X=sys.argv[1]=="x"; B=.6
def add(t,d,f):
    s=int(t*R)
    for i in range(min(int(d*R),N-s)): o[s+i]+=f(i/R)
def hz(m): return 440*2**((m-69)/12)
def key(t,m,g=.12,d=1.6):
    f=hz(m); add(t,d,lambda x:g*min(1,x*250)*sum(a*math.sin(2*math.pi*f*k*x)*math.exp(-(2.2+k)*x) for k,a in ((1,1),(2,.45),(3,.2),(4,.08))))
def bell(t,m,g=.05):
    f=hz(m); add(t,1.4,lambda x:g*math.exp(-4*x)*(math.sin(2*math.pi*f*x)+.5*math.sin(2*math.pi*f*2.76*x)*math.exp(-6*x)))
def noise(t,d,g,k): add(t,d,lambda x:g*random.uniform(-1,1)*math.exp(-k*x))
def swish(t,g=.13): add(t,.22,lambda x:g*random.uniform(-1,1)*(x/.22)**2)
def kick(t,g=.42): add(t,.22,lambda x:g*math.sin(2*math.pi*(50*x+6*(1-math.exp(-28*x))))*math.exp(-14*x))
C=[(48,60,64,67),(43,59,62,67),(45,60,64,69),(41,60,65,69),(48,64,67,72)]
for i in range(5):
    t=i*4*B; b,*c=C[i]
    if t>=12: break
    full=t>=2.4
    key(t,b,.17,2.4)
    for k in range(8):
        u=t+k*B/2
        if u<11.4 and (full or k%2==0): key(u,c[k%3]+(12 if k%4==3 else 0),.085 if full else .06)
    if full:
        for k in range(4):
            if t+k*B<11.4: kick(t+k*B,.3); noise(t+k*B+B/2,.05,.05,90)
            if X and t+k*B<11.4: noise(t+k*B,.07,.035,55); noise(t+k*B+B/2,.07,.03,55)
for t in (2.88,6.28,7.48,10.48): swish(t)
noise(3.7,.06,.25,70)
for i in range(26): noise(4.22+i*.055+random.uniform(-.01,.01),.018,.11,260)
add(6.05,.05,lambda x:.35*math.sin(2*math.pi*900*x)*math.exp(-70*x))
for i,m in enumerate((79,84,88,91)): bell(6.55+i*.09,m,.09)
for i,m in enumerate((76,79,84)): bell(10.65+i*.1,m,.08)
w=wave.open(sys.argv[2],"wb"); w.setparams((1,2,R,N,"NONE","")); w.writeframes(b"".join(struct.pack("<h",int(30000*math.tanh(v)*min(1,(N-i)/(.4*R)))) for i,v in enumerate(o))); w.close()
