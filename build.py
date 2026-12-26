#!/usr/bin/env python3
"""Join src/*.js, in file name order, into dist/realbooru-enhancer.<version>.user.js."""
import hashlib, pathlib, re, sys

root = pathlib.Path(__file__).parent
code = b''.join(p.read_bytes() for p in sorted((root / 'src').glob('*.js'))).decode('utf-8')

header = re.search(r'^// @version\s+(\S+)', code, re.M).group(1)
const = re.search(r"const VERSION = '([^']+)';", code).group(1)
if header != const:
    sys.exit(f'Version mismatch: @version {header}, VERSION {const}')

# The shared UI is a copy: a hand edit would be lost with the next update.
stamp, ui = (root / 'src' / '02-enhancer-ui.js').read_bytes().split(b'\n', 1)
if hashlib.sha256(ui).hexdigest().encode() not in stamp:
    sys.exit('src/02-enhancer-ui.js was edited by hand. Change the enhancer-ui repo and copy its build here.')

out = root / 'dist' / f'realbooru-enhancer.{header}.user.js'
out.write_bytes(code.encode('utf-8'))
# Same file under a name that never changes: the address Tampermonkey checks for updates.
(out.parent / 'realbooru-enhancer.user.js').write_bytes(out.read_bytes())
print(out.relative_to(root))
