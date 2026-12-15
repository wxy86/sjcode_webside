<!-- 系统logo（跟随品牌管理配置，未配置时使用默认 logo） -->
<template>
  <div class="flex-cc">
    <img
      v-if="brandStore.logoUrl"
      :style="logoStyle"
      :src="brandStore.logoUrl"
      alt="logo"
      class="w-full h-full object-contain"
    />
    <img
      v-else
      :style="logoStyle"
      src="@imgs/common/logo.webp"
      alt="logo"
      class="w-full h-full"
    />
  </div>
</template>

<script setup lang="ts">
  import { useBrandStore } from '@/store/modules/brand'

  defineOptions({ name: 'ArtLogo' })

  interface Props {
    /** logo 大小 */
    size?: number | string
  }

  const props = withDefaults(defineProps<Props>(), {
    size: 36
  })

  const brandStore = useBrandStore()

  const logoStyle = computed(() => ({ width: `${props.size}px` }))
</script>
