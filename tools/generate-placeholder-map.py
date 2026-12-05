#!/usr/bin/env python3
"""Generate content/map/campus.tmj (collision + zones + interactables) from the owner's rough sketch.

Placeholder layout, 80x80 tiles of 16 px. Edit the RECT lists below, or open the output in Tiled.
Run: python3 tools/generate-placeholder-map.py
"""
import json
from collections import deque
from pathlib import Path

W = H = 80
TS = 16
OUT = Path(__file__).resolve().parent.parent / "content" / "map" / "campus.tmj"

solid = [[1] * W for _ in range(H)]


def fill(x, y, w, h, v):
    for ty in range(y, y + h):
        for tx in range(x, x + w):
            solid[ty][tx] = v


def carve(x, y, w, h):
    fill(x, y, w, h, 0)


def block(x, y, w, h):
    fill(x, y, w, h, 1)


# --- walkable areas -------------------------------------------------------------
carve(13, 8, 60, 50)   # campus interior
carve(29, 58, 10, 2)   # opening in the south wall (gate)
carve(29, 60, 10, 20)  # south path (hostel + canteen side)
carve(39, 60, 5, 4)    # apron toward HBTU road (guards turn you back)

# --- solid buildings / trees (interior) -------------------------------------
block(21, 11, 20, 6)   # hostel (north)
block(44, 10, 9, 5)    # canteen (north)
block(66, 8, 7, 9)     # gaargi
block(21, 18, 21, 8)   # biotech & chemical
block(22, 32, 19, 8)   # CSE (new)
block(44, 30, 9, 7)    # small central buildings
block(49, 38, 6, 5)    # administration block
block(57, 20, 7, 4)    # stage platform
block(23, 44, 25, 3)   # tree strip
block(41, 53, 32, 3)   # trees along HBTU road
# --- solid buildings (south) ------------------------------------------------
block(22, 64, 7, 8)    # Ambedkar hostel
block(39, 66, 6, 6)    # canteen (south)
block(44, 56, 36, 8)   # HBTU road, flower trees (blocked)


def px(t):
    return t * TS


def center(tx, ty):
    return (tx + 0.5) * TS, (ty + 0.5) * TS


zones = [
    ("spawn_south", "open", 29, 70, 10, 8),
    ("ambedkar_hostel", "building", 22, 64, 7, 8),
    ("canteen_south", "building", 39, 66, 6, 6),
    ("gate_guard_post", "open", 13, 48, 12, 8),
    ("cycle_stand", "open", 14, 41, 5, 7),
    ("hostel_north", "building", 21, 11, 20, 6),
    ("canteen_north", "building", 44, 10, 9, 5),
    ("gaargi", "building", 66, 8, 7, 9),
    ("biotech_chem", "building", 21, 18, 21, 8),
    ("cse_new", "building", 22, 32, 19, 8),
    ("admin_block", "building", 49, 38, 6, 5),
    ("ground", "open", 54, 17, 17, 26),
    ("stage", "open", 57, 20, 7, 4),
    ("hbtu_road", "road", 39, 56, 41, 8),
    ("officials_residence", "restricted", 74, 18, 6, 37),
]

# (id, kind, tx, ty)
interactables = [
    ("gate_guard", "guard", 16, 51),
    ("big_map", "bigmap", 22, 51),
    ("cycle_1", "cycle", 15, 43),
    ("cycle_2", "cycle", 15, 45),
    ("cycle_3", "cycle", 17, 44),
    ("hbtu_guards", "npc", 42, 61),
    ("stage_front", "stage", 60, 24),
    ("ambedkar_hostel_door", "spot", 29, 67),
    ("canteen_south_door", "spot", 38, 69),
    ("hostel_north_door", "spot", 30, 17),
    ("canteen_north_door", "spot", 48, 15),
    ("gaargi_door", "spot", 68, 17),
    ("biotech_chem_door", "spot", 30, 26),
    ("cse_new_door", "spot", 30, 31),
    ("admin_block_door", "spot", 51, 43),
]

triggers = [
    ("hbtu_block", "block", 41, 60, 3, 4),
    ("south_exit", "exit", 29, 77, 10, 3),
]

spawn = (37, 73)

# --- sanity checks: everything must be reachable from spawn -------------------
seen = {spawn}
q = deque([spawn])
while q:
    cx, cy = q.popleft()
    for nx, ny in ((cx + 1, cy), (cx - 1, cy), (cx, cy + 1), (cx, cy - 1)):
        if 0 <= nx < W and 0 <= ny < H and not solid[ny][nx] and (nx, ny) not in seen:
            seen.add((nx, ny))
            q.append((nx, ny))
assert not solid[spawn[1]][spawn[0]], "spawn is solid"
for name, _k, tx, ty in interactables:
    assert (tx, ty) in seen, f"unreachable interactable: {name}"

# --- Tiled JSON ----------------------------------------------------------------
oid = [0]


def next_id():
    oid[0] += 1
    return oid[0]


def rect_obj(name, typ, x, y, w, h):
    return {"id": next_id(), "name": name, "type": typ, "x": px(x), "y": px(y),
            "width": px(w), "height": px(h), "rotation": 0, "visible": True}


def point_obj(name, typ, tx, ty):
    cx, cy = center(tx, ty)
    return {"id": next_id(), "name": name, "type": typ, "x": cx, "y": cy,
            "width": 0, "height": 0, "point": True, "rotation": 0, "visible": True}


def obj_layer(lid, name, objs):
    return {"id": lid, "name": name, "type": "objectgroup", "draworder": "topdown",
            "objects": objs, "opacity": 1, "visible": True, "x": 0, "y": 0}


data = [1 if solid[ty][tx] else 0 for ty in range(H) for tx in range(W)]
layers = [
    {"id": 1, "name": "collision", "type": "tilelayer", "width": W, "height": H,
     "data": data, "opacity": 1, "visible": False, "x": 0, "y": 0},
    obj_layer(2, "zones", [rect_obj(i, t, x, y, w, h) for i, t, x, y, w, h in zones]),
    obj_layer(3, "interactables", [point_obj(i, k, x, y) for i, k, x, y in interactables]),
    obj_layer(4, "triggers", [rect_obj(i, k, x, y, w, h) for i, k, x, y, w, h in triggers]),
    obj_layer(5, "spawn", [point_obj("spawn", "spawn", *spawn)]),
]
tmj = {
    "compressionlevel": -1, "height": H, "width": W, "infinite": False,
    "orientation": "orthogonal", "renderorder": "right-down", "tilewidth": TS, "tileheight": TS,
    "tiledversion": "1.10.2", "type": "map", "version": "1.10",
    "nextlayerid": 6, "nextobjectid": oid[0] + 1, "tilesets": [], "layers": layers,
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(tmj, separators=(",", ":")))
walk = sum(1 for r in solid for v in r if not v)
print(f"wrote {OUT} ({OUT.stat().st_size} bytes); walkable={walk} solid={W*H-walk}; reachable={len(seen)}")
