(() => {
    'use strict';

    const config = window.EDITOR_CONFIG;
    const canvas = document.getElementById('certificateCanvas');
    const layer = document.getElementById('elementsLayer');
    const saveButton = document.getElementById('saveTemplate');
    const saveStatus = document.getElementById('saveStatus');
    const templateName = document.getElementById('templateName');
    const propertiesForm = document.getElementById('propertiesForm');
    const emptyProperties = document.getElementById('emptyProperties');
    const imageInput = document.getElementById('imageInput');

    const controls = {
        content: document.getElementById('propContent'),
        fontSize: document.getElementById('propFontSize'),
        bold: document.getElementById('propBold'),
        align: document.getElementById('propAlign'),
        x: document.getElementById('propX'),
        y: document.getElementById('propY'),
        w: document.getElementById('propW'),
        h: document.getElementById('propH'),
    };

    let state = normalizeDesign(config.initialDesign);
    let selectedId = null;
    let drag = null;

    function normalizeDesign(design) {
        const raw = design && Array.isArray(design.elements) ? design.elements : [];
        return {
            elements: raw.map((item, index) => ({
                id: String(item.id || `element-${Date.now()}-${index}`),
                type: String(item.type || 'text'),
                content: typeof item.content === 'string' ? item.content : 'Text',
                x: clampNumber(item.x, 0, 940, 100),
                y: clampNumber(item.y, 0, 580, 160),
                w: clampNumber(item.w, 20, 940, 240),
                h: clampNumber(item.h, 20, 580, 60),
                fontSize: clampNumber(item.fontSize, 8, 96, 24),
                bold: Boolean(item.bold),
                align: ['left', 'center', 'right'].includes(item.align) ? item.align : 'center',
                z: clampNumber(item.z, 1, 999, index + 1),
            }))
        };
    }

    function clampNumber(value, min, max, fallback) {
        const n = Number(value);
        return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
    }

    function makeId() {
        return `el-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    }

    function defaultFor(type) {
        const base = {
            id: makeId(), type, content: 'Text', x: 250, y: 180,
            w: 460, h: 60, fontSize: 28, bold: false, align: 'center',
            z: state.elements.length + 1
        };
        const variants = {
            text: { content: 'Editable text', x: 300, y: 150, w: 360, h: 56 },
            participant_name: { content: '{{participant_name}}', x: 250, y: 250, w: 460, h: 65, fontSize: 36, bold: true },
            event_name: { content: '{{event_name}}', x: 300, y: 335, w: 360, h: 48, fontSize: 24 },
            event_date: { content: '{{event_date}}', x: 365, y: 395, w: 230, h: 42, fontSize: 20 },
            certificate_id: { content: 'ID: {{certificate_id}}', x: 650, y: 530, w: 250, h: 36, fontSize: 16, align: 'right' },
            qr: { content: '', x: 60, y: 450, w: 105, h: 105, fontSize: 16 },
            signature: { content: 'Authorized Signature', x: 350, y: 465, w: 260, h: 60, fontSize: 24 },
            line: { content: '', x: 330, y: 525, w: 300, h: 24, fontSize: 16 },
        };
        return { ...base, ...(variants[type] || {}) };
    }

    function addElement(type, override = {}) {
        const element = { ...defaultFor(type), ...override, id: makeId() };
        state.elements.push(element);
        selectedId = element.id;
        render();
        markDirty();
    }

    function render() {
        layer.innerHTML = '';
        [...state.elements]
            .sort((a, b) => a.z - b.z)
            .forEach(element => layer.appendChild(renderElement(element)));
        updateProperties();
    }

    function renderElement(element) {
        const el = document.createElement('div');
        el.className = `editor-element ${element.type}`;
        if (element.type.includes('name') || element.type.includes('date') || element.type === 'certificate_id') {
            el.classList.add('dynamic');
        }
        if (element.id === selectedId) el.classList.add('selected');
        el.dataset.id = element.id;
        Object.assign(el.style, {
            left: `${element.x}px`, top: `${element.y}px`, width: `${element.w}px`, height: `${element.h}px`,
            fontSize: `${element.fontSize}px`, fontWeight: element.bold ? '700' : '400',
            textAlign: element.align, justifyContent: alignToFlex(element.align), zIndex: String(element.z)
        });

        if (element.type === 'qr') {
            for (let i = 0; i < 49; i += 1) el.appendChild(document.createElement('span'));
            el.setAttribute('aria-label', 'QR code placeholder');
        } else if (element.type === 'image') {
            const img = document.createElement('img');
            img.src = element.content;
            img.alt = 'Template image';
            el.appendChild(img);
        } else if (element.type !== 'line') {
            el.appendChild(document.createTextNode(element.content));
        }

        const handle = document.createElement('div');
        handle.className = 'resize-handle';
        handle.title = 'Resize';
        el.appendChild(handle);

        el.addEventListener('pointerdown', onElementPointerDown);
        handle.addEventListener('pointerdown', onResizePointerDown);
        el.addEventListener('click', event => {
            event.stopPropagation();
            selectedId = element.id;
            render();
        });

        return el;
    }

    function alignToFlex(align) {
        if (align === 'left') return 'flex-start';
        if (align === 'right') return 'flex-end';
        return 'center';
    }

    function selectedElement() {
        return state.elements.find(item => item.id === selectedId) || null;
    }

    function updateProperties() {
        const el = selectedElement();
        if (!el) {
            propertiesForm.hidden = true;
            emptyProperties.hidden = false;
            return;
        }
        emptyProperties.hidden = true;
        propertiesForm.hidden = false;
        controls.content.value = el.type === 'image' || el.type === 'qr' || el.type === 'line' ? '' : el.content;
        controls.content.disabled = ['image', 'qr', 'line'].includes(el.type);
        controls.fontSize.value = String(el.fontSize);
        controls.fontSize.disabled = ['image', 'qr', 'line'].includes(el.type);
        controls.bold.checked = el.bold;
        controls.bold.disabled = ['image', 'qr', 'line'].includes(el.type);
        controls.align.value = el.align;
        controls.align.disabled = ['image', 'qr', 'line'].includes(el.type);
        controls.x.value = String(Math.round(el.x));
        controls.y.value = String(Math.round(el.y));
        controls.w.value = String(Math.round(el.w));
        controls.h.value = String(Math.round(el.h));
    }

    function onElementPointerDown(event) {
        if (event.target.classList.contains('resize-handle')) return;
        event.preventDefault();
        event.stopPropagation();
        const id = event.currentTarget.dataset.id;
        const el = state.elements.find(item => item.id === id);
        if (!el) return;
        selectedId = id;
        drag = { mode: 'move', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, x: el.x, y: el.y };
        event.currentTarget.setPointerCapture(event.pointerId);
        render();
    }

    function onResizePointerDown(event) {
        event.preventDefault();
        event.stopPropagation();
        const parent = event.currentTarget.parentElement;
        const id = parent.dataset.id;
        const el = state.elements.find(item => item.id === id);
        if (!el) return;
        selectedId = id;
        drag = { mode: 'resize', pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, w: el.w, h: el.h };
        parent.setPointerCapture(event.pointerId);
        render();
    }

    document.addEventListener('pointermove', event => {
        if (!drag) return;
        const el = selectedElement();
        if (!el) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (drag.mode === 'move') {
            el.x = clampNumber(drag.x + dx, 0, canvas.clientWidth - el.w, el.x);
            el.y = clampNumber(drag.y + dy, 0, canvas.clientHeight - el.h, el.y);
        } else {
            el.w = clampNumber(drag.w + dx, 20, canvas.clientWidth - el.x, el.w);
            el.h = clampNumber(drag.h + dy, 20, canvas.clientHeight - el.y, el.h);
        }
        render();
        markDirty();
    });

    document.addEventListener('pointerup', () => { drag = null; });
    canvas.addEventListener('click', () => { selectedId = null; render(); });

    document.querySelectorAll('[data-add]').forEach(button => {
        button.addEventListener('click', () => addElement(button.dataset.add));
    });

    document.getElementById('imageButton').addEventListener('click', () => imageInput.click());
    imageInput.addEventListener('change', () => {
        const file = imageInput.files && imageInput.files[0];
        if (!file) return;
        if (file.size > 1024 * 1024) {
            window.alert('For this prototype, choose an image smaller than 1 MB.');
            imageInput.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onload = () => addElement('image', { content: String(reader.result), x: 80, y: 120, w: 180, h: 120 });
        reader.readAsDataURL(file);
        imageInput.value = '';
    });

    document.getElementById('deleteSelected').addEventListener('click', deleteSelected);
    document.getElementById('bringForward').addEventListener('click', () => moveLayer(1));
    document.getElementById('sendBackward').addEventListener('click', () => moveLayer(-1));

    function deleteSelected() {
        if (!selectedId) return;
        state.elements = state.elements.filter(item => item.id !== selectedId);
        selectedId = null;
        render();
        markDirty();
    }

    function moveLayer(delta) {
        const el = selectedElement();
        if (!el) return;
        el.z = Math.max(1, el.z + delta);
        render();
        markDirty();
    }

    Object.entries(controls).forEach(([key, control]) => {
        const eventName = control.type === 'checkbox' || control.tagName === 'SELECT' ? 'change' : 'input';
        control.addEventListener(eventName, () => {
            const el = selectedElement();
            if (!el) return;
            if (key === 'content' && !control.disabled) el.content = control.value;
            if (key === 'fontSize' && !control.disabled) el.fontSize = clampNumber(control.value, 8, 96, el.fontSize);
            if (key === 'bold' && !control.disabled) el.bold = control.checked;
            if (key === 'align' && !control.disabled) el.align = control.value;
            if (key === 'x') el.x = clampNumber(control.value, 0, canvas.clientWidth - el.w, el.x);
            if (key === 'y') el.y = clampNumber(control.value, 0, canvas.clientHeight - el.h, el.y);
            if (key === 'w') el.w = clampNumber(control.value, 20, canvas.clientWidth - el.x, el.w);
            if (key === 'h') el.h = clampNumber(control.value, 20, canvas.clientHeight - el.y, el.h);
            render();
            markDirty();
        });
    });

    document.addEventListener('keydown', event => {
        const tag = document.activeElement ? document.activeElement.tagName : '';
        if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
        const el = selectedElement();
        if (!el) return;
        if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            deleteSelected();
            return;
        }
        const move = event.shiftKey ? 10 : 1;
        if (event.key === 'ArrowLeft') el.x = Math.max(0, el.x - move);
        else if (event.key === 'ArrowRight') el.x = Math.min(canvas.clientWidth - el.w, el.x + move);
        else if (event.key === 'ArrowUp') el.y = Math.max(0, el.y - move);
        else if (event.key === 'ArrowDown') el.y = Math.min(canvas.clientHeight - el.h, el.y + move);
        else return;
        event.preventDefault();
        render();
        markDirty();
    });

    templateName.addEventListener('input', markDirty);
    saveButton.addEventListener('click', saveTemplate);

    async function saveTemplate() {
        saveStatus.textContent = 'Saving...';
        saveButton.disabled = true;
        try {
            const response = await fetch('api/save_template.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    csrfToken: config.csrfToken,
                    templateId: config.templateId,
                    templateName: templateName.value.trim(),
                    design: state,
                })
            });
            const result = await response.json();
            if (!response.ok || !result.ok) throw new Error(result.message || 'Save failed.');
            saveStatus.textContent = 'Saved';
        } catch (error) {
            saveStatus.textContent = 'Error';
            window.alert(error.message);
        } finally {
            saveButton.disabled = false;
        }
    }

    function markDirty() {
        saveStatus.textContent = 'Unsaved';
    }

    if (state.elements.length === 0) {
        ['participant_name', 'event_name', 'event_date', 'signature', 'certificate_id', 'qr'].forEach(type => {
            state.elements.push(defaultFor(type));
        });
    }
    render();
})();
