<?php
declare(strict_types=1);
if(PHP_SAPI!=='cli')exit(1);
require dirname(__DIR__).'/app/core.php';
echo (int)sql("SELECT COUNT(*) FROM staff WHERE role_name='owner' AND otp IS NOT NULL")->fetchColumn();
