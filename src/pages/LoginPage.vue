<template>
  <div class="min-h-screen flex items-center justify-center bg-slate-50 p-4">
    <div class="w-full max-w-sm bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
      <div>
        <h1 class="text-lg font-bold text-slate-800">Login Rekap Desain</h1>
        <p class="text-sm text-slate-500 mt-1">Masukkan password untuk mengakses dashboard.</p>
      </div>

      <n-alert v-if="errorMessage" type="error" :bordered="false">
        {{ errorMessage }}
      </n-alert>

      <form class="space-y-4" @submit.prevent="handleLogin">
        <div>
          <label class="block text-sm font-medium text-slate-700 mb-1.5">Password</label>
          <n-input
            v-model:value="password"
            type="password"
            show-password-on="click"
            placeholder="Masukkan password"
            :disabled="loading"
            autofocus
          />
        </div>

        <n-button
          type="primary"
          attr-type="submit"
          block
          :loading="loading"
          :disabled="!password.trim()"
        >
          Masuk
        </n-button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NAlert, NButton, NInput } from 'naive-ui'

const router = useRouter()
const route = useRoute()

const password = ref('')
const loading = ref(false)
const errorMessage = ref('')

async function handleLogin() {
  if (!password.value.trim()) return
  loading.value = true
  errorMessage.value = ''

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ password: password.value }),
    })

    const json = (await res.json().catch(() => ({}))) as {
      data?: { authenticated?: boolean }
      error?: { message?: string }
    }

    if (!res.ok || !json.data?.authenticated) {
      errorMessage.value = json.error?.message || 'Login gagal. Periksa kembali password Anda.'
      return
    }

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/'
    await router.replace(redirect)
  } catch {
    errorMessage.value = 'Tidak dapat terhubung ke server.'
  } finally {
    loading.value = false
  }
}
</script>
