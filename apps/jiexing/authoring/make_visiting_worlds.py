"""Render four visitor landscapes under the same light, atmosphere and rings as the course."""
import math

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates, shift
from scipy.interpolate import PchipInterpolator
from scipy.spatial import ConvexHull

from make_art import OUT, noise, planet, ramp


RADIUS = 251
CX, CY = 469.5, 310.5


def smooth(x, lo, hi):
    t = np.clip((x-lo)/(hi-lo), 0, 1)
    return t*t*(3-2*t)


def blend(a, b, weight):
    w = np.asarray(weight)[..., None]
    return a*(1-w) + b*w


def ridge(x, y, points, width):
    """Distance to a mountain spine with tapered ends and a variable elevation."""
    result = np.zeros_like(x)
    for (ax, ay, ah), (bx, by, bh) in zip(points, points[1:]):
        dx, dy = bx-ax, by-ay
        t = np.clip(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy), 0, 1)
        distance = np.hypot(x-ax-t*dx, y-ay-t*dy)
        result = np.maximum(result, (ah+(bh-ah)*t)*np.exp(-distance/width))
    return result


class Terrain:
    def __init__(self, x, y, z, light, shade, seed):
        self.x, self.y, self.z = x, y, z
        self.light, self.shade = light, shade
        self.nl = x*light[0]+y*light[1]+z*light[2]
        rng = np.random.default_rng(seed)
        lon, lat = np.arctan2(x, z+.0001), np.arcsin(np.clip(y, -1, 1))
        self.low = noise((61, 63), rng, lon*2.6+18, lat*3.3+22)
        self.mid = noise((73, 81), rng, lon*7.9+self.low, lat*8.3+self.low*.9)
        self.rock = noise((91, 95), rng, lon*23+self.mid*1.4, lat*27+self.mid*1.3)
        self.grit = noise((149, 163), rng, lon*69+self.rock, lat*91+self.rock)
        self.lon, self.lat = lon, lat

    def light_surface(self, material, height, atmosphere, cast=True, gloss=0):
        # Derivatives of z + height are converted to normals on the projected sphere.
        hy, hx = np.gradient(gaussian_filter(height, .65), 1/RADIUS)
        nx, ny, nz = self.x-self.z*hx, self.y-self.z*hy, self.z
        norm = np.sqrt(nx*nx+ny*ny+nz*nz).clip(.001)
        nx, ny, nz = nx/norm, ny/norm, nz/norm
        lx, ly, lz = self.light
        nl = nx*lx+ny*ly+nz*lz
        diffuse = (.20+.80*np.maximum(nl, 0)**.78)/(.20+.80*np.maximum(self.nl, 0)**.78)
        shade = self.shade*np.clip(diffuse, .55, 1.47)
        if cast:
            for step, amount in [(3,.085),(9,.078)]:
                up = shift(height,(step,step),order=1,mode="nearest",prefilter=False)
                shade *= 1-amount*smooth(up-height, step*.0010, step*.004)
        rgb = material*shade[..., None]
        half = self.light + np.array([0,0,1]); half /= np.linalg.norm(half)
        spec = np.clip(nx*half[0]+ny*half[1]+nz*half[2],0,1)**45
        rgb += (spec*gloss)[...,None]*[.93,.96,1]
        rim = (1-self.z)**3*np.clip((self.nl+.22)*1.4,.065,1)
        rgb += rim[...,None]*np.array(atmosphere)
        return rgb


def cream_lake(x,y,z,light,shade):
    t=Terrain(x,y,z,light,shade,719)
    u=x+.027*t.mid+.011*t.rock
    v=y+.021*t.mid+.014*t.rock
    xx,yy=(u+.015)/.72,(v-.050+.17*u)/.32
    angle=np.arctan2(yy,xx)
    shore=np.hypot(xx,yy)-1 + .095*np.sin(angle*3+.5)+.075*np.sin(angle*5+1.2)
    # A limestone peninsula anchors the little resident on the western bank.
    island=1-np.hypot((u+.505)/.315,(v+.038+.21*(u+.42))/.115)
    shore=np.maximum(shore,.72*island)
    dry=smooth(shore,-.016,.045)
    gully=1-np.abs(np.sin((t.lon*.24+t.lat+.095*t.low+.042*t.mid)*32+.6*t.rock))
    sandstone=.52+.18*t.low+.11*t.mid+.065*t.rock+.035*t.grit+.105*gully**3
    soil=ramp(np.clip(sandstone,0,1),[(91,62,54),(139,87,56),(188,127,76),(222,175,109),(242,209,154)])
    ledges=np.exp(-((shore-.095)/.055)**2)+.7*np.exp(-((shore-.26)/.045)**2)
    soil=blend(soil,[229,192,133],np.clip(ledges*.73,0,.82))
    wx,wy=u-.145,(v-.082)*1.5
    eddy=np.exp(-(wx*wx+wy*wy)/.052)
    curl=3.4*eddy
    flow=v+.052*np.sin(u*6+.7*t.low)+.021*t.mid+np.sin(curl)*wx*.54
    ribbon=.55+.17*np.sin(flow*28+2*t.low)+.055*np.sin(flow*66+t.mid)+.10*t.mid+.04*t.rock
    milk=ramp(np.clip(ribbon,0,1),[(113,157,151),(167,196,174),(219,225,193),(244,233,199),(252,244,212)])
    shallows=np.exp(-((shore+.12)/.17)**2)
    milk=blend(milk,[225,217,169],.55*shallows)
    material=blend(milk,soil,dry)
    relief=dry*(.035*t.low+.015*t.mid+.0045*t.rock+.0008*t.grit+.015*gully**4)
    relief+=.010*ledges+.027*smooth(shore,-.04,.15)
    relief+=(1-dry)*(.0009*np.sin(flow*43)+.0006*t.rock)
    col=t.light_surface(material,relief,[51,63,61],gloss=(1-dry)*28)
    # Photograph the original RGBA artwork in the scene; its cropped lower
    # silhouette disappears behind a naturally uneven lip of limestone.
    foot_x,foot_y=-.424,-.043
    cast=np.exp(-(((x-foot_x-.12)/.205)**2+((y-foot_y-.041-.12*(x-foot_x))/.051)**2))
    col*=1-.37*cast[...,None]
    original=Image.open(OUT/"naiwa.webp").convert("RGBA")
    original=original.crop(original.getchannel("A").getbbox())
    height=round(.470*RADIUS)
    width=round(height*original.width/original.height)
    sprite=np.asarray(original.resize((width,height),Image.Resampling.LANCZOS)).astype(float)
    ix=round(CX+foot_x*RADIUS-width/2); iy=round(CY+foot_y*RADIUS-height)
    area=np.s_[iy:iy+height,ix:ix+width]
    bank=foot_y-.035+.017*np.sin((x[area]-foot_x)*26)+.011*t.rock[area]+.003*t.grit[area]
    cover=1-smooth(y[area],bank-.009,bank+.004)
    downhill=np.linspace(0,1,height)[:,None]
    sun=(.94+.053*np.linspace(1,0,width)[None,:])*(1-.105*downhill**3)
    pigment=sprite[...,:3]*sun[...,None]*[1,.985,.941]
    col[area]=blend(col[area],pigment,sprite[...,3]/255*cover)
    return col


def soft_polygon(points):
    px=np.array([(CX+x*RADIUS,CY+y*RADIUS) for x,y in points])
    x0=max(0,math.floor(px[:,0].min()-1)); x1=min(940,math.ceil(px[:,0].max()+2))
    y0=max(0,math.floor(px[:,1].min()-1)); y1=min(622,math.ceil(px[:,1].max()+2))
    mask=Image.new("L",((x1-x0)*3,(y1-y0)*3))
    coords=[(round((x-x0)*3),round((y-y0)*3)) for x,y in px]
    ImageDraw.Draw(mask).polygon(coords,fill=255)
    shade=np.asarray(mask.resize((x1-x0,y1-y0),Image.Resampling.LANCZOS),dtype=float)/255
    return np.s_[y0:y1,x0:x1],shade


def draw_prism(col,t,base,vector,radius,turn,hue):
    """Convex quartz crystal with six planes and a fractured translucent cap."""
    x,y=base; vx,vy,vz=vector
    z=math.sqrt(max(0,1-x*x-y*y))
    center=np.array([x,y,z]); direction=np.array(vector,float); axis=direction/np.linalg.norm(direction)
    cross=np.cross(axis,[0,0,1]); cross/=np.linalg.norm(cross)
    depth=np.cross(axis,cross)
    base_points=[]; upper=[]
    for i in range(6):
        a=turn+i*math.pi/3
        circ=radius*(math.cos(a)*cross+math.sin(a)*depth)
        base_points.append(center+circ)
        upper.append(center+direction*(.68+.055*math.sin(a+turn))+circ*.75)
    apex=center+direction+cross*radius*.045
    # A blurred projected shadow reaches away from the light across the bedding.
    shadow=[(p[0]+.042,p[1]+.025) for p in base_points]
    shadow.extend([(x+vx+vz*.77,y+vy+vz*.88),(x+vx+vz*1.21,y+vy+vz*1.14)])
    shadow=np.array(shadow)
    area,sm=soft_polygon(shadow[ConvexHull(shadow).vertices])
    col[area]*=1-.23*gaussian_filter(sm,2.4)[...,None]
    faces=[]
    for j in range(6):
        k=(j+1)%6
        faces.extend([(False,[base_points[j],base_points[k],upper[k],upper[j]]),
                      (True,[upper[j],upper[k],apex])])
    for cap,face in sorted(faces,key=lambda f:np.mean(np.array(f[1])[:,2])):
        arr=np.array(face)
        normal=np.cross(arr[1]-arr[0],arr[-1]-arr[0]); normal/=max(.00001,np.linalg.norm(normal))
        if normal[2]<0: normal=-normal
        area,mask=soft_polygon(arr[:,:2])
        sx,sy=t.x[area]-x,t.y[area]-y
        pos=np.clip((sx*vx+sy*vy)/(vx*vx+vy*vy),0,1)
        nl=max(0,np.dot(normal,t.light)); glaze=.22+.80*nl**.75
        fault=sx*96+sy*52+t.mid[area]*1.6+t.rock[area]*.95
        striae=np.exp(-(np.sin(fault)*7)**2)+.26*np.exp(-(np.sin(fault*1.82+2.3)*9)**2)
        side=np.asarray(hue)*(glaze+.17*(1-normal[2]))
        across=(sx*vy-sy*vx)/(radius*math.hypot(vx,vy))
        # Subsurface fractures and traces of the underlying rock remain visible
        # through the clearer upper crystal, including across facet boundaries.
        fracture=across*.65+pos*.82+.07*t.mid[area]+.034*t.rock[area]
        vein=np.exp(-((fracture-.52)/.030)**2)+.66*np.exp(-((fracture-.34)/.020)**2)
        opal=np.clip(.50+.50*np.sin(across*3.5+pos*4.6),0,1)**3
        color=side[None,None,:]*(.76+.32*pos[...,None])
        color=color+striae[...,None]*[9,14,21]+(t.grit[area]*2.1)[...,None]
        color+=vein[...,None]*[24,30,32]+opal[...,None]*[8,15,24]
        if cap: color=blend(color,[203,231,240],.19+.25*nl)
        local_light=np.clip(t.shade[area]*.59+.42, .50,1.08)
        transmission=.07+.14*(1-pos)+.28*(1-smooth(pos+.04*t.rock[area],.00,.24))
        col[area]=blend(col[area],color*local_light[...,None],mask*(1-transmission))
    # One physically lit edge, stopping short of the root.
    j=max(range(6),key=lambda i:-(upper[i][0]-x)-(upper[i][1]-y))
    p=base_points[j]*.10+upper[j]*.90
    points=[(p[0],p[1]),(apex[0],apex[1]),(apex[0]+.002,apex[1]+.002),(p[0]+.004,p[1]+.001)]
    area,mask=soft_polygon(points); col[area]=blend(col[area],[230,240,240],.76*mask)


def prism_fault(x,y,z,light,shade):
    t=Terrain(x,y,z,light,shade,807)
    slip=t.lat+.28*t.lon+.10*t.low+.055*t.mid
    fold=np.abs(np.sin(slip*18+.5*t.rock))
    stone=.42+.20*t.low+.12*t.mid+.075*t.rock+.035*t.grit+.20*(1-fold)**3
    material=ramp(np.clip(stone,0,1),[(40,34,65),(68,63,103),(103,100,141),(145,141,170),(201,185,197)])
    trench=y+.025+.21*x+.041*t.mid+.014*t.rock
    fault=np.exp(-(trench/.129)**2)
    quartz=np.exp(-((np.abs(trench)-.132)/.023)**2)
    material=blend(material,[64,88,112],fault*.44)
    material=blend(material,[170,195,193],quartz*.70)
    ledge=(1-fold)**3
    relief=.033*t.low+.017*t.mid+.006*t.rock+.0011*t.grit+.023*ledge-.033*fault+.016*quartz
    col=t.light_surface(material,relief,[59,68,89])
    for px,py,caustic in [(-.21,.071,[33,91,98]),(.28,.016,[72,47,108])]:
        light_pool=np.exp(-((x-px)/.19)**2-((y-py+.17*(x-px))/.037)**2)
        col+=(light_pool*(.62+.32*t.rock))[...,None]*caustic
    # Seed crystals hug the same mineral fault as the two primary spires.
    crystals=[
        ((-.55,.03),(-.080,-.17,.09),.055,.54,(130,160,197)),
        ((-.12,-.01),(.071,-.17,.10),.061,.1,(155,139,180)),
        ((.41,-.12),(.075,-.16,.10),.054,.4,(165,157,194)),
        ((-.32,-.038),(-.105,-.57,.38),.154,.31,(107,179,212)),
        ((.16,-.06),(.155,-.42,.30),.126,.78,(185,145,213)),
        ((-.21,.036),(.064,-.16,.12),.057,.92,(160,169,204)),
        ((.30,-.030),(.064,-.114,.09),.046,.63,(142,161,201))]
    for base,vector,radius,turn,hue in crystals:
        draw_prism(col,t,base,vector,radius,turn,hue)
    return col


def wing_ridges(x,y,z,light,shade):
    t=Terrain(x,y,z,light,shade,247)
    sx=x+.031*t.mid+.011*t.rock
    sy=y+.032*t.low+.021*t.mid+.008*t.rock
    backbone=[(-.22,.37,.23),(-.16,.08,.73),(-.09,-.19,1.05),(.03,-.27,.96),(.21,-.36,.70),(.43,-.57,.49),(.67,-.71,.02)]
    mountains=ridge(sx,sy,backbone,.098)
    spurs=[
        [(-.09,-.19,1.04),(-.31,-.31,.89),(-.48,-.37,.80),(-.66,-.50,.64),(-.82,-.59,.03)],
        [(-.14,-.10,.78),(-.35,-.14,.81),(-.53,-.19,.65),(-.77,-.34,.02)],
        [(-.15,.03,.70),(-.35,.01,.66),(-.54,-.01,.43),(-.71,-.10,.02)],
        [(-.17,.15,.61),(-.34,.15,.62),(-.52,.13,.42),(-.64,.09,.03)],
        [(-.09,-.17,.99),(.15,-.21,.84),(.33,-.28,.70),(.53,-.42,.61),(.75,-.53,.05)],
        [(-.14,-.03,.91),(.11,-.06,.79),(.32,-.10,.70),(.56,-.21,.51),(.74,-.30,.03)],
        [(-.15,.096,.71),(.08,.06,.64),(.27,.04,.54),(.43,-.01,.41),(.59,-.07,.03)],
        [(-.17,.23,.45),(.01,.18,.55),(.21,.18,.40),(.41,.14,.03)]]
    for spine in spurs: mountains=np.maximum(mountains,ridge(sx,sy,spine,.054))
    strata=1-np.abs(np.sin((t.lat+.23*t.lon+.07*t.low+.055*t.mid)*31))
    stone=.46+.18*t.low+.14*t.mid+.08*t.rock+.045*t.grit+.15*strata**3
    material=ramp(np.clip(stone,0,1),[(39,58,81),(72,98,116),(102,131,145),(145,163,168),(195,199,193)])
    seasonal=.17*np.clip(-y,0,1)+.105*t.mid+.062*t.rock
    snow=smooth(mountains+seasonal,.15,.58)
    ice=ramp(np.clip(.57+.18*t.mid+.09*t.rock+.10*strata,0,1),[(144,184,195),(177,203,206),(209,223,219),(235,235,221),(253,246,226)])
    material=blend(material,ice,snow)
    relief=.026*t.low+.014*t.mid+.005*t.rock+.0015*t.grit+.106*mountains+.008*strata**3
    col=t.light_surface(material,relief,[64,83,92])
    # The auroral curtain runs around a polar latitude and fades into daylight.
    magnetic=t.lat+.74+.10*np.cos(t.lon*2.0+.4)+.060*np.sin(t.lon*4.5)
    ray=.55+.30*np.sin(t.lon*74+.9*t.mid)+.15*np.sin(t.lon*157+.65*t.rock)
    aurora=np.exp(-((magnetic+.020)/.094)**2)
    aurora*=.35+.65*ray
    arc=np.exp(-((magnetic-.023)/.015)**2)
    polar=np.clip(.83-.42*t.nl,.27,.96)*np.clip(1.15-np.abs(t.lon)*.30,.22,1)
    col+=(polar*(aurora+.50*arc))[...,None]*[29,128,96]
    violet=np.exp(-((magnetic+.114)/.064)**2)*(.30+.7*ray)
    col+=(polar*violet)[...,None]*[68,33,103]
    return col


def whale_sea(x,y,z,light,shade):
    t=Terrain(x,y,z,light,shade,556)
    foot_x,foot_y=-.075,.14
    wx,wy=x-foot_x,y-foot_y
    swell=t.lat+.18*t.lon+.089*t.low+.032*t.mid
    rings=np.hypot(wx,wy*1.75)+.012*t.rock+.008*t.grit
    ring_angle=np.arctan2(wy*1.75,wx)
    lines=.54+.045*np.sin(swell*46)+.12*t.mid+.16*t.low+.085*t.rock+.035*t.grit
    sea=ramp(np.clip(lines,0,1),[(14,43,69),(23,75,104),(44,112,137),(88,158,166),(151,199,187)])
    depth=np.exp(-((wx+.22)/.60)**2-((wy+.09)/.38)**2)
    sea=blend(sea,[36,99,119],depth*.18)
    wakes=np.maximum(0,np.cos(rings*38+1.5*np.sin(ring_angle*3)+.78*t.mid))**7
    wakes*=np.exp(-rings*2.15)*(.49+.37*np.sin(ring_angle-1.2)**2)
    sea=blend(sea,[180,225,211],np.clip(wakes*.92,0,1))
    relief=.0021*np.sin(swell*43+.4*t.rock)+.0012*t.rock+.00045*t.grit+.0038*np.sin(rings*38)*np.exp(-rings*2.1)
    col=t.light_surface(sea,relief,[46,83,101],cast=False,gloss=36)
    # The tailstock blends into its foaming waterline; both flukes are curved
    # surfaces with different span, twist and reflected skylight.
    sx=foot_x+.0018*t.rock
    root_y=-.058
    stock_t=np.clip((y-root_y+.035)/(foot_y-root_y+.035),0,1)
    central=sx-.072*np.sin(stock_t*2.0)+.018*stock_t
    stock_w=.081+.032*stock_t+.038*np.exp(-((stock_t-.05)/.35)**2)
    stock=(1-smooth(np.abs((x-central)/stock_w),.96,1.04))*smooth(y,root_y-.036,root_y-.011)*(1-smooth(y,foot_y-.015+.010*t.rock,foot_y+.035+.017*t.rock))
    stock_shade=np.clip(.69-.33*(x-central)/stock_w+.06*t.mid,.19,1.18)
    skin=np.array([74,101,114])*stock_shade[...,None]+(t.rock*4.6+t.grit*2.4)[...,None]
    shadow=np.exp(-((wx-.075)/.20)**2-((wy+.02)/.069)**2)
    col*=1-.34*shadow[...,None]
    col=blend(col,skin,stock)
    animal=stock.copy()
    # The leading edge rounds off at each broad tip, the trailing edge is
    # swept back and slightly serrated. The gap above the stock is the notch.
    knots=[0,.10,.24,.44,.64,.84,1]
    upper=PchipInterpolator(knots,[-.142,-.210,-.250,-.288,-.308,-.310,-.315])
    lower=PchipInterpolator(knots,[.027,.008,-.026,-.070,-.134,-.213,-.315])
    for side,length,lift in [(-1,.59,.013),(1,.58,.099)]:
        span=(x-foot_x)*side/length
        k=np.clip(span,0,1)
        roll=-lift*k**1.2+.006*t.rock*(1-k)
        top=upper(k)+roll
        scallop=.010*np.abs(np.sin(k*37+.45*t.mid))*(1-k)
        bottom=lower(k)+roll+scallop
        q=np.clip((y-top)/np.maximum(.004,bottom-top),0,1)
        surface=smooth(y,top-.003,top+.002)*(1-smooth(y,bottom-.002,bottom+.003))
        surface*=smooth(span,-.006,.005)*(1-smooth(span,.994,1.003))
        roll_light=.62+.24*np.sin(np.pi*q)+.14*(1-q)+.035*side+.050*t.mid
        muscle=np.exp(-((q-.33-.11*np.sin(np.pi*k))/.26)**2)
        skin=np.array([59,86,104])*roll_light[...,None]+muscle[...,None]*[16,22,21]
        flash=np.exp(-((q-.17-.09*k)/.14)**2)*(.26+.70*k)
        skin=blend(skin,[143,167,174],flash*.58)
        # Irregular shell-white markings along the trailing underside of the flukes.
        patches=smooth(.90*t.mid+.48*t.rock+.15*t.grit+.5*np.sin(k*24+.6),.03,.85)
        patches*=smooth(q,.37+.17*np.sin(k*12),.81)*smooth(k,.04,.28)*(1-smooth(k,.82,1))
        skin=blend(skin,[176,192,185],patches*.85)
        edge=smooth(q,.72,.92)*(1-smooth(q,.96,1.01))*(.14+.37*patches)
        skin=blend(skin,[190,202,190],edge)
        col=blend(col,skin,surface)
        animal=np.maximum(animal,surface)
    # The submerged reflection fragments horizontally at each swell.
    py=CY+RADIUS*(foot_y-(y-foot_y)*1.49)
    px=CX+RADIUS*(x+.050*np.sin(wy*61+1.3*t.mid)+.019*t.rock)
    reflection=map_coordinates(animal,[py,px],order=1,mode="constant",prefilter=False)
    reflection*=smooth(wy,.014,.078)*(1-smooth(wy,.20,.40))*(.5+.5*np.sin(wy*78+.9*t.mid)**2)
    col=blend(col,[26,66,84],.36*reflection)
    cast=gaussian_filter(shift(animal,(9,17),order=1,prefilter=False),4.4)
    col*=1-(.15*cast*(1-animal))[...,None]
    # A little water falls from the trailing edge, catching the left-hand sun.
    for ax,ay,length,width in [(-.39,-.073,.135,.0028),(-.31,-.044,.089,.0022),(.16,-.104,.142,.0030),(.24,-.160,.091,.0021)]:
        d=np.clip((y-ay)/length,0,1)
        spill=np.exp(-((x-ax-.010*d*d)/(width*(1.12-.45*d)))**2)
        spill*=smooth(y,ay-.004,ay+.014)*(1-smooth(y,ay+length*.82,ay+length))*(1-animal)
        col=blend(col,[163,193,193],spill*(.50+.19*np.cos(d*16)))
    # Low, broken surf passes in front of the tailstock, collecting around it.
    breaker=np.hypot((wx+.027)/.20,(wy+.008)/.071)
    foam=np.exp(-((breaker-1+.13*t.rock)/.31)**2)*smooth(t.rock+.7*t.grit,-.67,.45)
    foam*=.48+.47*smooth(wy,-.055,.04)
    col=blend(col,[202,222,207],foam)
    return col


def render():
    for key,base,terrain in [("naiwa",1,cream_lake),("gemini",3,prism_fault),
                             ("gpt",7,wing_ridges),("deepseek",6,whale_sea)]:
        planet(base,terrain,OUT/f"world-{key}.webp")


if __name__ == "__main__":
    render()
