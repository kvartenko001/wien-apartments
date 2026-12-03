import math, random
c30=math.cos(math.radians(30))
def scene(out, W=1280, H=720, cx=400, cy=330, s=34, variant='radar', seed=7):
    random.seed(seed)
    P=lambda x,y,z=0:(cx+(x-y)*c30*s, cy+(x+y)*0.5*s - z*s)
    pts=lambda L:' '.join('%.1f,%.1f'%P(*p) for p in L)
    o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">',
    '''<defs><filter id="bl" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="26"/></filter><filter id="b2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6"/></filter><filter id="b3" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4"/></filter>
    <radialGradient id="bg" cx=".31" cy=".5" r=".6"><stop offset="0" stop-color="#ffb300" stop-opacity=".13"/><stop offset="1" stop-color="#ffb300" stop-opacity="0"/></radialGradient>
    <linearGradient id="fade" x1="0" x2="1"><stop offset=".52" stop-color="#050505" stop-opacity="0"/><stop offset=".74" stop-color="#050505" stop-opacity="1"/></linearGradient>
    <linearGradient id="fv" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#050505" stop-opacity="1"/><stop offset=".2" stop-color="#050505" stop-opacity="0"/><stop offset=".8" stop-color="#050505" stop-opacity="0"/><stop offset="1" stop-color="#050505" stop-opacity="1"/></linearGradient></defs>''',
    f'<rect width="{W}" height="{H}" fill="#050505"/><rect width="{W}" height="{H}" fill="url(#bg)"/>']
    # сетка земли
    R=13
    for i in range(-R,R+1):
        o.append(f'<polyline points="{pts([(i,-R),(i,R)])}" stroke="#ffb300" stroke-opacity=".07" fill="none"/>')
        o.append(f'<polyline points="{pts([(-R,i),(R,i)])}" stroke="#ffb300" stroke-opacity=".07" fill="none"/>')
    # радарные кольца и луч
    def ring(r,op,wd=1.5,dash=''):
        L=[(r*math.cos(a/60*math.pi),r*math.sin(a/60*math.pi)) for a in range(121)]
        o.append(f'<polygon points="{pts(L)}" fill="none" stroke="#ffb300" stroke-opacity="{op}" stroke-width="{wd}" {dash}/>')
    for r,op in ((3,.55),(5.5,.38),(8,.26),(10.5,.16)): ring(r,op)
    a0=-2.2
    for k in range(40):
        a1=a0+k*0.02; a2=a1+0.022
        L=[(0,0)]+[(10.5*math.cos(a),10.5*math.sin(a)) for a in (a1,a2)]
        o.append(f'<polygon points="{pts(L)}" fill="#ffb300" fill-opacity="{0.005+k*0.006:.3f}"/>')
    o.append(f'<polyline points="{pts([(0,0),(10.5*math.cos(a0+0.8),10.5*math.sin(a0+0.8))])}" stroke="#ffd24d" stroke-width="2" stroke-opacity=".9"/>')
    # дома
    boxes=[]
    for gx in range(-10,10,3):
        for gy in range(-10,10,3):
            if abs(gx)<4.5 and abs(gy)<4.5: continue
            if random.random()<0.42: continue
            w=random.choice([1.6,2,2.2]); d=random.choice([1.6,2,2.2]); h=random.choice([0.6,0.9,1.2,1.6,2.2,3.0])
            boxes.append((gx+random.random()*0.5,gy+random.random()*0.5,w,d,h,'d'))
    L0=[(0,0,4.4,1.1,0.9,'e'),(0,1.4,1.1,3,1.3,'e'),(1.5,1.5,2.9,1.2,2.2,'a'),(3.2,2.7,1.2,1.7,2.2,'a'),(1.5,3.0,1.4,1.4,0.8,'e')]
    k0=1.25
    boxes+=[((x-2.2)*k0,(y-2.2)*k0,w*k0,d*k0,h*k0,k) for (x,y,w,d,h,k) in L0]
    pal={'d':('#262626','#171717','#101010'),'e':('#3a3a3a','#242424','#1a1a1a'),'a':('#ffd95e','#ffb300','#d18f00')}
    glow=[]; dots=[]
    for (x,y,w,d,h,k) in sorted(boxes,key=lambda b:b[0]+b[1]+(b[2]+b[3])/2):
        top,left,right=pal[k]
        if variant=='wire' and k=='d':
            st='fill="#050505" fill-opacity=".85" stroke="#8a8a8a" stroke-opacity=".45" stroke-width="1.2" stroke-linejoin="round"'
            for L in ([(x,y+d,0),(x+w,y+d,0),(x+w,y+d,h),(x,y+d,h)],[(x+w,y,0),(x+w,y+d,0),(x+w,y+d,h),(x+w,y,h)],[(x,y,h),(x+w,y,h),(x+w,y+d,h),(x,y+d,h)]):
                o.append(f'<polygon points="{pts(L)}" {st}/>')
        else:
            if k=='a': o.append(f'<g filter="url(#bl)"><polygon points="{pts([(x,y+d,0),(x+w,y+d,0),(x+w,y,0),(x+w,y,h),(x,y,h),(x,y+d,h)])}" fill="#ffb300"/></g>')
            o.append(f'<polygon points="{pts([(x,y+d,0),(x+w,y+d,0),(x+w,y+d,h),(x,y+d,h)])}" fill="{left}"/>')
            o.append(f'<polygon points="{pts([(x+w,y,0),(x+w,y+d,0),(x+w,y+d,h),(x+w,y,h)])}" fill="{right}"/>')
            o.append(f'<polygon points="{pts([(x,y,h),(x+w,y,h),(x+w,y+d,h),(x,y+d,h)])}" fill="{top}"/>')
        if k=='d' and random.random()<0.45: dots.append(P(x+w/2,y+d/2,h))
    for (px,py) in dots:
        o.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="6" fill="#ffb300" filter="url(#b3)" opacity=".8"/><circle cx="{px:.1f}" cy="{py:.1f}" r="2.6" fill="#ffd95e"/>')
    o.append(f'<rect width="{W}" height="{H}" fill="url(#fade)"/><rect width="{W}" height="{H}" fill="url(#fv)"/>')
    # текст
    tx=770
    o.append(f'<text x="{tx-6}" y="372" font-family="Unbounded" font-weight="700" font-size="112" letter-spacing="-3" fill="#fff">Gr<tspan fill="#ffb300">ä</tspan>tzl</text>')
    o.append(f'<text x="{tx}" y="432" font-family="Inter" font-weight="500" font-size="32" fill="#a8a8a8">Квартиры Вены на 3D-карте</text>')
    o.append('</svg>'); open(out,'w').write('\n'.join(o))
scene('r1.svg',variant='radar',seed=5)
scene('r2.svg',variant='wire',seed=11)
