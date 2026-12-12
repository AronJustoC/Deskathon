"""Errores de aplicación con códigos definidos por el contrato de la API."""

from companion.contract.api_v1 import CodigoError


class ErrorAplicacion(Exception):
    def __init__(
        self,
        codigo: CodigoError,
        mensaje: str,
        detalle: dict[str, object] | None = None,
    ) -> None:
        self.codigo = codigo
        self.mensaje = mensaje
        self.detalle = dict(detalle) if detalle is not None else {}
        super().__init__(mensaje)
