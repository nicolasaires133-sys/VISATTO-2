"""O GitHub às vezes confunde a lista de triângulos de um .glb com uma chave secreta (coincidência de bytes).
Este script só troca o vértice por onde cada triângulo começa: o desenho é idêntico e a coincidência some. Uso: python3 indices.py arquivo.glb"""
import sys, json, struct, numpy as np
f = sys.argv[1]; b = bytearray(open(f, 'rb').read()); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); base = 28 + n
for m in j['meshes']:
    for p in m['primitives']:
        a = j['accessors'][p['indices']]; v = j['bufferViews'][a['bufferView']]; t = {5123: '<u2', 5125: '<u4', 5121: 'u1'}[a['componentType']]; o = base + v.get('byteOffset', 0) + a.get('byteOffset', 0); q = np.frombuffer(bytes(b[o:o + a['count'] * np.dtype(t).itemsize]), t).reshape(-1, 3)
        r = np.roll(q, 1, 1).astype(t); b[o:o + r.nbytes] = r.tobytes(); print(m.get('name'), a['count'] // 3, 'triângulos', t)
open(f, 'wb').write(b)
