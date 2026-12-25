"""Local test-only replacement for sendmail. Pass private mailbox directory as argv[1]."""
import email
import os
import re
import sys
from pathlib import Path

os.umask(0o077)
dest = Path(sys.argv[1]).resolve(strict=True)
if not dest.is_dir() or 'public_html' in dest.parts or dest.stat().st_mode & 0o077:
    sys.exit(1)
mail = email.message_from_bytes(sys.stdin.buffer.read())
addr = mail['To'].strip()
if not re.fullmatch(r'[\w.-]+@example\.invalid',addr):
    sys.exit(1)
code = re.search(rb'\b[0-9]{6}\b', mail.get_payload(decode=True))
if not code:
    sys.exit(1)
with os.fdopen(os.open(dest / addr, os.O_CREAT | os.O_WRONLY | os.O_TRUNC | os.O_NOFOLLOW, 0o600),'wb') as f:
    f.write(code[0])
