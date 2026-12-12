"""Ventana deslizante pura: sin I/O ni reloj propio; el llamador pasa el tiempo."""

from __future__ import annotations

from collections import deque


class Ventana:
    """Muestras (t, valor). Dice si durante `duracion_s` todas superaron `umbral`."""

    def __init__(
        self, duracion_s: float, umbral: float, hueco_max_s: float | None = None
    ) -> None:
        self._duracion_s = duracion_s
        self._umbral = umbral
        self._hueco_max_s = hueco_max_s
        self._muestras: deque[tuple[float, float]] = deque()

    def agregar(self, t: float, valor: float) -> None:
        # Un hueco mayor que hueco_max_s significa que no hubo muestreo continuo:
        # la racha no se puede afirmar, así que se reinicia.
        if (
            self._hueco_max_s is not None
            and self._muestras
            and t - self._muestras[-1][0] > self._hueco_max_s
        ):
            self._muestras.clear()
        self._muestras.append((t, valor))
        # Se conserva una muestra ancla en o antes de t - duracion: marca el inicio
        # de la ventana y permite que la cobertura llegue a duracion_s.
        while len(self._muestras) > 1 and self._muestras[1][0] <= t - self._duracion_s:
            self._muestras.popleft()

    def cubierta(self) -> bool:
        """La primera muestra tiene al menos `duracion_s` de antigüedad."""
        if not self._muestras:
            return False
        return self._muestras[-1][0] - self._muestras[0][0] >= self._duracion_s

    def sostenida(self) -> bool:
        """Cobertura suficiente y todas las muestras estrictamente sobre el umbral."""
        return self.cubierta() and all(v > self._umbral for _, v in self._muestras)
