#!/usr/bin/env python3
"""Print the sha256 of index.html's inline <script> and check it matches the Content-Security-Policy."""
import base64, hashlib, pathlib, re, sys
s = (pathlib.Path(__file__).resolve().parent.parent / "index.html").read_text()
body = re.search(r"<script>(.*?)</script>", s, re.S).group(1)
h = "sha256-" + base64.b64encode(hashlib.sha256(body.encode()).digest()).decode()
ok = f"'{h}'" in s
print(h, "(matches the CSP)" if ok else "(NOT in the CSP: update index.html)")
sys.exit(0 if ok else 1)
