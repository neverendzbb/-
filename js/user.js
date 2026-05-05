let allBooks = [];
let allCategories = [];
let myBorrows = [];
let currentBookFilter = '';
let currentCategoryFilter = '';
let currentBorrowFilter = '';
let borrowTargetBook = null;

const user = JSON.parse(localStorage.getItem('currentUser'));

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

function todayStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function addDays(dateStr, days) {
    const d = new Date(dateStr);
    d.setDate(d.getDate() + days);
    return formatDate(d);
}

document.addEventListener('DOMContentLoaded', () => {
    if (!user || user.role !== 'user') {
        window.location.href = 'login.html';
        return;
    }
    document.getElementById('userName').textContent = user.reader_name || user.account || '用户';
    document.getElementById('userAvatar').textContent = (user.reader_name || user.account || '用')[0];

    initNavigation();
    loadDashboard();
    loadCategories();
    loadBooks();
    loadMyBorrows();
    document.getElementById('logoutBtn').addEventListener('click', logout);
});

function initNavigation() {
    const navItems = document.querySelectorAll('.nav-item[data-section]');
    const sections = {
        dashboard: { title: '系统首页', desc: '图书管理系统概览' },
        category: { title: '分类浏览', desc: '浏览所有图书分类' },
        book: { title: '图书浏览', desc: '浏览所有图书信息' },
        borrow: { title: '我的借阅', desc: '查看我的借阅记录' },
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

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}

// ==================== 仪表盘 ====================
async function loadDashboard() {
    try {
        const [books, categories, borrows] = await Promise.all([
            api.bookList(), api.categoryList(), api.borrowUserList(user.reader_id)
        ]);
        const bookData = books.data || [];
        const categoryData = categories.data || [];
        myBorrows = borrows.data || [];

        const borrowing = myBorrows.filter(b => (b.borrow_status || '').trim() === '借阅中');
        const returned = myBorrows.filter(b => (b.borrow_status || '').trim() === '已归还');
        const lowStock = bookData.filter(b => b.stock < 5);

        document.getElementById('statBooks').textContent = bookData.length;
        document.getElementById('statCategories').textContent = categoryData.length;
        document.getElementById('statMyBorrowing').textContent = borrowing.length;
        document.getElementById('statMyReturned').textContent = returned.length;
        document.getElementById('statLowStock').textContent = lowStock.length;
        document.getElementById('statMyInfo').textContent = user.status === '正常' ? '正常' : '冻结';
        if (user.status !== '正常') {
            document.getElementById('statMyInfo').style.color = 'var(--danger)';
        }

        const recent = myBorrows.slice(-5).reverse();
        const tbody = document.getElementById('dashboardBorrowTable');
        if (recent.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="empty-state"><i class="fas fa-inbox"></i><p>暂无借阅记录</p></td></tr>';
        } else {
            tbody.innerHTML = recent.map(b => `
                <tr>
                    <td><strong>${b.book_name || '-'}</strong></td>
                    <td>${formatDate(b.borrow_date) || '-'}</td>
                    <td>${formatDate(b.due_date) || '-'}</td>
                    <td><span class="status-badge ${(b.borrow_status || '').trim() === '借阅中' ? 'borrowed' : 'returned'}">${b.borrow_status}</span></td>
                </tr>
            `).join('');
        }
    } catch (err) {
        showToast('加载数据失败', 'error');
    }
}

// ==================== 分类浏览 ====================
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
    const filtered = allCategories.filter(c => c.category_name.includes(currentCategoryFilter));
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

// ==================== 图书浏览 ====================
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
    const disabled = user.status !== '正常';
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
                ${b.stock > 0 && !disabled
                    ? `<button class="btn btn-primary btn-xs" onclick="openBorrowModal(${b.book_id},'${b.book_name.replace(/'/g, "\\'")}')"><i class="fas fa-hand-holding-heart"></i> 借书</button>`
                    : b.stock <= 0
                        ? '<span style="color:var(--danger);font-size:12px;font-weight:500;">库存不足</span>'
                        : '<span style="color:var(--text-light);font-size:12px;">已冻结</span>'}
            </td>
        </tr>
    `).join('');
}

function filterBookTable(val) {
    currentBookFilter = val;
    renderBookTable();
}

// ==================== 借书弹窗 ====================
function openBorrowModal(bookId, bookName) {
    if (user.status !== '正常') {
        showToast('您的账号已冻结，无法借书', 'error');
        return;
    }
    borrowTargetBook = { book_id: bookId, book_name: bookName };
    document.getElementById('borrowBookName').textContent = bookName;
    const today = todayStr();
    document.getElementById('borrowDate').value = today;
    document.getElementById('dueDate').value = addDays(today, 30);
    document.getElementById('borrowModal').classList.add('show');
}

function closeBorrowModal() {
    document.getElementById('borrowModal').classList.remove('show');
    borrowTargetBook = null;
}

document.getElementById('borrowModal')?.addEventListener('click', (e) => {
    if (e.target === document.getElementById('borrowModal')) closeBorrowModal();
});

async function confirmBorrow() {
    if (!borrowTargetBook) return;
    const borrow_date = document.getElementById('borrowDate').value;
    const due_date = document.getElementById('dueDate').value;
    if (!borrow_date || !due_date) {
        showToast('请选择日期', 'error');
        return;
    }
    if (due_date < borrow_date) {
        showToast('应还日期不能早于借阅日期', 'error');
        return;
    }

    const btn = document.getElementById('confirmBorrowBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 借阅中...';

    try {
        const res = await api.borrowAdd({
            book_id: borrowTargetBook.book_id,
            reader_id: user.reader_id,
            borrow_date,
            due_date
        });
        if (res.code === 200) {
            showToast('借阅成功！');
            closeBorrowModal();
            loadBooks();
            loadMyBorrows();
            loadDashboard();
        } else {
            showToast(res.msg || '借阅失败', 'error');
        }
    } catch (err) {
        showToast('网络连接失败', 'error');
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-check"></i> 确认借阅';
    }
}

// ==================== 我的借阅 ====================
async function loadMyBorrows() {
    try {
        const res = await api.borrowUserList(user.reader_id);
        myBorrows = res.data || [];
        renderBorrowTable();
    } catch (err) {
        showToast('加载借阅数据失败', 'error');
    }
}

function renderBorrowTable() {
    const q = currentBorrowFilter.toLowerCase();
    const filtered = myBorrows.filter(b =>
        !q || (b.book_name && b.book_name.toLowerCase().includes(q))
    );
    document.getElementById('borrowCount').textContent = `共 ${filtered.length} 条`;
    const tbody = document.getElementById('borrowTable');
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-state"><i class="fas fa-inbox"></i><p>暂无借阅记录</p></td></tr>';
        return;
    }
    tbody.innerHTML = filtered.map(b => `
        <tr>
            <td>${b.borrow_id}</td>
            <td><strong>${b.book_name || '-'}</strong></td>
            <td>${formatDate(b.borrow_date) || '-'}</td>
            <td>${formatDate(b.due_date) || '-'}</td>
            <td>${formatDate(b.return_date) || '-'}</td>
            <td><span class="status-badge ${(b.borrow_status || '').trim() === '借阅中' ? 'borrowed' : 'returned'}">${b.borrow_status}</span></td>
            <td class="actions-cell">
                ${(b.borrow_status || '').trim() === '借阅中'
                    ? `<button class="btn btn-success btn-xs" onclick="returnBook(${b.borrow_id})"><i class="fas fa-undo"></i> 归还</button>`
                    : '<span style="color:var(--text-light);font-size:13px;">已完成</span>'}
            </td>
        </tr>
    `).join('');
}

function filterBorrowTable(val) {
    currentBorrowFilter = val;
    renderBorrowTable();
}

// ==================== 归还图书 ====================
async function returnBook(borrowId) {
    if (!confirm('确认归还此书？')) return;
    try {
        const res = await api.borrowReturn(borrowId);
        if (res.code === 200) {
            showToast('归还成功！');
            loadMyBorrows();
            loadDashboard();
            loadBooks();
        } else {
            showToast(res.msg || '归还失败', 'error');
        }
    } catch (err) {
        showToast('网络连接失败', 'error');
    }
}