"""Registro de auditoría en JSON Lines, en el directorio de datos del núcleo."""

from __future__ import annotations

import os
import threading
from pathlib import Path

from pydantic import ValidationError

from companion.adapters.cuarentena_fs import raiz_cuarentena_por_defecto
from companion.contract.liberacion_v1 import EntradaAuditoria


def ruta_auditoria_por_defecto(
    home: Path | None = None, sistema: str | None = None
) -> Path:
    """Junto a la cuarentena (respeta XDG_DATA_HOME): `<datos>/companion/auditoria.jsonl`."""
    return raiz_cuarentena_por_defecto(home, sistema).parent / "auditoria.jsonl"


class AuditoriaJsonl:
    def __init__(self, ruta: Path | str) -> None:
        self._ruta = Path(ruta)
        self._lock = threading.Lock()

    def registrar(self, entrada: EntradaAuditoria) -> None:
        linea = entrada.model_dump_json() + "\n"
        with self._lock:
            self._ruta.parent.mkdir(parents=True, exist_ok=True)
            fd = os.open(self._ruta, os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o600)
            with os.fdopen(fd, "a", encoding="utf-8") as f:
                f.write(linea)

    def ultimas(self, n: int) -> list[EntradaAuditoria]:
        """Las últimas n entradas, la más reciente primero. Líneas corruptas se saltan."""
        with self._lock:
            try:
                lineas = self._ruta.read_text(encoding="utf-8").splitlines()
            except FileNotFoundError:
                return []
        # ponytail: lee el archivo entero; rotar o leer desde el final si crece mucho
        entradas: list[EntradaAuditoria] = []
        for linea in reversed(lineas):
            if len(entradas) >= n:
                break
            try:
                entradas.append(EntradaAuditoria.model_validate_json(linea))
            except ValidationError:
                continue
        return entradas
