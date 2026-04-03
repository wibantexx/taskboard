const API = '';
let currentBoardId = null;

// ─── API calls ───────────────────────────────────────────────────────────────

async function fetchBoards() {
    const r = await fetch(`${API}/api/boards/`);
    return r.json();
}

async function createBoard(title) {
    const r = await fetch(`${API}/api/boards/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
    });
    return r.json();
}

async function deleteBoard(id) {
    await fetch(`${API}/api/boards/${id}`, { method: 'DELETE' });
}

async function fetchBoard(id) {
    const r = await fetch(`${API}/api/boards/${id}`);
    return r.json();
}

async function createColumn(boardId, title) {
    const r = await fetch(`${API}/api/boards/${boardId}/columns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title })
    });
    return r.json();
}

async function createCard(data) {
    const r = await fetch(`${API}/api/cards/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    return r.json();
}

async function updateCard(id, data) {
    const r = await fetch(`${API}/api/cards/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    return r.json();
}

async function deleteCard(id) {
    await fetch(`${API}/api/cards/${id}`, { method: 'DELETE' });
}

// ─── Modal ───────────────────────────────────────────────────────────────────

function openModal(title, bodyHTML, onConfirm) {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').innerHTML = bodyHTML;
    document.getElementById('modal').classList.remove('hidden');

    document.getElementById('modalConfirm').onclick = async () => {
        await onConfirm();
        closeModal();
    };
    document.getElementById('modalCancel').onclick = closeModal;
    document.getElementById('modalOverlay').onclick = closeModal;
}

function closeModal() {
    document.getElementById('modal').classList.add('hidden');
}

// ─── Home page ────────────────────────────────────────────────────────────────

async function renderHome() {
    currentBoardId = null;
    document.getElementById('homePage').classList.remove('hidden');
    document.getElementById('boardPage').classList.add('hidden');

    const boards = await fetchBoards();
    const container = document.getElementById('boardsList');

    if (boards.length === 0) {
        container.innerHTML = '<div class="empty-state">No boards yet. Create your first one!</div>';
        return;
    }

    container.innerHTML = boards.map(b => `
        <div class="board-card" data-id="${b.id}">
            <h3>${b.title}</h3>
            <p>Click to open</p>
            <div class="board-card-actions">
                <button class="btn btn-danger" data-delete="${b.id}">Delete</button>
            </div>
        </div>
    `).join('');

    container.querySelectorAll('.board-card').forEach(card => {
        card.addEventListener('click', (e) => {
            if (e.target.dataset.delete) return;
            renderBoard(parseInt(card.dataset.id));
        });
    });

    container.querySelectorAll('[data-delete]').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const id = parseInt(btn.dataset.delete);
            openModal('Delete Board', '<p>Are you sure?</p>', async () => {
                await deleteBoard(id);
                renderHome();
            });
        });
    });
}

// ─── Board page ───────────────────────────────────────────────────────────────

async function renderBoard(boardId) {
    currentBoardId = boardId;
    document.getElementById('homePage').classList.add('hidden');
    document.getElementById('boardPage').classList.remove('hidden');

    const board = await fetchBoard(boardId);
    document.getElementById('boardTitle').textContent = board.title;

    const container = document.getElementById('columnsContainer');
    const cols = [...board.columns].sort((a, b) => a.position - b.position);

    container.innerHTML = cols.map(col => {
        const cards = [...col.cards].sort((a, b) => a.position - b.position);
        return `
            <div class="column" data-col-id="${col.id}">
                <div class="column-header">
                    <span class="column-title">${col.title}</span>
                    <span class="column-count">${cards.length}</span>
                </div>
                <div class="cards-list" data-col="${col.id}">
                    ${cards.map(card => `
                        <div class="card color-${card.color}" data-card-id="${card.id}">
                            <div class="card-title">${card.title}</div>
                            ${card.description ? `<div class="card-desc">${card.description}</div>` : ''}
                        </div>
                    `).join('')}
                </div>
                <button class="btn btn-ghost add-card-btn" data-col="${col.id}">+ Add card</button>
            </div>
        `;
    }).join('');

    // Клик по карточке
    container.querySelectorAll('.card').forEach(card => {
        card.addEventListener('click', () => openCardModal(parseInt(card.dataset.cardId), boardId));
    });

    // Добавить карточку
    container.querySelectorAll('.add-card-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const colId = parseInt(btn.dataset.col);
            openModal('New Card', `
                <label>Title</label>
                <input id="cardTitle" placeholder="Card title..." />
                <label>Description</label>
                <textarea id="cardDesc" placeholder="Optional..."></textarea>
                <label>Color</label>
                <div class="color-picker">
                    ${['default','blue','green','red','yellow','purple'].map(c =>
                        `<div class="color-dot ${c} ${c === 'default' ? 'selected' : ''}" data-color="${c}"></div>`
                    ).join('')}
                </div>
            `, async () => {
                const title = document.getElementById('cardTitle').value.trim();
                if (!title) return;
                const color = document.querySelector('.color-dot.selected')?.dataset.color || 'default';
                await createCard({
                    title,
                    description: document.getElementById('cardDesc').value,
                    color,
                    column_id: colId
                });
                renderBoard(boardId);
            });
            setupColorPicker();
        });
    });
}

function setupColorPicker() {
    document.querySelectorAll('.color-dot').forEach(dot => {
        dot.addEventListener('click', () => {
            document.querySelectorAll('.color-dot').forEach(d => d.classList.remove('selected'));
            dot.classList.add('selected');
        });
    });
}

async function openCardModal(cardId, boardId) {
    const board = await fetchBoard(boardId);
    const card = board.columns.flatMap(c => c.cards).find(c => c.id === cardId);
    if (!card) return;

    const colOptions = board.columns.map(c =>
        `<option value="${c.id}" ${c.id === card.column_id ? 'selected' : ''}>${c.title}</option>`
    ).join('');

    openModal('Edit Card', `
        <label>Title</label>
        <input id="cardTitle" value="${card.title}" />
        <label>Description</label>
        <textarea id="cardDesc">${card.description || ''}</textarea>
        <label>Column</label>
        <select id="cardColumn">${colOptions}</select>
        <label>Color</label>
        <div class="color-picker">
            ${['default','blue','green','red','yellow','purple'].map(c =>
                `<div class="color-dot ${c} ${c === card.color ? 'selected' : ''}" data-color="${c}"></div>`
            ).join('')}
        </div>
        <button class="btn btn-danger" id="deleteCardBtn">Delete card</button>
    `, async () => {
        const color = document.querySelector('.color-dot.selected')?.dataset.color || 'default';
        await updateCard(cardId, {
            title: document.getElementById('cardTitle').value.trim(),
            description: document.getElementById('cardDesc').value,
            column_id: parseInt(document.getElementById('cardColumn').value),
            color
        });
        renderBoard(boardId);
    });

    setupColorPicker();

    document.getElementById('deleteCardBtn').addEventListener('click', async () => {
        await deleteCard(cardId);
        closeModal();
        renderBoard(boardId);
    });
}

// ─── Event listeners ──────────────────────────────────────────────────────────

document.getElementById('newBoardBtn').addEventListener('click', () => {
    openModal('New Board', `
        <label>Board name</label>
        <input id="boardName" placeholder="My Project..." />
    `, async () => {
        const title = document.getElementById('boardName').value.trim();
        if (!title) return;
        await createBoard(title);
        renderHome();
    });
});

document.getElementById('backBtn').addEventListener('click', renderHome);

document.getElementById('addColumnBtn').addEventListener('click', () => {
    openModal('New Column', `
        <label>Column name</label>
        <input id="colName" placeholder="Column name..." />
    `, async () => {
        const title = document.getElementById('colName').value.trim();
        if (!title) return;
        await createColumn(currentBoardId, title);
        renderBoard(currentBoardId);
    });
});

// ─── Init ─────────────────────────────────────────────────────────────────────

renderHome();