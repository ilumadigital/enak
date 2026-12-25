# Ιδιωτική δοκιμή σε Hostinger

Για το συγκεκριμένο enak.iluma.gr δες πρώτα τον [οδηγό subdomain](iluma.md). Το παρόν αφορά χωριστό ιδιωτικό staging.

Η πρόβα έγινε σε τοπικό Apache με HTTPS. Το πραγματικό πακέτο Hostinger δεν έχει ελεγχθεί. Η ILUMA χειρίζεται το hosting, το Git και το auto redeploy. Κράτησε το enak.gr, το υπάρχον WordPress και τη βάση του απολύτως χωριστά. Χρησιμοποίησε μόνο συνθετικά στοιχεία.

## Πριν την εγκατάσταση

- Επίλεξε απομονωμένο δοκιμαστικό hostname με έγκυρο TLS, χωριστή βάση utf8mb4 InnoDB και χωριστό ιδιωτικό χώρο. Έλεγξε SSH ή αντίστοιχη διαδικασία για CLI, cron, PHP 8.3+ σε web και CLI, PDO MySQL, sodium, Argon2id, fileinfo, ctype, sessions, cURL, DOM και XMLReader. Δοκιμάστηκε MariaDB 11.8.9.
- Έλεγξε τη δυνατότητα να δείχνει το document root αποκλειστικά στο current/public με rewrite και απενεργοποιημένη προβολή καταλόγου. Σε Apache απαιτείται ανάγνωση του public/.htaccess. Σε άλλο server δοκίμασε ισοδύναμους κανόνες. Εξασφάλισε διέλευση του HTTP Basic Authorization στην PHP. Εξαίρεσε το hostname από cache και από καταγραφή query strings, cookies, headers και POST.
- Αν το πακέτο περιορίζει το root ή τα symlinks, σταμάτησε την ενεργοποίηση μέχρι να επαληθευτεί ισοδύναμη ιδιωτική διάταξη. Μην κάνεις clone του repo στο public_html. Το δημόσιο Git δεν περιλαμβάνει το ιδιωτικό υλικό ή το vendor.

## Παραγωγή υποψήφιας έκδοσης

Σε έμπιστο Linux με Git, Composer 2 και PHP χρησιμοποίησε ελεγμένο πλήρες commit SHA από το main. Μετά το pull, έλεγξε ότι το HEAD ταυτίζεται με την έκδοση που παρέλαβες. Το RELEASE_ROOT είναι υπάρχων ιδιωτικός κατάλογος εκτός checkout. Το COMPOSER_BIN μπορεί να δείχνει σε εκτελέσιμο Composer. Το script απαιτεί νέο προορισμό. Αποτυχημένη κατασκευή δεν προωθείται.

```bash
REVISION=$(git rev-parse --verify HEAD)
candidate="$RELEASE_ROOT/$REVISION"
bash bin/release.sh "$REVISION" "$candidate"
cd "$candidate"
sha256sum --quiet -c MANIFEST.sha256
```

Μεταφορά ολόκληρου του καταλόγου μαζί με τα κρυφά αρχεία μέσω ιδιωτικού καναλιού. Επιβεβαίωσε ξανά το manifest από το εμπιστευμένο build, το REVISION και τις απαιτήσεις της PHP του host. Κράτα ιδιωτικά τον κώδικα και τις εξαρτήσεις. Μόνο το public χρειάζεται δημόσια δρομολόγηση.

## Ρυθμίσεις και πρώτη εκκίνηση

1. Πέρασε στο PHP runtime και στα CLI jobs τις ίδιες μεταβλητές από το [.env.example](../.env.example). Δεν φορτώνεται αυτόματα αρχείο .env. Χρησιμοποίησε ENAK_ENV=staging και ENAK_ORIGIN με πλήρες https hostname χωρίς τελική κάθετο ή port. Το ENAK_STAGE_HASH είναι αποτέλεσμα password_hash με PASSWORD_DEFAULT από μοναδικό ισχυρό κωδικό. Το όνομα Basic είναι preview. Φύλαξε τον κωδικό σε διαχειριστή μυστικών. Η πρόσβαση διαχειριστή χρειάζεται επιπλέον δικό της κωδικό και MFA.
2. Όρισε ENAK_DSN, ENAK_USER, ENAK_PASSWORD, ENAK_KEY και μόνιμο ENAK_STORAGE όπως στο [README](../README.md). Το κλειδί και ο ιδιωτικός κατάλογος 0700 μένουν σταθερά μεταξύ εκδόσεων. Κράτα κενό το ENAK_PAYMENTS και όλες τις μεταβλητές XPAY. Απενεργοποίησε το display_errors.
3. Εκτέλεσε από τον ιδιωτικό κατάλογο της νέας έκδοσης, ποτέ με --fixtures. Η δημιουργία owner γίνεται μία φορά σε ιδιωτικό τερματικό χωρίς καταγραφή. Φύλαξε αμέσως το URI στο authenticator.

```bash
php bin/install.php
php bin/media.php --import "$APPROVED_MEDIA_DIR"
read -rs -p 'Κωδικός διαχειριστή ' staff_password
printf '%s\n' "$staff_password" | php bin/staff.php operator owner
unset staff_password
php bin/preflight.php
php bin/media.php
php bin/reconcile.php
```

4. Με επιτυχία σε κάθε έλεγχο, επίλεξε το release στον απομονωμένο host. Επιβεβαίωσε ότι το current δείχνει στο σωστό REVISION, ανανέωσε PHP realpath cache και OPcache με την υποστηριζόμενη μέθοδο του host. Απαίτησε 401 χωρίς κωδικό σε /, /ilumadmin/ και /media/ENAK.png. Απαίτησε 403 ή 404 σε /.env, /app/core.php, /bin/install.php και /vendor/autoload.php. Έλεγξε HTTPS και noindex, Secure και HttpOnly στο cookie, EL/EN, είσοδο με MFA και έλεγχο κράτησης με συνθετικό τμήμα και διεύθυνση .test. Χωρίς ρύθμιση πληρωμών η ροή σταματά πριν από τη δέσμευση.
5. Ρύθμισε από το ιδιωτικό περιβάλλον του cron την εντολή php /απόλυτη/διαδρομή/current/bin/reconcile.php ανά λεπτό εφόσον υποστηρίζεται. Παρακολούθησε κωδικό εξόδου και αποτυχίες. Ο έλεγχος [Nexi](nexi.md) απαιτεί χωριστή ενεργοποίηση. Δεν υπάρχει αποστολή SMTP.

## Αλλαγή και επιστροφή

Πάρε [αντίγραφα](operations.md), διατήρησε την προηγούμενη έκδοση και εφάρμοσε μόνο συμβατές προσθήκες σχήματος. Επανάλαβε το install, preflight και media χωρίς νέα δημιουργία λογαριασμού. Έλεγξε τη νέα έκδοση πριν από την αλλαγή. Σε αποτυχία επανάφερε τον δείκτη στην προηγούμενη συμβατή έκδοση κρατώντας την τρέχουσα βάση και αποθήκευση. Επανέλεγξε τις εγγραφές που προστέθηκαν ενδιάμεσα.

Το tests/upgrade.sh δέχεται δύο commits, παλιό και νέο. Απαιτεί ξεχωριστή άδεια βάση με κατάληξη _test στο 127.0.0.1, ENAK_ENV=staging, ENAK_ORIGIN=https://localhost, ενεργό hash, άδειο storage, APPROVED_MEDIA_DIR και απενεργοποιημένες πληρωμές. Αν δοθεί LOOPBACK_PROBE, καλεί το συγκεκριμένο έμπιστο τοπικό Bash script με όρισμα το τρέχον public σε κάθε αλλαγή. Στην πρόβα το script σήκωσε τοπικό TLS Apache και έτρεξε το tests/staging.py με προσωρινά STAGE_CERT και STAGE_SECRET. Το προεπιλεγμένο τεστ ελέγχει βάση και αρχεία χωρίς web server.
