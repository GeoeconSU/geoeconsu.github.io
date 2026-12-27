"""Draw the small dotted maps on the partner tiles: assets/maps/<region>.svg

    python tools/build_region_maps.py

The land comes from assets/land-mask.png (the same file the globe uses). Each region has a rough outline that cuts
it out of the world; coasts come from the land file. India is drawn from its official outline, which includes all of
Jammu and Kashmir and Ladakh. To add a region, add an entry to REGIONS. The file name is the region's name in
partners.json in lower case with hyphens: "Latin America" uses latin-america.svg.
"""
import math
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H, PITCH, DOT, COLOUR = 132, 104, 3.3, 2.2, "#E3BA6B"     # size of the drawing, distance between dots, dot size

INDIA = [
    (74.7, 32.5), (74.3, 32.9), (73.7, 33.1), (73.6, 33.8), (73.4, 34.4), (73.9, 34.9), (73.1, 35.4), (72.5, 35.9),
    (72.6, 36.4), (73.2, 36.8), (74.6, 37.05), (75.5, 36.9), (76.3, 36.5), (77.2, 36.0), (78.1, 35.6), (79.0, 35.9),
    (80.1, 35.7), (80.4, 35.3), (80.1, 34.7), (79.5, 34.3), (78.9, 33.7), (79.4, 32.7), (78.8, 32.4), (78.6, 31.7),
    (79.1, 31.2), (80.2, 30.7), (81.0, 30.2), (80.3, 29.6), (80.1, 28.8), (81.3, 28.1), (82.7, 27.6), (83.9, 27.4),
    (84.8, 27.0), (85.8, 26.6), (87.0, 26.5), (88.1, 26.4), (88.0, 27.2), (88.1, 27.9), (88.8, 28.1), (88.9, 27.3),
    (89.2, 26.8), (90.2, 26.8), (91.4, 26.8), (92.1, 26.9), (91.7, 27.6), (92.2, 27.9), (93.3, 28.6), (94.6, 29.3),
    (96.1, 29.4), (97.0, 28.5), (97.4, 28.0), (96.9, 27.3), (95.9, 26.8), (95.1, 26.1), (94.6, 25.2), (94.1, 23.9),
    (93.3, 24.0), (93.3, 23.0), (92.9, 22.0), (92.5, 22.0), (92.3, 23.2), (91.8, 23.3), (91.4, 23.1), (91.2, 23.8),
    (91.6, 24.2), (92.2, 24.6), (92.4, 25.1), (90.5, 25.2), (89.8, 25.3), (89.8, 26.0), (89.0, 26.3), (88.4, 26.4),
    (88.2, 25.8), (88.9, 25.2), (88.1, 24.6), (88.7, 24.2), (88.7, 23.2), (88.9, 22.4), (89.0, 21.7), (88.2, 21.6),
    (87.0, 21.5), (86.9, 20.7), (86.4, 19.9), (85.2, 19.5), (84.0, 18.3), (82.4, 16.7), (81.2, 15.9), (80.2, 15.6),
    (80.1, 15.0), (80.3, 13.4), (79.9, 12.0), (79.8, 10.3), (79.0, 9.3), (78.2, 8.8), (77.5, 8.07), (76.6, 8.9),
    (76.2, 10.2), (75.3, 11.8), (74.8, 12.9), (74.3, 14.6), (73.5, 16.0), (73.0, 18.0), (72.8, 19.2), (72.7, 21.0),
    (72.5, 21.7), (72.2, 21.1), (71.0, 20.7), (70.0, 21.1), (69.0, 22.3), (70.2, 22.9), (69.2, 22.8), (68.2, 23.7),
    (68.8, 24.3), (71.0, 24.4), (70.6, 25.6), (70.0, 26.2), (69.5, 27.0), (70.5, 28.0), (71.9, 27.9), (72.9, 29.0),
    (73.9, 30.0), (74.6, 31.0), (74.6, 31.8), (75.3, 32.3)]

# centre of the projection, outline, and whether the outline is exact (True) or only cuts the land file (False)
REGIONS = {
    "India": ((82, 23), INDIA, True),
    "Africa": ((18, 2), [(-19, 36), (-5.9, 35.95), (-2, 35.9), (5, 37.4), (11, 37.6), (11.6, 35), (20, 33.8), (32.4, 31.8), (32.6, 30),
                         (34.3, 27.8), (37.5, 22), (39.6, 18), (42.6, 13.4), (43.4, 12.2), (52, 12.6), (52, -36), (-19, -36)], False),
    "Europe": ((18, 53), [(-25, 67), (-25, 62), (-12, 50), (-10.5, 36), (-5.6, 35.98), (5, 38), (11.5, 37.2), (15, 36), (20, 35.4), (24, 34.6),
                          (27, 35), (26, 39), (26.2, 40.2), (29, 41.2), (33, 43), (38, 44), (41, 43.2), (48, 42), (48, 46), (51, 51), (59, 51),
                          (60, 56), (60, 62), (66, 68), (58, 69.4), (45, 70), (28, 72), (15, 71), (-10, 67)], False),
    "Latin America": ((-73, -12), [(-118, 32.5), (-114.8, 32.5), (-111, 31.3), (-108.2, 31.3), (-106.5, 31.8), (-104.5, 29.6), (-103, 29), (-101.4, 29.8),
                                   (-99.5, 27.5), (-97.1, 25.9), (-85, 24), (-79, 23.6), (-74, 21.5), (-60, 20), (-30, 0), (-30, -57), (-85, -57), (-85, 0), (-120, 20)], False),
    "North America": ((-97, 50), [(-169, 67), (-169, 53), (-140, 50), (-126, 32), (-117.1, 32.6), (-114.8, 32.5), (-111, 31.3), (-108.2, 31.3), (-106.5, 31.8),
                                  (-104.5, 29.6), (-103, 29), (-101.4, 29.8), (-99.5, 27.5), (-97.1, 25.9), (-85, 24.6), (-79, 24.6), (-60, 42), (-50, 46), (-52, 54),
                                  (-60, 62), (-64, 67), (-77, 73), (-90, 76), (-125, 76), (-140, 71), (-157, 72)], False),
}


def inside(x, y, shape):
    hit = False
    for (ax, ay), (bx, by) in zip(shape, shape[1:] + shape[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            hit = not hit
    return hit


def project(lon, lat, lon0, lat0):
    """Lambert azimuthal equal-area: true shapes, no stretching towards the poles."""
    a, p, q = math.radians(lon - lon0), math.radians(lat), math.radians(lat0)
    k = math.sqrt(2 / (1 + math.sin(q) * math.sin(p) + math.cos(q) * math.cos(p) * math.cos(a)))
    return k * math.cos(p) * math.sin(a), k * (math.cos(q) * math.sin(p) - math.sin(q) * math.cos(p) * math.cos(a))


def unproject(x, y, lon0, lat0):
    r, q = math.hypot(x, y), math.radians(lat0)
    if r < 1e-9:
        return lon0, lat0
    c = 2 * math.asin(min(1, r / 2))
    lat = math.asin(math.cos(c) * math.sin(q) + y * math.sin(c) * math.cos(q) / r)
    return lon0 + math.degrees(math.atan2(x * math.sin(c), r * math.cos(q) * math.cos(c) - y * math.sin(q) * math.sin(c))), math.degrees(lat)


def main():
    land = Image.open(os.path.join(ROOT, "assets", "land-mask.png")).convert("L")
    is_land = lambda lon, lat: land.getpixel((int((lon + 180) / 360 * land.width) % land.width, min(land.height - 1, max(0, int((90 - lat) / 180 * land.height))))) > 127
    os.makedirs(os.path.join(ROOT, "assets", "maps"), exist_ok=True)
    for name, ((lon0, lat0), shape, exact) in REGIONS.items():
        test = lambda lon, lat: inside(lon, lat, shape) and (exact or is_land(lon, lat))
        # the extent of the land itself, on a fine grid, so that every map fills its tile equally
        pts = [project(lon / 2, lat / 2, lon0, lat0) for lon in range(-360, 150) for lat in range(-116, 160) if test(lon / 2, lat / 2)] if not exact \
            else [project(lon, lat, lon0, lat0) for lon, lat in shape]
        x0, x1, y0, y1 = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts)
        scale = min((W - DOT) / (x1 - x0), (H - DOT) / (y1 - y0))
        cx, cy, d = (x0 + x1) / 2, (y0 + y1) / 2, ""
        rows = int(H / PITCH)
        cols = int(W / PITCH)
        for r in range(rows + 1):
            for c in range(cols + 1):
                px, py = W / 2 + (c - cols / 2) * PITCH, H / 2 + (r - rows / 2) * PITCH
                x, y = cx + (px - W / 2) / scale, cy - (py - H / 2) / scale
                if math.hypot(x, y) < 1.95 and test(*unproject(x, y, lon0, lat0)):
                    d += f"M{px:.1f} {py:.1f}h0"
        out = os.path.join(ROOT, "assets", "maps", name.lower().replace(" ", "-") + ".svg")
        with open(out, "w", encoding="utf-8", newline="\n") as f:
            f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><path d="{d}" fill="none" stroke="{COLOUR}" stroke-width="{DOT}" stroke-linecap="round"/></svg>\n')
        print(f"{name}: {d.count('M')} dots, {os.path.getsize(out) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
