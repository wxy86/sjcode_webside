<template>
  <section class="art-search-bar art-card-xs user-search-bar">
    <ElForm :model="formData" label-position="left" class="search-form">
      <div class="search-fields">
        <div class="search-field">
          <span class="search-label">昵称</span>
          <ElInput
            v-model="formData.userName"
            placeholder="请输入昵称"
            clearable
            class="search-input"
          />
        </div>
        <div class="search-field">
          <span class="search-label">邮箱</span>
          <ElInput
            v-model="formData.userEmail"
            placeholder="请输入邮箱"
            clearable
            class="search-input"
          />
        </div>
        <div class="search-field">
          <span class="search-label">状态</span>
          <ElSelect
            v-model="formData.status"
            placeholder="请选择状态"
            clearable
            class="search-input"
          >
            <ElOption
              v-for="option in statusOptions"
              :key="option.value"
              :label="option.label"
              :value="option.value"
            />
          </ElSelect>
        </div>
      </div>
      <div class="search-actions">
        <ElButton @click="handleReset">重置</ElButton>
        <ElButton type="primary" @click="handleSearch">查询</ElButton>
      </div>
    </ElForm>
  </section>
</template>

<script setup lang="ts">
  interface Props {
    modelValue: Api.SystemManage.UserSearchParams
  }
  interface Emits {
    (e: 'update:modelValue', value: Api.SystemManage.UserSearchParams): void
    (e: 'search', params: Api.SystemManage.UserSearchParams): void
    (e: 'reset'): void
  }
  const props = defineProps<Props>()
  const emit = defineEmits<Emits>()

  // 表单数据双向绑定
  const formData = computed({
    get: () => props.modelValue,
    set: (val) => emit('update:modelValue', val)
  })

  // 状态选项（与数据库 status 字段一致）
  const statusOptions = [
    { label: '在线', value: 'online' },
    { label: '离线', value: 'offline' },
    { label: '异常', value: 'abnormal' },
    { label: '封号', value: 'banned' }
  ]

  // 重置
  function handleReset() {
    formData.value.userName = undefined
    formData.value.userEmail = undefined
    formData.value.status = undefined
    emit('update:modelValue', { ...formData.value })
    emit('reset')
  }

  // 查询
  function handleSearch() {
    emit('update:modelValue', { ...formData.value })
    emit('search', { ...formData.value })
  }
</script>

<style lang="scss" scoped>
  .user-search-bar {
    .search-form {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }

    .search-fields {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: nowrap;
    }

    .search-field {
      display: flex;
      align-items: center;
    }

    .search-label {
      margin-right: 8px;
      color: var(--el-text-color-regular);
      font-size: 14px;
      white-space: nowrap;
    }

    .search-input {
      width: 150px;
    }

    .search-actions {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-left: auto;
    }
  }
</style>
