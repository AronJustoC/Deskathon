export function formatoBytes(n: number | null): string {
  if (n === null) return "—";

  const GB = 1024 ** 3; // 1073741824
  const MB = 1024 ** 2; // 1048576

  if (n < GB) {
    // Menor de 1 GB, mostrar en MB
    const mb = Math.round(n / MB);
    return `${mb} MB`;
  }

  // Mayor o igual a 1 GB
  const gb = n / GB;
  // Si es entero exacto, mostrar sin decimales; si no, 1 decimal
  if (gb === Math.floor(gb)) {
    return `${gb} GB`;
  }
  return `${gb.toFixed(1)} GB`;
}

export function formatoPorcentaje(n: number): string {
  const porcentaje = Math.round(n * 100);
  return `${porcentaje}%`;
}

export function formatoFecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}
