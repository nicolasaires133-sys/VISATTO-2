// Modelos 3D de demonstração (public/demo), em tamanho real. São produzidos em tools/blender.
// Refez algum arquivo? Aumente DEMO_V: o celular guarda cada versão por um ano.
import DIMS from "./demoDims.json";

export const DEMO_V = 7;
export type DemoModel = keyof typeof DIMS;
export const demoDims = (id: DemoModel) => DIMS[id] as { w: number; d: number; h: number };
export const demoFile = (id: DemoModel, ext: "glb" | "usdz" | "jpg") => `/demo/${id}.${ext}?v=${DEMO_V}`;
