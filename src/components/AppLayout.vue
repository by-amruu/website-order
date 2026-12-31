<script setup lang="ts">
import { computed, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { NLayout, NLayoutSider, NLayoutHeader, NLayoutContent, NMenu, type MenuOption } from 'naive-ui'

const route = useRoute()
const router = useRouter()

const menuOptions: MenuOption[] = [
  { label: () => h('span', 'Dashboard'), key: '/' },
  { label: () => h('span', 'Pesanan'), key: '/orders' },
  { label: () => h('span', 'Monitor Deadline'), key: '/deadlines' },
  { label: () => h('span', 'Piutang & Tagihan'), key: '/receivables' },
  { label: () => h('span', 'Rekap & Kategori'), key: '/recap' },
]

const activeKey = computed(() => route.path)

function handleMenuUpdate(key: string) {
  router.push(key)
}
</script>

<template>
  <NLayout has-sider class="min-h-screen">
    <NLayoutSider
      bordered
      collapse-mode="width"
      :collapsed-width="64"
      :width="230"
      show-trigger
      class="bg-white"
    >
      <div class="p-4 border-b border-slate-200">
        <h1 class="text-base font-bold text-slate-800 truncate">Rekap Desain</h1>
        <p class="text-xs text-slate-500 truncate">Freelance Order Tracker</p>
      </div>
      <NMenu
        :value="activeKey"
        :options="menuOptions"
        @update:value="handleMenuUpdate"
      />
    </NLayoutSider>

    <NLayout>
      <NLayoutHeader bordered class="bg-white px-6 py-3 flex items-center justify-between">
        <span class="text-sm font-medium text-slate-600">
          {{ route.name ? String(route.name).toUpperCase() : 'DASHBOARD' }}
        </span>
        <span class="text-xs text-slate-400">WIB (Asia/Jakarta)</span>
      </NLayoutHeader>

      <NLayoutContent class="p-6 bg-slate-50">
        <RouterView />
      </NLayoutContent>
    </NLayout>
  </NLayout>
</template>
