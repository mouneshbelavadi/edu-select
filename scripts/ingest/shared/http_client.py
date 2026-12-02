"""Throttled HTTP client (max 1 req/sec per domain, retries with backoff, local cache)."""
import hashlib
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Optional

USER_AGENT = "EduSelectDataIngest/1.0 (+https://github.com/mouneshbelavadi/edu-select)"


class ThrottledHttpClient:
    def __init__(self, cache_dir: Optional[Path] = None, min_interval_sec: float = 1.0, timeout: int = 20):
        self.cache_dir = Path(cache_dir) if cache_dir else None
        if self.cache_dir:
            self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.min_interval = min_interval_sec
        self.timeout = timeout
        self._last_req: dict[str, float] = {}

    def _wait_domain(self, url: str) -> None:
        host = urllib.parse.urlparse(url).netloc.lower()
        now = time.monotonic()
        elapsed = now - self._last_req.get(host, 0.0)
        if elapsed < self.min_interval:
            time.sleep(self.min_interval - elapsed)
        self._last_req[host] = time.monotonic()

    def get(self, url: str, retries: int = 2, use_cache: bool = True) -> Optional[bytes]:
        cache_path = None
        if self.cache_dir and use_cache:
            key = hashlib.sha256(url.encode("utf-8")).hexdigest()[:24]
            cache_path = self.cache_dir / f"{key}.cache"
            if cache_path.exists():
                return cache_path.read_bytes()

        for attempt in range(retries + 1):
            try:
                self._wait_domain(url)
                req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
                with urllib.request.urlopen(req, timeout=self.timeout) as resp:
                    if resp.status >= 400:
                        raise RuntimeError(f"HTTP {resp.status}")
                    data = resp.read()
                    if cache_path:
                        cache_path.write_bytes(data)
                    return data
            except Exception:
                if attempt < retries:
                    time.sleep(1.5 * (2 ** attempt))
                else:
                    return None
        return None
