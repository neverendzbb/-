const API_BASE = 'http://127.0.0.1:5000/api';

async function request(url, options = {}) {
    const config = {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    };
    const response = await fetch(`${API_BASE}${url}`, config);
    return response.json();
}

const api = {
    // 登录
    login(account, password) {
        return request('/login', {
            method: 'POST',
            body: JSON.stringify({ account, password }),
        });
    },

    // 分类管理
    categoryList() {
        return request('/category/list');
    },
    categoryAdd(data) {
        return request('/category/add', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    // 图书管理
    bookList() {
        return request('/book/list');
    },
    bookAdd(data) {
        return request('/book/add', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
    bookUpdate(data) {
        return request('/book/update', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
    bookDelete(id) {
        return request(`/book/delete/${id}`);
    },

    // 读者管理
    readerList() {
        return request('/reader/list');
    },
    readerAdd(data) {
        return request('/reader/add', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    // 借阅管理
    borrowList() {
        return request('/borrow/list');
    },
    borrowAdd(data) {
        return request('/borrow/add', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },
    borrowReturn(id) {
        return request(`/borrow/return/${id}`);
    },
};
