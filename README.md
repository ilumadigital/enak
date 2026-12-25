# ΕΝΑΚ · Έκδοση για ιδιωτική αξιολόγηση

## enak.iluma.gr

Η main υποστηρίζει [δίγλωσση προεπισκόπηση](https://enak.iluma.gr/) και [ILUMADMIN](https://enak.iluma.gr/ilumadmin/). Ακολούθησε τις [οδηγίες του subdomain](docs/iluma.md) για την πρώτη ιδιωτική ενεργοποίηση με `bash bin/iluma.sh`. Χωρίς ρύθμιση βάσης εμφανίζονται οι δημόσιες σελίδες μόνο για ανάγνωση. Η έκδοση αυτή δεν ενεργοποιεί δημόσιες συναλλαγές.

## Χωριστό ιδιωτικό staging

Για ιδιωτικό hosting ακολούθησε τον [οδηγό εγκατάστασης](docs/staging.md). Το Git pull φέρνει τον πηγαίο κώδικα. Χρειάζονται επίσης οι εξαρτήσεις Composer, η βάση, οι ιδιωτικές ρυθμίσεις και τα εγκεκριμένα media εκτός Git. Μόνο το `public/` εξυπηρετείται από τον web server. Κράτησε τις πληρωμές κλειστές και την εγκατάσταση χωριστά από το ενεργό site.

## Τοπική εκκίνηση

1. Χρειάζονται PHP 8.3+ με PDO MySQL, sodium, Argon2id, fileinfo, ctype, DOM, XMLReader, cURL και sessions, Composer 2 και κενή βάση InnoDB utf8mb4. Η δοκιμή έγινε με MariaDB 11.8.9 και PHP 8.4.28. Για MySQL 8 απαιτείται χωριστή επαλήθευση.
2. Τοποθέτησε τα ονόματα μεταβλητών από το [.env.example](.env.example) στο περιβάλλον της εφαρμογής. Δεν γίνεται αυτόματη φόρτωση αρχείου. ENAK_ENV=local, ENAK_DSN σε μορφή mysql με host, dbname και charset=utf8mb4. ENAK_USER και ENAK_PASSWORD από ασφαλή διαχείριση μυστικών. ENAK_KEY με 32 τυχαία bytes ως 64 πεζά ψηφία hex. Δημιουργία μία φορά με openssl rand -hex 32 σε ιδιωτικό τερματικό, με φύλαξη χωριστά από τα backups. Αλλαγή χωρίς επανακρυπτογράφηση καθιστά μη αναγνώσιμα τα αρχεία. ENAK_STORAGE απόλυτος, ήδη υπάρχων κατάλογος 0700 εκτός checkout και web root. ENAK_HOLD_MINUTES από 1 έως 60.
3. Εκτέλεσε τα παρακάτω από τη ρίζα του checkout. Στο APPROVED_MEDIA_DIR τοποθέτησε τα οκτώ επιτρεπόμενα για τη συγκεκριμένη χρήση αρχεία με τα ονόματα του [μητρώου](docs/media.csv). Ο εισαγωγέας δέχεται μόνο ακριβή αντιστοίχιση SHA-256. Οι εικόνες δεν διανέμονται στο repository.
4. Δημιούργησε λογαριασμό από ιδιωτικό CLI. Το παράδειγμα χρησιμοποιεί Bash και ζητά κωδικό τουλάχιστον 16 χαρακτήρων. Καταχώρισε το URI στο authenticator ιδιωτικά. Μην καταγράφεις το τερματικό.

```bash
composer install --no-dev --no-interaction
php bin/install.php --fixtures
php bin/media.php --import "$APPROVED_MEDIA_DIR"
read -rs -p 'Κωδικός διαχειριστή ' staff_password
printf '%s\n' "$staff_password" | php bin/staff.php operator owner
unset staff_password
php -S 127.0.0.1:8082 -t public public/index.php
```

Άνοιξε [την αρχική](http://127.0.0.1:8082/) και τη [γραμματεία](http://127.0.0.1:8082/ilumadmin/) σε χωριστά προφίλ. Χρησιμοποίησε μόνο συνθετικά στοιχεία με email στο .test. Η επιλογή --fixtures γράφει μία φορά έξι δοκιμαστικά τμήματα Ιανουαρίου 2027. Οι ώρες, η διαθεσιμότητα και τα ποσά δεν αποτελούν εμπορική δέσμευση. Μετά τη λήξη των ημερομηνιών χρειάζονται νέα τμήματα και ανανέωση των σεναρίων που αναφέρονται σε αυτές.

## Δοκιμές

Σε δεύτερη, άδεια, αναλώσιμη βάση με κατάληξη _test και νέο ξεχωριστό ENAK_STORAGE εκτέλεσε php bin/media.php --import με τα ίδια αρχεία. Χρειάζονται Bash, OpenSSL, Python 3.10+ με playwright, Chromium και ενεργό proc_open στο PHP CLI. Το CHROME μπορεί να δείχνει σε ήδη εγκατεστημένο Chromium. Σταμάτησε πρώτα τον server της θύρας 8082. Το TEST_PHP είναι προαιρετικό απόλυτο μονοπάτι εκτελέσιμου PHP.

```bash
bash tests/rehearsal.sh
```

Η δοκιμή δημιουργεί δεδομένα και δύο τυχαία προστατευμένους λογαριασμούς. Οι εικόνες ελέγχου μένουν στο test-results εκτός Git. Το tests/restore.sh απαιτεί DB_SOURCE, DB_EMPTY, RESTORE_DSN και πρόσβαση CLI με ιδιωτική ρύθμιση client. Δες [αντίγραφα και μετάβαση](docs/operations.md). Δεν εκτελείται αυτόματα workflow από δημόσιο PR.

## Χάρτης παράδοσης

- [Προετοιμασία δοκιμαστικής έκδοσης και δοκιμή αναβάθμισης](docs/staging.md)
- [Οδηγός γραμματείας](docs/office.md)
- [Απογραφή, παραδοχές και υπηρεσίες](docs/audit.md) · [URL](docs/urls.csv) · [Media](docs/media.csv)
- [Hostinger, εγκατάσταση, εισαγωγές, αντίγραφα και rollback](docs/operations.md)
- [Nexi Ελλάδας](docs/nexi.md) · [Αποτελέσματα και περιορισμοί](docs/qa.md)
