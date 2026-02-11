const axios = require('axios');

const APP_ID = 'cli_a90b2b8ca93adbde';
const APP_SECRET = 'tCdmJKfip7vTddDoRvoxjbgoRkHABfas';
const RECEIVE_ID = 'oc_dca3501dbb0bb93d24e7a5c91fa02833';
let accessToken = null;

async function getAccessToken() {
    try {
        const response = await axios.post(
            'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
            { app_id: APP_ID, app_secret: APP_SECRET }
        );
        accessToken = response.data.tenant_access_token;
        return accessToken;
    } catch (error) {
        console.error('获取access_token失败:', error.response?.data || error.message);
        return null;
    }
}

async function sendTaskNotification(task) {
    try {
        const token = await getAccessToken();
        if (!token) {
            console.error('❌ 无法获取access_token');
            return false;
        }
        
        const message = '📋 新任务！\n🏷️ ' + task.taskId + '\n👤 ' + task.name + '\n💰 ' + task.budget + '\n💵 报价：' + task.estimatedPrice;
        
        const response = await axios.post(
            'https://open.feishu.cn/open-apis/im/v1/messages',
            {
                receive_id_type: 'open_id',
                receive_id: RECEIVE_ID,
                msg_type: 'text',
                content: JSON.stringify({ text: message })
            },
            {
                headers: {
                    'Authorization': 'Bearer ' + token,
                    'Content-Type': 'application/json'
                }
            }
        );
        
        console.log('✅ 飞书通知已发送:', response.data);
        return true;
    } catch (error) {
        console.error('❌ 飞书通知失败:', error.response?.data || error.message);
        return false;
    }
}

module.exports = { sendTaskNotification };
