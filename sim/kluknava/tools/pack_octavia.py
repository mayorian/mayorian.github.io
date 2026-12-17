"""Repack the supplied glTF for a local, offline WebGL game. Needs numpy and Pillow."""

import io
import json
import sys
import zipfile
from pathlib import Path

import numpy as np

archive = zipfile.ZipFile(sys.argv[1])


def read(name):
    return io.BytesIO(archive.read(name))


a = json.load(read("scene.gltf"))
buf = archive.read("scene.bin")


def access(i):
    o = a["accessors"][i]
    v = a["bufferViews"][o["bufferView"]]
    return np.frombuffer(
        buf,
        dtype={5126: "<f4", 5125: "<u4", 5123: "<u2", 5121: "u1"}[o["componentType"]],
        count=o["count"] * {"SCALAR": 1, "VEC3": 3, "VEC2": 2, "VEC4": 4}[o["type"]],
        offset=o.get("byteOffset", 0) + v.get("byteOffset", 0),
    ).reshape(o["count"], -1)


def walk(j=0, parent=np.eye(4), name=""):
    n = a["nodes"][j]
    mat = parent @ np.array(n.get("matrix", np.eye(4))).reshape(4, 4).T
    if "translation" in n:
        mat[:3, 3] += parent[:3, :3] @ n["translation"]
    if "mesh" in n:
        for p in a["meshes"][n["mesh"]]["primitives"]:
            m = p["material"]
            at = p["attributes"]
            pos = access(at["POSITION"]) @ mat[:3, :3].T + mat[:3, 3]
            norm = access(at["NORMAL"]) @ np.linalg.inv(mat[:3, :3])
            uv = (
                access(at["TEXCOORD_0"])
                if "TEXCOORD_0" in at
                else np.zeros((len(pos), 2))
            )
            ix = access(p["indices"]).reshape(-1, 3)
            yield j, name, m, pos, norm, uv, ix
    for i in n.get("children", []):
        yield from walk(i, mat, n["name"])


import base64
import gzip
import sys
from collections import defaultdict
from io import BytesIO

from PIL import Image


def b64(b):
    return base64.b64encode(b).decode("ascii")


def tex(i):
    src = a["images"][a["textures"][i]["source"]]["uri"]
    image = Image.open(read(src))
    image.thumbnail((1024, 1024), Image.Resampling.LANCZOS)
    b = BytesIO()
    image.save(b, "WEBP", quality=90)
    return "data:image/webp;base64," + b64(b.getvalue())


materials = []
images = {}
for m in a["materials"]:
    p = m.get("pbrMetallicRoughness", {})
    q = dict(
        name=m.get("name"),
        rgba=p.get("baseColorFactor", [1, 1, 1, 1]),
        metal=p.get("metallicFactor", 1),
        rough=p.get("roughnessFactor", 1),
    )
    for name, obj in [
        ("map", p.get("baseColorTexture")),
        ("normalMap", m.get("normalTexture")),
        ("emissiveMap", m.get("emissiveTexture")),
    ]:
        if obj:
            i = obj["index"]
            if i not in images:
                images[i] = tex(i)
            q[name] = i
    materials.append(q)
parts = defaultdict(list)

# Fitted to the silhouette of the complete rim (349 and 357). The axis runs
# through the centre of its outer circle, normal to the tilted wheel plane.
steering = dict(center=[-0.35885, 0.897446, -0.371401], axis=[0, 0.389291, 0.921115])


def car_space(p):
    return p[:, [2, 1, 0]] * [-1, 1, 1] - [0, 0.110087, 1.261177]


def wheel_controls(p, triangles):
    """Separate whole connected parts of the switch and legend meshes.

    The indicator and wiper stalks share materials with the buttons and
    paddles. Weld coincident positions only for this test, keeping UV seams.
    """
    _, vertex = np.unique(p.round(5), axis=0, return_inverse=True)
    faces = vertex.ravel()[triangles]
    parent = np.arange(vertex.max() + 1)
    while True:
        old = parent.copy()
        lowest = parent[faces].min(axis=1)
        np.minimum.at(parent, faces.ravel(), np.repeat(lowest, 3))
        parent = parent[parent]
        if np.array_equal(old, parent):
            break
    component = parent[faces[:, 0]]
    depth = (car_space(p) - steering["center"]) @ steering["axis"]
    front = np.full(len(parent), -np.inf)
    np.maximum.at(front, component, depth[triangles].max(axis=1))
    # In this export the fixed stalks end at least 57 mm behind the rim.
    # The paddles and every wheel-mounted control extend to within 47 mm.
    return front[component] > -0.052


def add(mask, kind, j, m, p, n, u, idx):
    ii = idx[mask]
    ids, rev = np.unique(ii.flatten(), return_inverse=True)
    if not len(ids):
        return
    pts = car_space(p[ids])
    ns = n[ids][:, [2, 1, 0]] * [-1, 1, 1]
    parts[(kind, m)].append((np.hstack([pts, ns, u[ids]]), rev))


for j, name, m, p, n, u, idx in walk():
    if m == 36:
        # Retain close-up rim stitching. The remaining stitches are on seats and trim.
        close = np.linalg.norm(car_space(p) - steering["center"], axis=1) < 0.21
        if np.any(close[idx].any(axis=1) != close[idx].all(axis=1)):
            raise ValueError("A stitching part crosses the steering boundary")
        add(close[idx].all(axis=1), "steering", j, m, p, n, u, idx)
    elif j in (347, 355):
        on_wheel = wheel_controls(p, idx)
        if on_wheel.sum() != {347: 132, 355: 5491}[j]:
            raise ValueError("Unexpected steering control layout in the input model")
        add(on_wheel, "steering", j, m, p, n, u, idx)
        add(~on_wheel, "body", j, m, p, n, u, idx)
    elif j in (29, 31, 362, 364, 367, 369):
        mid = p[idx].mean(1)
        names = (mid[:, 0] > 1).astype(int) * 2 + (mid[:, 2] < 0)
        for k in range(4):
            add(names == k, "wheel" + str(k), j, m, p, n, u, idx)
    else:
        # 349 is the upper arc. 357 contains the leather sides and lower arc.
        part = "steering" if j in (345, 349, 351, 356, 357, 358, 359, 360) else "body"
        add(slice(None), part, j, m, p, n, u, idx)
payload = bytearray()
groups = []
for (name, m), streams in parts.items():
    count = 0
    indices = []
    for vertices, ii in streams:
        indices.append(ii + count)
        count += len(vertices)
    v = np.vstack([s for s, i in streams])
    ix = np.concatenate(indices)
    # Positions in tenths of a millimetre. Normals and UVs have independent scales.
    if "normalMap" not in materials[m] and "map" not in materials[m]:
        v[:, 6:] = 0
    packed = (
        (v * [10000, 10000, 10000, 32760, 32760, 32760, 2048, 2048])
        .round()
        .clip(-32767, 32767)
        .astype("<i2")
    )
    start = len(payload)
    payload.extend(packed.tobytes())
    payload.extend(ix.astype("<u4" if count >= 65535 else "<u2").tobytes())
    if len(payload) % 4:
        payload.extend(b"\x00\x00")
    groups.append([name, m, start, count, len(ix)])
model = dict(
    parts=groups,
    steering=steering,
    materials=materials,
    images=images,
    buffer=b64(gzip.compress(payload, compresslevel=5, mtime=0)),
)
target = Path(__file__).resolve().parents[1] / "assets" / "octavia.js"
target.write_text(
    "// Adapted from the supplied model by geyges. See licenses/Octavia.txt.\nconst OCTAVIA="
    + json.dumps(model, separators=(",", ":"))
    + ";\n"
)
print(
    len(groups),
    "batches,",
    sum(p[-1] for p in groups) // 3,
    "triangles,",
    target.stat().st_size,
    "bytes",
)
