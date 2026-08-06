<script setup>
import { computed, reactive, watch } from 'vue'
import Button from 'primevue/button'
import Drawer from 'primevue/drawer'
import { csrfHeaders } from '../utils/csrf.js'

const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:show'])

const formValue = reactive({
  name: '',
  phone: '',
  company: '',
  message: '',
})

const status = reactive({
  phase: 'idle',
  message: '',
})

const submitting = computed(() => status.phase === 'submitting')
const success = computed(() => status.phase === 'success')
const errorStatus = computed(() => status.phase === 'server-error' || status.phase === 'network-error')

watch(
  () => props.show,
  (visible) => {
    if (!visible) {
      status.phase = 'idle'
      status.message = ''
    }
  },
)

function updateVisible(value) {
  emit('update:show', value)
}

function resetForm() {
  formValue.name = ''
  formValue.phone = ''
  formValue.company = ''
  formValue.message = ''
}

async function submitInquiry() {
  status.phase = 'submitting'
  status.message = '提交中...'

  try {
    const response = await fetch('/api/contact-inquiries/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...csrfHeaders(),
      },
      credentials: 'same-origin',
      body: JSON.stringify(formValue),
    })

    let result = null

    try {
      result = await response.json()
    } catch {
      result = null
    }

    if (!response.ok) {
      status.phase = 'server-error'
      status.message = result?.message || '服务端处理失败，请稍后重试。'
      return
    }

    status.phase = result?.ok === false ? 'server-error' : 'success'
    status.message = result?.message || (status.phase === 'success' ? '提交成功，我们会尽快与您联系。' : '服务端处理失败，请稍后重试。')

    if (status.phase === 'success') {
      resetForm()
    }
  } catch {
    status.phase = 'network-error'
    status.message = '网络异常，请检查连接后重试。'
  }
}
</script>

<template>
  <Drawer :visible="show" position="right" :style="{ width: 'min(100%, 520px)' }" :pt="{ root: { class: 'inquiry-panel' }, content: { class: 'inquiry-drawer' } }" @update:visible="updateVisible">
    <template #header>
      <p class="kicker inquiry-kicker">START A CONVERSATION</p>
    </template>

    <div class="inquiry-drawer-copy">
      <h2>
        告诉我们<br />
        <em>您的需求。</em>
      </h2>
      <p>留下联系方式，我们的项目顾问将在一个工作日内与您联系。</p>
    </div>

    <form class="inquiry-form" @submit.prevent="submitInquiry">
      <label>
        姓名
        <input v-model="formValue.name" type="text" placeholder="请输入姓名" />
      </label>

      <label>
        联系电话
        <input v-model="formValue.phone" type="text" placeholder="请输入联系电话" />
      </label>

      <label>
        公司
        <input v-model="formValue.company" type="text" placeholder="请输入公司名称" />
      </label>

      <label>
        需求描述
        <textarea v-model="formValue.message" rows="4" placeholder="请描述您关注的产品、项目阶段或交付需求"></textarea>
      </label>

      <p v-if="submitting || success || errorStatus" class="form-status" :class="`is-${status.phase}`">
        {{ status.message }}
      </p>

      <Button type="submit" :loading="submitting" class="drawer-submit">
        提交咨询
      </Button>
    </form>
  </Drawer>
</template>
