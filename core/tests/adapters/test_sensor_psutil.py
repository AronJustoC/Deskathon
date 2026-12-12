import psutil

from companion.adapters.sensor_psutil import PsutilSensor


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
