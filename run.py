"""Launch HUST Pathfinder web server cleanly from any working directory."""

from __future__ import annotations

import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

import uvicorn  # noqa: E402


def _configure_console_utf8() -> None:
    """Safely configure stdout/stderr for UTF-8 on Windows cp1252 consoles."""
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:  # noqa: BLE001
                pass


def main() -> None:
    _configure_console_utf8()
    host = os.environ.get("HUST_PATHFINDER_HOST", "127.0.0.1")
    port = int(os.environ.get("HUST_PATHFINDER_PORT", "8000"))
    print(f"[HUST Pathfinder] Server dang khoi chay tai http://{host}:{port} (Ctrl+C de dung)")
    uvicorn.run("backend.main:app", host=host, port=port, reload=False)


if __name__ == "__main__":
    main()
