from flask import Flask, request, jsonify
from flask_cors import CORS
import pymysql
import datetime
import json

class CustomJSONEncoder(json.JSONEncoder):
    def default(self, obj):
        if isinstance(obj, (datetime.date, datetime.datetime)):
            return obj.isoformat()
        return super().default(obj)

app = Flask(__name__)
app.json_encoder = CustomJSONEncoder
CORS(app)

# 数据库连接
def get_db_connection():
    return pymysql.connect(
        host='localhost',
        user='root',
        password='Zhw094721',  # 改成你的 MySQL 密码
        database='book_management',
        cursorclass=pymysql.cursors.DictCursor
    )

# ------------------- 登录 -------------------
@app.route('/api/login', methods=['POST'])
def login():
    data = request.json
    account = data.get('account')
    password = data.get('password')
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("SELECT * FROM admin WHERE account=%s AND password=%s", (account, password))
        admin = cursor.fetchone()
    conn.close()
    if admin:
        return jsonify({"code": 200, "msg": "登录成功", "data": admin})
    return jsonify({"code": 400, "msg": "账号或密码错误"})

# ------------------- 分类管理 -------------------
@app.route('/api/category/list')
def category_list():
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("SELECT * FROM category")
        data = cursor.fetchall()
    conn.close()
    return jsonify({"code":200,"data":data})

@app.route('/api/category/add', methods=['POST'])
def category_add():
    data = request.json
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute(
            "INSERT INTO category(category_name, description) VALUES(%s,%s)",
            (data['category_name'], data.get('description',''))
        )
        conn.commit()
    conn.close()
    return jsonify({"code":200,"msg":"添加成功"})

# ------------------- 图书管理 -------------------
@app.route('/api/book/list')
def book_list():
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("""
            SELECT b.*, c.category_name
            FROM book b LEFT JOIN category c ON b.category_id = c.category_id
        """)
        data = cursor.fetchall()
    conn.close()
    return jsonify({"code":200,"data":data})

@app.route('/api/book/add', methods=['POST'])
def book_add():
    d=request.json
    conn=get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("""
            INSERT INTO book(isbn, book_name, author, publisher, publish_date, price, stock, category_id)
            VALUES(%s,%s,%s,%s,%s,%s,%s,%s)
        """, (d['isbn'], d['book_name'], d['author'], d['publisher'], d['publish_date'], d['price'], d['stock'], d['category_id']))
        conn.commit()
    conn.close()
    return jsonify({"code":200,"msg":"添加成功"})

@app.route('/api/book/update', methods=['POST'])
def book_update():
    d = request.json
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("""
            UPDATE book SET isbn=%s, book_name=%s, author=%s, publisher=%s, publish_date=%s, price=%s, stock=%s, category_id=%s
            WHERE book_id=%s
        """, (d['isbn'], d['book_name'], d['author'], d['publisher'], d['publish_date'], d['price'], d['stock'], d['category_id'], d['book_id']))
        conn.commit()
    conn.close()
    return jsonify({"code":200,"msg":"修改成功"})

@app.route('/api/book/delete/<int:id>')
def book_delete(id):
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("DELETE FROM book WHERE book_id=%s", (id,))
        conn.commit()
    conn.close()
    return jsonify({"code":200,"msg":"删除成功"})

# ------------------- 读者管理 -------------------
@app.route('/api/reader/list')
def reader_list():
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("SELECT * FROM reader")
        data = cursor.fetchall()
    conn.close()
    return jsonify({"code":200,"data":data})

@app.route('/api/reader/add', methods=['POST'])
def reader_add():
    d = request.json
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("""
            INSERT INTO reader(reader_name, gender, phone, id_card, register_date, status)
            VALUES(%s,%s,%s,%s,%s,%s)
        """, (d['reader_name'], d['gender'], d['phone'], d['id_card'], d['register_date'], d['status']))
        conn.commit()
    conn.close()
    return jsonify({"code":200,"msg":"添加成功"})

# ------------------- 借阅管理 -------------------
@app.route('/api/borrow/list')
def borrow_list():
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("""
            SELECT br.*, b.book_name, r.reader_name
            FROM borrow br
            LEFT JOIN book b ON br.book_id = b.book_id
            LEFT JOIN reader r ON br.reader_id = r.reader_id
        """)
        data = cursor.fetchall()
    conn.close()
    return jsonify({"code":200,"data":data})

@app.route('/api/borrow/add', methods=['POST'])
def borrow_add():
    d = request.json
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("""
            INSERT INTO borrow(book_id, reader_id, borrow_date, due_date, borrow_status)
            VALUES(%s,%s,%s,%s,'借阅中')
        """, (d['book_id'], d['reader_id'], d['borrow_date'], d['due_date']))
        cursor.execute("UPDATE book SET stock = stock - 1 WHERE book_id=%s", (d['book_id'],))
        conn.commit()
    conn.close()
    return jsonify({"code":200,"msg":"借阅成功"})

@app.route('/api/borrow/return/<int:id>')
def borrow_return(id):
    conn = get_db_connection()
    with conn.cursor() as cursor:
        cursor.execute("SELECT * FROM borrow WHERE borrow_id=%s", (id,))
        item = cursor.fetchone()
        cursor.execute("UPDATE borrow SET return_date=NOW(), borrow_status='已归还' WHERE borrow_id=%s", (id,))
        cursor.execute("UPDATE book SET stock = stock + 1 WHERE book_id=%s", (item['book_id'],))
        conn.commit()
    conn.close()
    return jsonify({"code":200,"msg":"已归还"})

if __name__ == '__main__':
    app.run(debug=True)