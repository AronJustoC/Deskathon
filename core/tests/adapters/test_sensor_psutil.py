import contextlib

import psutil

from companion.adapters import sensor_psutil
from companion.adapters.sensor_psutil import PsutilSensor
from companion.application.ports import SensorPort


class FakeProc:
    def __init__(self, pid, ct=1.0, denied=False):
        self.pid, self.ct, self.denied = pid, ct, denied
        self.calls = 0

    def __eq__(self, o):
        return (self.pid, self.ct) == (o.pid, o.ct)

    def __hash__(self):
        return hash((self.pid, self.ct))

    def oneshot(self):
        import contextlib

        return contextlib.nullcontext()

    def name(self):
        if self.denied:
            raise psutil.AccessDenied(self.pid)
        return f"p{self.pid}"

    def cpu_percent(self, interval=None):
        self.calls += 1
        return 5.0

    def memory_info(self):
        return type("M", (), {"rss": 10})()

    def create_time(self):
        return self.ct


def test_total_incluye_access_denied(monkeypatch):
    procs = [FakeProc(1), FakeProc(2, denied=True)]
    monkeypatch.setattr(psutil, "process_iter", lambda: iter(procs))
    r = PsutilSensor().procesos_top(5)
    assert r.total == 2
    assert len(r.top) == 1


def test_primera_cpu_tras_init_no_es_none(monkeypatch):
    monkeypatch.setattr(psutil, "cpu_count", lambda logical=True: 4)
    monkeypatch.setattr(psutil, "cpu_percent", lambda interval=None: 12.0)
    assert PsutilSensor().cpu().porcentaje == 12.0


def test_fallo_del_cebado_no_rompe_init(monkeypatch):
    def falla(interval=None):
        raise psutil.Error("sin acceso")

    monkeypatch.setattr(psutil, "cpu_percent", falla)
    assert PsutilSensor().cpu().razon == "no_disponible"


def test_pid_reciclado_no_hereda_muestra(monkeypatch):
    sensor = PsutilSensor()
    monkeypatch.setattr(psutil, "process_iter", lambda: iter([FakeProc(1, ct=1.0)]))
    sensor.procesos_top(5)
    nuevo = FakeProc(1, ct=2.0)
    monkeypatch.setattr(psutil, "process_iter", lambda: iter([nuevo]))
    p = sensor.procesos_top(5).top[0]
    assert p.cpu_porcentaje is None
    assert p.razon_cpu == "sin_muestra_previa"


class FakeDet:
    def __init__(self, pid, status="running", ppid=1, uss=None, rss=10, denied=False):
        self.pid, self._status, self._ppid = pid, status, ppid
        self._uss, self._rss, self._denied = uss, rss, denied

    def oneshot(self):
        return contextlib.nullcontext()

    def name(self):
        if self._denied:
            raise psutil.AccessDenied(self.pid)
        return f"p{self.pid}"

    def status(self):
        return self._status

    def ppid(self):
        return self._ppid

    def memory_info(self):
        return type("M", (), {"rss": self._rss})()

    def memory_full_info(self):
        if self._uss is None:
            raise NotImplementedError
        return type("M", (), {"uss": self._uss})()


def test_uss_fallback_en_windows(monkeypatch):
    monkeypatch.setattr(psutil, "process_iter", lambda: iter([FakeDet(1, rss=99)]))
    (d,) = PsutilSensor().procesos_detalle()
    assert (d.memoria_bytes, d.es_uss) == (99, False)


def test_uss_se_usa_cuando_existe(monkeypatch):
    monkeypatch.setattr(psutil, "process_iter", lambda: iter([FakeDet(1, uss=7)]))
    (d,) = PsutilSensor().procesos_detalle()
    assert (d.memoria_bytes, d.es_uss) == (7, True)


def test_zombi_reporta_ppid(monkeypatch):
    z = FakeDet(5, status=psutil.STATUS_ZOMBIE, ppid=42)
    monkeypatch.setattr(psutil, "process_iter", lambda: iter([z]))
    (d,) = PsutilSensor().procesos_detalle()
    assert d.zombi and d.pid_padre == 42


def test_acceso_denegado_por_proceso_se_omite(monkeypatch):
    procs = [FakeDet(1, uss=3), FakeDet(2, denied=True)]
    monkeypatch.setattr(psutil, "process_iter", lambda: iter(procs))
    assert [d.pid for d in PsutilSensor().procesos_detalle()] == [1]


def test_swap_con_porcentaje(monkeypatch):
    s = type("S", (), {"used": 1, "total": 4, "percent": 25.0})()
    monkeypatch.setattr(psutil, "swap_memory", lambda: s)
    r = PsutilSensor().swap()
    assert (r.usado_bytes, r.total_bytes, r.porcentaje) == (1, 4, 25.0)


def test_psi_ausente_devuelve_none(monkeypatch, tmp_path):
    monkeypatch.setattr(sensor_psutil, "_PSI_DIR", tmp_path / "no-existe")
    assert PsutilSensor().psi() is None


def test_psi_parsea_avg10_avg60(monkeypatch, tmp_path):
    monkeypatch.setattr(sensor_psutil, "_PSI_DIR", tmp_path)
    (tmp_path / "memory").write_text(
        "some avg10=1.50 avg60=2.50 avg300=0.00 total=100\n"
        "full avg10=0.50 avg60=0.75 avg300=0.00 total=50\n"
    )
    r = PsutilSensor().psi()["memoria"]
    assert (r.some_avg10, r.some_avg60, r.full_avg10, r.full_avg60) == (
        1.5,
        2.5,
        0.5,
        0.75,
    )
    assert "cpu" not in PsutilSensor().psi()


def test_zram_sin_dispositivos(monkeypatch, tmp_path):
    monkeypatch.setattr(sensor_psutil, "_SYS_BLOCK", tmp_path)
    assert PsutilSensor().zram() == []


def test_zram_detecta_dispositivo_con_tamano(monkeypatch, tmp_path):
    monkeypatch.setattr(sensor_psutil, "_SYS_BLOCK", tmp_path)
    (tmp_path / "zram0").mkdir()
    (tmp_path / "zram0" / "disksize").write_text("1024\n")
    (tmp_path / "zram1").mkdir()
    (tmp_path / "zram1" / "disksize").write_text("0\n")
    assert [z.nombre for z in PsutilSensor().zram()] == ["zram0"]


def test_psutil_sensor_satisface_sensor_port():
    # mypy falla aquí si PsutilSensor deja de cumplir el puerto
    sensor: SensorPort = PsutilSensor()
    assert sensor
