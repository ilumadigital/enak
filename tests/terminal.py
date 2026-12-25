"""Run locally with python3 tests/terminal.py (pexpect, Bash 4.1+, PHP CLI + Argon2id)."""
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile

import pexpect


def check():
    source = Path(__file__).resolve().parents[1] / "ilumadmin"
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp).resolve()
        if 'public_html' in root.parts:
            raise RuntimeError('Choose a private TMPDIR outside public_html')
        app = root / 'public_html' / 'ilumadmin'
        (app / 'vendor').mkdir(parents=True)
        for file in ('console.sh', 'console.php', 'core.php', 'schema.php'):
            shutil.copyfile(source / file, app / file)
        # Stop at config validation. No real credentials, autoloader or DB.
        (app / 'vendor' / 'autoload.php').touch()
        php = root / 'php'
        php.write_text('#!/bin/sh\nexec "$TEST_PHP" -d disable_functions=exec,shell_exec,proc_open "$@"\n')
        php.chmod(0o700)
        env = dict(os.environ, TEST_PHP=shutil.which('php') or 'php8.4',
                   PATH=str(root) + os.pathsep + os.environ['PATH'])
        cfg = root / '.enak-iluma' / 'config.json'
        secret = '  dummy $% "κενά" \\  '
        for mode in ('blocked', 'cancel', 'hidden'):
            cmd = ['php', 'console.php'] if mode == 'blocked' else ['bash', 'console.sh']
            with pexpect.spawn(cmd[0], cmd[1:] + ['setup'], env=env, cwd=str(app),
                               timeout=5, encoding='utf-8') as term:
                for prompt, answer in [('Host MySQL', 'invalid.example'), ('Όνομα βάσης', 'test'),
                                       ('Χρήστης MySQL', 'example')]:
                    term.expect_exact(prompt)
                    term.sendline(answer)
                if mode == 'blocked':
                    term.expect_exact('bash console.sh')
                    assert 'Κωδικός MySQL' not in term.before
                else:
                    term.expect_exact('Κωδικός MySQL')
                    if mode == 'cancel':
                        term.sendeof()
                    else:
                        term.sendline(secret)
                term.expect(pexpect.EOF)
                assert secret.strip() not in term.before
            assert term.exitstatus == 1
            assert cfg.exists() == (mode == 'hidden')
        config = json.loads(cfg.read_text())
        assert config['db_password'] == secret and config['safe_mode'] is True
        result = subprocess.run(['bash', 'console.sh', 'setup'], cwd=app, env=env,
                                stdin=subprocess.DEVNULL, capture_output=True)
        assert result.returncode == 1 and b'SSH' in result.stderr
        print('PASS restricted PHP CLI, cancellation, hidden input and TTY requirement')


if __name__ == '__main__':
    check()
