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
function with_ints(array $list, array $keys = ['id', 'user_id']): array {
  foreach ($list as &$r) foreach ($keys as $k) if (isset($r[$k])) $r[$k] = (int)$r[$k];
  return $list;
}

// ---------- قراءة الطلب ----------
$body = json_decode(file_get_contents('php://input'), true) ?: [];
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
    $sql = 'SELECT o.*, u.name AS sponsor_name FROM opportunities o LEFT JOIN users u ON u.id=o.sponsor_id WHERE 1=1'; $args = [];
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
    q('INSERT INTO opportunities (title_ar,title_en,desc_ar,desc_en,type,governorate,sponsor_id) VALUES (?,?,?,?,?,?,?)',
      [$ta ?: $te, $te ?: $ta, $da ?: $de, $de ?: $da, $body['type'], $gov, $u['id']]);
    out(['id' => (int)db()->lastInsertId()]);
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
    $opp = one('SELECT id FROM opportunities WHERE id=?', [(int)($body['opportunity_id'] ?? 0)]);
    if (!$opp) fail(404, 'not_found');
    if (one('SELECT 1 FROM requests WHERE student_id=? AND opportunity_id=?', [$u['id'], $opp['id']])) fail(409, 'duplicate');
    q('INSERT INTO requests (student_id,opportunity_id,note) VALUES (?,?,?)', [$u['id'], $opp['id'], clean($body['note'] ?? '', 600)]);
    out(['id' => (int)db()->lastInsertId()]);
  }
  if (r('GET', '/requests/mine')) {
    $u = need(['student']);
    out(rows('SELECT r.id,r.status,r.note,r.created_at,o.title_ar,o.title_en,o.type,o.governorate
      FROM requests r JOIN opportunities o ON o.id=r.opportunity_id WHERE r.student_id=? ORDER BY r.id DESC', [$u['id']]));
  }

  // ---------- المستعلم الميداني ----------
  if (r('GET', '/investigator/requests')) {
    $u = need(['investigator']);
    out(rows("SELECT r.id,r.status,r.note,r.created_at,u.name AS student_name,u.email AS student_email,o.title_ar,o.title_en,o.governorate,
        (SELECT notes FROM verifications v WHERE v.request_id=r.id ORDER BY v.id DESC LIMIT 1) AS notes
      FROM requests r JOIN users u ON u.id=r.student_id JOIN opportunities o ON o.id=r.opportunity_id
      WHERE r.status='pending' OR r.id IN (SELECT request_id FROM verifications WHERE investigator_id=?)
      ORDER BY (r.status='pending') DESC, r.id DESC", [$u['id']]));
  }
  if (r('POST', '/requests/(\d+)/verify', $m)) {
    $u = need(['investigator']); $req = one('SELECT * FROM requests WHERE id=?', [$m[1]]);
    if (!$req) fail(404, 'not_found');
    $result = $body['result'] ?? '';
    if ($req['status'] !== 'pending' || !in_array($result, ['verified', 'rejected'], true)) fail(400, 'invalid_input');
    $pdo = db(); $pdo->beginTransaction();
    q('INSERT INTO verifications (request_id,investigator_id,result,notes) VALUES (?,?,?,?)', [$req['id'], $u['id'], $result, clean($body['notes'] ?? '', 600)]);
    q('UPDATE requests SET status=? WHERE id=?', [$result, $req['id']]);
    $pdo->commit(); out(['ok' => true]);
  }

  // ---------- الجهة الداعمة ----------
  if (r('GET', '/sponsor/opportunities')) { $u = need(['sponsor']); out(rows('SELECT * FROM opportunities WHERE sponsor_id=? ORDER BY id DESC', [$u['id']])); }
  if (r('GET', '/sponsor/requests')) {
    $u = need(['sponsor']);
    out(rows("SELECT r.id,r.status,r.note,r.created_at,u.name AS student_name,o.title_ar,o.title_en,o.governorate,
        (SELECT notes FROM verifications v WHERE v.request_id=r.id ORDER BY v.id DESC LIMIT 1) AS notes
      FROM requests r JOIN users u ON u.id=r.student_id JOIN opportunities o ON o.id=r.opportunity_id
      WHERE o.sponsor_id=? AND r.status IN ('verified','approved','declined') ORDER BY r.id DESC", [$u['id']]));
  }
  if (r('POST', '/requests/(\d+)/decision', $m)) {
    $u = need(['sponsor']);
    $req = one('SELECT r.* FROM requests r JOIN opportunities o ON o.id=r.opportunity_id WHERE r.id=? AND o.sponsor_id=?', [$m[1], $u['id']]);
    if (!$req) fail(404, 'not_found');
    $d = $body['decision'] ?? '';
    if ($req['status'] !== 'verified' || !in_array($d, ['approved', 'declined'], true)) fail(400, 'invalid_input');
    q('UPDATE requests SET status=? WHERE id=?', [$d, $req['id']]); out(['ok' => true]);
  }

  // ---------- الإدارة ----------
  if (r('GET', '/admin/stats')) {
    need(['admin']);
    out([
      'students' => count_of("SELECT COUNT(*) c FROM users WHERE role='student'"),
      'sponsors' => count_of("SELECT COUNT(*) c FROM users WHERE role='sponsor'"),
      'investigators' => count_of("SELECT COUNT(*) c FROM users WHERE role='investigator'"),
      'opportunities' => count_of('SELECT COUNT(*) c FROM opportunities'),
      'requests' => count_of('SELECT COUNT(*) c FROM requests'),
      'pending' => count_of("SELECT COUNT(*) c FROM requests WHERE status='pending'"),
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
    out(rows('SELECT r.id,r.status,r.created_at,u.name AS student_name,o.title_ar,o.title_en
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
  if (r('DELETE', '/admin/opportunities/(\d+)', $m)) {
    need(['admin']); $pdo = db(); $pdo->beginTransaction();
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
    q('DELETE FROM verifications WHERE request_id IN (SELECT id FROM requests WHERE student_id=?)', [$id]);
    q('DELETE FROM requests WHERE student_id=?', [$id]);
    q('DELETE FROM exchange_offers WHERE user_id=?', [$id]);
    q('UPDATE opportunities SET sponsor_id=NULL WHERE sponsor_id=?', [$id]);
    q('DELETE FROM users WHERE id=?', [$id]);
    $pdo->commit(); out(['ok' => true]);
  }
  if (r('POST', '/admin/requests/(\d+)/status', $m)) {
    need(['admin']);
    if (!in_array($body['status'] ?? '', ['pending', 'verified', 'rejected', 'approved', 'declined'], true)) fail(400, 'invalid_input');
    q('UPDATE requests SET status=? WHERE id=?', [$body['status'], $m[1]]); out(['ok' => true]);
  }
  if (r('DELETE', '/admin/requests/(\d+)', $m)) {
    need(['admin']); $pdo = db(); $pdo->beginTransaction();
    q('DELETE FROM verifications WHERE request_id=?', [$m[1]]); q('DELETE FROM requests WHERE id=?', [$m[1]]);
    $pdo->commit(); out(['ok' => true]);
  }
  if (r('POST', '/admin/messages/(\d+)/read', $m)) { need(['admin']); q('UPDATE messages SET is_read=1 WHERE id=?', [$m[1]]); out(['ok' => true]); }
  if (r('DELETE', '/admin/messages/(\d+)', $m)) { need(['admin']); q('DELETE FROM messages WHERE id=?', [$m[1]]); out(['ok' => true]); }

  fail(404, 'not_found');
} catch (Throwable $e) {
  error_log($e->getMessage());
  // لو MySQL مش شغّال أو الإعدادات غلط، الرسالة الحقيقية بتظهر في log الخاص بـ Apache
  fail(500, 'server');
}
