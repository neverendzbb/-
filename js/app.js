// ==================== 全局变量 ====================
let allBooks = [];
let allCategories = [];
let allReaders = [];
let allBorrows = [];
let currentBookFilter = '';
let currentCategoryFilter = '';
let currentReaderFilter = '';
let currentBorrowFilter = '';

// ==================== 工具函数 ====================
function formatDate(d) {
    if (!d) return '';
    if (typeof d === 'string') return d.substring(0, 10);
    if (d instanceof Date) {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
    }
    return String(d);
}

// ==================== 初始化 ====================
document.addEventListener('DOMContentLoaded', () => {
    const user = JSON.parse(localStorage.getItem('currentUser'));
    if (!user || user.role !== 'admin') {
        window.location.href = 'login.html';
        return;
    }
    document.getElementById('adminName').textContent = user.account || '管理员';
    document.getElementById('adminAvatar').textContent = (user.account || '管')[0];

    initNavigation();
    loadDashboard();
    loadCategories();
    loadBooks();
    loadReaders();
    loadBorrows();
    initModals();

    document.getElementById('logoutBtn').addEventListener('click', logout);
});

// ==================== 导航切换 ====================
function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-section]');
    const sections = {
        dashboard: { title: '系统首页', desc: '图书管理系统概览' },
        category: { title: '分类管理', desc: '管理图书分类信息' },
        book: { title: '图书管理', desc: '管理图书信息' },
        reader: { title: '读者管理', desc: '管理读者信息' },
        borrow: { title: '借阅管理', desc: '管理图书借阅与归还' },
    };

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(n => n.classList.remove('active'));
            item.classList.add('active');
            const section = item.dataset.section;
            document.querySelectorAll('.section-panel').forEach(p => p.classList.remove('active'));
            document.getElementById(`panel-${section}`).classList.add('active');
            const info = sections[section];
            document.getElementById('pageTitle').textContent = info.title;
            document.getElementById('pageDesc').textContent = info.desc;
        });
    });
}

// ==================== Toast ====================
function showToast(msg, type = 'success') {
    const container = document.getElementById('toastContainer');
    const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', warning: 'fa-exclamation-triangle', info: 'fa-info-circle' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i> ${msg}`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// ==================== Modal ====================
function initModals() {
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) overlay.classList.remove('show');
        });
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.show').forEach(m => m.classList.remove('show'));
    });
}

function openModal(id) { document.getElementById(id).classList.add('show'); }

function closeModal(id) { document.getElementById(id).classList.remove('show'); }

// ==================== 退出登录 ====================
function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

// ==================== 仪表盘 ====================
async function loadDashboard() {
    try {
        const [books, readers, borrows, categories] = await Promise.all([
            api.bookList(), api.readerList(), api.borrowList(), api.categoryList()
        ]);
        const bookData = books.data || [];
        const readerData = readers.data || [];
        const borrowData = borrows.data || [];
        const categoryData = categories.data || [];

        const borrowing = borrowData.filter(b => (b.borrow_status || '').trim() === '借阅中');
        const returned = borrowData.filter(b => (b.borrow_status || '').trim() === '已归还');
        const lowStock = bookData.filter(b => b.stock < 5);

        document.getElementById('statBooks').textContent = bookData.length;
        document.getElementById('statReaders').textContent = readerData.length;
        document.getElementById('statBorrowing').textContent = borrowing.length;
        document.getElementById('statCategories').textContent = categoryData.length;
        document.getElementById('statReturned').textContent = returned.length;
        document.getElementById('statLowStock').textContent = lowStock.length;

        const recent = borrowData.slice(-8).reverse();
        const tbody = document.getElementById('dashboardBorrowTable');
        if (recent.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="empty-state"><i class="fas fa-inbox"></i><p>暂无数据</p></td></tr>';
        } else {
            tbody.innerHTML = recent.map(b => `
                <tr>
                    <td>${b.book_name || '-'}</td>
                    <td>${b.reader_name || '-'}</td>
                    <td>${formatDate(b.borrow_date) || '-'}</td>
                    <td>${formatDate(b.due_date) || '-'}</td>
                    <td><span class="status-badge ${(b.borrow_status || '').trim() === '借阅中' ? 'borrowed' : 'returned'}">${b.borrow_status}</span></td>
                </tr>
            `).join('');
        }
    } catch (err) {
        showToast('加载仪表盘数据失败', 'error');
    }
}

// ==================== 分类管理 ====================
async function loadCategories() {
    try {
        const res = await api.categoryList();
        allCategories = res.data || [];
        renderCategoryTable();
    } catch (err) {
        showToast('加载分类数据失败', 'error');
    }
}

function renderCategoryTable() {
    const filtered = allCategories.filter(c =>
        c.category_name.includes(currentCategoryFilter)
    );
    document.getElementById('categoryCount').textContent = `共 ${filtered.length} 条`;
    const tbody = document.getElementById('categoryTable');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="empty-state"><i class="fas fa-inbox"></i><p>暂无数据</p></td></tr>';
        return;
    }
    tbody.innerHTML = filtered.map(c => `
        <tr>
            <td>${c.category_id}</td>
            <td><strong>${c.category_name}</strong></td>
            <td>${c.description || '-'}</td>
        </tr>
    `).join('');
}

function filterCategoryTable(val) {
    currentCategoryFilter = val;
    renderCategoryTable();
}

function openCategoryModal() {
    document.getElementById('categoryModalTitle').textContent = '添加分类';
    document.getElementById('categoryName').value = '';
    document.getElementById('categoryDesc').value = '';
    openModal('categoryModal');
}

async function submitCategory() {
    const name = document.getElementById('categoryName').value.trim();
    const desc = document.getElementById('categoryDesc').value.trim();
    if (!name) { showToast('请输入分类名称', 'warning'); return; }
    try {
        const res = await api.categoryAdd({ category_name: name, description: desc });
        if (res.code === 200) {
            showToast('分类添加成功');
            closeModal('categoryModal');
            await loadCategories();
            await loadDashboard();
        } else {
            showToast(res.msg || '添加失败', 'error');
        }
    } catch (err) {
        showToast('添加失败，请检查网络', 'error');
    }
}

// ==================== 图书管理 ====================
async function loadBooks() {
    try {
        const res = await api.bookList();
        allBooks = res.data || [];
        renderBookTable();
    } catch (err) {
        showToast('加载图书数据失败', 'error');
    }
}

function renderBookTable() {
    const filtered = allBooks.filter(b => {
        const q = currentBookFilter.toLowerCase();
        return !q || b.book_name.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q);
    });
    document.getElementById('bookCount').textContent = `共 ${filtered.length} 条`;
    const tbody = document.getElementById('bookTable');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="9" class="empty-state"><i class="fas fa-inbox"></i><p>暂无数据</p></td></tr>';
        return;
    }
    tbody.innerHTML = filtered.map(b => `
        <tr>
            <td>${b.book_id}</td>
            <td><code style="background:var(--bg-body);padding:2px 8px;border-radius:4px;font-size:12px;">${b.isbn}</code></td>
            <td><strong>${b.book_name}</strong></td>
            <td>${b.author}</td>
            <td>${b.publisher}</td>
            <td>¥${parseFloat(b.price).toFixed(2)}</td>
            <td><span style="color:${b.stock < 5 ? 'var(--danger)' : 'var(--success)'};font-weight:600;">${b.stock}</span></td>
            <td><span style="background:var(--primary-bg);color:var(--primary);padding:2px 10px;border-radius:20px;font-size:12px;">${b.category_name || '未分类'}</span></td>
            <td class="actions-cell">
                <button class="btn btn-warning btn-xs" onclick="editBook(${b.book_id})"><i class="fas fa-edit"></i></button>
                <button class="btn btn-danger btn-xs" onclick="deleteBook(${b.book_id})"><i class="fas fa-trash"></i></button>
            </td>
        </tr>
    `).join('');
}

function filterBookTable(val) {
    currentBookFilter = val;
    renderBookTable();
}

function openBookModal(book) {
    const title = document.getElementById('bookModalTitle');
    const submitBtn = document.getElementById('bookSubmitBtn');
    const isEdit = !!book;
    title.textContent = isEdit ? '编辑图书' : '添加图书';
    submitBtn.textContent = isEdit ? '保存修改' : '确认添加';
    document.getElementById('editBookId').value = isEdit ? book.book_id : '';

    document.getElementById('bookIsbn').value = isEdit ? book.isbn : '';
    document.getElementById('bookName').value = isEdit ? book.book_name : '';
    document.getElementById('bookAuthor').value = isEdit ? book.author : '';
    document.getElementById('bookPublisher').value = isEdit ? book.publisher : '';
    document.getElementById('bookPublishDate').value = isEdit ? formatDate(book.publish_date) : '';
    document.getElementById('bookPrice').value = isEdit ? book.price : '';
    document.getElementById('bookStock').value = isEdit ? book.stock : '';

    const sel = document.getElementById('bookCategory');
    sel.innerHTML = '<option value="">请选择分类</option>';
    allCategories.forEach(c => {
        sel.innerHTML += `<option value="${c.category_id}" ${isEdit && c.category_id === book.category_id ? 'selected' : ''}>${c.category_name}</option>`;
    });
    openModal('bookModal');
}

async function submitBook() {
    const id = document.getElementById('editBookId').value;
    const isEdit = !!id;
    const isbn = document.getElementById('bookIsbn').value.trim();
    const book_name = document.getElementById('bookName').value.trim();
    const author = document.getElementById('bookAuthor').value.trim();
    const publisher = document.getElementById('bookPublisher').value.trim();
    const publish_date = document.getElementById('bookPublishDate').value;
    const price = document.getElementById('bookPrice').value;
    const stock = document.getElementById('bookStock').value;
    const category_id = document.getElementById('bookCategory').value;

    if (!isbn || !book_name || !author || !publisher || !publish_date || !price || stock === '' || !category_id) {
        showToast('请填写完整信息', 'warning');
        return;
    }
    try {
        const payload = { isbn, book_name, author, publisher, publish_date, price: parseFloat(price), stock: parseInt(stock), category_id: parseInt(category_id) };
        let res;
        if (isEdit) {
            payload.book_id = parseInt(id);
            res = await api.bookUpdate(payload);
        } else {
            res = await api.bookAdd(payload);
        }
        if (res.code === 200) {
            showToast(isEdit ? '图书修改成功' : '图书添加成功');
            closeModal('bookModal');
            await loadBooks();
            await loadDashboard();
        } else {
            showToast(res.msg || '操作失败', 'error');
        }
    } catch (err) {
        showToast('操作失败，请检查网络', 'error');
    }
}

function editBook(id) {
    const book = allBooks.find(b => b.book_id === id);
    if (book) openBookModal(book);
}

async function deleteBook(id) {
    if (!confirm('确定要删除该图书吗？此操作不可撤销！')) return;
    try {
        const res = await api.bookDelete(id);
        if (res.code === 200) {
            showToast('图书删除成功');
            await loadBooks();
            await loadDashboard();
        } else {
            showToast(res.msg || '删除失败', 'error');
        }
    } catch (err) {
        showToast('删除失败，请检查网络', 'error');
    }
}

// ==================== 读者管理 ====================
async function loadReaders() {
    try {
        const res = await api.readerList();
        allReaders = res.data || [];
        renderReaderTable();
    } catch (err) {
        showToast('加载读者数据失败', 'error');
    }
}

function renderReaderTable() {
    const q = currentReaderFilter.toLowerCase();
    const filtered = allReaders.filter(r =>
        !q || r.reader_name.toLowerCase().includes(q) || r.phone.includes(q)
    );
    document.getElementById('readerCount').textContent = `共 ${filtered.length} 条`;
    const tbody = document.getElementById('readerTable');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fas fa-inbox"></i><p>暂无数据</p></td></tr>';
        return;
    }
    tbody.innerHTML = filtered.map(r => `
        <tr>
            <td>${r.reader_id}</td>
            <td><strong>${r.reader_name}</strong></td>
            <td><code style="background:var(--bg-body);padding:2px 8px;border-radius:4px;font-size:12px;">${r.account || '-'}</code></td>
            <td>${r.gender === '男' ? '<i class="fas fa-mars" style="color:var(--info)"></i>' : '<i class="fas fa-venus" style="color:#ec4899"></i>'} ${r.gender}</td>
            <td>${r.phone}</td>
            <td>${r.id_card}</td>
            <td>${formatDate(r.register_date)}</td>
            <td><span class="status-badge ${r.status === '正常' ? 'active' : 'inactive'}">${r.status}</span></td>
        </tr>
    `).join('');
}

function filterReaderTable(val) {
    currentReaderFilter = val;
    renderReaderTable();
}

function openReaderModal() {
    document.getElementById('readerName').value = '';
    document.getElementById('readerGender').value = '男';
    document.getElementById('readerAccount').value = '';
    document.getElementById('readerPassword').value = '';
    document.getElementById('readerPhone').value = '';
    document.getElementById('readerIdCard').value = '';
    document.getElementById('readerDate').value = new Date().toISOString().split('T')[0];
    document.getElementById('readerStatus').value = '正常';
    openModal('readerModal');
}

async function submitReader() {
    const reader_name = document.getElementById('readerName').value.trim();
    const gender = document.getElementById('readerGender').value;
    const account = document.getElementById('readerAccount').value.trim();
    const password = document.getElementById('readerPassword').value.trim() || '123456';
    const phone = document.getElementById('readerPhone').value.trim();
    const id_card = document.getElementById('readerIdCard').value.trim();
    const register_date = document.getElementById('readerDate').value;
    const status = document.getElementById('readerStatus').value;

    if (!account || !reader_name || !phone || !id_card || !register_date) {
        showToast('请填写完整信息', 'warning');
        return;
    }
    try {
        const res = await api.readerAdd({ account, password, reader_name, gender, phone, id_card, register_date, status });
        if (res.code === 200) {
            showToast('读者添加成功');
            closeModal('readerModal');
            await loadReaders();
            await loadDashboard();
        } else {
            showToast(res.msg || '添加失败', 'error');
        }
    } catch (err) {
        showToast('添加失败，请检查网络', 'error');
    }
}

// ==================== 借阅管理 ====================
async function loadBorrows() {
    try {
        const res = await api.borrowList();
        allBorrows = res.data || [];
        renderBorrowTable();
    } catch (err) {
        showToast('加载借阅数据失败', 'error');
    }
}

function renderBorrowTable() {
    const q = currentBorrowFilter.toLowerCase();
    const filtered = allBorrows.filter(b =>
        !q || (b.book_name && b.book_name.toLowerCase().includes(q)) || (b.reader_name && b.reader_name.toLowerCase().includes(q))
    );
    document.getElementById('borrowCount').textContent = `共 ${filtered.length} 条`;
    const tbody = document.getElementById('borrowTable');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="empty-state"><i class="fas fa-inbox"></i><p>暂无数据</p></td></tr>';
        return;
    }
    tbody.innerHTML = filtered.map(b => `
        <tr>
            <td>${b.borrow_id}</td>
            <td><strong>${b.book_name || '-'}</strong></td>
            <td>${b.reader_name || '-'}</td>
            <td>${formatDate(b.borrow_date) || '-'}</td>
            <td>${formatDate(b.due_date) || '-'}</td>
            <td>${formatDate(b.return_date) || '-'}</td>
            <td><span class="status-badge ${(b.borrow_status || '借阅中').trim() === '借阅中' ? 'borrowed' : 'returned'}">${b.borrow_status}</span></td>
            <td class="actions-cell">
                ${(b.borrow_status || '借阅中').trim() === '借阅中' ? `<button class="btn btn-success btn-xs" onclick="returnBook(${b.borrow_id})"><i class="fas fa-check"></i> 归还</button>` : '<span style="color:var(--text-light);font-size:13px;">已完成</span>'}
            </td>
        </tr>
    `).join('');
}

function filterBorrowTable(val) {
    currentBorrowFilter = val;
    renderBorrowTable();
}

async function openBorrowModal() {
    if (allBooks.length === 0) await loadBooks();
    if (allReaders.length === 0) await loadReaders();

    const bookSel = document.getElementById('borrowBook');
    const readerSel = document.getElementById('borrowReader');
    bookSel.innerHTML = '<option value="">请选择图书</option>';
    allBooks.filter(b => b.stock > 0).forEach(b => {
        bookSel.innerHTML += `<option value="${b.book_id}">${b.book_name} (库存:${b.stock})</option>`;
    });
    readerSel.innerHTML = '<option value="">请选择读者</option>';
    allReaders.filter(r => r.status === '正常').forEach(r => {
        readerSel.innerHTML += `<option value="${r.reader_id}">${r.reader_name} - ${r.phone}</option>`;
    });
    document.getElementById('borrowDate').value = new Date().toISOString().split('T')[0];
    const due = new Date();
    due.setDate(due.getDate() + 30);
    document.getElementById('dueDate').value = due.toISOString().split('T')[0];
    openModal('borrowModal');
}

async function submitBorrow() {
    const book_id = document.getElementById('borrowBook').value;
    const reader_id = document.getElementById('borrowReader').value;
    const borrow_date = document.getElementById('borrowDate').value;
    const due_date = document.getElementById('dueDate').value;

    if (!book_id || !reader_id || !borrow_date || !due_date) {
        showToast('请选择图书和读者并填写日期', 'warning');
        return;
    }
    try {
        const res = await api.borrowAdd({ book_id: parseInt(book_id), reader_id: parseInt(reader_id), borrow_date, due_date });
        if (res.code === 200) {
            showToast('借阅成功');
            closeModal('borrowModal');
            await loadBorrows();
            await loadBooks();
            await loadDashboard();
        } else {
            showToast(res.msg || '借阅失败', 'error');
        }
    } catch (err) {
        showToast('借阅失败，请检查网络', 'error');
    }
}

async function returnBook(id) {
    if (!confirm('确定要执行归还操作吗？')) return;
    try {
        const res = await api.borrowReturn(id);
        if (res.code === 200) {
            showToast('归还成功');
            await loadBorrows();
            await loadBooks();
            await loadDashboard();
        } else {
            showToast(res.msg || '归还失败', 'error');
        }
    } catch (err) {
        showToast('归还失败，请检查网络', 'error');
    }
}