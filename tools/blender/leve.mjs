// Versão leve de cada prato para ver na tela (geometria comprimida + WebP). A câmera do Android sem WebXR e o iPhone usam os arquivos completos.
// Uso, na pasta do projeto: node tools/blender/leve.mjs [nome...]
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, meshopt } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import sharp from "sharp";
import fs from "node:fs";
const src = "public/demo", dst = "public/demo/leve";
fs.mkdirSync(dst, { recursive: true });
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
const names = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(src).filter((f) => f.endsWith(".glb")).map((f) => f.slice(0, -4));
const { EXTTextureWebP } = await import("@gltf-transform/extensions");
for (const n of names) {
  const d = await io.read(`${src}/${n}.glb`);
  d.createExtension(EXTTextureWebP).setRequired(true);
  for (const m of d.getRoot().listMaterials())
    for (const [t, size, q] of [[m.getBaseColorTexture(), 2048, 80], [m.getNormalTexture(), 1024, 82], [m.getMetallicRoughnessTexture(), 512, 80]])
      if (t && t.getMimeType() !== "image/webp") t.setImage(new Uint8Array(await sharp(t.getImage()).resize(size, size, { withoutEnlargement: true, kernel: "lanczos3" }).webp({ quality: q, effort: 5, smartSubsample: true }).toBuffer())).setMimeType("image/webp");
  await d.transform(dedup(), prune(), weld(), meshopt({ encoder: MeshoptEncoder, level: "medium" }));
  await io.write(`${dst}/${n}.glb`, d);
  console.log(n, Math.round(fs.statSync(`${src}/${n}.glb`).size / 1024), "->", Math.round(fs.statSync(`${dst}/${n}.glb`).size / 1024), "KB");
}
