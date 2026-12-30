"""Rebuild src/map.json with Python 3 and shapely 2. OpenStreetMap contributors, ODbL 1.0."""

import json, random, math, sys, urllib.parse, urllib.request
from shapely.geometry import LineString, Polygon, box, Point
from shapely.ops import unary_union

random.seed(95)
query = '[out:json][timeout:40];(way[building](43.304,45.663,43.331,45.712);way[highway~"^(primary_link|secondary_link|tertiary_link|unclassified|primary|secondary|tertiary|residential)$"](43.303,45.653,43.333,45.716);way[waterway=river](43.303,45.653,43.333,45.716););out geom;'
data = json.load(
    open(sys.argv[1])
    if len(sys.argv) > 1
    else urllib.request.urlopen(
        urllib.request.Request(
            "https://overpass-api.de/api/interpreter?"
            + urllib.parse.urlencode(dict(data=query)),
            headers={"User-Agent": "GroznyDrivingPrototype/1.0"},
        ),
        timeout=65,
    )
)


def pos(p):
    return (
        round((p["lon"] - 45.694) * 81000, 1),
        round((43.317 - p["lat"]) * 111111, 1),
    )


def pairs(p):
    return [[round(x, 1), round(z, 1)] for x, z in p]


def lines(shape):
    if shape.is_empty:
        return
    if shape.geom_type == "LineString":
        yield shape
    elif hasattr(shape, "geoms"):
        for part in shape.geoms:
            yield from lines(part)


city = box(-2160, -1310, 1280, 1330).union(box(-2170, -1575, -1360, -930))
R = []
B = []
W = []
geoms = []
river = []
raw = []
avenue = []


def road(n, width, lanes, points, level):
    line = LineString(points)
    if line.length < 0.5:
        return
    R.append([n, width, lanes, points, level])
    geoms.append(line)
    if "Путина" in n:
        avenue.append(line)


for w in data["elements"]:
    t = w["tags"]
    p = list(map(pos, w["geometry"]))
    h = t.get("highway")
    if t.get("waterway") == "river" and t.get("name") == "Сунжа":
        for s in lines(LineString(p).intersection(box(-3450, -2250, 2100, 2250))):
            river.append(s)
            W.append(pairs(s.simplify(1.7).coords))
    elif h and t.get("access") not in ("private", "no"):
        n = t.get("name", "")
        if "Путина" in n:
            n = "Проспект Путина"
        elif n == "проспект А.А.Кадырова":
            n = "Проспект А. А. Кадырова"
        if not n and h == "primary":
            n = "Городская магистраль"
        n = n[:1].upper() + n[1:]
        main = h in ["primary", "secondary", "tertiary"]
        k = int(
            (
                t.get("lanes")
                or ("2" if t.get("oneway") == "yes" else "3" if main else "2")
            ).split(";")[0]
        )
        width = max(8, min(24, k * 3.65 + 1.6)) if main else 9
        if "Путина" in n:
            width = 12.4
        if h == "secondary" and not n and p[0][0] < -1330 and p[0][1] < -930:
            n = "Западный бульвар"
            k = 3
            width = 13.2
        for s in lines(LineString(p).intersection(city)):
            road(
                n,
                round(width, 1),
                min(k, 6),
                pairs(s.simplify(0.65).coords),
                2 if h == "primary" else 1 if main else 0,
            )
    elif t.get("building") and len(p) > 3:
        q = Polygon(p).buffer(0)
        if not q.is_empty and q.area > 50 and city.contains(q.centroid):
            raw.append((q, t))


# Smooth fictional mountain ring joined to the city grid
def curve(ps, closed=False):
    a = ([ps[-1]] + ps + ps[:2]) if closed else [ps[0]] + ps + [ps[-1]]
    result = []
    for p0, p1, p2, p3 in zip(a, a[1:], a[2:], a[3:]):
        steps = math.ceil(math.dist(p1, p2) / 17)
        for i in range(steps):
            t = i / steps
            result.append(
                [
                    0.5
                    * (
                        2 * x
                        + (-o + y) * t
                        + (2 * o - 5 * x + 4 * y - z) * t * t
                        + (-o + 3 * x - 3 * y + z) * t * t * t
                    )
                    for o, x, y, z in zip(p0, p1, p2, p3)
                ]
            )
    return pairs(
        LineString(result + [ps[0] if closed else ps[-1]]).simplify(0.9).coords
    )


ring = curve(
    [
        (-2310, -1610),
        (-2600, -1670),
        (-2950, -1320),
        (-2880, -1020),
        (-2510, -880),
        (-2480, -600),
        (-2560, -430),
        (-2900, -520),
        (-3090, -370),
        (-2960, 0),
        (-2670, 160),
        (-2370, 90),
        (-2380, 420),
        (-2620, 730),
        (-2550, 1150),
        (-1950, 1530),
        (-1450, 1510),
        (-1130, 1760),
        (-360, 1580),
        (450, 1770),
        (1030, 1620),
        (1580, 1200),
        (1480, 750),
        (1680, 380),
        (1480, 0),
        (1540, -640),
        (1250, -1440),
        (600, -1590),
        (380, -1780),
        (-10, -1720),
        (-330, -1460),
        (-900, -1610),
        (-1410, -1780),
        (-1810, -1450),
    ],
    True,
)
out = LineString(ring)
links = [(-2170, -1530), (507, 709), (148, -452)]
for l in geoms:
    for p in [l.coords[0], l.coords[-1]]:
        if city.boundary.distance(Point(p)) < 0.2 and all(
            math.dist(p, v) > 300 for v in links
        ):
            links.append(p)
for x, z in links:
    p = out.interpolate(out.project(Point(x, z)))
    if x == -2170 and z == -1530:
        road(
            "Западный выезд", 25, 4, curve([(x, z), (-2250, -1579), (-2310, -1610)]), 3
        )
    elif x == 507 or x == 148:
        continue
    else:
        road("Выезд из города", 12, 2, pairs([(x, z), p.coords[0]]), 3)
road("Лесное кольцо", 14, 2, ring, 3)
ra = unary_union([l.buffer(r[1] / 2 + 1.7) for l, r in zip(geoms, R)])
water = unary_union(river).buffer(20)
aven = unary_union(avenue)
footprints = []


def avenuePt(x, d):
    return [round(x - 0.6 * d, 1), round(0.75 * x + 47 + 0.8 * d, 1)]


cuts = [-1345, -1151, -1023, -828, -752, -501, -315, -138]


def westPt(x, d):
    return [round(x - 0.578 * d, 1), round(0.708 * x - 1 + 0.816 * d, 1)]


for a in range(-2160, -1440, 75):
    for side in (-1, 1):
        coords = [
            (0, 51),
            (0, 40),
            (6, 34),
            (12, 34),
            (14, 37),
            (24, 37),
            (26, 34),
            (39, 34),
            (41, 37),
            (51, 37),
            (53, 34),
            (59, 34),
            (65, 40),
            (65, 56),
            (0, 56),
        ]
        p = [westPt(a + x, d * side) for x, d in coords]
        B.append([p, 8, "avenue"])
        footprints.append(Polygon(p))
for a, b in zip(cuts, cuts[1:]):
    count = max(1, round(((b - a) * 1.25 - 40) / 54))
    length = (b - a - 32) / count
    for side in (-1, 1):
        for i in range(count):
            l = a + 16 + i * length
            r = l + length - 3
            coords = [
                (l, 31),
                (l + 3, 27),
                (l + 11, 27),
                (l + 12, 29),
                (r - 12, 29),
                (r - 11, 27),
                (r - 3, 27),
                (r, 31),
                (r, 49),
                (l, 49),
            ]
            p = [avenuePt(x, side * d) for x, d in coords]
            B.append(
                [
                    p,
                    8 if a < -828 else (4 + i % 2),
                    "avenue" if a < -828 else "historic",
                ]
            )
            footprints.append(Polygon(p))
for q, t in raw:
    if q.area < 85 and len(raw) > 1000 and random.random() < 0.58:
        continue
    # Keep driving surfaces clear where the road has been widened
    q = q.difference(ra)
    if q.geom_type == "MultiPolygon":
        q = max(q.geoms, key=lambda r: r.area)
    if q.is_empty or q.geom_type != "Polygon" or q.area < 50:
        continue
    q = q.simplify(1.2)
    x, z = q.centroid.coords[0]
    if (178 < x < 474 and 8 < z < 291) or (math.hypot(x - 1, z + 103) < 58):
        continue
    s = t.get("building:levels", "0").split(";")[0]
    k = int(float(s)) if s.replace(".", "").isdigit() else 0
    if k == 0:
        k = random.choice([3, 4, 5]) if q.area > 460 else random.choice([1, 2])
    if q.distance(aven) < 41 and x < -128 or x < -1370 and abs(z - 0.708 * x) < 77:
        continue
    name = "mall" if t.get("name") == "Грозный Молл" else ""
    B.append([pairs(list(q.exterior.coords)[:-1]), min(k, 28), name])
    footprints.append(q)
L = []
T = []
occ = set()


def place(x, z, size, pts):
    v = (round(x / size), round(z / size))
    if v in pts:
        return False
    pts.add(v)
    return True


area = unary_union(footprints + [ra, water])
import shapely

shapely.prepare(area)
for (name, w, k, p, level), line in zip(R, geoms):
    if (
        line.length < 21
        or name == "Западный бульвар"
        or ("Путина" in name and line.centroid.x < -138)
    ):
        continue
    space = 26 if level == 2 else 36 if level else 60
    if level == 3:
        space = 100
    for side in (-1, 1):
        for i in range(int(line.length / space) + 1):
            u = space * i + 10
            if u > line.length - 6:
                continue
            a = line.interpolate(u - 1)
            b = line.interpolate(u + 1)
            ang = math.atan2(b.y - a.y, b.x - a.x)
            for tree in range(3 if level == 2 else 2):
                if tree and level == 3:
                    continue
                c = line.interpolate(min(u + tree * 9, line.length))
                off = (w / 2 + (2.6 if not tree else 4.8)) * side
                x = c.x - math.sin(ang) * off
                z = c.y + math.cos(ang) * off
                if area.contains(Point(x, z)) or not place(x, z, 5, occ):
                    continue
                if tree:
                    T.append(
                        [
                            round(x, 1),
                            round(z, 1),
                            round(random.uniform(5, 9), 1),
                            random.choice([0, 1, 1]),
                        ]
                    )
                else:
                    L.append([round(x, 1), round(z, 1), round(ang, 3)])
for a, b in zip(cuts, cuts[1:]):
    for x in range(a + 18, b - 10, 23):
        L.append([*avenuePt(x, 0), 0.6435])
        for d in (-1, 1):
            L.append([*avenuePt(x, 17 * d), 0.6435])
            T.append([*avenuePt(x + 5, 21 * d), 6, 1])
for x in range(-2160, -1390, 23):
    for d in (-19, -5, 5, 19):
        L.append([*westPt(x, d), 0.616])
    for side in (-1, 1):
        T.append([*westPt(x + 5, 26 * side), 6, 1])
for _ in range(12500):
    x = random.randint(-3300, 1900)
    z = random.randint(-2010, 2000)
    if city.contains(Point(x, z)) and random.random() < 0.86:
        continue
    if (
        area.contains(Point(x, z))
        or math.hypot(x - 1, z + 103) < 64
        or (178 < x < 474 and 8 < z < 291)
    ):
        continue
    T.append([x, z, random.randint(6, 19), 0 if random.random() < 0.89 else 1])
for meter in range(0, int(out.length), 8):
    c = out.interpolate(meter)
    e = out.interpolate(meter + 1)
    a = math.atan2(e.y - c.y, e.x - c.x)
    for side in (-1, 1):
        for row in (0, 1):
            d = side * (11 + row * 13 + random.random() * 8)
            x = c.x - math.sin(a) * d
            z = c.y + math.cos(a) * d
            if not area.contains(Point(x, z)):
                T.append([round(x, 1), round(z, 1), random.randint(9, 21), 0])
for t in range(25, 239, 9):
    for off in (-25, 25, -35, 35):
        x = -141 + t * 0.8 - off * 0.6
        z = -53 + t * 0.6 + off * 0.8
        if area.contains(Point(x, z)):
            continue
        T.append([round(x, 1), round(z, 1), random.randint(5, 9), int(t % 3 != 1)])
for x, z in [
    (194, 166),
    (148, 33),
    (10, -24),
    (-12, 93),
    (-87, 85),
    (118, -55),
    (63, -157),
]:
    for j in range(45):
        u = x + random.randrange(-40, 40)
        v = z + random.randrange(-40, 40)
        if not area.contains(Point(u, v)) and math.hypot(u + 3, v + 100) > 53:
            T.append([u, v, random.randint(4, 11), int(j % 3 != 1)])
print(
    "Roads, buildings, lights, trees, km",
    len(R),
    len(B),
    len(L),
    len(T),
    round(sum(l.length for l in geoms) / 1000, 1),
)
json.dump(
    dict(roads=R, buildings=B, river=W, lamps=L, trees=T),
    open("src/map.json", "w"),
    separators=(",", ":"),
    ensure_ascii=False,
)
