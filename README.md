# 📚 图书管理系统

一个基于 **Flask + MySQL + 原生 HTML/CSS/JS** 构建的双角色图书管理系统，支持管理员后台管理和普通用户自助借阅。

## 技术栈

| 层级     | 技术                                |
| -------- | ----------------------------------- |
| 后端     | Python Flask + PyMySQL              |
| 数据库   | MySQL（`book_management`）          |
| 前端     | 原生 HTML5 + CSS3 + JavaScript ES6+ |
| 样式     | Flex/Grid 布局 + CSS 变量 + 玻璃态  |
| 图标     | Font Awesome 6.5.1                  |
| 架构     | RESTful API + SPA 单页应用          |

## 功能概览

### 👑 管理员系统（`index.html`）

| 模块       | 功能                                   |
| ---------- | -------------------------------------- |
| 系统首页   | 数据统计仪表盘（图书/读者/借阅/分类）  |
| 用户管理   | 管理员登录验证                         |
| 分类管理   | 图书分类的增删改查                     |
| 图书管理   | 图书的增删改查（含 ISBN、出版社、日期等） |
| 读者管理   | 读者信息管理（含账号/密码，支持前台登录） |
| 借阅管理   | 借阅记录查询、新增借阅、归还图书       |

### 👤 用户系统（`user.html`）

| 模块       | 功能                                   |
| ---------- | -------------------------------------- |
| 系统首页   | 个人借阅数据看板（借阅中/已归还/账户状态） |
| 分类浏览   | 图书分类浏览（只读）                   |
| 图书浏览   | 全部图书列表，支持**自助借书**（库存 > 0 且账号正常） |
| 我的借阅   | 个人借阅记录，支持**自助归还**         |
| 用户注册   | 自助注册账号（填写姓名/手机/身份证等） |

## 数据库表结构

- **`admin`** — 管理员账号密码
- **`reader`** — 读者信息（含 `account`/`password`，作为普通用户登录凭据）
- **`category`** — 图书分类
- **`book`** — 图书信息（关联 `category_id`）
- **`borrow`** — 借阅记录（关联 `book_id`、`reader_id`，含借还日期/状态）

## 快速启动

### 1. 安装依赖

```bash
pip install flask flask-cors pymysql
```

### 2. 创建数据库

在 MySQL 中执行以下 SQL：

```sql
CREATE DATABASE IF NOT EXISTS book_management DEFAULT CHARSET utf8mb4;

USE book_management;

-- 管理员表
CREATE TABLE admin (
    admin_id INT AUTO_INCREMENT PRIMARY KEY,
    account VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(50) NOT NULL
);
INSERT INTO admin (account, password) VALUES ('admin', 'admin123');

-- 分类表
CREATE TABLE category (
    category_id INT AUTO_INCREMENT PRIMARY KEY,
    category_name VARCHAR(100) NOT NULL,
    description VARCHAR(255) DEFAULT ''
);

-- 图书表
CREATE TABLE book (
    book_id INT AUTO_INCREMENT PRIMARY KEY,
    isbn VARCHAR(20),
    book_name VARCHAR(200) NOT NULL,
    author VARCHAR(100),
    publisher VARCHAR(200),
    publish_date DATE,
    price DECIMAL(10,2),
    stock INT DEFAULT 0,
    category_id INT,
    FOREIGN KEY (category_id) REFERENCES category(category_id)
);

-- 读者表
CREATE TABLE reader (
    reader_id INT AUTO_INCREMENT PRIMARY KEY,
    account VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(50) NOT NULL DEFAULT '123456',
    reader_name VARCHAR(100) NOT NULL,
    gender VARCHAR(10) DEFAULT '男',
    phone VARCHAR(20),
    id_card VARCHAR(20),
    register_date DATE,
    status VARCHAR(20) DEFAULT '正常'
);

-- 借阅表
CREATE TABLE borrow (
    borrow_id INT AUTO_INCREMENT PRIMARY KEY,
    book_id INT NOT NULL,
    reader_id INT NOT NULL,
    borrow_date DATE,
    due_date DATE,
    return_date DATETIME,
    borrow_status VARCHAR(20) DEFAULT '借阅中',
    FOREIGN KEY (book_id) REFERENCES book(book_id),
    FOREIGN KEY (reader_id) REFERENCES reader(reader_id)
);
```

### 3. 修改数据库配置

打开 `app.py`，修改数据库连接信息：

```python
pymysql.connect(
    host='localhost',
    user='root',
    password='你的密码',  # 改为你的 MySQL 密码
    database='book_management'
)
```

### 4. 启动服务

```bash
python app.py
```

服务默认运行在 `http://127.0.0.1:5000`

### 5. 访问页面

- 管理员登录：`http://127.0.0.1:5000` → `login.html`
- 普通用户登录：`login.html` 切换到「普通用户」标签
- 默认管理员账号：`admin / admin123`

## 项目结构

```
图书管理系统/
├── app.py              # Flask 后端 (REST API)
├── login.html          # 登录页 (管理员/用户切换 + 注册)
├── index.html          # 管理员 SPA
├── user.html           # 用户 SPA
├── css/
│   └── style.css       # 全局样式 (约 960 行)
├── js/
│   ├── api.js          # API 请求封装
│   ├── app.js          # 管理员页面逻辑
│   └── user.js         # 用户页面逻辑
└── README.md
```

## API 接口一览

| 方法 | 路径                          | 说明               |
| ---- | ----------------------------- | ------------------ |
| POST | `/api/login`                  | 管理员登录         |
| POST | `/api/user/login`             | 用户登录           |
| POST | `/api/user/register`          | 用户注册           |
| GET  | `/api/category/list`          | 分类列表           |
| POST | `/api/category/add`           | 添加分类           |
| GET  | `/api/book/list`              | 图书列表           |
| POST | `/api/book/add`               | 添加图书           |
| POST | `/api/book/update`            | 修改图书           |
| GET  | `/api/book/delete/<id>`       | 删除图书           |
| GET  | `/api/reader/list`            | 读者列表           |
| POST | `/api/reader/add`             | 添加读者           |
| GET  | `/api/borrow/list`            | 借阅列表           |
| POST | `/api/borrow/add`             | 新增借阅           |
| GET  | `/api/borrow/return/<id>`     | 归还图书           |
| GET  | `/api/borrow/user/<reader_id>`| 按读者查询借阅记录 |
