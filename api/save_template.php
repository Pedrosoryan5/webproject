<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/../config.php';
require_once __DIR__ . '/../includes/auth.php';

if (!is_logged_in()) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'message' => 'Not authenticated.']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'message' => 'POST required.']);
    exit;
}

$raw = file_get_contents('php://input');
$data = json_decode($raw ?: '', true);

if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Invalid JSON request.']);
    exit;
}

if (!verify_csrf(isset($data['csrfToken']) && is_string($data['csrfToken']) ? $data['csrfToken'] : null)) {
    http_response_code(403);
    echo json_encode(['ok' => false, 'message' => 'Invalid CSRF token.']);
    exit;
}

$templateId = (int)($data['templateId'] ?? 0);
$templateName = trim((string)($data['templateName'] ?? ''));
$design = $data['design'] ?? null;

if ($templateId < 1 || $templateName === '' || !is_array($design) || !isset($design['elements']) || !is_array($design['elements'])) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'message' => 'Template data is incomplete.']);
    exit;
}

if (count($design['elements']) > 200) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'message' => 'Too many elements in one template.']);
    exit;
}

$designJson = json_encode($design, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
if ($designJson === false || strlen($designJson) > 8_000_000) {
    http_response_code(422);
    echo json_encode(['ok' => false, 'message' => 'Template design is too large.']);
    exit;
}

$stmt = db()->prepare(
    'UPDATE certificate_templates
     SET template_name = :template_name,
         design_json = :design_json,
         updated_by = :updated_by,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = :id'
);
$stmt->execute([
    'template_name' => mb_substr($templateName, 0, 150),
    'design_json' => $designJson,
    'updated_by' => (int)$_SESSION['user_id'],
    'id' => $templateId,
]);

if ($stmt->rowCount() === 0) {
    $check = db()->prepare('SELECT id FROM certificate_templates WHERE id = :id');
    $check->execute(['id' => $templateId]);
    if (!$check->fetch()) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'message' => 'Template not found.']);
        exit;
    }
}

echo json_encode([
    'ok' => true,
    'message' => 'Template saved.',
    'savedAt' => date('Y-m-d H:i:s'),
]);
