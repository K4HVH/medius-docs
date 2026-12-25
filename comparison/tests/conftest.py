import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    import tomllib
    from medius_compare.bench import default_config
    _lib = tomllib.loads(default_config().read_text()).get("sim_library")
    if _lib:
        os.environ.setdefault("SIM_LIBRARY", _lib)
except (OSError, ValueError):
    pass

import pytest  # noqa: E402

from medius_compare import engine  # noqa: E402


@pytest.fixture(autouse=True)
def cpu_latency(tmp_path_factory, monkeypatch):
    """A file in place of the kernel's latency request, which takes root."""
    path = tmp_path_factory.mktemp("cpu") / "cpu_dma_latency"
    path.write_bytes(b"")
    monkeypatch.setattr(engine, "CPU_LATENCY", str(path))
    return path
