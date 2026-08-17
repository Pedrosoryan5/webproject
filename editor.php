<?php
declare(strict_types=1);

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/includes/auth.php';
require_login();

$user = current_user();
$templateId = max(1, (int)($_GET['id'] ?? 1));
$stmt = db()->prepare('SELECT id, template_name, design_json, updated_at FROM certificate_templates WHERE id = :id LIMIT 1');
$stmt->execute(['id' => $templateId]);
$template = $stmt->fetch();

if (!$template) {
    $templateId = 1;
    $stmt->execute(['id' => 1]);
    $template = $stmt->fetch();
}

if (!$template) {
    http_response_code(500);
    exit('No template found. Import database.sql first.');
}

$initialDesign = json_decode((string)$template['design_json'], true);
if (!is_array($initialDesign)) {
    $initialDesign = ['elements' => []];
}
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Template Editor | Certificate Management System</title>
    <link rel="stylesheet" href="assets/style.css">
</head>
<body class="editor-body">
    <header class="app-header">
        <div>
            <strong>ISAT U</strong>
            <span>Certificate Template Editor</span>
        </div>
        <div class="header-actions">
            <span class="user-chip"><?= htmlspecialchars($user['name']) ?> · <?= htmlspecialchars($user['role']) ?></span>
            <a class="secondary-button" href="logout.php">Logout</a>
        </div>
    </header>

    <div class="editor-layout">
        <aside class="tool-panel">
            <div class="panel-title">TOOLS & ELEMENTS</div>
            <button class="tool-button" data-add="text">+ Text</button>
            <button class="tool-button" data-add="participant_name">+ Participant Name</button>
            <button class="tool-button" data-add="event_name">+ Event Name</button>
            <button class="tool-button" data-add="event_date">+ Event Date</button>
            <button class="tool-button" data-add="certificate_id">+ Certificate ID</button>
            <button class="tool-button" data-add="qr">+ QR Placeholder</button>
            <button class="tool-button" data-add="signature">+ Signature</button>
            <button class="tool-button" data-add="line">+ Line</button>
            <button class="tool-button" id="imageButton">+ Image</button>
            <input id="imageInput" type="file" accept="image/*" hidden>

            <div class="tool-divider"></div>
            <button class="tool-button" id="bringForward">Bring Forward</button>
            <button class="tool-button" id="sendBackward">Send Backward</button>
            <button class="danger-button" id="deleteSelected">Delete Selected</button>
        </aside>

        <main class="workspace">
            <div class="workspace-toolbar">
                <div>
                    <label class="inline-label" for="templateName">Template</label>
                    <input id="templateName" class="template-name-input" value="<?= htmlspecialchars((string)$template['template_name'], ENT_QUOTES) ?>">
                </div>
                <div class="save-area">
                    <span id="saveStatus" class="save-status">Ready</span>
                    <button class="primary-button" id="saveTemplate">Save Template</button>
                </div>
            </div>

            <div class="canvas-wrap">
                <div id="certificateCanvas" class="certificate-canvas" aria-label="Certificate canvas">
                    <div class="canvas-heading">CERTIFICATE OF PARTICIPATION</div>
                    
                    <div id="elementsLayer" class="elements-layer"></div>
                </div>
            </div>

            <div class="workspace-note">
                Tip: drag an element to move it. Use the yellow handle to resize it. Select an element to edit its properties.
            </div>
        </main>

        <aside class="properties-panel">
            <div class="panel-title">PROPERTIES</div>
            <div id="emptyProperties" class="muted-box">Select an element on the canvas.</div>
            <div id="propertiesForm" class="properties-form" hidden>
                <label for="propContent">Content</label>
                <textarea id="propContent" rows="4"></textarea>

                <label for="propFontSize">Font size</label>
                <input id="propFontSize" type="number" min="8" max="96" step="1">

                <label class="checkbox-row">
                    <input id="propBold" type="checkbox">
                    Bold
                </label>

                <label for="propAlign">Text align</label>
                <select id="propAlign">
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                    <option value="right">Right</option>
                </select>

                <div class="property-grid">
                    <div>
                        <label for="propX">X</label>
                        <input id="propX" type="number" min="0">
                    </div>
                    <div>
                        <label for="propY">Y</label>
                        <input id="propY" type="number" min="0">
                    </div>
                    <div>
                        <label for="propW">Width</label>
                        <input id="propW" type="number" min="20">
                    </div>
                    <div>
                        <label for="propH">Height</label>
                        <input id="propH" type="number" min="20">
                    </div>
                </div>
            </div>
        </aside>
    </div>

    <script>
        window.EDITOR_CONFIG = <?= json_encode([
            'templateId' => (int)$template['id'],
            'csrfToken' => csrf_token(),
            'initialDesign' => $initialDesign,
        ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?>;
    </script>
    <script src="assets/editor.js"></script>
</body>
</html>
