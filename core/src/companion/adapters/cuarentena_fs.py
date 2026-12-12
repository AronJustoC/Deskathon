"""Adaptador de cuarentena respaldado por el sistema de archivos."""

from __future__ import annotations

import errno
import json
import os
import platform
import shutil
import tempfile
import threading
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

from companion.application.errores import ErrorAplicacion
from companion.application.ports import EntradaCuarentena
from companion.contract.api_v1 import CodigoError


def raiz_cuarentena_por_defecto(
    home: Path | None = None, sistema: str | None = None
) -> Path:
    home = home or Path.home()
    sistema = sistema or platform.system()
    if sistema == "Linux":
        return Path(os.environ.get("XDG_DATA_HOME", home / ".local/share")) / (
            "companion/cuarentena"
        )
    if sistema == "Windows":
        return Path(os.environ.get("LOCALAPPDATA", home / "AppData/Local")) / (
            "companion/cuarentena"
        )
    if sistema == "Darwin":
        return home / "Library/Application Support/companion/cuarentena"
    return home / ".local/share/companion/cuarentena"


class FsQuarantine:
    """Mueve elementos a una cuarentena persistente sin exponer operaciones de borrado."""

    def __init__(self, raiz: Path | str) -> None:
        self._raiz = Path(raiz)
        self._lock = threading.Lock()

    def raiz(self) -> str:
        return os.path.realpath(self._raiz)

    def destino(self, plan_id: str, rec_id: str) -> str:
        return str(Path(self.raiz()) / plan_id / rec_id)

    @property
    def _registro_path(self) -> Path:
        return Path(self.raiz()) / "registro.json"

    def _leer_registro(self) -> list[dict[str, object]]:
        path = self._registro_path
        if not path.exists():
            return []
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if not isinstance(data, list) or any(
                not isinstance(item, dict) for item in data
            ):
                raise ValueError("el registro debe ser una lista de objetos")
            return data
        except (OSError, UnicodeError, json.JSONDecodeError, ValueError) as exc:
            raise ErrorAplicacion(
                CodigoError.ACCESO_DENEGADO,
                f"No se pudo leer el registro de cuarentena: {exc}",
            ) from exc

    def _escribir_registro(self, entries: list[dict[str, object]]) -> None:
        root = Path(self.raiz())
        root.mkdir(parents=True, exist_ok=True)
        tmp_path: str | None = None
        try:
            with tempfile.NamedTemporaryFile(
                mode="w",
                encoding="utf-8",
                dir=root,
                prefix="registro-",
                suffix=".tmp",
                delete=False,
            ) as tmp:
                tmp_path = tmp.name
                json.dump(entries, tmp, ensure_ascii=False, separators=(",", ":"))
                tmp.flush()
                os.fsync(tmp.fileno())
            os.replace(tmp_path, self._registro_path)
        except BaseException:
            if tmp_path is not None:
                try:
                    os.unlink(tmp_path)
                except FileNotFoundError:
                    pass
            raise

    @staticmethod
    def _medir(path: Path) -> tuple[int, int]:
        """Devuelve cantidad de archivos y bytes, sin seguir enlaces simbólicos."""
        info = path.lstat()
        if not path.is_dir() or path.is_symlink():
            return (1, info.st_size if path.is_file() and not path.is_symlink() else 0)
        files = 0
        total = 0
        for current, dirs, names in os.walk(path, followlinks=False):
            current_path = Path(current)
            for name in list(dirs):
                candidate = current_path / name
                if candidate.is_symlink():
                    dirs.remove(name)
                    files += 1
            for name in names:
                candidate = current_path / name
                child_info = candidate.lstat()
                files += 1
                if not candidate.is_symlink() and candidate.is_file():
                    total += child_info.st_size
        return files, total

    @staticmethod
    def _crear_copia(origen: Path, destino: Path) -> None:
        if origen.is_symlink():
            os.symlink(os.readlink(origen), destino)
        elif origen.is_dir():
            shutil.copytree(origen, destino, symlinks=True)
        else:
            shutil.copy2(origen, destino, follow_symlinks=False)

    @staticmethod
    def _retirar_origen(origen: Path) -> None:
        if origen.is_symlink() or not origen.is_dir():
            origen.unlink()
        else:
            shutil.rmtree(origen)

    def _transferir(self, origen: Path, destino: Path, tamano_bytes: int) -> None:
        destino.parent.mkdir(parents=True, exist_ok=True)
        distinto_volumen = os.stat(origen).st_dev != os.stat(destino.parent).st_dev
        if not distinto_volumen:
            shutil.move(str(origen), str(destino))
            return
        if shutil.disk_usage(destino.parent).free < tamano_bytes:
            raise ErrorAplicacion(
                CodigoError.FUERA_DE_DISCO,
                "Espacio insuficiente para mover el elemento",
            )
        esperado = self._medir(origen)
        try:
            self._crear_copia(origen, destino)
            if self._medir(destino) != esperado:
                raise OSError("La copia no coincide con el origen")
            self._retirar_origen(origen)
        except OSError as exc:
            if os.path.lexists(destino):
                if destino.is_symlink() or not destino.is_dir():
                    destino.unlink()
                else:
                    shutil.rmtree(destino)
            if exc.errno == errno.ENOSPC:
                raise ErrorAplicacion(
                    CodigoError.FUERA_DE_DISCO,
                    "Espacio insuficiente al copiar el elemento",
                ) from exc
            if isinstance(exc, PermissionError):
                raise ErrorAplicacion(
                    CodigoError.ACCESO_DENEGADO, f"Acceso denegado: {exc}"
                ) from exc
            raise

    def mover(self, origen: str, destino: str) -> EntradaCuarentena:
        with self._lock:
            origen_p = Path(origen)
            destino_p = Path(destino)
            if not os.path.lexists(origen_p):
                raise ErrorAplicacion(
                    CodigoError.PLAN_NO_ENCONTRADO,
                    f"No se encontró el origen: {origen}",
                )
            _, tamano_bytes = self._medir(origen_p)
            try:
                self._transferir(origen_p, destino_p, tamano_bytes)
            except PermissionError as exc:
                raise ErrorAplicacion(
                    CodigoError.ACCESO_DENEGADO, f"Acceso denegado: {exc}"
                ) from exc
            entrada = EntradaCuarentena(
                id_cuarentena=f"q-{uuid4().hex[:8]}",
                ruta_original=os.path.realpath(origen_p),
                tamano_bytes=tamano_bytes,
                movido_en=datetime.now(UTC),
            )
            try:
                registro = self._leer_registro()
                registro.append(
                    {
                        "id_cuarentena": entrada.id_cuarentena,
                        "ruta_original": entrada.ruta_original,
                        "tamano_bytes": entrada.tamano_bytes,
                        "movido_en": entrada.movido_en.isoformat(),
                        "ruta_cuarentena": str(destino_p),
                    }
                )
                self._escribir_registro(registro)
            except BaseException:
                if os.path.lexists(destino_p) and not os.path.lexists(origen_p):
                    origen_p.parent.mkdir(parents=True, exist_ok=True)
                    shutil.move(str(destino_p), str(origen_p))
                raise
            return entrada

    @staticmethod
    def _objetivo_restauracion(entrada: dict[str, object]) -> Path:
        original = Path(str(entrada["ruta_original"]))
        cuarentena = Path(str(entrada["ruta_cuarentena"]))
        if not os.path.lexists(original):
            return original
        es_directorio = cuarentena.is_dir() and not cuarentena.is_symlink()
        if es_directorio or not original.suffix:
            base, suffix = original.name, ""
        else:
            base, suffix = original.stem, original.suffix
        candidate = original.with_name(f"{base} (restaurado){suffix}")
        n = 2
        while os.path.lexists(candidate):
            candidate = original.with_name(f"{base} (restaurado {n}){suffix}")
            n += 1
        return candidate

    def restaurar(self, id_cuarentena: str) -> str:
        with self._lock:
            registro = self._leer_registro()
            idx = next(
                (
                    i
                    for i, item in enumerate(registro)
                    if item.get("id_cuarentena") == id_cuarentena
                ),
                None,
            )
            if idx is None:
                raise ErrorAplicacion(
                    CodigoError.ELEMENTO_NO_ENCONTRADO,
                    f"Elemento en cuarentena no encontrado: {id_cuarentena}",
                    {"id_cuarentena": id_cuarentena},
                )
            entrada = registro[idx]
            origen = Path(str(entrada["ruta_cuarentena"]))
            if not Path(os.path.realpath(origen)).is_relative_to(self.raiz()):
                raise ErrorAplicacion(
                    CodigoError.ACCESO_DENEGADO,
                    "Ruta de cuarentena fuera de la raíz de cuarentena",
                )
            objetivo = self._objetivo_restauracion(entrada)
            if not os.path.lexists(origen):
                raise ErrorAplicacion(
                    CodigoError.ELEMENTO_NO_ENCONTRADO,
                    f"No existe el elemento en cuarentena: {id_cuarentena}",
                )
            _, size = self._medir(origen)
            try:
                self._transferir(origen, objetivo, size)
            except PermissionError as exc:
                raise ErrorAplicacion(
                    CodigoError.ACCESO_DENEGADO, f"Acceso denegado: {exc}"
                ) from exc
            actualizados = registro[:idx] + registro[idx + 1 :]
            try:
                self._escribir_registro(actualizados)
            except BaseException:
                if os.path.lexists(objetivo) and not os.path.lexists(origen):
                    origen.parent.mkdir(parents=True, exist_ok=True)
                    shutil.move(str(objetivo), str(origen))
                raise
            return str(objetivo)

    @staticmethod
    def _indice(registro: list[dict[str, object]], id_cuarentena: str) -> int:
        idx = next(
            (
                i
                for i, item in enumerate(registro)
                if item.get("id_cuarentena") == id_cuarentena
            ),
            None,
        )
        if idx is None:
            raise ErrorAplicacion(
                CodigoError.ELEMENTO_NO_ENCONTRADO,
                f"Elemento en cuarentena no encontrado: {id_cuarentena}",
                {"id_cuarentena": id_cuarentena},
            )
        return idx

    def _retirar(self, entrada: dict[str, object]) -> None:
        """Borra el elemento de cuarentena. Nunca sigue enlaces ni sale de la raíz."""
        cuarentena = Path(str(entrada["ruta_cuarentena"]))
        # Un nombre `..` o `.` no se resuelve con is_relative_to: se rechaza.
        if cuarentena.name in ("", ".", ".."):
            raise ErrorAplicacion(
                CodigoError.ACCESO_DENEGADO,
                "Ruta de cuarentena fuera de la raíz de cuarentena",
            )
        # El padre se resuelve, el nombre no: un enlace dentro de la cuarentena
        # se borra como enlace, sin tocar su destino.
        real = Path(os.path.realpath(cuarentena.parent)) / cuarentena.name
        raiz = Path(self.raiz())
        if real == raiz or not real.is_relative_to(raiz):
            raise ErrorAplicacion(
                CodigoError.ACCESO_DENEGADO,
                "Ruta de cuarentena fuera de la raíz de cuarentena",
            )
        if cuarentena.is_symlink() or cuarentena.is_file():
            cuarentena.unlink()
        elif cuarentena.is_dir():
            shutil.rmtree(cuarentena)

    def eliminar(self, id_cuarentena: str) -> int:
        with self._lock:
            registro = self._leer_registro()
            idx = self._indice(registro, id_cuarentena)
            entrada = registro[idx]
            self._retirar(entrada)
            self._escribir_registro(registro[:idx] + registro[idx + 1 :])
            return int(str(entrada["tamano_bytes"]))

    def vaciar(self) -> tuple[int, int]:
        with self._lock:
            pendientes = self._leer_registro()
            eliminados = 0
            bytes_liberados = 0
            try:
                while pendientes:
                    entrada = pendientes[0]
                    self._retirar(entrada)
                    eliminados += 1
                    bytes_liberados += int(str(entrada["tamano_bytes"]))
                    pendientes.pop(0)
            finally:
                # Si algo falla a medias, el registro sigue listando lo que queda.
                self._escribir_registro(pendientes)
            return eliminados, bytes_liberados

    def listar(self) -> list[EntradaCuarentena]:
        with self._lock:
            return [
                EntradaCuarentena(
                    id_cuarentena=str(item["id_cuarentena"]),
                    ruta_original=str(item["ruta_original"]),
                    tamano_bytes=int(item["tamano_bytes"]),
                    movido_en=datetime.fromisoformat(str(item["movido_en"])),
                )
                for item in self._leer_registro()
            ]
