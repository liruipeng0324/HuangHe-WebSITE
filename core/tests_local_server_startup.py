import socket
import subprocess
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]
PROBE_SCRIPT = PROJECT_ROOT / "scripts" / "check-local-server.ps1"
LAUNCHER_SCRIPT = PROJECT_ROOT / "启动网站.cmd"


class _HealthyHandler(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(b"ok")

    def log_message(self, _format, *args):
        del args


def _reserve_free_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def _run_probe(port, timeout_seconds=1):
    return subprocess.run(
        [
            "powershell.exe",
            "-NoProfile",
            "-ExecutionPolicy",
            "Bypass",
            "-File",
            str(PROBE_SCRIPT),
            "-Port",
            str(port),
            "-Url",
            f"http://127.0.0.1:{port}/",
            "-TimeoutSec",
            str(timeout_seconds),
        ],
        cwd=PROJECT_ROOT,
        capture_output=True,
        text=True,
        timeout=timeout_seconds + 5,
        check=False,
    )


class LocalServerProbeTests(unittest.TestCase):
    def test_returns_two_when_port_is_free(self):
        result = _run_probe(_reserve_free_port())

        self.assertEqual(result.returncode, 2, result.stdout + result.stderr)

    def test_returns_zero_when_http_service_is_healthy(self):
        server = ThreadingHTTPServer(("127.0.0.1", 0), _HealthyHandler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            result = _run_probe(server.server_port)
        finally:
            server.shutdown()
            server.server_close()
            thread.join(timeout=2)

        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_returns_three_when_port_listens_without_http_response(self):
        listener = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        listener.bind(("127.0.0.1", 0))
        listener.listen()
        try:
            result = _run_probe(listener.getsockname()[1])
        finally:
            listener.close()

        self.assertEqual(result.returncode, 3, result.stdout + result.stderr)
        self.assertIn("occupied", (result.stdout + result.stderr).lower())


class LocalServerLauncherContractTests(unittest.TestCase):
    def test_launcher_uses_ipv4_loopback_url(self):
        launcher = LAUNCHER_SCRIPT.read_text(encoding="utf-8")

        self.assertIn('set "SITE_URL=http://127.0.0.1:8000/"', launcher)

    def test_launcher_blocks_startup_when_probe_reports_occupied(self):
        launcher = LAUNCHER_SCRIPT.read_text(encoding="utf-8")
        probe_call = '"%SERVER_PROBE%" -Port %SERVER_PORT%'
        start_command = 'start "HuangHe Django Server"'

        self.assertIn(probe_call, launcher)
        self.assertLess(launcher.index(probe_call), launcher.index(start_command))
        self.assertIn('if "%SERVER_STATE%"=="3" goto :port_occupied', launcher)
        self.assertIn(":port_occupied", launcher)

    def test_launcher_allows_five_seconds_for_django_health_checks(self):
        launcher = LAUNCHER_SCRIPT.read_text(encoding="utf-8")

        self.assertEqual(launcher.count("-TimeoutSec 5"), 2)


if __name__ == "__main__":
    unittest.main()
