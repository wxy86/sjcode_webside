<!-- 品牌管理页面 -->
<template>
  <div class="brand-page art-full-height">
    <ElCard class="art-table-card brand-card" shadow="never">
      <!-- 页面标题 -->
      <div class="brand-header">
        <h2 class="brand-title">品牌管理</h2>
        <span class="brand-title-line"></span>
        <p class="brand-desc">
          维护站点品牌基础信息，包括名称、logo、版权与备案号。保存后立即生效：品牌名称显示在后台左上角 logo 后方，
          品牌 logo 同步到后台左上角与前台 header。
        </p>
      </div>

      <!-- 品牌信息表单 -->
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="92px"
        label-position="right"
        class="brand-form"
        v-loading="pageLoading"
      >
        <ElFormItem label="品牌名称" prop="brandName">
          <ElInput v-model="formData.brandName" placeholder="请输入品牌名称" maxlength="40" show-word-limit />
        </ElFormItem>

        <ElFormItem label="品牌 logo" required>
          <div class="logo-field">
            <ElInput v-model="formData.logoName" placeholder="上传后显示文件名，也可直接粘贴图片地址" class="logo-name-input">
              <template #append>
                <ElButton @click="clearLogo">清除</ElButton>
              </template>
            </ElInput>
            <ElButton type="primary" class="upload-btn" :loading="uploading" @click="triggerUpload" v-ripple>
              <ArtSvgIcon icon="ri:image-add-line" class="mr-1" />
              上传 logo
            </ElButton>
            <div class="logo-preview" @click="triggerUpload">
              <img v-if="formData.logoUrl" :src="formData.logoUrl" alt="logo" />
              <span v-else class="logo-empty">暂无 logo（将使用系统默认 logo）</span>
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
          <ElButton type="primary" :loading="saving" @click="handleSave" v-ripple>保存</ElButton>
          <ElButton type="primary" plain :loading="restoring" @click="handleRestore" v-ripple>恢复</ElButton>
        </div>
      </ElForm>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import type { FormInstance } from 'element-plus'
  import { fetchBrandSettings, saveBrandSettings, uploadBrandLogo, DEFAULT_BRAND } from '@/api/brand'
  import { useBrandStore } from '@/store/modules/brand'

  defineOptions({ name: 'Brand' })

  const brandStore = useBrandStore()

  const DEFAULT_FORM = {
    brandName: DEFAULT_BRAND.brand_name,
    logoName: '',
    logoUrl: '',
    copyright: DEFAULT_BRAND.copyright,
    icp: DEFAULT_BRAND.icp
  }

  const formRef = ref<FormInstance>()
  const fileInputRef = ref<HTMLInputElement>()

  const formData = reactive({ ...DEFAULT_FORM })

  /** 页面加载中 */
  const pageLoading = ref(false)
  /** 保存中 */
  const saving = ref(false)
  /** 恢复中 */
  const restoring = ref(false)
  /** logo 上传中 */
  const uploading = ref(false)

  const rules = {
    brandName: [{ required: true, message: '请输入品牌名称', trigger: 'blur' }],
    copyright: [{ required: true, message: '请输入版权信息', trigger: 'blur' }],
    icp: [{ required: true, message: '请输入备案号', trigger: 'blur' }]
  }

  /** 从文件地址推导显示名 */
  const nameFromUrl = (url: string) => {
    if (!url) return ''
    try {
      const part = url.split('?')[0]
      return decodeURIComponent(part.split('/').pop() || '')
    } catch {
      return ''
    }
  }

  /** 回填表单 */
  const fillForm = (data: {
    brand_name: string
    logo_url: string
    copyright: string
    icp: string
  }) => {
    formData.brandName = data.brand_name
    formData.logoUrl = data.logo_url || ''
    formData.logoName = nameFromUrl(data.logo_url || '')
    formData.copyright = data.copyright
    formData.icp = data.icp
  }

  /** 加载品牌配置 */
  const loadData = async () => {
    pageLoading.value = true
    try {
      const data = await fetchBrandSettings()
      fillForm(data)
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载品牌配置失败')
    } finally {
      pageLoading.value = false
    }
  }

  onMounted(() => {
    loadData()
  })

  const triggerUpload = () => fileInputRef.value?.click()

  /** 清除 logo（恢复默认 logo） */
  const clearLogo = () => {
    formData.logoUrl = ''
    formData.logoName = ''
  }

  const handleFileChange = async (event: Event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      ElMessage.error('请选择图片文件')
      return
    }

    uploading.value = true
    try {
      const { url } = await uploadBrandLogo(file)
      formData.logoUrl = url
      formData.logoName = file.name
      ElMessage.success('logo 上传成功，点击保存后生效')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || 'logo 上传失败')
    } finally {
      uploading.value = false
      input.value = ''
    }
  }

  /** 保存配置 */
  const handleSave = async () => {
    if (!formRef.value) return
    await formRef.value.validate(async (valid) => {
      if (!valid) return
      saving.value = true
      try {
        await saveBrandSettings({
          brand_name: formData.brandName.trim(),
          logo_url: formData.logoUrl,
          copyright: formData.copyright.trim(),
          icp: formData.icp.trim()
        })
        // 同步到全局品牌状态，左上角即时更新
        await brandStore.load(true)
        ElMessage.success('保存成功，品牌信息已生效')
      } catch (e: any) {
        console.error(e)
        ElMessage.error(e?.message || '保存失败')
      } finally {
        saving.value = false
      }
    })
  }

  /** 恢复默认配置 */
  const handleRestore = async () => {
    restoring.value = true
    try {
      await saveBrandSettings({ ...DEFAULT_BRAND })
      fillForm(DEFAULT_BRAND)
      await brandStore.load(true)
      formRef.value?.clearValidate()
      ElMessage.success('已恢复默认配置')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '恢复失败')
    } finally {
      restoring.value = false
    }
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
