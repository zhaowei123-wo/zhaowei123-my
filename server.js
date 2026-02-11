const express = require('express');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();
const { sendTaskNotification } = require('./feishu');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(express.static('public'));

const db = new sqlite3.Database('./tasks.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        taskId TEXT UNIQUE,
        name TEXT,
        contact TEXT,
        taskType TEXT,
        description TEXT,
        budget TEXT,
        estimatedPrice TEXT,
        status TEXT DEFAULT 'pending',
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
});

function calculatePrice(taskType, description, budget) {
    const basePrices = { 'code': 100, 'data': 150, 'doc': 80, 'automation': 120, 'other': 100 };
    let price = basePrices[taskType] || 100;
    if (description.length > 200) price += 50;
    if (description.length > 500) price += 100;
    if (budget && budget !== '50-100') {
        const budgetRanges = { '100-300': 200, '300-500': 400, '500+': 600 };
        price = Math.max(price, (budgetRanges[budget] || 100) * 0.8);
    }
    return `¥${Math.round(price)}`;
}

function generateTaskId() {
    return `TASK-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
}

app.post('/api/submit', (req, res) => {
    const { name, contact, taskType, description, budget } = req.body;
    if (!name || !contact || !taskType || !description) {
        return res.json({ success: false, message: '请填写所有必填项' });
    }
    
    const taskId = generateTaskId();
    const estimatedPrice = calculatePrice(taskType, description, budget);
    
    db.run(`INSERT INTO tasks VALUES (?,?,?,?,?,?,?,?,?,CURRENT_TIMESTAMP)`,
        [null, taskId, name, contact, taskType, description, budget, estimatedPrice, 'pending'],
        function(err) {
            if (err) { console.error('数据库错误:', err); return res.json({ success: false, message: '数据库错误' }); }
            const task = { taskId, name, contact, taskType, description, budget, estimatedPrice };
            console.log(`📋 新任务：${taskId} | ${name} | ${budget}`);
            sendTaskNotification(task);
            res.json({ success: true, taskId, estimatedPrice });
        });
});

app.get('/api/tasks', (req, res) => {
    db.all('SELECT * FROM tasks ORDER BY createdAt DESC', [], (err, rows) => {
        if (err) return res.json({ success: false, message: '查询失败' });
        res.json({ success: true, tasks: rows });
    });
});

app.post('/api/update', (req, res) => {
    const { taskId, status } = req.body;
    if (!taskId || !status) { return res.json({ success: false, message: '参数错误' }); }
    
    db.run('UPDATE tasks SET status = ? WHERE taskId = ?', [status, taskId], function(err) {
        if (err) { return res.json({ success: false, message: '更新失败' }); }
        console.log(`✅ 任务状态更新：${taskId} → ${status}`);
        res.json({ success: true });
    });
});

app.listen(PORT, () => {
    console.log(`🚀 AutoWork 已启动: http://localhost:${PORT}`);
});
