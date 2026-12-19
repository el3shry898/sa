<?php
// الـ API كله هنا (PHP) — الفرونت بيكلمه على: api/index.php/المسار
ini_set('display_errors', '0'); // ما نطبعش أخطاء PHP جوه الـ JSON
session_start();
header('Content-Type: application/json; charset=utf-8');
require __DIR__ . '/db.php';

const TYPES = ['scholarship', 'expenses', 'books'];

// حساب المالك: محدش غير المالك نفسه يقدر يغيّر دوره أو يعيد تعيين كلمة مروره، ومحدش يقدر يحذفه
const OWNER_EMAIL = 'el3shry80@gmail.com';
function is_owner(?array $row): bool { return !empty($row['email']) && strcasecmp($row['email'], OWNER_EMAIL) === 0; }

// ---------- أدوات مساعدة ----------
function out($data, int $code = 200): void { http_response_code($code); echo json_encode($data, JSON_UNESCAPED_UNICODE); exit; }
function fail(int $code, string $key): void { out(['error' => $key], $code); }
function clean($v, int $max = 500): string { return is_string($v) ? mb_substr(trim($v), 0, $max) : ''; }
function q(string $sql, array $args = []): PDOStatement { $st = db()->prepare($sql); $st->execute($args); return $st; }
function rows(string $sql, array $args = []): array { return q($sql, $args)->fetchAll(); }
function one(string $sql, array $args = []) { return q($sql, $args)->fetch(); }
function count_of(string $sql): int { return (int)one($sql)['c']; }
function need(?array $roles = null): array {
  // بنقرا الدور من القاعدة كل مرة، فتغيير الدور أو حذف المستخدم بيسري فورًا
  $s = $_SESSION['user'] ?? null;
  $row = $s ? one('SELECT id,name,role FROM users WHERE id=?', [$s['id']]) : null;
  if (!$row) { $_SESSION = []; fail(401, 'login_required'); }
  $u = ['id' => (int)$row['id'], 'name' => $row['name'], 'role' => $row['role']];
  if ($roles && !in_array($u['role'], $roles, true)) fail(403, 'forbidden');
  return $u;
}
function login_as(array $row): void {
  session_regenerate_id(true);
  $_SESSION['user'] = ['id' => (int)$row['id'], 'name' => $row['name'], 'role' => $row['role']];
}
function public_user(array $r): array { return ['id' => (int)$r['id'], 'name' => $r['name'], 'email' => $r['email'], 'role' => $r['role']]; }
// ---------- مرفقات الإثبات ----------
const DOC_EXT = ['pdf' => 'application/pdf', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
const MAX_DOC_SIZE = 5242880; // 5 ميجا للملف
const MAX_DOCS = 5;

function upload_root(): string {
  // الملفات بتتخزن جوه مجلد الموقع لكن محمي بـ .htaccess، والوصول ليها بيتم بس من نقطة التحميل بعد التحقق
  $dir = dirname(__DIR__) . '/sanad_files';
  if (!is_dir($dir)) @mkdir($dir, 0700, true);
  $ht = $dir . '/.htaccess';
  if (!is_file($ht)) @file_put_contents($ht, "Require all denied\nDeny from all\n");
  if (!is_file($dir . '/index.html')) @file_put_contents($dir . '/index.html', '');
  return $dir;
}

function files_from_request(): array {
  $f = $_FILES['documents'] ?? null;
  if (!$f) return [];
  if (!is_array($f['name'])) return ($f['error'] === UPLOAD_ERR_NO_FILE) ? [] : [$f];
  $out = [];
  foreach ($f['name'] as $i => $name) {
    if (($f['error'][$i] ?? UPLOAD_ERR_NO_FILE) === UPLOAD_ERR_NO_FILE) continue;
    $out[] = ['name' => $name, 'tmp_name' => $f['tmp_name'][$i], 'size' => $f['size'][$i], 'error' => $f['error'][$i]];
  }
  return $out;
}

function check_document(array $f): array {
  if (($f['error'] ?? UPLOAD_ERR_OK) !== UPLOAD_ERR_OK) fail(400, 'invalid_document');
  if (!is_uploaded_file($f['tmp_name'])) fail(400, 'invalid_document');
  $size = (int)$f['size'];
  if ($size <= 0 || $size > MAX_DOC_SIZE) fail(400, 'document_too_large');
  $ext = strtolower(pathinfo((string)$f['name'], PATHINFO_EXTENSION));
  if (!isset(DOC_EXT[$ext])) fail(400, 'invalid_document');
  $mime = DOC_EXT[$ext];
  if (function_exists('finfo_open')) {
    $fi = finfo_open(FILEINFO_MIME_TYPE);
    $real = $fi ? finfo_file($fi, $f['tmp_name']) : '';
    if ($fi) finfo_close($fi);
    if ($real && !in_array($real, array_values(DOC_EXT), true)) fail(400, 'invalid_document');
    if ($real) $mime = $real;
  }
  return ['ext' => $ext, 'mime' => $mime, 'size' => $size, 'name' => mb_substr(basename((string)$f['name']), 0, 200)];
}

// ---------- الإشعارات ----------
function notify(int $userId, int $requestId, string $kind): void {
  q('INSERT INTO notifications (user_id,request_id,kind) VALUES (?,?,?)', [$userId, $requestId, $kind]);
}

// ---------- صلاحية الوصول لطلب ----------
function can_see_request(array $u, int $requestId): array {
  $req = one('SELECT r.*, o.sponsor_id FROM requests r JOIN opportunities o ON o.id=r.opportunity_id WHERE r.id=?', [$requestId]);
  if (!$req) fail(404, 'not_found');
  $ok = $u['role'] === 'admin'
    || ($u['role'] === 'student' && (int)$req['student_id'] === (int)$u['id'])
    || $u['role'] === 'investigator'
    || ($u['role'] === 'sponsor' && (int)$req['sponsor_id'] === (int)$u['id']);
  if (!$ok) fail(403, 'forbidden');
  return $req;
}

function drop_request_documents(array $requestIds): void {
  if (!$requestIds) return;
  $in = implode(',', array_map('intval', $requestIds));
  $docs = rows("SELECT id,stored_name FROM request_documents WHERE request_id IN ($in)");
  $dir = upload_root();
  foreach ($docs as $d) { $f = $dir . '/' . $d['stored_name']; if (is_file($f)) @unlink($f); }
  // مستندات الزيارات الميدانية كمان
  $vdocs = rows("SELECT doc_stored FROM verifications WHERE request_id IN ($in) AND doc_stored IS NOT NULL");
  foreach ($vdocs as $v) { $f = $dir . '/' . $v['doc_stored']; if (is_file($f)) @unlink($f); }
  q("DELETE FROM request_documents WHERE request_id IN ($in)");
  q("DELETE FROM notifications WHERE request_id IN ($in)");
}

const DOCS_SQL = "(SELECT GROUP_CONCAT(CONCAT(d.id,':',REPLACE(REPLACE(d.original_name,'|','-'),':','-')) SEPARATOR '|') FROM request_documents d WHERE d.request_id=r.id) AS docs";

function with_ints(array $list, array $keys = ['id', 'user_id']): array {
  foreach ($list as &$r) foreach ($keys as $k) if (isset($r[$k])) $r[$k] = (int)$r[$k];
  return $list;
}

// ---------- قراءة الطلب ----------
$body = json_decode(file_get_contents('php://input'), true) ?: [];
// الطلبات اللي فيها مرفقات بتيجي multipart، فبنقرا الحقول من $_POST
if (!empty($_POST)) $body = array_merge($body, $_POST);
$method = $_SERVER['REQUEST_METHOD'];
$uri = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$pos = strpos($uri, 'index.php');
$path = '/' . trim($pos !== false ? substr($uri, $pos + 9) : substr($uri, strpos($uri, '/api') + 4), '/');
function r(string $m, string $re, &$p = null): bool {
  global $method, $path;
  return $method === $m && preg_match('#^' . $re . '$#', $path, $p) === 1;
}

try {
  // ---------- الحسابات ----------
  if (r('POST', '/register')) {
    $name = clean($body['name'] ?? '', 100); $email = strtolower(clean($body['email'] ?? '', 150));
    $password = $body['password'] ?? ''; $role = $body['role'] ?? '';
    if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL) || !in_array($role, ['student', 'sponsor'], true)) fail(400, 'invalid_input');
    if (mb_strlen($password) < 8) fail(400, 'weak_password');
    if (one('SELECT 1 FROM users WHERE email=?', [$email])) fail(409, 'email_taken');
    q('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)', [$name, $email, password_hash($password, PASSWORD_DEFAULT), $role]);
    $user = one('SELECT * FROM users WHERE id=?', [db()->lastInsertId()]);
    login_as($user); out(public_user($user));
  }
  if (r('POST', '/login')) {
    $user = one('SELECT * FROM users WHERE email=?', [strtolower(clean($body['email'] ?? '', 150))]);
    if (!$user || !password_verify($body['password'] ?? '', $user['password_hash'])) fail(401, 'invalid_credentials');
    if (!empty($body['role']) && $body['role'] !== $user['role']) fail(403, 'role_mismatch');
    login_as($user); out(public_user($user));
  }
  if (r('POST', '/logout')) { $_SESSION = []; session_destroy(); out(['ok' => true]); }
  if (r('GET', '/me')) {
    $u = $_SESSION['user'] ?? null;
    $row = $u ? one('SELECT * FROM users WHERE id=?', [$u['id']]) : null;
    out($row ? public_user($row) : null);
  }

  // ---------- فرص الدعم ----------
  if (r('GET', '/opportunities')) {
    // الطلاب والزوار بيشوفوا الفرص المعتمدة بس
    $sql = "SELECT o.*, u.name AS sponsor_name FROM opportunities o LEFT JOIN users u ON u.id=o.sponsor_id WHERE o.status='approved'"; $args = [];
    if (!empty($_GET['type'])) { $sql .= ' AND o.type=?'; $args[] = $_GET['type']; }
    if (!empty($_GET['gov'])) { $sql .= ' AND o.governorate=?'; $args[] = $_GET['gov']; }
    out(with_ints(rows($sql . ' ORDER BY o.id DESC', $args)));
  }
  if (r('POST', '/opportunities')) {
    $u = need(['sponsor', 'admin']);
    $ta = clean($body['title_ar'] ?? '', 150); $te = clean($body['title_en'] ?? '', 150);
    $da = clean($body['desc_ar'] ?? '', 600); $de = clean($body['desc_en'] ?? '', 600);
    $gov = clean($body['governorate'] ?? '', 40);
    if ((!$ta && !$te) || !in_array($body['type'] ?? '', TYPES, true) || !$gov) fail(400, 'invalid_input');
    // فرص الجهات الداعمة بتحتاج موافقة الإدارة، وفرص الإدارة بتتنشر على طول
    $status = $u['role'] === 'admin' ? 'approved' : 'pending';
    q('INSERT INTO opportunities (title_ar,title_en,desc_ar,desc_en,type,governorate,status,sponsor_id) VALUES (?,?,?,?,?,?,?,?)',
      [$ta ?: $te, $te ?: $ta, $da ?: $de, $de ?: $da, $body['type'], $gov, $status, $u['id']]);
    out(['id' => (int)db()->lastInsertId(), 'status' => $status]);
  }

  // ---------- تبادل الكتب والأدوات ----------
  if (r('GET', '/exchange')) {
    $sql = 'SELECT e.*, u.name AS owner_name FROM exchange_offers e JOIN users u ON u.id=e.user_id WHERE 1=1'; $args = [];
    if (!empty($_GET['type'])) { $sql .= ' AND e.type=?'; $args[] = $_GET['type']; }
    if (!empty($_GET['gov'])) { $sql .= ' AND e.governorate=?'; $args[] = $_GET['gov']; }
    out(with_ints(rows($sql . ' ORDER BY e.id DESC', $args)));
  }
  if (r('POST', '/exchange')) {
    $u = need();
    $title = clean($body['title'] ?? '', 150); $gov = clean($body['governorate'] ?? '', 40);
    if (!$title || !in_array($body['type'] ?? '', ['book', 'tool'], true) || !$gov) fail(400, 'invalid_input');
    q('INSERT INTO exchange_offers (user_id,title,type,governorate,description) VALUES (?,?,?,?,?)',
      [$u['id'], $title, $body['type'], $gov, clean($body['description'] ?? '', 600)]);
    out(['id' => (int)db()->lastInsertId()]);
  }
  if (r('DELETE', '/exchange/(\d+)', $m)) {
    $u = need(); $o = one('SELECT * FROM exchange_offers WHERE id=?', [$m[1]]);
    if (!$o) fail(404, 'not_found');
    if ((int)$o['user_id'] !== $u['id'] && $u['role'] !== 'admin') fail(403, 'forbidden');
    q('DELETE FROM exchange_offers WHERE id=?', [$o['id']]); out(['ok' => true]);
  }

  // ---------- تواصل معنا ----------
  if (r('POST', '/contact')) {
    $name = clean($body['name'] ?? '', 100); $email = clean($body['email'] ?? '', 150); $msg = clean($body['message'] ?? '', 2000);
    if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL) || !$msg) fail(400, 'invalid_input');
    q('INSERT INTO messages (name,email,subject,message) VALUES (?,?,?,?)', [$name, $email, clean($body['subject'] ?? '', 100), $msg]);
    out(['ok' => true]);
  }

  // ---------- الطالب ----------
  if (r('POST', '/requests')) {
    $u = need(['student']);
    $opp = one('SELECT id,status FROM opportunities WHERE id=?', [(int)($body['opportunity_id'] ?? 0)]);
    if (!$opp || $opp['status'] !== 'approved') fail(404, 'not_found');
    if (one('SELECT 1 FROM requests WHERE student_id=? AND opportunity_id=?', [$u['id'], $opp['id']])) fail(409, 'duplicate');

    // البيانات الأساسية — كلها مطلوبة
    $full = clean($body['full_name'] ?? '', 100);
    if (mb_strlen($full) < 3) fail(400, 'invalid_name');
    $dobRaw = trim((string)($body['birth_date'] ?? ''));
    $dob = DateTime::createFromFormat('Y-m-d', $dobRaw);
    if (!$dob || $dob->format('Y-m-d') !== $dobRaw) fail(400, 'invalid_birth_date');
    $today = new DateTime('today');
    $age = (int)$dob->diff($today)->y;
    if ($dob > $today || $age < 10 || $age > 100) fail(400, 'invalid_birth_date');
    $reason = clean($body['note'] ?? '', 1000);
    if (mb_strlen($reason) < 10) fail(400, 'invalid_reason');

    // مستندات الإثبات — مطلوبة
    $files = files_from_request();
    if (count($files) < 1) fail(400, 'documents_required');
    if (count($files) > MAX_DOCS) fail(400, 'too_many_documents');
    $checked = [];
    foreach ($files as $f) $checked[] = check_document($f);

    $pdo = db(); $pdo->beginTransaction();
    q('INSERT INTO requests (student_id,full_name,birth_date,opportunity_id,note) VALUES (?,?,?,?,?)',
      [$u['id'], $full, $dobRaw, $opp['id'], $reason]);
    $rid = (int)$pdo->lastInsertId();
    $dir = upload_root();
    $saved = 0;
    foreach ($checked as $i => $c) {
      $stored = bin2hex(random_bytes(16)) . '.' . $c['ext'];
      if (!@move_uploaded_file($files[$i]['tmp_name'], $dir . '/' . $stored)) { $pdo->rollBack(); fail(500, 'upload_failed'); }
      q('INSERT INTO request_documents (request_id,user_id,original_name,stored_name,mime,size) VALUES (?,?,?,?,?,?)',
        [$rid, $u['id'], $c['name'], $stored, $c['mime'], $c['size']]);
      $saved++;
    }
    $pdo->commit();
    out(['id' => $rid, 'documents' => $saved]);
  }
  if (r('GET', '/requests/mine')) {
    $u = need(['student']);
    out(rows('SELECT r.id,r.status,r.decision_note,r.note,r.full_name,r.birth_date,r.created_at,o.title_ar,o.title_en,o.type,o.governorate, ' . DOCS_SQL . '
      FROM requests r JOIN opportunities o ON o.id=r.opportunity_id WHERE r.student_id=? ORDER BY r.id DESC', [$u['id']]));
  }

  // ---------- المستعلم الميداني ----------
  if (r('GET', '/investigator/requests')) {
    $u = need(['investigator']);
    out(rows("SELECT r.id,r.status,r.note,r.full_name,r.birth_date,r.created_at,u.name AS student_name,u.email AS student_email,o.title_ar,o.title_en,o.governorate, " . DOCS_SQL . ",
        v.id AS visit_id, v.visit_date, v.notes, (v.doc_stored IS NOT NULL) AS has_doc
      FROM requests r JOIN users u ON u.id=r.student_id JOIN opportunities o ON o.id=r.opportunity_id
      LEFT JOIN verifications v ON v.id=(SELECT MAX(v2.id) FROM verifications v2 WHERE v2.request_id=r.id)
      WHERE r.status='pending' OR r.id IN (SELECT request_id FROM verifications WHERE investigator_id=?)
      ORDER BY (r.status='pending') DESC, r.id DESC", [$u['id']]));
  }
  // الزيارة الميدانية: المستعلم يسجل تاريخ الزيارة وملاحظاتها ومستندًا اختياريًا — القرار للإدارة
  $visitRoute = r('POST', '/requests/(\d+)/visit', $m);
  $legacyRoute = $visitRoute ? false : r('POST', '/requests/(\d+)/verify', $m);
  if ($visitRoute || $legacyRoute) {
    $u = need(['investigator']); $req = one('SELECT * FROM requests WHERE id=?', [$m[1]]);
    if (!$req) fail(404, 'not_found');
    if (!in_array($req['status'], ['pending', 'visited'], true)) fail(400, 'invalid_input');
    $today = new DateTime('today');
    $visitDate = trim((string)($body['visit_date'] ?? ''));
    if ($visitDate === '' && $legacyRoute) $visitDate = $today->format('Y-m-d');
    $d = DateTime::createFromFormat('Y-m-d', $visitDate);
    if (!$d || $d->format('Y-m-d') !== $visitDate) fail(400, 'invalid_visit_date');
    $d->setTime(0, 0, 0);
    if ($d > $today) fail(400, 'invalid_visit_date');
    $notes = clean($body['notes'] ?? '', 1000);
    if (mb_strlen($notes) < 10) fail(400, 'invalid_visit_notes');
    $files = files_from_request();
    if (count($files) > 1) fail(400, 'too_many_documents');
    $doc = $files ? check_document($files[0]) : null;
    $pdo = db(); $pdo->beginTransaction();
    q('INSERT INTO verifications (request_id,investigator_id,result,visit_date,notes) VALUES (?,?,?,?,?)',
      [$req['id'], $u['id'], 'visited', $visitDate, $notes]);
    $vid = (int)$pdo->lastInsertId();
    if ($doc) {
      $stored = bin2hex(random_bytes(16)) . '.' . $doc['ext'];
      if (!@move_uploaded_file($files[0]['tmp_name'], upload_root() . '/' . $stored)) { $pdo->rollBack(); fail(500, 'upload_failed'); }
      q('UPDATE verifications SET doc_name=?,doc_stored=?,doc_mime=?,doc_size=? WHERE id=?', [$doc['name'], $stored, $doc['mime'], $doc['size'], $vid]);
    }
    q('UPDATE requests SET status=? WHERE id=?', ['visited', $req['id']]);
    $pdo->commit(); out(['ok' => true, 'visit_id' => $vid]);
  }

  // ---------- الجهة الداعمة ----------
  if (r('GET', '/sponsor/opportunities')) { $u = need(['sponsor']); out(rows('SELECT * FROM opportunities WHERE sponsor_id=? ORDER BY id DESC', [$u['id']])); }
  if (r('GET', '/sponsor/requests')) {
    $u = need(['sponsor']);
    out(rows("SELECT r.id,r.status,r.note,r.full_name,r.birth_date,r.created_at,u.name AS student_name,o.title_ar,o.title_en,o.governorate, " . DOCS_SQL . ",
        (SELECT notes FROM verifications v WHERE v.request_id=r.id ORDER BY v.id DESC LIMIT 1) AS notes
      FROM requests r JOIN users u ON u.id=r.student_id JOIN opportunities o ON o.id=r.opportunity_id
      WHERE o.sponsor_id=? AND r.status IN ('verified','approved','declined') ORDER BY r.id DESC", [$u['id']]));
  }
  // القرار بقى للإدارة فقط: الجهة الداعمة تضيف الفرص ولا تعتمد الطلبات

  // ---------- الإدارة ----------
  if (r('GET', '/admin/stats')) {
    need(['admin']);
    out([
      'students' => count_of("SELECT COUNT(*) c FROM users WHERE role='student'"),
      'sponsors' => count_of("SELECT COUNT(*) c FROM users WHERE role='sponsor'"),
      'investigators' => count_of("SELECT COUNT(*) c FROM users WHERE role='investigator'"),
      'opportunities' => count_of("SELECT COUNT(*) c FROM opportunities WHERE status='approved'"),
      'pendingOpps' => count_of("SELECT COUNT(*) c FROM opportunities WHERE status='pending'"),
      'requests' => count_of('SELECT COUNT(*) c FROM requests'),
      'pending' => count_of("SELECT COUNT(*) c FROM requests WHERE status='pending'"),
      'visited' => count_of("SELECT COUNT(*) c FROM requests WHERE status='visited'"),
      'approved' => count_of("SELECT COUNT(*) c FROM requests WHERE status='approved'"),
      'messages' => count_of('SELECT COUNT(*) c FROM messages'),
      'unread' => count_of('SELECT COUNT(*) c FROM messages WHERE is_read=0'),
      'offers' => count_of('SELECT COUNT(*) c FROM exchange_offers'),
    ]);
  }
  if (r('GET', '/admin/users')) { need(['admin']); out(rows('SELECT id,name,email,role,created_at FROM users ORDER BY id DESC')); }
  if (r('POST', '/admin/users')) {
    need(['admin']);
    $name = clean($body['name'] ?? '', 100); $email = strtolower(clean($body['email'] ?? '', 150)); $role = $body['role'] ?? '';
    if (!$name || !filter_var($email, FILTER_VALIDATE_EMAIL) || !in_array($role, ['investigator', 'admin', 'sponsor', 'student'], true)) fail(400, 'invalid_input');
    if (mb_strlen($body['password'] ?? '') < 8) fail(400, 'weak_password');
    if (one('SELECT 1 FROM users WHERE email=?', [$email])) fail(409, 'email_taken');
    q('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)', [$name, $email, password_hash($body['password'], PASSWORD_DEFAULT), $role]);
    out(['ok' => true]);
  }
  if (r('GET', '/admin/requests')) {
    need(['admin']);
    out(rows('SELECT r.id,r.status,r.decision_note,r.note,r.full_name,r.birth_date,r.created_at,u.name AS student_name,u.email AS student_email,o.title_ar,o.title_en, ' . DOCS_SQL . ',
        (SELECT v.visit_date FROM verifications v WHERE v.request_id=r.id ORDER BY v.id DESC LIMIT 1) AS visit_date,
        (SELECT v.notes FROM verifications v WHERE v.request_id=r.id ORDER BY v.id DESC LIMIT 1) AS notes,
        (SELECT v.id FROM verifications v WHERE v.request_id=r.id AND v.doc_stored IS NOT NULL ORDER BY v.id DESC LIMIT 1) AS visit_doc_id,
        (SELECT i.name FROM verifications v JOIN users i ON i.id=v.investigator_id WHERE v.request_id=r.id ORDER BY v.id DESC LIMIT 1) AS investigator_name
      FROM requests r JOIN users u ON u.id=r.student_id JOIN opportunities o ON o.id=r.opportunity_id ORDER BY r.id DESC'));
  }
  if (r('GET', '/admin/messages')) { need(['admin']); out(rows('SELECT * FROM messages ORDER BY id DESC')); }


  // ---------- الإدارة: تحكم كامل ----------
  if (r('GET', '/admin/opportunities')) {
    need(['admin']);
    out(rows('SELECT o.*, u.name AS sponsor_name FROM opportunities o LEFT JOIN users u ON u.id=o.sponsor_id ORDER BY o.id DESC'));
  }
  if (r('POST', '/admin/opportunities/(\d+)', $m)) { // تعديل فرصة
    need(['admin']);
    if (!one('SELECT 1 FROM opportunities WHERE id=?', [$m[1]])) fail(404, 'not_found');
    $ta = clean($body['title_ar'] ?? '', 150); $te = clean($body['title_en'] ?? '', 150);
    $da = clean($body['desc_ar'] ?? '', 600); $de = clean($body['desc_en'] ?? '', 600);
    $gov = clean($body['governorate'] ?? '', 40);
    if ((!$ta && !$te) || !in_array($body['type'] ?? '', TYPES, true) || !$gov) fail(400, 'invalid_input');
    q('UPDATE opportunities SET title_ar=?,title_en=?,desc_ar=?,desc_en=?,type=?,governorate=? WHERE id=?',
      [$ta ?: $te, $te ?: $ta, $da ?: $de, $de ?: $da, $body['type'], $gov, $m[1]]);
    out(['ok' => true]);
  }
  if (r('POST', '/admin/opportunities/(\d+)/status', $m)) {
    need(['admin']);
    $st = $body['status'] ?? '';
    if (!in_array($st, ['approved', 'rejected', 'pending'], true)) fail(400, 'invalid_input');
    if (!one('SELECT 1 FROM opportunities WHERE id=?', [$m[1]])) fail(404, 'not_found');
    q('UPDATE opportunities SET status=? WHERE id=?', [$st, (int)$m[1]]);
    out(['ok' => true]);
  }
  if (r('DELETE', '/admin/opportunities/(\d+)', $m)) {
    need(['admin']); $pdo = db(); $pdo->beginTransaction();
    $reqIds = array_column(rows('SELECT id FROM requests WHERE opportunity_id=?', [$m[1]]), 'id');
    if ($reqIds) drop_request_documents($reqIds);
    q('DELETE FROM verifications WHERE request_id IN (SELECT id FROM requests WHERE opportunity_id=?)', [$m[1]]);
    q('DELETE FROM requests WHERE opportunity_id=?', [$m[1]]);
    q('DELETE FROM opportunities WHERE id=?', [$m[1]]);
    $pdo->commit(); out(['ok' => true]);
  }
  if (r('POST', '/admin/users/(\d+)', $m)) { // تغيير الدور أو إعادة تعيين كلمة المرور
    $me = need(['admin']); $id = (int)$m[1];
    $target = one('SELECT id,email FROM users WHERE id=?', [$id]);
    if (!$target) fail(404, 'not_found');
    if (is_owner($target) && !is_owner(one('SELECT id,email FROM users WHERE id=?', [$me['id']]))) fail(403, 'owner_protected');
    if (isset($body['role'])) {
      if (!in_array($body['role'], ['student', 'sponsor', 'investigator', 'admin'], true)) fail(400, 'invalid_input');
      if ($id === $me['id'] && $body['role'] !== 'admin') fail(400, 'self_demote');
      q('UPDATE users SET role=? WHERE id=?', [$body['role'], $id]);
    }
    if (!empty($body['password'])) {
      if (mb_strlen($body['password']) < 8) fail(400, 'weak_password');
      q('UPDATE users SET password_hash=? WHERE id=?', [password_hash($body['password'], PASSWORD_DEFAULT), $id]);
    }
    out(['ok' => true]);
  }
  if (r('DELETE', '/admin/users/(\d+)', $m)) {
    $me = need(['admin']); $id = (int)$m[1];
    $target = one('SELECT id,email FROM users WHERE id=?', [$id]);
    if (!$target) fail(404, 'not_found');
    if (is_owner($target)) fail(403, 'owner_protected');
    if ($id === $me['id']) fail(400, 'self_delete');
    if (one('SELECT 1 FROM verifications WHERE investigator_id=?', [$id])) fail(409, 'in_use');
    $pdo = db(); $pdo->beginTransaction();
    $reqIds = array_column(rows('SELECT id FROM requests WHERE student_id=?', [$id]), 'id');
    if ($reqIds) drop_request_documents($reqIds);
    q('DELETE FROM verifications WHERE request_id IN (SELECT id FROM requests WHERE student_id=?)', [$id]);
    q('DELETE FROM requests WHERE student_id=?', [$id]);
    q('DELETE FROM exchange_offers WHERE user_id=?', [$id]);
    q('UPDATE opportunities SET sponsor_id=NULL WHERE sponsor_id=?', [$id]);
    q('DELETE FROM users WHERE id=?', [$id]);
    $pdo->commit(); out(['ok' => true]);
  }
  if (r('POST', '/admin/requests/(\d+)/status', $m)) {
    need(['admin']);
    $st = $body['status'] ?? '';
    if (!in_array($st, ['pending', 'visited', 'verified', 'rejected', 'approved', 'declined'], true)) fail(400, 'invalid_input');
    $req = one('SELECT id,student_id,status FROM requests WHERE id=?', [$m[1]]);
    if (!$req) fail(404, 'not_found');
    $note = clean($body['note'] ?? '', 500);
    // سبب الرفض إلزامي، والملاحظة عند الموافقة اختيارية
    if (in_array($st, ['declined', 'rejected'], true) && mb_strlen($note) < 5) fail(400, 'reason_required');
    if ($req['status'] !== $st) {
      $pdo = db(); $pdo->beginTransaction();
      q('UPDATE requests SET status=?, decision_note=? WHERE id=?', [$st, $note !== '' ? $note : null, $req['id']]);
      if (in_array($st, ['rejected', 'approved', 'declined'], true)) notify((int)$req['student_id'], (int)$req['id'], $st);
      $pdo->commit();
    }
    out(['ok' => true]);
  }
  if (r('DELETE', '/admin/requests/(\d+)', $m)) {
    need(['admin']); $pdo = db(); $pdo->beginTransaction();
    drop_request_documents([(int)$m[1]]);
    q('DELETE FROM verifications WHERE request_id=?', [$m[1]]); q('DELETE FROM requests WHERE id=?', [$m[1]]);
    $pdo->commit(); out(['ok' => true]);
  }
  if (r('POST', '/admin/messages/(\d+)/read', $m)) { need(['admin']); q('UPDATE messages SET is_read=1 WHERE id=?', [$m[1]]); out(['ok' => true]); }
  if (r('DELETE', '/admin/messages/(\d+)', $m)) { need(['admin']); q('DELETE FROM messages WHERE id=?', [$m[1]]); out(['ok' => true]); }

  // ---------- مستندات الإثبات ----------
  if (r('GET', '/requests/(\d+)/documents', $m)) {
    $u = need();
    can_see_request($u, (int)$m[1]);
    out(rows('SELECT id,original_name,mime,size,created_at FROM request_documents WHERE request_id=? ORDER BY id', [(int)$m[1]]));
  }
  if (r('GET', '/documents/(\d+)', $m)) {
    $u = need();
    $doc = one('SELECT * FROM request_documents WHERE id=?', [(int)$m[1]]);
    if (!$doc) fail(404, 'not_found');
    can_see_request($u, (int)$doc['request_id']);
    $file = upload_root() . '/' . $doc['stored_name'];
    if (!is_file($file)) fail(404, 'not_found');
    header('Content-Type: ' . ($doc['mime'] ?: 'application/octet-stream'));
    header('Content-Length: ' . filesize($file));
    // العرض جوه المتصفح (صور و PDF) بدل التنزيل
    header('Content-Disposition: inline; filename="' . rawurlencode($doc['original_name']) . '"');
    header('X-Content-Type-Options: nosniff');
    readfile($file); exit;
  }
  if (r('GET', '/visit-documents/(\d+)', $m)) {
    $u = need();
    $v = one('SELECT * FROM verifications WHERE id=?', [(int)$m[1]]);
    if (!$v || !$v['doc_stored']) fail(404, 'not_found');
    if ($u['role'] !== 'admin' && !($u['role'] === 'investigator' && (int)$v['investigator_id'] === (int)$u['id'])) fail(403, 'forbidden');
    $file = upload_root() . '/' . $v['doc_stored'];
    if (!is_file($file)) fail(404, 'not_found');
    header('Content-Type: ' . ($v['doc_mime'] ?: 'application/octet-stream'));
    header('Content-Length: ' . filesize($file));
    header('Content-Disposition: inline; filename="' . rawurlencode($v['doc_name'] ?: 'visit') . '"');
    header('X-Content-Type-Options: nosniff');
    readfile($file); exit;
  }

  // ---------- الإشعارات ----------
  if (r('GET', '/notifications')) {
    $u = need();
    $items = rows('SELECT n.id,n.kind,n.is_read,n.created_at,r.id AS request_id,r.status,r.decision_note,o.title_ar,o.title_en
      FROM notifications n JOIN requests r ON r.id=n.request_id JOIN opportunities o ON o.id=r.opportunity_id
      WHERE n.user_id=? ORDER BY n.id DESC LIMIT 50', [$u['id']]);
    out(['unread' => count_of('SELECT COUNT(*) c FROM notifications WHERE user_id=' . (int)$u['id'] . ' AND is_read=0'), 'items' => $items]);
  }
  if (r('POST', '/notifications/read')) {
    $u = need();
    q('UPDATE notifications SET is_read=1 WHERE user_id=? AND is_read=0', [$u['id']]);
    out(['ok' => true]);
  }

  fail(404, 'not_found');
} catch (Throwable $e) {
  error_log($e->getMessage());
  // لو MySQL مش شغّال أو الإعدادات غلط، الرسالة الحقيقية بتظهر في log الخاص بـ Apache
  fail(500, 'server');
}
