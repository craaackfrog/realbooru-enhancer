#!/usr/bin/env python3
"""Join src/*.js, in file name order, into dist/realbooru-enhancer.<version>.user.js."""
import pathlib, re, sys

root = pathlib.Path(__file__).parent
code = b''.join(p.read_bytes() for p in sorted((root / 'src').glob('*.js'))).decode('utf-8')

header = re.search(r'^// @version\s+(\S+)', code, re.M).group(1)
const = re.search(r"const VERSION = '([^']+)';", code).group(1)
if header != const:
    sys.exit(f'Version mismatch: @version {header}, VERSION {const}')

out = root / 'dist' / f'realbooru-enhancer.{header}.user.js'
out.write_bytes(code.encode('utf-8'))
# Same file under a name that never changes: the address Tampermonkey checks for updates.
(out.parent / 'realbooru-enhancer.user.js').write_bytes(out.read_bytes())
print(out.relative_to(root))
