// 纯前端模式：所有数据操作在浏览器 localStorage 完成，无需后端服务。
// 接口形态与原来的 axios 请求层一致（get / post / patch），页面代码无需修改。
import localStore from './localStore'

export default localStore
