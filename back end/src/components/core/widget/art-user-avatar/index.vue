<!-- 用户头像组件：有头像地址时显示图片，否则显示带配色的昵称首字 -->
<template>
  <span class="art-user-avatar" :style="avatarStyle" :title="name || '头像'">
    <img v-if="src" class="w-full h-full object-cover" :src="src" :alt="name || '头像'" />
    <span v-else class="art-user-avatar__text">{{ initial }}</span>
  </span>
</template>

<script lang="ts" setup>
  defineOptions({ name: 'ArtUserAvatar' })

  interface Props {
    /** 头像地址，为空时显示昵称首字 */
    src?: string
    /** 用户昵称（用于生成首字与配色） */
    name?: string
    /** 头像尺寸（px） */
    size?: number
  }

  const props = withDefaults(defineProps<Props>(), {
    src: '',
    name: '',
    size: 34
  })

  /** 默认头像配色（渐变起止色） */
  const palettes: Array<[string, string]> = [
    ['#5B8DEF', '#3D6BE0'],
    ['#7C6BF5', '#5A46DE'],
    ['#2FBF9F', '#159C82'],
    ['#F2994A', '#E07A2F'],
    ['#EE6C9C', '#D64A7E'],
    ['#4FB3D9', '#2E8FC0']
  ]

  /** 昵称首字（中文取第一个汉字，英文转大写） */
  const initial = computed(() => {
    const key = (props.name || '').trim()
    return key ? Array.from(key)[0].toUpperCase() : '?'
  })

  /** 根据昵称稳定地选择一套配色，保证同一账号颜色不变 */
  const palette = computed(() => {
    const key = (props.name || '').trim()
    let hash = 0
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0
    }
    return palettes[hash % palettes.length]
  })

  const toRgba = (hex: string, alpha: number): string => {
    const value = hex.replace('#', '')
    const r = parseInt(value.slice(0, 2), 16)
    const g = parseInt(value.slice(2, 4), 16)
    const b = parseInt(value.slice(4, 6), 16)
    return `rgba(${r}, ${g}, ${b}, ${alpha})`
  }

  const avatarStyle = computed(() => {
    const [start, end] = palette.value
    return {
      width: `${props.size}px`,
      height: `${props.size}px`,
      fontSize: `${Math.max(12, Math.round(props.size * 0.42))}px`,
      backgroundImage: `radial-gradient(circle at 32% 24%, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0) 46%), linear-gradient(135deg, ${start}, ${end})`,
      boxShadow: `0 0 0 2px rgba(255, 255, 255, 0.92), 0 3px 8px ${toRgba(end, 0.32)}`
    }
  })
</script>

<style scoped>
  .art-user-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    overflow: hidden;
    border-radius: 9999px;
    color: #fff;
    font-weight: 600;
    line-height: 1;
    letter-spacing: 0.5px;
    user-select: none;
    background-color: #5b8def;
  }

  .art-user-avatar__text {
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.18);
  }
</style>
