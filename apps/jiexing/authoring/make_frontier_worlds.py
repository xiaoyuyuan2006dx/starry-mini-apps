"""Render the four outer-route habitats with the course's sphere and front rings."""
import math

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

from make_art import OUT, planet, ramp
from make_visiting_worlds import CX, CY, RADIUS, Terrain, blend, smooth, soft_polygon


def bounded_path(points, width):
    """An antialiased path in projected planetary coordinates, in its own crop."""
    pixels = [(CX + x * RADIUS, CY + y * RADIUS) for x, y in points]
    pad = math.ceil(width * RADIUS + 2)
    x0 = max(0, math.floor(min(p[0] for p in pixels)) - pad)
    y0 = max(0, math.floor(min(p[1] for p in pixels)) - pad)
    x1 = min(940, math.ceil(max(p[0] for p in pixels)) + pad + 1)
    y1 = min(622, math.ceil(max(p[1] for p in pixels)) + pad + 1)
    scale = 3
    mask = Image.new('L', ((x1-x0)*scale, (y1-y0)*scale))
    draw = ImageDraw.Draw(mask)
    points_px = [(round((x-x0)*scale), round((y-y0)*scale)) for x, y in pixels]
    draw.line(points_px, fill=255, width=max(1, round(width*RADIUS*scale)), joint='curve')
    mask = mask.resize((x1-x0, y1-y0), Image.Resampling.LANCZOS)
    return np.s_[y0:y1, x0:x1], np.asarray(mask, dtype=float) / 255


def stroke(col, points, width, color, opacity=1):
    area, mask = bounded_path(points, width)
    col[area] = blend(col[area], color, mask * opacity)


def face(col, terrain, points, pigment, brightness=1, grain=1):
    area, mask = soft_polygon(points)
    light = np.clip(.43 + .58 * terrain.shade[area], .4, 1.06)
    texture = (.037 * terrain.mid[area] + .026 * terrain.rock[area] + .015 * terrain.grit[area]) * grain
    material = np.asarray(pigment) * ((brightness + texture) * light)[..., None]
    col[area] = blend(col[area], material, mask)


def glow(col, x, y, center, width, hue, strength):
    px, py = center
    sx, sy = width
    ix, iy = round(CX+RADIUS*px), round(CY+RADIUS*py)
    w, h = math.ceil(sx*RADIUS*3), math.ceil(sy*RADIUS*3)
    area = np.s_[max(0,iy-h):min(y.shape[0],iy+h+1), max(0,ix-w):min(x.shape[1],ix+w+1)]
    spot = np.exp(-((x[area]-px)/sx)**2 - ((y[area]-py)/sy)**2)
    col[area] += (strength * spot)[..., None] * hue


def amber_press(x, y, z, light, shade):
    t = Terrain(x, y, z, light, shade, 3358)
    # The oxidised sandstone separates into rough sheets along exposed bedding.
    bedding = t.lat + .32*t.lon + .11*t.low + .032*t.mid
    layers = .5 + .5*np.cos(41*bedding + .38*t.rock)
    gold = .5 + .18*t.low + .13*t.mid + .065*t.rock + .035*t.grit + .10*layers**3
    stone = ramp(np.clip(gold, 0, 1), [(69,41,44),(113,62,48),(171,99,59),(219,155,88),(238,197,136)])

    pivot = (-.17, .07)
    dx, dy = x-pivot[0], y-pivot[1]
    u = dx - .16*dy + .009*t.rock
    v = (dy + .16*dx + .008*t.rock) / .64
    radius, angle = np.hypot(u, v), np.arctan2(v, u)
    fan = smooth(-v+.055*u, -.048, .050) * (1-smooth(radius+.029*t.mid, .61, .68))
    weather = .032*t.mid + .012*t.rock
    folds = .5 + .5*np.cos(angle*22 + .24*t.mid)
    page = .59 + .090*t.mid + .066*t.rock + .055*layers + .12*folds
    lamina = ramp(np.clip(page, 0, 1), [(99,68,61),(134,90,62),(183,126,73),(230,179,106),(247,211,154)])
    stone = blend(stone, lamina, fan*.85)
    rim = np.exp(-((radius-.627+weather*.40)/.018)**2) * fan
    foil = np.exp(-((radius-.523+weather*.31)/.008)**2) * fan
    stone = blend(stone, [235,188,111], rim*.67 + foil*.24)
    hour = np.exp(-(np.sin(angle*11+.11*t.mid)*5.6)**2)
    hour *= smooth(radius, .10, .20) * (1-smooth(radius, .60, .65)) * fan
    stone = blend(stone, [116,75,48], hour*.59)
    height = .032*t.low + .012*t.mid + .0045*t.rock + .0012*t.grit + .012*layers**4
    height += fan*(.032 + .034*folds*smooth(radius,.07,.52)) + .013*rim - .010*hour
    col = t.light_surface(stone, height, [73,64,52])
    # Little hand-cut hour divisions sit inside the larger natural folds.
    graduation = np.exp(-(np.sin(angle*22+.045*t.mid)*7.8)**2)
    graduation *= smooth(radius,.530,.543)*(1-smooth(radius,.582,.595))*fan
    col = blend(col,[109,72,52],.59*graduation)

    # A bronze gnomon rises from an eroded hinge. Its narrow end throws the
    # long triangular shadow across the paper-like ledges to the southeast.
    shadow = [(-.37,-.025),(-.155,.078),(.39,.27),(.275,.192)]
    area, shadow_mask = soft_polygon(shadow)
    col[area] *= 1 - (.49*gaussian_filter(shadow_mask, 1.35))[..., None]
    hinge = np.hypot((x+.177)/.120,(y-.061-.22*(x+.177))/.043)
    col = blend(col,[115,79,54],.86*(1-smooth(hinge,.87,1.05)))
    bright_rim = np.exp(-((hinge-.91)/.095)**2)*smooth(.06-y+.19*(x+.177),-.03,.02)
    col = blend(col,[226,175,96],.86*bright_rim)
    point = (-.34,-.49)
    foot, heel, rear = (-.166,.067), (-.422,-.041), (-.410,-.062)
    face(col,t,[heel,rear,point], [234,187,109])
    face(col,t,[rear,(-.326,-.486),(-.155,.052),foot], [144,92,53])
    face(col,t,[heel,point,foot], [169,117,67])
    area, mask = soft_polygon([heel,point,foot])
    axle_x, axle_y = t.x[area]+.364, t.y[area]+.166
    hammered = .42+.58*np.clip((.182-axle_x*.94-axle_y*.29)*3.1,0,1)
    seams = np.exp(-(np.sin(axle_x*31+axle_y*8+t.mid[area]*.69)*6.5)**2)
    col[area] *= 1 - (mask*(.20*(1-hammered)+.13*seams))[..., None]
    oxide = smooth(t.mid[area]+.51*t.rock[area]+.23*t.grit[area],.10,1.1)
    col[area] = blend(col[area],[104,99,72],.32*oxide*mask)
    stroke(col,[heel,point,(-.314,-.419)],.009,[252,211,140],.88)
    stroke(col,[foot,(-.306,-.393)],.0043,[232,172,94],.75)
    return col


def lamp_river(latitude):
    return -.12 + .38*np.sin(4*(latitude+.12)) + .075*np.sin(8*(latitude+.12))


def lantern_port(x, y, z, light, shade):
    t = Terrain(x, y, z, light, shade, 5529)
    warp = t.lat+.27*t.lon+.13*t.low+.037*t.mid
    weft = t.lon-.38*t.lat+.12*t.mid
    woven = (1-np.abs(np.sin(warp*26)))**3
    cross = (1-np.abs(np.sin(weft*18+.8*t.rock)))**5
    slate = .55+.17*t.low+.125*t.mid+.068*t.rock+.038*t.grit+.09*woven
    stone = ramp(np.clip(slate,0,1), [(39,31,69),(64,49,91),(102,76,122),(142,119,155),(189,168,182)])
    delta = x - lamp_river(y) + .012*t.mid + .008*t.rock
    width = .086+.017*np.sin(5*y+.5)+.007*t.mid
    water = 1-smooth(np.abs(delta), width-.007, width+.013)
    gorge = np.exp(-((np.abs(delta)-width-.029)/.037)**2)
    mineral = np.exp(-((np.abs(delta)-width-.097+.016*t.mid)/.021)**2)
    stone = blend(stone, [120,153,145], .45*gorge + .28*mineral)
    stone = blend(stone, [134,117,158], .23*cross)
    flow = .47+.12*np.sin(delta*56+y*4+.85*t.mid)+.11*t.mid+.048*t.rock
    water_color = ramp(np.clip(flow,0,1), [(15,46,64),(29,80,91),(57,120,122),(94,153,140),(151,184,160)])
    body = blend(stone, water_color, water)
    height = .030*t.low+.014*t.mid+.004*t.rock+.0012*t.grit+.012*woven+.009*cross
    height = height*(1-water) - .039*water + .016*gorge + .009*mineral
    col = t.light_surface(body, height, [62,67,94], gloss=water*27)

    # Warm embankment lanterns follow both meanders. Their light pools are
    # reflected across the narrow water, where the quarry is in twilight.
    for n, lat in enumerate(np.linspace(-.807,.664,26)):
        river = lamp_river(lat)
        bank_width = .096+.017*math.sin(5*lat+.5)
        for side in [-1,1]:
            px, py = river+bank_width*side, lat+.012*side
            if px*px+py*py>.90 or (-.31<py<.03 and -.65<px<.36):
                continue
            strength = .78+.22*math.sin(n*1.791+side)
            glow(col,x,y,(px,py),(.032,.025),[72,40,13],strength)
            glow(col,x,y,(px,py),(.010,.0085),[193,135,72],strength)
            glow(col,x,y,(px-side*.037,py+.009),(.022,.005),[64,42,22],strength)

    # The three spans have actual openings: through each aperture the same
    # illuminated water and canyon floor remain visible.
    cx, cy = -.117, -.158
    u, v = x-cx, y-cy+.105*(x-cx)
    deck = -.097+.104*(u/.59)**2
    floor = .166+.026*t.mid+.012*t.rock
    across = 1-smooth(np.abs(u+.002*t.rock),.512,.539)
    def arches(a, depth):
        cut = np.zeros_like(a)
        rim = np.zeros_like(a)
        for middle, half, high in [(-.286,.116,.163),(-.015,.144,.201),(.282,.111,.152)]:
            ax = (a-middle)/half
            boundary = .159-high*np.sqrt(np.maximum(0,1-ax*ax))
            span = 1-smooth(np.abs(ax), .985, 1.009)
            cut = np.maximum(cut,span*smooth(depth,boundary-.003,boundary+.004))
            rim = np.maximum(rim,np.exp(-((depth-boundary+.009)/.014)**2)*span)
        return cut, rim
    cut, arch_rim = arches(u,v)
    wall = across*smooth(v,deck-.002,deck+.005)*(1-smooth(v,floor-.010,floor+.005))*(1-cut)
    shadow = np.exp(-((v-floor-.033)/.062)**2)*np.exp(-(u/.47)**4)
    col *= 1-(.26*shadow)[...,None]
    # Two stone causeways descend into the valley shoulders. Their rubble
    # covers the ends of the structure; distant arch voussoirs have thickness.
    away = np.abs(u)
    causeway = deck + .30*np.maximum(0,away-.46) + .012*t.mid
    approach = np.exp(-((v-causeway)/.027)**2)*smooth(away,.43,.53)*(1-smooth(away,.62,.82))
    col = blend(col,[144,130,133],approach*.53)
    scree = np.exp(-((away-.510)/.122)**2-((v-.110+.027*t.mid)/.093)**2)
    abutment = np.array([132,113,132])*(.76+.17*t.mid+.11*t.rock+.065*t.grit)[...,None]
    col = blend(col,abutment,.62*scree)
    embedded = smooth(away+.028*t.mid+.017*t.rock,.427,.568)*smooth(v-deck,.005,.122)
    wall *= 1-embedded
    back_cut,_ = arches(u-.033,v+.026)
    reveal = across*smooth(v,deck-.025,deck-.018)*(1-smooth(v,floor-.024,floor+.003))*(1-back_cut)*(1-embedded)
    dark_stone = np.array([66,75,83])*(.87+.12*t.rock+.11*t.shade)[...,None]
    col = blend(col,dark_stone,reveal)
    courses = np.floor((v-deck)/.038)
    joints = np.exp(-(np.sin((u+courses*.042)*37+.18*t.mid)*5.5)**2)
    joints += np.exp(-(np.sin((v-deck)*82+.22*t.rock)*5.4)**2)
    patina = np.clip(.47+.17*t.mid+.095*t.rock+.045*t.grit+.07*(1-joints),0,1)
    masonry = ramp(patina,[(48,67,74),(65,86,88),(97,116,111),(137,150,136),(177,179,154)])
    masonry = blend(masonry,[184,166,130],np.clip(arch_rim*.76,0,1))
    face_shade = .70+.31*np.clip(t.shade,0,1)-.13*smooth(v,deck+.01,deck+.16)-.10*smooth(u,-.2,.5)
    masonry *= face_shade[...,None]
    col = blend(col,masonry,wall)
    crown = np.exp(-((v-deck+.003)/.013)**2)*across*(1-smooth(away,.438,.55)*.67)
    col = blend(col,[172,165,144],.83*crown)
    for u0 in np.linspace(-.48,.48,11):
        px = cx+u0
        cap = cy-.105*u0-.097+.104*(u0/.59)**2
        stroke(col,[(px,cap-.006),(px,cap-.041)],.009,[71,69,72])
        glow(col,x,y,(px,cap-.047),(.026,.026),[74,39,13],.84)
        glow(col,x,y,(px,cap-.047),(.009,.012),[230,171,87],.96)
    return col


def lunar_station(x, y, z, light, shade):
    t = Terrain(x, y, z, light, shade, 3098)
    dust = .50+.19*t.low+.12*t.mid+.074*t.rock+.042*t.grit
    basalt = ramp(np.clip(dust,0,1), [(31,38,63),(52,65,89),(80,93,116),(119,134,151),(160,171,180)])
    height = .021*t.low+.009*t.mid+.0038*t.rock+.0009*t.grit
    # A mature impact plain retains a compound crater rim, radial ejecta and
    # a floor of dark mare basalt. Smaller rims overlap along the terminator.
    basins = [(-.15,.005,.685,.462),(-.63,-.61,.152,.10),(.34,-.61,.116,.085),
              (.57,-.35,.209,.141),(-.62,.48,.143,.095),(.32,.63,.161,.116),
              (.69,.26,.106,.069),(-.82,-.25,.080,.064),(.02,-.77,.072,.055),
              (-.25,.61,.064,.047),(.31,-.83,.057,.040),(.72,-.51,.063,.043),
              (-.11,-.63,.043,.031),(-.79,.17,.052,.035),(.62,.53,.043,.042)]
    for i,(bx,by,rx,ry) in enumerate(basins):
        u = (x-bx)/rx
        v = (y-by+.15*(x-bx))/ry
        angle = np.arctan2(v,u)
        distance = np.hypot(u,v) + .032*t.mid + .031*t.rock + .022*np.sin(angle*7+i)
        impact = 1-smooth(distance,.60,1.02)
        rim = np.exp(-((distance-.994)/.085)**2)
        terrace = np.exp(-((distance-.853)/.040)**2)
        ejecta = np.exp(-((distance-1.13)/.21)**2)*(.5+.5*np.cos(53*angle+1.1*t.mid))**4
        scale = min(1,rx/.37)
        height += scale*(.055*rim+.012*terrace+.014*ejecta-.067*impact)
        basalt = blend(basalt,[41,52,77],impact*(.54 if i==0 else .34))
        basalt = blend(basalt,[157,168,177],.53*rim+.22*terrace+.15*ejecta)
    col = t.light_surface(basalt,height,[61,77,107])
    # Fine ejecta streaks are brightest on the sunward crescent of the basin.
    crescent = np.exp(-((np.hypot((x+.15)/.685,(y+.15*(x+.15)-.005)/.462)-1.014+.031*t.mid)/.027)**2)
    sun = np.clip(.50-.63*x-.83*y,.0,1)
    col += (crescent*sun)[...,None]*[22,26,27]

    dish_x, dish_y = -.17,-.220
    ang, rad, opening = -.32,.337,.410
    co, si = math.cos(ang), math.sin(ang)
    def aperture(theta):
        u, v = rad*math.cos(theta), rad*opening*math.sin(theta)
        return (dish_x+u*co-v*si,dish_y+u*si+v*co)

    # Mount and dish shadow on the same excavated plain.
    shadow = np.exp(-(((x-.018)/.285)**2+((y-.136+.13*(x-.018))/.084)**2))
    col *= 1 - (.46*shadow)[...,None]
    base = np.hypot((x+.148)/.207,(y-.155+.18*(x+.148))/.055)+.062*t.rock
    footing = np.array([92,98,104])*(.80+.12*t.rock+.08*t.grit)[...,None]
    col = blend(col,footing,.76*(1-smooth(base,.77,1.07)))
    face(col,t,[(-.186,-.13),(-.131,-.125),(.034,.132),(-.007,.151)], [135,142,149])
    face(col,t,[(-.207,-.143),(-.156,-.117),(-.263,.179),(-.300,.170)], [166,164,153])
    face(col,t,[(-.172,-.124),(-.135,-.103),(-.125,.164),(-.154,.172)], [95,105,117])
    stroke(col,[(-.277,.138),(-.14,.018),(.014,.116)],.011,[132,142,145],.95)
    stroke(col,[(-.257,.130),(-.015,.106)],.009,[118,127,129],.78)

    dx, dy = x-dish_x, y-dish_y
    a = (dx*co+dy*si)/rad
    b = -dx*si+dy*co
    sec = np.sqrt(np.maximum(0,1-a*a))
    front = rad*opening*sec
    bottom = front + .100*np.maximum(0,1-a*a)**.81
    side = (1-smooth(np.abs(a),.988,1.009))*smooth(b,-.006,.001)*(1-smooth(b,bottom-.003,bottom+.004))
    q = np.clip((b-front)/np.maximum(.004,bottom-front),0,1)
    seam = np.exp(-(np.sin(26*a+5*q)*5.5)**2)
    backing = np.array([122,137,149])*(.68+.23*(1-q)-.14*a+.04*t.rock-.10*seam)[...,None]
    col = blend(col,backing,side)

    v = b/(rad*opening)
    rr = np.hypot(a,v)
    interior = 1-smooth(rr,.985,1.011)
    radial = np.arctan2(v+.23*(1-rr*rr),a)
    ribs = np.exp(-(np.sin(9*radial+.02*t.rock)*10)**2)*smooth(rr,.135,.24)
    parabolas = np.exp(-(np.sin(rr*12.6+.07*t.grit)*10.4)**2)
    near_rim = np.exp(-((rr-.965)/.027)**2)
    gain = .66+.15*a+.25*v+.12*rr+.027*t.rock+.012*t.grit
    porcelain = np.array([176,188,196])*np.clip(gain,.27,1.07)[...,None]
    porcelain = blend(porcelain,[87,104,122],.45*ribs+.29*parabolas)
    porcelain = blend(porcelain,[223,220,202],near_rim*(.64-.19*v))
    col = blend(col,porcelain,interior)

    # Offset feed and three steel cables cast an asymmetric shadow into the bowl.
    feed = (-.23,-.529)
    for angle in [3.2,5.74,.94]:
        start = aperture(angle)
        stroke(col, [start,feed],.012,[63,79,98],.96)
        stroke(col, [(start[0]-.002,start[1]-.002),(feed[0]-.002,feed[1]-.002)],.0047,[183,194,191],.95)
    stroke(col,[(-.221,-.498),(-.235,-.556)],.015,[132,117,93])
    face(col,t,[(-.250,-.537),(-.227,-.549),(-.211,-.523),(-.233,-.507)],[217,175,106])
    glow(col,x,y,(-.241,-.542),(.008,.007),[123,89,38],.8)
    return col


def aeolian_pipe(col, t, top, foot, radius, tilt, seed):
    """An open sedimentary pipe: weathered lip, dark bore, fluted sunward wall."""
    x,y = t.x,t.y
    tx,ty = top
    fx,fy = foot
    k = np.clip((y-ty)/(fy-ty),0,1)
    center = tx+(fx-tx)*k + .027*np.sin(k*2.6+seed)*np.sin(k*np.pi)
    waist = 1-.19*np.sin(k*np.pi)+.47*k**3+.068*t.mid+.035*t.rock
    half = radius*waist
    a = (x-center)/half
    # Wind deposits sand above the irregular basal joint, exposed on the lee side.
    buried = fy+.023*t.mid+.013*t.rock+.011*np.sin((x-fx)*36+seed)
    top_line = ty+tilt*(x-tx)-.012*t.rock
    wall = (1-smooth(np.abs(a),.962,1.030))*smooth(y,top_line-.008,top_line+.004)*(1-smooth(y,buried-.024,buried+.008))
    cross = np.clip(a,-1,1)
    normal = np.sqrt(np.maximum(0,1-cross*cross))
    grooves = np.exp(-(np.sin(np.arcsin(cross)*8.7+2.7*k+.72*t.mid+seed)*3.8)**2)
    strata = .5+.5*np.cos((k+.068*t.mid+.022*t.rock)*41+seed)
    lit = .59+.40*normal-.38*cross+.077*t.mid+.037*t.rock-.21*grooves-.105*strata**4
    lit *= np.clip(.62+.40*t.shade,.61,1.05)
    rock = np.array([201,122,87])*np.clip(lit,.23,1.25)[...,None]
    pale = smooth(k+.053*t.rock+.024*t.grit,.50,.63)*(1-smooth(k+.075*t.mid,.68,.84))
    rock = blend(rock,[215,151,107],pale*.32)
    # Paired with the wide, buried foot, an eroded vertical pocket breaks the
    # cylindrical profile and exposes the darker interior basalt.
    pocket = np.hypot((a-.31-.13*np.sin(k*6+seed))/.19,(k-.67-.024*t.mid)/.16)
    pocket += .14*t.rock+.075*t.grit
    rock = blend(rock,[102,65,62],.63*(1-smooth(pocket,.70,1.05)))
    fine = smooth(t.grit+.76*t.rock,.68,1.3)*(.25+.62*smooth(k,.27,.95))
    rock = blend(rock,[160,96,79],fine*.47)
    col[:] = blend(col,rock,wall)

    # Erosion has rounded the elliptical pipe mouth. The sun catches the
    # northwest edge and skims the interior of the far wall.
    ax = (x-tx)/radius
    ay = (y-ty-tilt*(x-tx))/(radius*.40)
    angle = np.arctan2(ay,ax)
    rr = np.hypot(ax,ay)+.057*t.rock+.064*np.sin(5*angle+seed)
    outer = 1-smooth(rr,.958,1.041)
    inner = 1-smooth(rr,.661,.736)
    rim = np.array([230,166,117])*(.87-.19*np.cos(angle)-.12*np.sin(angle)+.086*t.rock)[...,None]
    col[:] = blend(col,rim,outer)
    light_cusp = smooth(ay,-.54,.46)*smooth(rr,.21,.86)
    cavity = np.array([64,45,49])+(light_cusp[...,None]*[50,33,20])+(t.rock*4.3)[...,None]
    col[:] = blend(col,cavity,inner)


def organ_dunes(x, y, z, light, shade):
    t = Terrain(x,y,z,light,shade,7178)
    # Long barchan crests roll toward the planet's dark hemisphere. Fine
    # wind ripples curve around the buried bases of the fossil pipes.
    wind = t.lat-.29*t.lon+.145*t.low+.036*t.mid
    dune = .5+.5*np.cos(18*wind+.42*t.mid)
    ripple = .5+.5*np.cos(wind*94+.75*t.rock+1.2*t.mid)
    grain = .52+.105*t.low+.11*t.mid+.060*t.rock+.036*t.grit+.20*(dune-.45)+.05*ripple
    sand = ramp(np.clip(grain,0,1),[(87,53,65),(141,80,76),(195,110,86),(225,151,110),(239,183,132)])
    reef = np.exp(-((y+.004+.145*x+.027*t.mid)/.18)**2)*np.exp(-((x+.07)/.66)**4)
    bed = .46+.18*t.mid+.11*t.rock+.05*ripple
    sandstone = ramp(np.clip(bed,0,1),[(111,67,67),(145,77,69),(171,98,78),(199,124,91),(221,153,105)])
    sand = blend(sand,sandstone,.66*reef)
    height = .030*t.low+.012*t.mid+.003*t.rock+.001*t.grit+.047*dune**2+.003*ripple**3+.027*reef
    col = t.light_surface(sand,height,[80,65,68])
    columns = [((-.53,-.264),(-.49,-.018),.068,.14,1.2),
               ((.27,-.306),(.29,-.033),.070,-.10,4.3),
               ((-.005,-.339),(.034,.009),.075,.13,3.3),
               ((-.19,-.511),(-.13,.048),.112,-.16,2.3),
               ((.091,-.407),(.126,.054),.098,.11,5.6),
               ((-.386,-.353),(-.35,.084),.086,.11,2.9),
               ((.315,-.237),(.358,.089),.070,-.18,4.8)]
    # Every shadow receives the wind texture beneath it. All shadows precede
    # the pillars so a distant column cannot darken a nearer pipe by accident.
    for (tx,ty),(fx,fy),radius,tilt,seed in columns:
        length = (fy-ty)*.76
        dx,dy = x-fx,y-fy
        along = (dx+.47*dy)/(1+.47**2)
        cross = dy-.47*along
        mask = np.exp(-(cross/(radius*.63))**4)*smooth(along,-.045,.034)*(1-smooth(along,length*.78,length*1.08))
        col *= 1-(.32*mask)[...,None]
    for top,foot,radius,tilt,seed in columns:
        aeolian_pipe(col,t,top,foot,radius,tilt,seed)
    return col


WORLDS = [('claude',4,amber_press),('qwen',0,lantern_port),
          ('kimi',2,lunar_station),('mistral',5,organ_dunes)]


if __name__ == '__main__':
    for key,base,landscape in WORLDS:
        planet(base,landscape,OUT / f'world-{key}.webp')
