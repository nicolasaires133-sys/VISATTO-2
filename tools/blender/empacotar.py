"""Junta tudo para o site: usdc + texturas -> .usdz (iPhone), .glb (Android) e foto .jpg. Uso: python3 empacotar.py entrada public/demo  (pip install usd-core pillow)"""
import sys, os, glob, shutil, json
from pxr import Usd, UsdGeom, UsdShade, Sdf, Gf, Vt, Kind
from PIL import Image
src, dst = sys.argv[1:3]
LV = '/tmp/visatto-leve'; os.makedirs(LV, exist_ok=True)
def leve(name):
    """texturas para o celular: cor em 2048, relevo em 1536"""
    for k, sz, q in (('cor', 2048, 83), ('normal', 1536, 78), ('orm', 1024, 78)):
        i = Image.open(f'{src}/{name}-{k}.jpg'); i = i if i.width <= sz else i.resize((sz, sz), Image.LANCZOS); i.save(f'{LV}/{name}-{k}.jpg', quality=q, optimize=True, subsampling=0 if k == 'normal' else 2)
def usdz(name):
    a = Sdf.Layer.FindOrOpen(f'{src}/{name}.usdc'); tmp = f'{src}/{name}-ar.usdc'
    if os.path.exists(tmp): os.remove(tmp)
    st = Usd.Stage.CreateNew(tmp); UsdGeom.SetStageUpAxis(st, UsdGeom.Tokens.y); UsdGeom.SetStageMetersPerUnit(st, 1)
    root = UsdGeom.Xform.Define(st, '/Root').GetPrim(); st.SetDefaultPrim(root); sc = st.DefinePrim('/Root/Scenes', 'Scope'); sc.SetMetadata('kind', 'sceneLibrary')
    s = UsdGeom.Xform.Define(st, '/Root/Scenes/Scene').GetPrim(); s.SetMetadata('customData', {'preliminary_collidesWithEnvironment': False, 'sceneName': 'Scene'})
    L = st.GetRootLayer(); ps = L.GetPrimAtPath('/Root/Scenes/Scene'); ps.SetInfo('apiSchemas', Sdf.TokenListOp.Create(prependedItems=['Preliminary_AnchoringAPI']))
    for k, v in (('preliminary:anchoring:type', 'plane'), ('preliminary:planeAnchoring:alignment', 'horizontal')): x = Sdf.AttributeSpec(ps, k, Sdf.ValueTypeNames.Token, Sdf.VariabilityUniform); x.default = v
    Sdf.CopySpec(a, '/prato', L, '/Root/Scenes/Scene/prato')
    for p in list(st.Traverse()):
        spec = L.GetPrimAtPath(p.GetPath())
        if spec is None: continue
        for n in [q.name for q in spec.properties if q.name.startswith(('userProperties', 'colorSpace'))]: spec.RemoveProperty(spec.properties[n])
        spec.ClearInfo('customData') if p.GetName() != 'Scene' else None
        if spec.HasInfo('apiSchemas'):
            it = [t for t in spec.GetInfo('apiSchemas').prependedItems if t != 'ColorSpaceAPI']; spec.SetInfo('apiSchemas', Sdf.TokenListOp.Create(prependedItems=it)) if it else spec.ClearInfo('apiSchemas')
    for p in st.Traverse():
        if p.GetTypeName() != 'Shader': continue
        sh = UsdShade.Shader(p); f = sh.GetInput('file')
        if f and 'normal' in str(f.Get()): sh.GetInput('bias').Set(Gf.Vec4f(-1, -1, -1, 0)); sh.GetInput('scale').Set(Gf.Vec4f(2, 2, 2, 1))
        if False:  # a oclusão já está na cor
            sh.CreateOutput('r', Sdf.ValueTypeNames.Float); m = p.GetParent()
            for c in m.GetChildren():
                b = UsdShade.Shader(c)
                if b.GetIdAttr().Get() == 'UsdPreviewSurface': b.CreateInput('occlusion', Sdf.ValueTypeNames.Float).ConnectToSource(sh.ConnectableAPI(), 'r')
    L.Save(); del st
    # o layer principal vem primeiro; texturas ao lado, todas alinhadas pelo próprio USD
    out = f'{dst}/{name}.usdz'; os.path.exists(out) and os.remove(out); w = Sdf.ZipFileWriter.CreateNew(out); w.AddFile(tmp, f'{name}.usdc')
    for k in ('cor', 'orm', 'normal'): w.AddFile(f'{LV}/{name}-{k}.jpg', f'textures/{name}-{k}.jpg')
    w.Save(); os.remove(tmp); z = Usd.Stage.Open(out); bb = UsdGeom.BBoxCache(0, ['default']).ComputeWorldBound(z.GetDefaultPrim()).ComputeAlignedRange(); return [round(x * 100, 1) for x in bb.GetSize()], round(bb.GetMin()[1] * 100, 2)
def glb(name):
    """troca as imagens que o exportador regravou pelas originais, mais leves"""
    import struct
    b = open(f'{src}/{name}.glb', 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bin_ = b[28 + n:]; mt = next(m for m in j['materials'] if 'normalTexture' in m); pb = mt['pbrMetallicRoughness']; im = lambda t: j['textures'][t['index']]['source']
    use = {im(pb['baseColorTexture']): 'cor', im(mt['normalTexture']): 'normal', im(pb['metallicRoughnessTexture']): 'orm'}
    if 'occlusionTexture' in mt: mt['occlusionTexture']['index'] = pb['metallicRoughnessTexture']['index']
    else: mt['occlusionTexture'] = {'index': pb['metallicRoughnessTexture']['index']}
    mt['occlusionTexture']['strength'] = .5
    keep = {j['images'][i]['bufferView']: k for i, k in use.items()}; out = b''; drop = set(range(len(j['images']))) - set(use); assert not drop, drop
    for i in use: j['images'][i]['mimeType'] = 'image/jpeg'; j['images'][i]['name'] = use[i]
    for i, v in enumerate(j['bufferViews']):
        d = open(f'{LV}/{name}-{keep[i]}.jpg', 'rb').read() if i in keep else bin_[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
        out += b'\0' * (-len(out) % 4); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(f'{dst}/{name}.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(t) + len(out)) + struct.pack('<I4s', len(t), b'JSON') + t + struct.pack('<I4s', len(out), b'BIN\0') + out); return os.path.getsize(f'{dst}/{name}.glb') // 1024
DJ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/lib/demoDims.json'); D = json.load(open(DJ)) if os.path.exists(DJ) else {}
for f in sorted(glob.glob(f'{src}/*.glb')):
    n = os.path.basename(f)[:-4]
    if len(sys.argv) > 3 and n not in sys.argv[3:]: continue
    if not os.path.exists(f'{src}/{n}.usdc'): continue
    leve(n); sz, base = usdz(n); D[n] = dict(w=sz[0], d=sz[2], h=sz[1]); print(n, sz, base, os.path.getsize(f'{dst}/{n}.usdz') // 1024, 'KB', flush=True); print('   glb', glb(n), 'KB'); Image.open(f'{src}/{n}.jpg').convert('RGB').resize((800, 800), Image.LANCZOS).save(f'{dst}/{n}.jpg', quality=84, optimize=True, progressive=True)
json.dump(dict(sorted(D.items())), open(DJ, 'w'), indent=1)
