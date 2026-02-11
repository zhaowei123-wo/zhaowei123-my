document.getElementById('taskForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('name').value,
        contact: document.getElementById('contact').value,
        taskType: document.getElementById('taskType').value,
        description: document.getElementById('description').value,
        budget: document.getElementById('budget').value
    };
    
    const resultBox = document.getElementById('result');
    resultBox.style.display = 'block';
    resultBox.className = 'result-box';
    resultBox.textContent = '正在提交...';
    
    try {
        const response = await fetch('/api/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            resultBox.className = 'result-box success';
            resultBox.innerHTML = `
                <strong>✅ 提交成功！</strong><br>
                任务编号：${result.taskId}<br>
                预计报价：${result.estimatedPrice}<br>
                我们会尽快联系您！
            `;
            document.getElementById('taskForm').reset();
        } else {
            resultBox.className = 'result-box error';
            resultBox.textContent = '❌ 提交失败：' + result.message;
        }
    } catch (error) {
        resultBox.className = 'result-box error';
        resultBox.textContent = '❌ 网络错误，请重试';
    }
});
