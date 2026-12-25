#!/usr/bin/env bash
# Interactive CLI for hosts where PHP cannot run stty. Requires Bash 4.1+.
set +x +a
set -eu
umask 077
if [[ ! -t 0 || ! -t 1 || ! -t 2 ]]; then
    echo 'Άνοιξε ιδιωτικό τερματικό SSH χωρίς ανακατεύθυνση εισόδου ή εξόδου.' >&2
    exit 1
fi
cd -- "$(dirname -- "$0")"
unset -v answer line

# PHP alone decides which values it needs, including on a partially completed setup.
coproc ADMIN { ILUMADMIN_BASH=1 php console.php "$@"; }
pid=$ADMIN_PID
exec {reader}<&"${ADMIN[0]}" {writer}>&"${ADMIN[1]}"
while IFS= read -r line <&"$reader"; do
    case "$line" in
        '@secret '*)
            IFS= read -rs -p "${line#* }  " answer || exit 1
            builtin printf '\n' >&2
            ;;
        '@text '*)
            IFS= read -r -p "${line#* }  " answer || exit 1
            ;;
        *)
            builtin printf '%s\n' "$line"
            continue
            ;;
    esac
    builtin printf '%s\n' "$answer" >&"$writer"
    unset -v answer
done
wait "$pid"
