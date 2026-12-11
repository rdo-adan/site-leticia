/**
 * Medição de circunferências pela silhueta, 100% no navegador do paciente.
 *
 * Como funciona (mesma ideia das plataformas de "scan corporal por 2 fotos"):
 * 1. O MediaPipe Pose Landmarker (Google, Apache-2.0) acha os pontos do corpo e
 *    recorta a silhueta (máscara de segmentação) em cada foto.
 * 2. A altura informada vira a régua: cm por pixel = altura / altura da silhueta.
 * 3. Na foto de frente mede-se a LARGURA do tronco; na de lado, a PROFUNDIDADE.
 * 4. A circunferência é aproximada por uma elipse (fórmula de Ramanujan).
 *
 * Limites: roupa larga, braços colados ao tronco, câmera inclinada ou longe da
 * altura da cintura distorcem o resultado. Erro esperado: alguns centímetros.
 * O número é uma ESTIMATIVA; a fita continua sendo a referência.
 *
 * Calibração: depois de comparar com a fita em pacientes reais, ajuste os
 * fatores abaixo (circunferência real ÷ estimada, média).
 */

export const SILHOUETTE_CALIBRATION = {
  waist: 1.0,
  hip: 1.0,
};

const WASM_PATH = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/mediapipe/wasm`;
const MODEL_URL =
  process.env.NEXT_PUBLIC_POSE_MODEL_URL ||
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/latest/pose_landmarker_full.task";

export interface SilhouetteMeasurement {
  waistCm: number | null;
  hipCm: number | null;
  waistWidthCm: number | null;
  waistDepthCm: number | null;
  hipWidthCm: number | null;
  hipDepthCm: number | null;
  warnings: string[];
}

interface Landmark {
  x: number;
  y: number;
  visibility?: number;
}

interface PhotoReading {
  width: number;
  height: number;
  mask: Uint8Array; // 1 = pessoa
  landmarks: Landmark[];
}

// Índices do MediaPipe Pose
const NOSE = 0;
const L_SHOULDER = 11;
const R_SHOULDER = 12;
const L_HIP = 23;
const R_HIP = 24;
const L_ANKLE = 27;
const R_ANKLE = 28;

type Landmarker = {
  detect: (img: HTMLImageElement) => {
    landmarks: Landmark[][];
    segmentationMasks?: Array<{
      width: number;
      height: number;
      getAsFloat32Array: () => Float32Array;
      close: () => void;
    }>;
  };
  close: () => void;
};

let landmarkerPromise: Promise<Landmarker> | null = null;

async function getLandmarker(): Promise<Landmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const { FilesetResolver, PoseLandmarker } = await import(
        "@mediapipe/tasks-vision"
      );
      const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
      const lm = await PoseLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
        runningMode: "IMAGE",
        numPoses: 1,
        outputSegmentationMasks: true,
      });
      return lm as unknown as Landmarker;
    })().catch((err) => {
      landmarkerPromise = null;
      throw err;
    });
  }
  return landmarkerPromise;
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Imagem inválida."));
    img.src = dataUrl;
  });
}

async function readPhoto(dataUrl: string): Promise<PhotoReading | null> {
  const landmarker = await getLandmarker();
  const img = await loadImage(dataUrl);
  const res = landmarker.detect(img);
  const landmarks = res.landmarks?.[0];
  const maskObj = res.segmentationMasks?.[0];
  if (!landmarks || !maskObj) {
    maskObj?.close();
    return null;
  }
  const floats = maskObj.getAsFloat32Array();
  const mask = new Uint8Array(floats.length);
  for (let i = 0; i < floats.length; i++) mask[i] = floats[i] > 0.5 ? 1 : 0;
  const reading = {
    width: maskObj.width,
    height: maskObj.height,
    mask,
    landmarks,
  };
  maskObj.close();
  return reading;
}

/** Comprimento do trecho contínuo de silhueta que contém a coluna cx, na linha y. */
function runLengthAt(r: PhotoReading, y: number, cx: number): number {
  const row = Math.round(y);
  if (row < 0 || row >= r.height) return 0;
  let x = Math.round(cx);
  if (x < 0 || x >= r.width) return 0;
  const off = row * r.width;
  if (!r.mask[off + x]) {
    // procura o pixel de corpo mais próximo (até 3% da largura)
    const lim = Math.round(r.width * 0.03);
    let found = -1;
    for (let d = 1; d <= lim && found < 0; d++) {
      if (x - d >= 0 && r.mask[off + x - d]) found = x - d;
      else if (x + d < r.width && r.mask[off + x + d]) found = x + d;
    }
    if (found < 0) return 0;
    x = found;
  }
  let left = x;
  let right = x;
  while (left > 0 && r.mask[off + left - 1]) left--;
  while (right < r.width - 1 && r.mask[off + right + 1]) right++;
  return right - left + 1;
}

/** Altura da silhueta em pixels (do topo da cabeça ao calcanhar). */
function silhouetteHeightPx(r: PhotoReading): number {
  let top = -1;
  let bottom = -1;
  const minPixels = Math.max(2, Math.round(r.width * 0.004));
  for (let y = 0; y < r.height; y++) {
    let count = 0;
    const off = y * r.width;
    for (let x = 0; x < r.width; x++) count += r.mask[off + x];
    if (count >= minPixels) {
      if (top < 0) top = y;
      bottom = y;
    }
  }
  return top >= 0 ? bottom - top + 1 : 0;
}

function px(r: PhotoReading, lm: Landmark) {
  return { x: lm.x * r.width, y: lm.y * r.height };
}

function visible(lm: Landmark | undefined) {
  return !!lm && (lm.visibility ?? 1) > 0.5;
}

interface TorsoProfile {
  scale: number; // cm por pixel
  waistPx: number;
  hipPx: number;
  shoulderSpanPx: number;
}

/**
 * Perfil do tronco: entre ombros e quadril, procura a linha mais estreita
 * (cintura) no terço inferior e a mais larga logo abaixo do quadril (glúteo).
 */
function torsoProfile(
  r: PhotoReading,
  heightCm: number,
  mode: "min-waist" | "fixed",
  waistFraction?: number
): (TorsoProfile & { waistFraction: number }) | null {
  const lm = r.landmarks;
  const sh = {
    l: px(r, lm[L_SHOULDER]),
    r: px(r, lm[R_SHOULDER]),
  };
  const hp = { l: px(r, lm[L_HIP]), r: px(r, lm[R_HIP]) };
  const shoulderY = (sh.l.y + sh.r.y) / 2;
  const hipY = (hp.l.y + hp.r.y) / 2;
  const cx = (hp.l.x + hp.r.x + sh.l.x + sh.r.x) / 4;
  const torsoLen = hipY - shoulderY;
  if (torsoLen <= 10) return null;

  const hPx = silhouetteHeightPx(r);
  if (hPx <= 0) return null;
  const scale = heightCm / hPx;

  // Cintura: menor largura entre 45% e 95% do caminho ombro→quadril (frente),
  // ou na mesma fração relativa já achada na foto de frente (lado).
  let bestFrac = waistFraction ?? 0.75;
  let waistPx = 0;
  if (mode === "min-waist") {
    let best = Infinity;
    for (let f = 0.45; f <= 0.95; f += 0.01) {
      const w = runLengthAt(r, shoulderY + f * torsoLen, cx);
      if (w > 0 && w < best) {
        best = w;
        bestFrac = f;
      }
    }
    waistPx = Number.isFinite(best) ? best : 0;
  } else {
    // média de 3 linhas vizinhas para reduzir ruído
    const ys = [-0.02, 0, 0.02].map((d) => shoulderY + (bestFrac + d) * torsoLen);
    const ws = ys.map((y) => runLengthAt(r, y, cx)).filter((w) => w > 0);
    waistPx = ws.length ? ws.reduce((a, b) => a + b, 0) / ws.length : 0;
  }

  // Quadril: maior largura entre o quadril e 30% do tronco abaixo dele.
  let hipPx = 0;
  for (let f = 0; f <= 0.3; f += 0.01) {
    const w = runLengthAt(r, hipY + f * torsoLen, cx);
    if (w > hipPx) hipPx = w;
  }

  return {
    scale,
    waistPx,
    hipPx,
    shoulderSpanPx: Math.abs(sh.l.x - sh.r.x),
    waistFraction: bestFrac,
  };
}

function ellipseCircumference(widthCm: number, depthCm: number) {
  const a = widthCm / 2;
  const b = depthCm / 2;
  return Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
}

const r1 = (n: number) => Number(n.toFixed(1));

function checkFullBody(r: PhotoReading, label: string, warnings: string[]) {
  const lm = r.landmarks;
  if (!visible(lm[NOSE]) || !(visible(lm[L_ANKLE]) || visible(lm[R_ANKLE]))) {
    warnings.push(`Foto ${label}: o corpo inteiro (cabeça aos pés) precisa aparecer.`);
    return false;
  }
  const hPx = silhouetteHeightPx(r);
  if (hPx < r.height * 0.5) {
    warnings.push(`Foto ${label}: aproxime um pouco — o corpo ocupa menos da metade da foto.`);
  }
  return true;
}

/**
 * Estima cintura e quadril a partir das fotos frontal e lateral.
 * Retorna null se o modelo não puder ser carregado (ex.: navegador antigo).
 */
export async function measureFromPhotos(params: {
  frontDataUrl: string;
  sideDataUrl: string;
  heightCm: number;
}): Promise<SilhouetteMeasurement | null> {
  const warnings: string[] = [];
  let front: PhotoReading | null;
  let side: PhotoReading | null;
  try {
    front = await readPhoto(params.frontDataUrl);
    side = await readPhoto(params.sideDataUrl);
  } catch {
    return null;
  }

  const empty: SilhouetteMeasurement = {
    waistCm: null,
    hipCm: null,
    waistWidthCm: null,
    waistDepthCm: null,
    hipWidthCm: null,
    hipDepthCm: null,
    warnings,
  };

  if (!front || !side) {
    warnings.push("Não foi possível identificar o corpo em uma das fotos.");
    return empty;
  }
  const okFront = checkFullBody(front, "frontal", warnings);
  const okSide = checkFullBody(side, "lateral", warnings);
  if (!okFront || !okSide) return empty;

  const fp = torsoProfile(front, params.heightCm, "min-waist");
  if (!fp) {
    warnings.push("Foto frontal: não foi possível localizar o tronco.");
    return empty;
  }
  const sp = torsoProfile(side, params.heightCm, "fixed", fp.waistFraction);
  if (!sp) {
    warnings.push("Foto lateral: não foi possível localizar o tronco.");
    return empty;
  }

  // Na foto de lado os ombros quase se sobrepõem; se estiverem afastados, não está de perfil.
  if (sp.shoulderSpanPx * sp.scale > 0.45 * fp.shoulderSpanPx * fp.scale) {
    warnings.push("Foto lateral: fique totalmente de perfil (de lado para a câmera).");
  }

  const waistW = fp.waistPx * fp.scale;
  const waistD = sp.waistPx * sp.scale;
  const hipW = fp.hipPx * fp.scale;
  const hipD = sp.hipPx * sp.scale;

  let waistCm: number | null = null;
  let hipCm: number | null = null;
  if (waistW > 10 && waistD > 8) {
    waistCm = ellipseCircumference(waistW, waistD) * SILHOUETTE_CALIBRATION.waist;
  }
  if (hipW > 15 && hipD > 10) {
    hipCm = ellipseCircumference(hipW, hipD) * SILHOUETTE_CALIBRATION.hip;
  }

  // Faixas plausíveis; fora disso, provavelmente braços colados ou roupa larga.
  if (waistCm !== null && (waistCm < 45 || waistCm > 200)) {
    warnings.push("Cintura pela foto fora da faixa esperada — confira braços afastados e roupa justa.");
    waistCm = null;
  }
  if (hipCm !== null && (hipCm < 60 || hipCm > 210)) {
    warnings.push("Quadril pela foto fora da faixa esperada — confira roupa justa e enquadramento.");
    hipCm = null;
  }
  if (waistCm !== null && hipCm !== null && waistCm > hipCm * 1.35) {
    warnings.push("Proporção cintura/quadril incomum na foto — os braços podem estar encostados no tronco.");
  }

  return {
    waistCm: waistCm !== null ? r1(waistCm) : null,
    hipCm: hipCm !== null ? r1(hipCm) : null,
    waistWidthCm: r1(waistW),
    waistDepthCm: r1(waistD),
    hipWidthCm: r1(hipW),
    hipDepthCm: r1(hipD),
    warnings,
  };
}
