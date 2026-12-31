<script setup lang="ts">
import { NConfigProvider, NMessageProvider, NDialogProvider, idID, dateIdID } from 'naive-ui'
</script>

<template>
  <NConfigProvider :locale="idID" :date-locale="dateIdID">
    <NMessageProvider>
      <NDialogProvider>
        <RouterView />
      </NDialogProvider>
    </NMessageProvider>
  </NConfigProvider>
</template>
