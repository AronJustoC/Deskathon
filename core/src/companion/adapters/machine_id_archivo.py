"""machine_id persistente en archivo: se crea una vez y no se regenera en silencio."""

from __future__ import annotations

from pathlib import Path
from uuid import UUID, uuid4

RUTA_POR_DEFECTO = Path.home() / ".config" / "companion" / "machine_id"


def cargar_o_crear(ruta: Path | None = None) -> UUID:
    ruta = ruta or RUTA_POR_DEFECTO
    if ruta.exists():
        try:
            return UUID(ruta.read_text().strip())
        except ValueError as exc:
            raise ValueError(f"machine_id inválido en {ruta}: no es un UUID") from exc
    machine_id = uuid4()
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(f"{machine_id}\n")
    return machine_id
