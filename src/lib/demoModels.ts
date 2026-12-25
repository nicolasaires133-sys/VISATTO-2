// Modelos 3D de demonstração (public/demo), em tamanho real. São produzidos em tools/blender.
// Refez algum arquivo? Aumente DEMO_V: o celular guarda cada versão por um ano.
import DIMS from "./demoDims.json";

export const DEMO_V = 9;
export type DemoModel = keyof typeof DIMS;
export const demoDims = (id: DemoModel) => DIMS[id] as { w: number; d: number; h: number };
export const demoFile = (id: DemoModel, ext: "glb" | "usdz" | "jpg") => `/demo/${id}.${ext}?v=${DEMO_V}`;

/** Versão leve do mesmo prato (menos da metade do tamanho), para ver na tela. Os outros arquivos passam direto. */
export const liteGlb = (url: string) => url.replace(/^\/demo\/([\w-]+)\.glb/, "/demo/leve/$1.glb");
