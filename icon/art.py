"""Draws the Relic Nine icon and launch screen: python3 icon/art.py (needs playwright)."""
import math,os
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'android/res')
hx=lambda r,o=0:' '.join(f'{54+r*math.cos(o+i*math.pi/3):.2f},{54+r*math.sin(o+i*math.pi/3):.2f}' for i in range(6))
P=math.pi/6
BG='''<defs><radialGradient id="b" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="#2a7a78"/><stop offset=".55" stop-color="#12464a"/><stop offset="1" stop-color="#061a1d"/></radialGradient></defs><rect width="108" height="108" fill="url(#b)"/><path d="M0 84 14 70 24 78 40 62 52 74 66 60 82 77 94 68 108 82V108H0Z" fill="#061a1d" opacity=".75"/>'''
spokes=''.join(f'<path d="M{54+25*math.cos(a):.2f} {54+25*math.sin(a):.2f}L{54+18.5*math.cos(a):.2f} {54+18.5*math.sin(a):.2f}" stroke="#ffd84a" stroke-width="2.6" stroke-linecap="round"/>' for a in [P+i*math.pi/3 for i in range(6)])
nine=''.join(f'<circle cx="{54+27.6*math.cos(a):.2f}" cy="{54+27.6*math.sin(a):.2f}" r="1.7" fill="#7ff0e4"/>' for a in [-math.pi/2+i*2*math.pi/9 for i in range(9)])
FG=f'''<g transform="translate(54 54) scale(.88) translate(-54 -54)"><defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3cfcc"/><stop offset=".45" stop-color="#6b7f80"/><stop offset="1" stop-color="#26393c"/></linearGradient><radialGradient id="e"><stop offset="0" stop-color="#fffbe0"/><stop offset=".35" stop-color="#ffc24a"/><stop offset=".75" stop-color="#ff6242"/><stop offset="1" stop-color="#8a1e10"/></radialGradient><radialGradient id="g"><stop offset="0" stop-color="#ff7a42" stop-opacity=".75"/><stop offset="1" stop-color="#ff7a42" stop-opacity="0"/></radialGradient></defs>
<g stroke-linejoin="round"><polygon points="{hx(33,P)}" fill="url(#s)" stroke="#08191b" stroke-width="2.4"/><polygon points="{hx(22.5,P)}" fill="#0b2326" stroke="#08191b" stroke-width="1.6"/>{spokes}{nine}</g>
<circle cx="54" cy="54" r="21" fill="url(#g)"/><path d="M36 54Q54 36 72 54Q54 72 36 54Z" fill="#140608"/><circle cx="54" cy="54" r="9.6" fill="url(#e)"/><path d="M54 45.5Q57.4 54 54 62.5Q50.6 54 54 45.5Z" fill="#140608"/></g>'''
svg=lambda b,box='0 0 108 108':f'<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" viewBox="{box}">{b}</svg>'
clip=lambda shape:f'<defs><clipPath id="c">{shape}</clipPath></defs><g clip-path="url(#c)">{BG}{FG}</g>'
D={'mdpi':1,'hdpi':1.5,'xhdpi':2,'xxhdpi':3,'xxxhdpi':4}
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page()
    def out(name,body,px,box='0 0 108 108'):
        os.makedirs(os.path.dirname(f'{R}/{name}'),exist_ok=True);pg.set_viewport_size({'width':px,'height':px});pg.set_content(f'<style>html,body{{margin:0;background:transparent;height:100%}}svg{{display:block}}</style>{svg(body,box)}');pg.screenshot(path=f'{R}/{name}',omit_background=True)
    for d,k in D.items():
        out(f'mipmap-{d}/ic_launcher_background.png',BG,int(108*k));out(f'mipmap-{d}/ic_launcher_foreground.png',FG,int(108*k))
        out(f'mipmap-{d}/ic_launcher.png',clip('<rect x="18" y="18" width="72" height="72" rx="16"/>'),int(48*k),'18 18 72 72');out(f'mipmap-{d}/ic_launcher_round.png',clip('<circle cx="54" cy="54" r="36"/>'),int(48*k),'18 18 72 72')
    out('drawable-xxxhdpi/splash_logo.png',FG,640);b.close()
