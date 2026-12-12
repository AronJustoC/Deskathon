// Datos de ejemplo locales hasta conectar la API.
export type Riesgo = "bajo" | "medio" | "alto"

export interface Metrica {
  clave: "procesador" | "memoria" | "disco" | "programas"
  usado: number
  total?: number
  unidad: string
  pct?: number
}
export interface Categoria { nombre: string; bytes: number }
export interface Recomendacion {
  id: string
  titulo: string
  consecuencia: string
  detalle: string
  riesgo: Riesgo
  bytes: number
  enCuarentena: boolean
}
export interface ElementoCuarentena { id: string; nombre: string; fecha: string; bytes: number }

const GB = 1024 ** 3
const MB = 1024 ** 2
const FINO = " "

export const formatoBytes = (n: number) => {
  const fmt = (v: number) => new Intl.NumberFormat("es", { maximumFractionDigits: 1, useGrouping: false }).format(v)
  return n >= GB ? `${fmt(n / GB)}${FINO}GB` : `${fmt(n / MB)}${FINO}MB`
}
export const formatoNumero = (v: number) =>
  new Intl.NumberFormat("es", { maximumFractionDigits: 1, useGrouping: false }).format(v)

const orden: Record<Riesgo, number> = { alto: 0, medio: 1, bajo: 2 }
export const ordenarRecomendaciones = (r: Recomendacion[]) =>
  [...r].sort((a, b) => orden[a.riesgo] - orden[b.riesgo] || b.bytes - a.bytes)

export const metricas: Metrica[] = [
  { clave: "procesador", usado: 23, unidad: "%", pct: 23 },
  { clave: "memoria", usado: 9.1, total: 16, unidad: "GB" },
  { clave: "disco", usado: 445, total: 512, unidad: "GB" },
  { clave: "programas", usado: 12, unidad: "" },
]
export const masMemoria = { nombre: "Navegador", bytes: 2.1 * GB }

export const categorias: Categoria[] = [
  { nombre: "Fotos y vídeos", bytes: 142 * GB },
  { nombre: "Programas", bytes: 98 * GB },
  { nombre: "Documentos", bytes: 61 * GB },
  { nombre: "Descargas", bytes: 44 * GB },
  { nombre: "Música", bytes: 31 * GB },
  { nombre: "Archivos temporales", bytes: 23 * GB },
]

export const recomendaciones: Recomendacion[] = [
  {
    id: "navegador",
    titulo: "Archivos temporales del navegador",
    consecuencia: "Se vuelven a crear si hacen falta",
    detalle: "Páginas guardadas para abrirse más rápido. El navegador las descarga de nuevo cuando las necesita.",
    riesgo: "bajo",
    bytes: 2 * GB,
    enCuarentena: false,
  },
  {
    id: "descargas",
    titulo: "Descargas de hace más de un año",
    consecuencia: "Puede que quieras alguno de esos archivos",
    detalle: "Archivos de tu carpeta de descargas que no abres desde hace más de doce meses.",
    riesgo: "medio",
    bytes: 0.7 * GB,
    enCuarentena: false,
  },
  {
    id: "programa",
    titulo: "Datos de un programa sin usar",
    consecuencia: "Podría afectar a un programa",
    detalle: "Información que guarda un programa que no abres desde hace meses. Al restaurarlo vuelve todo como estaba.",
    riesgo: "alto",
    bytes: 0.4 * GB,
    enCuarentena: false,
  },
]

export const cuarentenaInicial: ElementoCuarentena[] = [
  { id: "viejo", nombre: "Copias de seguridad antiguas", fecha: "8 de diciembre", bytes: 0.8 * GB },
]

export const seleccionInicial = ["navegador"]
