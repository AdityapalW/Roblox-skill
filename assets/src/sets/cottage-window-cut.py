"""Derive a local Suburban Autumn shell with one open upstairs window."""
import base64
import json
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
SOURCE = Path.home() / 'Documents/Youtube-Roblox-Skill/studio/public/environments/suburban-autumn/Suburban.gltf'
OUTPUT = ROOT / 'assets/sets/suburban-autumn-cottage-bedroom/SuburbanCottageWindow.gltf'
CUT = ((20.80, 22.20), (3.90, 5.60), (3.28, 3.60))
ATTRS = ('POSITION', 'NORMAL', 'TEXCOORD_0')


def split(poly, axis, bound, keep_above):
    inside, outside = [], []
    for b, a in zip(poly, poly[-1:] + poly[:-1]):
        ina = (a[axis] >= bound) == keep_above
        inb = (b[axis] >= bound) == keep_above
        if ina != inb:
            t = (bound - a[axis]) / (b[axis] - a[axis])
            at = tuple(va + t * (vb - va) for va, vb in zip(a, b))
            inside.append(at)
            outside.append(at)
        (inside if inb else outside).append(b)
    return inside, outside


def cut_triangle(triangle):
    for axis, (lo, hi) in enumerate(CUT):
        vals = [v[axis] for v in triangle]
        if max(vals) < lo or min(vals) > hi:
            return None
    poly, pieces = triangle, []
    for axis, (lo, hi) in enumerate(CUT):
        for bound, above in ((lo, True), (hi, False)):
            poly, outside = split(poly, axis, bound, above)
            if len(outside) >= 3:
                pieces.extend((outside[0], outside[i], outside[i+1]) for i in range(1, len(outside)-1))
            if len(poly) < 3:
                return None
    return pieces


def main():
    gltf = json.loads(SOURCE.read_text())
    buffer = gltf['buffers'][0]
    header, raw = buffer['uri'].split(',', 1)
    raw = base64.b64decode(raw)
    views = gltf['bufferViews']
    accessors = gltf['accessors']
    payloads = [raw[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in views]
    touched = {}
    for node in gltf['nodes']:
        if not node.get('name','').startswith('Houses '):
            continue
        for primitive in gltf['meshes'][node['mesh']]['primitives']:
            assert primitive.get('mode',4) == 4 and 'indices' not in primitive
            acc = [accessors[primitive['attributes'][key]] for key in ATTRS]
            if any(maximum < lo or minimum > hi
                   for minimum,maximum,(lo,hi) in zip(acc[0]['min'],acc[0]['max'],CUT)):
                continue
            def values(a, dims):
                v = views[a['bufferView']]
                assert a['componentType'] == 5126 and a.get('byteOffset',0) == 0
                assert v.get('byteStride',dims*4) == dims*4
                return struct.iter_unpack('<'+'f'*dims, payloads[a['bufferView']])
            vertices = [p+n+uv for p,n,uv in zip(values(acc[0],3),values(acc[1],3),values(acc[2],2))]
            result = []
            for j in range(0,len(vertices),3):
                triangle = vertices[j:j+3]
                pieces = cut_triangle(triangle)
                if pieces is None:
                    result.extend(triangle)
                    continue
                touched[node['name']] = touched.get(node['name'],0)+1
                for piece in pieces:
                    result.extend(piece)
            if node['name'] not in touched:
                continue
            for a, lo, hi in zip(acc,(0,3,6),(3,6,8)):
                data = [v[lo:hi] for v in result]
                packed = struct.pack('<'+'f'*((hi-lo)*len(data)), *(f for v in data for f in v))
                assert len(data)>0
                a['count'] = len(data)
                a['min'] = [min(v[i] for v in data) for i in range(hi-lo)]
                a['max'] = [max(v[i] for v in data) for i in range(hi-lo)]
                payloads[a['bufferView']] = packed
    assert any('siding' in name for name in touched), touched
    assert any('glazing' in name for name in touched), touched
    rebuilt = bytearray()
    for v,data in zip(views,payloads):
        rebuilt.extend(bytes(-len(rebuilt) % 4))
        v['byteOffset'], v['byteLength'] = len(rebuilt), len(data)
        rebuilt.extend(data)
    rebuilt.extend(bytes(-len(rebuilt) % 4))
    buffer['byteLength'] = len(rebuilt)
    buffer['uri'] = header + ',' + base64.b64encode(rebuilt).decode()
    OUTPUT.parent.mkdir(parents=True,exist_ok=True)
    OUTPUT.write_text(json.dumps(gltf,separators=(',',':')))
    print('Cut cottage opening in:', touched)


if __name__ == '__main__':
    main()
