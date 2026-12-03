import math,sys
def make(name, boxes, s=52, cx=256, cy=150, neon=False):
    c30,s30=math.cos(math.radians(30)),0.5
    P=lambda x,y,z:(cx+(x-y)*c30*s, cy+(x+y)*s30*s - z*s)
    out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">',
         '<defs><radialGradient id="g" cx="50%" cy="66%" r="38%"><stop offset="0" stop-color="#ffb300" stop-opacity=".30"/><stop offset="1" stop-color="#ffb300" stop-opacity="0"/></radialGradient></defs>',
         '<rect width="512" height="512" rx="112" fill="#0e1014"/><rect width="512" height="512" rx="112" fill="url(#g)"/>']
    if neon:
        out[1]='<defs><radialGradient id="g" cx="50%" cy="60%" r="52%"><stop offset="0" stop-color="#ffb300" stop-opacity=".55"/><stop offset=".6" stop-color="#ffb300" stop-opacity=".12"/><stop offset="1" stop-color="#ffb300" stop-opacity="0"/></radialGradient><filter id="bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter><filter id="bl2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7"/></filter><clipPath id="cp"><rect width="512" height="512" rx="112"/></clipPath></defs>'
    glow=[]
    pal={'d':('#343b4a','#232833','#1a1e27'),'e':('#2c3240','#1e222b','#161920'),'a':('#ffd45a','#ffb300','#d18f00')}
    for (x,y,w,d,h,k) in sorted(boxes,key=lambda b:(b[0]+b[1]+ (b[2]+b[3])/2)):
        top,left,right=pal[k]
        pts=lambda L:' '.join('%.1f,%.1f'%P(*p) for p in L)
        out.append(f'<polygon points="{pts([(x,y+d,0),(x+w,y+d,0),(x+w,y+d,h),(x,y+d,h)])}" fill="{left}"/>')
        out.append(f'<polygon points="{pts([(x+w,y,0),(x+w,y+d,0),(x+w,y+d,h),(x+w,y,h)])}" fill="{right}"/>')
        out.append(f'<polygon points="{pts([(x,y,h),(x+w,y,h),(x+w,y+d,h),(x,y+d,h)])}" fill="{top}"/>')
        if k=='a': glow.append(f'<polygon points="{pts([(x,y+d,0),(x+w,y+d,0),(x+w,y,0),(x+w,y,h),(x,y,h),(x,y+d,h)])}" fill="#ffb300"/>')
    if neon:
        idx=3+0
        # свечение: под всеми домами (широкое) и поверх тёмных, но под янтарным не нужно — кладём сразу после фона
        out.insert(3,'<g clip-path="url(#cp)"><g filter="url(#bl)" opacity=".95">'+''.join(glow)+'</g></g>')
        out.append('<g clip-path="url(#cp)" style="mix-blend-mode:screen"><g filter="url(#bl2)" opacity=".35">'+''.join(glow)+'</g></g>')
    out.append('</svg>'); open(name,'w').write('\n'.join(out))
# A: квартал 2x2, янтарный дом спереди, широкий, со ступенью
make('a.svg',[(0,0,2,2,1.5,'e'),(2.3,0,2,2,2.7,'d'),(0,2.3,2,2,2.1,'d'),(2.3,2.3,2,1.2,2.3,'a'),(2.3,3.5,2,0.8,1.2,'a')],s=50,cy=170)
# B: каскад
make('b.svg',[(0,0,1.6,2.2,2.2,'d'),(1.9,0,2.2,0.8,2.7,'a'),(1.9,0.8,2.2,0.7,1.9,'a'),(1.9,1.5,2.2,0.7,1.1,'a'),(4.4,0,1.6,2.2,1.4,'e')],s=54,cx=236,cy=200)
# C: один янтарный дом-«Г» с двором среди низких тёмных
make('c.svg',[(0,0,4.4,1.1,0.9,'e'),(0,1.4,1.1,3,1.3,'d'),(1.5,1.5,2.9,1.2,2.2,'a'),(3.2,2.7,1.2,1.7,2.2,'a'),(1.5,3.0,1.4,1.4,0.8,'d')],s=50,cy=178)

make('c_neon.svg',[(0,0,4.4,1.1,0.9,'e'),(0,1.4,1.1,3,1.3,'d'),(1.5,1.5,2.9,1.2,2.2,'a'),(3.2,2.7,1.2,1.7,2.2,'a'),(1.5,3.0,1.4,1.4,0.8,'d')],s=50,cy=178,neon=True)
