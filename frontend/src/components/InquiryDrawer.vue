<script setup>
import { computed, reactive, watch } from 'vue'
import { NAlert, NButton, NDrawer, NDrawerContent, NForm, NFormItem, NInput } from 'naive-ui'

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

const statusType = computed(() => {
  if (status.phase === 'success') return 'success'
  if (status.phase === 'server-error' || status.phase === 'network-error') return 'error'
  return 'info'
})

const submitting = computed(() => status.phase === 'submitting')
const success = computed(() => status.phase === 'success')
const error = computed(() => status.phase === 'server-error' || status.phase === 'network-error')

watch(
  () => props.show,
  (visible) => {
    if (!visible) {
      status.phase = 'idle'
      status.message = ''
    }
  },
)

function closeDrawer() {
  emit('update:show', false)
}

function resetForm() {
  formValue.name = ''
  formValue.phone = ''
  formValue.company = ''
  formValue.message = ''
}

async function submitInquiry() {
  status.phase = 'submitting'
  status.message = '提交中…'

  try {
    const response = await fetch('/api/contact-inquiries/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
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
  <NDrawer
    :show="show"
    :width="520"
    placement="right"
    class="inquiry-panel"
    @mask-click="closeDrawer"
    @update:show="emit('update:show', $event)"
  >
    <NDrawerContent closable body-content-class="inquiry-drawer">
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

      <NForm class="inquiry-form" :model="formValue" @submit.prevent="submitInquiry">
        <NFormItem label="姓名" path="name">
          <NInput v-model:value="formValue.name" placeholder="请输入姓名" clearable />
        </NFormItem>

        <NFormItem label="联系电话" path="phone">
          <NInput v-model:value="formValue.phone" placeholder="请输入联系电话" clearable />
        </NFormItem>

        <NFormItem label="公司" path="company">
          <NInput v-model:value="formValue.company" placeholder="请输入公司名称" clearable />
        </NFormItem>

        <NFormItem label="需求描述" path="message">
          <NInput
            v-model:value="formValue.message"
            type="textarea"
            :autosize="{ minRows: 4, maxRows: 6 }"
            placeholder="请描述您关注的产品、项目阶段或交付需求"
          />
        </NFormItem>

        <NAlert v-if="submitting || success || error" :type="statusType" class="form-status">
          {{ status.message }}
        </NAlert>

        <NButton attr-type="submit" type="primary" :loading="submitting" class="drawer-submit">
          提交咨询
        </NButton>
      </NForm>
    </NDrawerContent>
  </NDrawer>
</template>
