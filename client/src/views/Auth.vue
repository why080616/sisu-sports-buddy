<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import api from '../api/request'
import { useUserStore } from '../store/user'
import { COLLEGES, LOCATIONS } from '../utils/constants'
import SisuMascot from '../components/SisuMascot.vue'
import SisuBuilding from '../components/SisuBuilding.vue'

const route = useRoute()
const router = useRouter()
const store = useUserStore()
const activeTab = ref('login')
const loading = ref(false)
const loginRef = ref()
const registerRef = ref()

const loginForm = reactive({ studentId: '', password: '' })
const registerForm = reactive({
  studentId: '',
  password: '',
  gender: '',
  college: '',
  sports: [],
  nickname: '',
  contact: ''
})

const loginRules = {
  studentId: [{ required: true, message: '请输入学号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const registerRules = {
  studentId: [
    { required: true, message: '请输入学号', trigger: 'blur' },
    { pattern: /^[0-9A-Za-z]{6,20}$/, message: '学号为 6-20 位数字或字母', trigger: 'blur' }
  ],
  password: [{ required: true, min: 6, message: '密码至少 6 位', trigger: 'blur' }],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  college: [{ required: true, message: '请选择或填写学院', trigger: 'change' }],
  sports: [{ type: 'array', required: true, min: 1, message: '请至少选择一项喜好运动类型', trigger: 'change' }]
}

function goNext() {
  const redirect = route.query.redirect
  router.push(typeof redirect === 'string' ? redirect : '/')
}

async function submitLogin() {
  await loginRef.value.validate()
  loading.value = true
  try {
    const data = await api.post('/auth/login', loginForm)
    store.setAuth(data)
    ElMessage.success(`欢迎回来，${data.user.displayName}`)
    goNext()
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}

async function submitRegister() {
  await registerRef.value.validate()
  loading.value = true
  try {
    const data = await api.post('/auth/register', registerForm)
    store.setAuth(data)
    ElMessage.success('注册成功，初始信誉分为 100')
    goNext()
  } catch (error) {
    ElMessage.error(error.message)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <div class="auth-intro">
      <div class="intro-art" aria-hidden="true">
        <div class="intro-building"><SisuBuilding :width="300" /></div>
        <div class="intro-mascot"><SisuMascot :size="132" /></div>
      </div>
      <span class="eyebrow">SISU SPORTS BUDDY</span>
      <h1>在松江，找到一起运动的人</h1>
      <p>用学号完成校内身份认证，发布或加入邀约。信誉分贯穿每一次约定，让约球更靠谱。</p>
      <ul class="intro-list">
        <li>初始信誉分 100，全平台公开可见</li>
        <li>信誉分 ≥ 90 可发布邀约，≥ 85 可报名加入</li>
        <li>完成邀约与每周日都能恢复信誉分</li>
      </ul>
    </div>

    <div class="auth-card blue-card">
      <el-tabs v-model="activeTab" stretch>
        <el-tab-pane label="登录" name="login">
          <el-form ref="loginRef" :model="loginForm" :rules="loginRules" label-position="top" @submit.prevent="submitLogin">
            <el-form-item label="学号" prop="studentId">
              <el-input v-model="loginForm.studentId" placeholder="请输入学号" size="large" />
            </el-form-item>
            <el-form-item label="密码" prop="password">
              <el-input v-model="loginForm.password" type="password" show-password placeholder="请输入密码" size="large" @keyup.enter="submitLogin" />
            </el-form-item>
            <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="submitLogin">登录</el-button>
          </el-form>
          <p class="demo-tip">演示账号：202110001 ~ 202110004，密码统一为 123456（需先运行种子脚本）</p>
        </el-tab-pane>

        <el-tab-pane label="注册" name="register">
          <el-form ref="registerRef" :model="registerForm" :rules="registerRules" label-position="top" @submit.prevent="submitRegister">
            <el-form-item label="学号" prop="studentId">
              <el-input v-model="registerForm.studentId" placeholder="6-20 位数字或字母" />
            </el-form-item>
            <el-form-item label="密码" prop="password">
              <el-input v-model="registerForm.password" type="password" show-password placeholder="至少 6 位" />
            </el-form-item>
            <el-form-item label="性别" prop="gender">
              <el-radio-group v-model="registerForm.gender">
                <el-radio value="男">男</el-radio>
                <el-radio value="女">女</el-radio>
              </el-radio-group>
            </el-form-item>
            <el-form-item label="所属学院" prop="college">
              <el-select v-model="registerForm.college" filterable allow-create default-first-option placeholder="选择或输入学院" class="full-width">
                <el-option v-for="item in COLLEGES" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
            <el-form-item label="喜好运动类型（可多选）" prop="sports">
              <el-select v-model="registerForm.sports" multiple collapse-tags collapse-tags-tooltip placeholder="选择你常去的运动场地 / 项目" class="full-width">
                <el-option v-for="item in LOCATIONS" :key="item" :label="item" :value="item" />
              </el-select>
            </el-form-item>
            <el-form-item label="昵称（可选）">
              <el-input v-model="registerForm.nickname" placeholder="不填则展示脱敏学号" maxlength="20" />
            </el-form-item>
            <el-form-item label="联系方式（可选，仅同邀约参与用户可见）">
              <el-input v-model="registerForm.contact" placeholder="如微信号 / QQ 号" maxlength="60" />
            </el-form-item>
            <el-button type="primary" size="large" class="submit-btn" :loading="loading" @click="submitRegister">注册并开始约球</el-button>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>
  </div>
</template>

<style scoped>
.auth-page {
  width: min(1080px, calc(100% - 32px));
  margin: 0 auto;
  padding: 56px 0 60px;
  display: grid;
  grid-template-columns: 1fr 460px;
  gap: 64px;
  align-items: center;
}

.intro-art {
  position: relative;
  height: 150px;
  margin-bottom: 8px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
}

.intro-building {
  opacity: 0.9;
  align-self: flex-end;
}

.intro-mascot {
  position: absolute;
  right: 18%;
  bottom: -10px;
  animation: mascot-bob 3.6s ease-in-out infinite;
}

@keyframes mascot-bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-8px); }
}

.eyebrow {
  font-size: 12px;
  letter-spacing: 2px;
  color: var(--sisu-accent);
  font-weight: 700;
}

.auth-intro h1 {
  margin: 14px 0 18px;
  font-size: 38px;
  line-height: 1.25;
  color: var(--sisu-blue-dark);
}

.auth-intro p {
  margin: 0;
  font-size: 16px;
  line-height: 1.8;
  color: var(--text-muted);
}

.intro-list {
  margin: 26px 0 0;
  padding: 0;
  list-style: none;
}

.intro-list li {
  position: relative;
  padding-left: 20px;
  margin-bottom: 12px;
  color: var(--text-main);
  font-size: 14px;
}

.intro-list li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 8px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--sisu-accent);
}

.auth-card {
  padding: 26px 28px 20px;
}

.submit-btn {
  width: 100%;
  margin-top: 6px;
}

.full-width {
  width: 100%;
}

.demo-tip {
  margin: 14px 0 0;
  font-size: 12px;
  color: var(--text-muted);
  text-align: center;
}

@media (max-width: 900px) {
  .auth-page {
    grid-template-columns: 1fr;
    gap: 28px;
    padding-top: 32px;
  }

  .auth-intro h1 {
    font-size: 28px;
  }
}
</style>
