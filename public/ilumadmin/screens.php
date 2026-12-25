<?php
declare(strict_types=1);
function brand(): string {
    return IA_STUDENT?'My<span>ENAK</span>':'ILUM<span>ADMIN</span>';
}
function shell(string $title,string $body,string $class=''): void {
    $app=strip_tags(brand());
    $theme=IA_STUDENT?'#12333d':'#bf1e2e';
    echo '<!doctype html><html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="format-detection" content="telephone=no"><title>'.e($title).' · '.$app.'</title>
        <meta name="theme-color" content="'.$theme.'"><meta name="apple-mobile-web-app-title" content="'.$app.'">
        <link rel="manifest" href="'.APP_ROOT.'app.webmanifest"><link rel="apple-touch-icon" href="'.APP_ROOT.'icon-192.png">
        <link rel="stylesheet" href="'.APP_ROOT.'app.css"><script defer src="'.APP_ROOT.'app.js"></script>
        '.(!IA_STUDENT && isset($_GET['p']) && $_GET['p']==='articles'?'<script defer src="/editor.js"></script>':'').'
        </head><body class="'.$class.(IA_STUDENT?' my':'').'">'.$body.'</body></html>';
}
function loginScreen(string $error): void {
    $p=$_SESSION['pending']??null;
    $title='Σύνδεση';
    $back='<a class="link" href="/">Επιστροφή στην ΕΝΑΚ</a>';
    if ($p && $p['sent']+300<=time()) {unset($_SESSION['pending']); $p=null; $error='Η επιβεβαίωση έληξε. Ξεκίνησε ξανά.';}
    if ($p) {
        $title=$p['super']?'Google Authenticator':'Έλεγξε το email σου';
        $s='<p>'.($p['super']?'Γράψε τον τρέχοντα κωδικό από την εφαρμογή σου.':
            ($p['activate']?'Αν έχει εγκριθεί η εγγραφή σου, θα λάβεις εξαψήφιο κωδικό.':'Σου στείλαμε έναν εξαψήφιο κωδικό.').' Ισχύει για 5 λεπτά.').'</p>'.
            form('verify').input('otp','Εξαψήφιος κωδικός','text','','required inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="one-time-code"');
        if ($p['activate']) {
            $attr='required minlength="15" maxlength="128" autocomplete="new-password"';
            $s.=input('new_password','Νέος κωδικός · 15–128 χαρακτήρες','password','',$attr).input('repeat','Επανάληψη κωδικού','password','',$attr);
        }
        if (!$p['super']) $s.='<label class="tick"><input name="remember" type="checkbox" value="yes">Να θυμάσαι αυτή τη συσκευή</label><small>Επίλεξέ το μόνο σε προσωπική συσκευή. Θα ζητάμε μόνο τον κωδικό σου σε αυτό το πρόγραμμα περιήγησης.</small>';
        $s.=submit('Επιβεβαίωση').'<div class="gate-actions">'.form('cancel').submit('Πίσω','link').
            ($p['super']?'':form('resend').submit('Νέος κωδικός','link')).'</div>';
        $back='';
    } elseif (IA_STUDENT && isset($_GET['activate'])) {
        $title='Ορισμός κωδικού';
        $s='<p>Χρησιμοποίησε το email της εγγραφής σου στη σχολή.</p>'.form('activate').
            input('email','Email εγγραφής','email','','required autocomplete="email"').submit('Αποστολή κωδικού');
        $back='<a class="link" href="/myenak/">Πίσω στη σύνδεση</a>';
    } else {
        $s=form('login').input('email','Email','email','','required autocomplete="username"').
            input('password','Κωδικός','password','','required autocomplete="current-password"').submit('Σύνδεση');
        if (IA_STUDENT) $s.='<a class="link" href="?activate=1">Πρώτη είσοδος ή ξέχασα τον κωδικό μου</a><br>';
    }
    shell($title,'<main class="locked"><div class="brand">'.brand().'</div><div class="over">ΕΝΑΚ / '.
        (IA_STUDENT?'Μαθητές':'Προσωπικό').'</div><h1>'.$title.'</h1>'.($error?'<p role="alert">'.e($error).'</p>':'').$s.$back.'</main>','gate');
}
function securityView(PDO $db,array $u): string {
    if ($u['role']==='super') return block('Google Authenticator','<p>Η επιβεβαίωση με Authenticator είναι υποχρεωτική σε κάθε σύνδεση του Super Admin.</p>');
    $data=[];
    foreach (deviceList($db,$u) as $d) {
        $data[]=[e($d['label']).(hash_equals($d['token_hash'],deviceHash())?'<small>Αυτή η συσκευή</small>':''),fmt($d['seen_at'].' UTC'),
            form('forget',['id'=>$d['id']]).submit('Ανάκληση','plain')];
    }
    return block('Αποθηκευμένες συσκευές','<p>Η απομνημόνευση ισχύει σε κάθε πρόγραμμα περιήγησης χωριστά. Μετά την ανάκληση θα ζητηθεί κωδικός email στην επόμενη σύνδεση.</p>'.
        table(['Συσκευή','Τελευταία σύνδεση','Πρόσβαση'],$data,'Δεν έχεις αποθηκευμένες συσκευές.'));
}
