<?php
// الاتصال بقاعدة البيانات + إنشاء الجداول والبيانات التجريبية تلقائيًا أول مرة
function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;
  $c = require __DIR__ . '/config.php';
  $opts = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC];
  // على الاستضافة المشتركة القاعدة بتتعمل من لوحة التحكم، والمستخدم غالبًا مش معاه صلاحية CREATE DATABASE
  try {
    $root = new PDO("mysql:host={$c['host']};charset=utf8mb4", $c['user'], $c['pass'], $opts);
    $root->exec("CREATE DATABASE IF NOT EXISTS `{$c['name']}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
  } catch (Throwable $e) { /* القاعدة موجودة بالفعل */ }
  $pdo = new PDO("mysql:host={$c['host']};dbname={$c['name']};charset=utf8mb4", $c['user'], $c['pass'], $opts);
  if (!$pdo->query("SHOW TABLES LIKE 'users'")->fetch()) install($pdo);
  // ترقية: لو القاعدة اتعملت قبل كده من غير عمود is_read
  if (!$pdo->query("SHOW COLUMNS FROM messages LIKE 'is_read'")->fetch()) $pdo->exec('ALTER TABLE messages ADD is_read TINYINT(1) NOT NULL DEFAULT 0');
  upgrade($pdo);
  return $pdo;
}

// ترقية القاعدة: بيانات الطلب الكاملة + مرفقات الإثبات + الإشعارات
function upgrade(PDO $p): void {
  $t = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
  if (!$p->query("SHOW COLUMNS FROM requests LIKE 'full_name'")->fetch())
    $p->exec('ALTER TABLE requests ADD full_name VARCHAR(100) NULL AFTER student_id');
  if (!$p->query("SHOW COLUMNS FROM requests LIKE 'birth_date'")->fetch())
    $p->exec('ALTER TABLE requests ADD birth_date DATE NULL AFTER full_name');
  if (!$p->query("SHOW TABLES LIKE 'request_documents'")->fetch())
    $p->exec("CREATE TABLE request_documents (
      id INT AUTO_INCREMENT PRIMARY KEY, request_id INT NOT NULL, user_id INT NOT NULL,
      original_name VARCHAR(200) NOT NULL, stored_name VARCHAR(120) NOT NULL, mime VARCHAR(100) NOT NULL,
      size INT NOT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (request_id) REFERENCES requests(id)) $t");
  if (!$p->query("SHOW COLUMNS FROM verifications LIKE 'visit_date'")->fetch())
    $p->exec('ALTER TABLE verifications ADD visit_date DATE NULL AFTER result');
  if (!$p->query("SHOW COLUMNS FROM verifications LIKE 'doc_stored'")->fetch())
    $p->exec('ALTER TABLE verifications ADD doc_name VARCHAR(200) NULL, ADD doc_stored VARCHAR(120) NULL, ADD doc_mime VARCHAR(100) NULL, ADD doc_size INT NULL');
  if (!$p->query("SHOW COLUMNS FROM requests LIKE 'decision_note'")->fetch())
    $p->exec('ALTER TABLE requests ADD decision_note TEXT NULL AFTER status');
  // موافقة الإدارة على الفرص: الفرص الموجودة بتتسجل معتمدة تلقائيًا
  if (!$p->query("SHOW COLUMNS FROM opportunities LIKE 'status'")->fetch())
    $p->exec("ALTER TABLE opportunities ADD status VARCHAR(20) NOT NULL DEFAULT 'approved' AFTER governorate");
  if (!$p->query("SHOW TABLES LIKE 'notifications'")->fetch())
    $p->exec("CREATE TABLE notifications (
      id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, request_id INT NOT NULL,
      kind VARCHAR(20) NOT NULL, is_read TINYINT(1) NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id), FOREIGN KEY (request_id) REFERENCES requests(id)) $t");
}

function install(PDO $p): void {
  $t = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
  $p->exec("CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, role ENUM('student','sponsor','investigator','admin') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) $t");
  $p->exec("CREATE TABLE opportunities (
    id INT AUTO_INCREMENT PRIMARY KEY, title_ar VARCHAR(150) NOT NULL, title_en VARCHAR(150) NOT NULL,
    desc_ar TEXT, desc_en TEXT, type ENUM('scholarship','expenses','books') NOT NULL, governorate VARCHAR(40) NOT NULL,
    sponsor_id INT NULL, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (sponsor_id) REFERENCES users(id)) $t");
  // status: pending -> verified | rejected (المستعلم) -> approved | declined (الجهة الداعمة)
  $p->exec("CREATE TABLE requests (
    id INT AUTO_INCREMENT PRIMARY KEY, student_id INT NOT NULL, opportunity_id INT NOT NULL, note TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'pending', created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, opportunity_id), FOREIGN KEY (student_id) REFERENCES users(id),
    FOREIGN KEY (opportunity_id) REFERENCES opportunities(id)) $t");
  $p->exec("CREATE TABLE verifications (
    id INT AUTO_INCREMENT PRIMARY KEY, request_id INT NOT NULL, investigator_id INT NOT NULL,
    result VARCHAR(20) NOT NULL, notes TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES requests(id), FOREIGN KEY (investigator_id) REFERENCES users(id)) $t");
  $p->exec("CREATE TABLE exchange_offers (
    id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NOT NULL, title VARCHAR(150) NOT NULL,
    type ENUM('book','tool') NOT NULL, governorate VARCHAR(40) NOT NULL, description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (user_id) REFERENCES users(id)) $t");
  $p->exec("CREATE TABLE messages (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL,
    subject VARCHAR(100), message TEXT NOT NULL, is_read TINYINT(1) NOT NULL DEFAULT 0, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP) $t");

  // بيانات تجريبية (كلمة المرور: Sanad@1234)
  $pw = password_hash('Sanad@1234', PASSWORD_DEFAULT);
  $u = $p->prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)');
  $u->execute(['إدارة سند', 'admin@sanad.test', $pw, 'admin']); $admin = (int)$p->lastInsertId();
  $u->execute(['محمد المستعلم', 'investigator@sanad.test', $pw, 'investigator']);
  $u->execute(['جمعية الخير', 'sponsor@sanad.test', $pw, 'sponsor']); $sponsor = (int)$p->lastInsertId();
  $u->execute(['أحمد الطالب', 'student@sanad.test', $pw, 'student']); $student = (int)$p->lastInsertId();

  $o = $p->prepare('INSERT INTO opportunities (title_ar,title_en,desc_ar,desc_en,type,governorate,sponsor_id) VALUES (?,?,?,?,?,?,?)');
  $o->execute(['منحة استكمال الدراسة', 'Study Completion Scholarship', 'منحة تساعد على تغطية تكلفة فصل دراسي للطلاب المتعثرين.', 'A scholarship that covers the cost of one semester for students facing difficulty.', 'scholarship', 'cairo', $sponsor]);
  $o->execute(['مساهمة في المصروفات الدراسية', 'Tuition Expenses Contribution', 'دعم جزئي للمصروفات بعد مراجعة حالة الطالب.', 'Partial support for tuition after reviewing the student case.', 'expenses', 'giza', $sponsor]);
  $o->execute(['حقيبة مستلزمات للفصل الدراسي', 'Semester Supplies Kit', 'مساهمة عينية تشمل دفاتر وأدوات للدراسة.', 'An in-kind kit with notebooks and study supplies.', 'books', 'alexandria', $sponsor]);
  $o->execute(['دعم رسوم التسجيل الجامعي', 'University Registration Fees Support', 'مساهمة في رسوم التسجيل للطلاب في بداية الفصل الدراسي.', 'A contribution to registration fees at the start of the semester.', 'expenses', 'dakahlia', $sponsor]);

  $e = $p->prepare('INSERT INTO exchange_offers (user_id,title,type,governorate,description) VALUES (?,?,?,?,?)');
  $e->execute([$student, 'كتاب مبادئ المحاسبة', 'book', 'cairo', 'كتاب مستعمل بحالة جيدة، مناسب للسنة الجامعية الأولى.']);
  $e->execute([$student, 'آلة حاسبة علمية', 'tool', 'giza', 'أداة دراسية قابلة لإعادة الاستخدام.']);
  $e->execute([$admin, 'مراجع في أساسيات البرمجة', 'book', 'alexandria', 'مجموعة مراجع تمهيدية للطلاب.']);
}
