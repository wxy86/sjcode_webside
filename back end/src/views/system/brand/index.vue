<!-- 品牌管理页面 -->
<template>
  <div class="brand-page art-full-height">
    <ElCard class="art-table-card brand-card" shadow="never">
      <!-- 页面标题 -->
      <div class="brand-header">
        <h2 class="brand-title">品牌管理</h2>
        <span class="brand-title-line"></span>
        <p class="brand-desc">维护站点品牌基础信息，包括名称、logo、版权与备案号。</p>
      </div>

      <!-- 品牌信息表单 -->
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="92px"
        label-position="right"
        class="brand-form"
      >
        <ElFormItem label="品牌名称" prop="brandName">
          <ElInput v-model="formData.brandName" placeholder="请输入品牌名称" maxlength="40" show-word-limit />
        </ElFormItem>

        <ElFormItem label="品牌 logo" required>
          <div class="logo-field">
            <ElInput v-model="formData.logoName" placeholder="请输入内容" readonly class="logo-name-input" />
            <ElButton type="primary" class="upload-btn" @click="triggerUpload" v-ripple>
              <ArtSvgIcon icon="ri:image-add-line" class="mr-1" />
              上传 logo
            </ElButton>
            <div class="logo-preview" @click="triggerUpload">
              <img v-if="formData.logoUrl" :src="formData.logoUrl" alt="logo" />
              <span v-else class="logo-empty">暂无 logo</span>
            </div>
            <input
              ref="fileInputRef"
              type="file"
              accept="image/*"
              class="file-input"
              @change="handleFileChange"
            />
          </div>
        </ElFormItem>

        <ElFormItem label="版权信息" prop="copyright">
          <ElInput v-model="formData.copyright" placeholder="请输入版权信息" />
        </ElFormItem>

        <ElFormItem label="备案号" prop="icp">
          <ElInput v-model="formData.icp" placeholder="请输入备案号" />
        </ElFormItem>

        <div class="form-actions">
          <ElButton type="primary" @click="handleSave" v-ripple>保存</ElButton>
          <ElButton type="primary" plain @click="handleRestore" v-ripple>恢复</ElButton>
        </div>
      </ElForm>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import type { FormInstance } from 'element-plus'

  defineOptions({ name: 'Brand' })

  const STORAGE_KEY = 'brand-settings'

  const DEFAULT_FORM = {
    brandName: '校园通',
    logoName: '',
    logoUrl: '',
    copyright: '© 2026 校园通教育科技有限公司',
    icp: '京ICP备 20260001 号'
  }

  const formRef = ref<FormInstance>()
  const fileInputRef = ref<HTMLInputElement>()

  const formData = reactive({ ...DEFAULT_FORM })

  const rules = {
    brandName: [{ required: true, message: '请输入品牌名称', trigger: 'blur' }],
    copyright: [{ required: true, message: '请输入版权信息', trigger: 'blur' }],
    icp: [{ required: true, message: '请输入备案号', trigger: 'blur' }]
  }

  /** 读取本地保存的品牌配置 */
  onMounted(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        Object.assign(formData, JSON.parse(saved))
      } catch {
        // 忽略解析失败，使用默认配置
      }
    }
  })

  const triggerUpload = () => fileInputRef.value?.click()

  const handleFileChange = (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      ElMessage.error('请选择图片文件')
      return
    }

    formData.logoName = file.name
    const reader = new FileReader()
    reader.onload = () => {
      formData.logoUrl = String(reader.result || '')
    }
    reader.readAsDataURL(file)
    input.value = ''
  }

  /** 保存配置 */
  const handleSave = async () => {
    if (!formRef.value) return
    await formRef.value.validate((valid) => {
      if (!valid) return
      localStorage.setItem(STORAGE_KEY, JSON.stringify(formData))
      ElMessage.success('保存成功')
    })
  }

  /** 恢复默认配置 */
  const handleRestore = () => {
    Object.assign(formData, DEFAULT_FORM)
    formRef.value?.clearValidate()
    localStorage.removeItem(STORAGE_KEY)
    ElMessage.success('已恢复默认配置')
  }
</script>

<style lang="scss" scoped>
  .brand-page {
    display: flex;
    width: 100%;
  }

  .brand-card {
    width: 100%;
    max-width: 100%;
    height: 100%;
    margin: 0;

    :deep(.el-card__body) {
      height: 100%;
      padding: 24px;
      overflow-y: auto;
    }
  }

  @media (max-width: 640px) {
    .brand-card {
      :deep(.el-card__body) {
        padding: 16px;
      }
    }
  }

  .brand-header {
    margin-bottom: 24px;
  }

  .brand-title {
    color: var(--el-text-color-primary);
    font-size: 18px;
    font-weight: 600;
    line-height: 1.4;
  }

  .brand-title-line {
    display: block;
    width: 32px;
    height: 3px;
    margin: 6px 0 12px;
    border-radius: 2px;
    background-color: var(--el-color-primary);
  }

  .brand-desc {
    color: var(--el-text-color-secondary);
    font-size: 12px;
    line-height: 1.6;
  }

  .brand-form {
    :deep(.el-form-item) {
      margin-bottom: 22px;
    }

    :deep(.el-form-item__label) {
      color: var(--el-text-color-regular);
      font-size: 14px;
    }
  }

  .logo-field {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: 100%;
  }

  .logo-name-input {
    width: 100%;
  }

  .upload-btn {
    align-self: flex-start;
  }

  .logo-preview {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    height: 120px;
    border: 1px dashed var(--el-border-color);
    border-radius: 6px;
    background-color: var(--el-fill-color-lighter);
    cursor: pointer;
    overflow: hidden;

    img {
      max-width: 100%;
      max-height: 100%;
      object-fit: contain;
    }
  }

  .logo-empty {
    color: var(--el-text-color-placeholder);
    font-size: 13px;
  }

  .file-input {
    display: none;
  }

  .form-actions {
    display: flex;
    align-items: center;
    gap: 12px;
    padding-left: 92px;
    margin-top: 4px;
  }

  @media (max-width: 640px) {
    .form-actions {
      padding-left: 0;
    }
  }
</style>
