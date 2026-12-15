<!-- 首页焦点管理页面 -->
<template>
  <div class="focus-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader :loading="loading" @refresh="loadList">
        <template #left>
          <ElSpace wrap>
            <ElButton type="primary" @click="loadList" v-ripple>
              <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />
              刷新
            </ElButton>
            <ElButton type="success" @click="handleAdd" v-ripple>
              <ArtSvgIcon icon="ri:add-line" class="mr-1" />
              新增焦点
            </ElButton>
          </ElSpace>
        </template>
        <template #right>
          <ElInput
            v-model="searchKeyword"
            placeholder="搜索标题"
            clearable
            style="width: 220px"
            @keyup.enter="loadList"
            @clear="loadList"
          >
            <template #prefix>
              <ArtSvgIcon icon="ri:search-line" />
            </template>
          </ElInput>
        </template>
      </ArtTableHeader>

      <ArtTable
        rowKey="id"
        :show-table-header="false"
        :loading="loading"
        :data="tableData"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      >
        <!-- 图片管理列 -->
        <template #image="{ row }">
          <div class="image-cell">
            <ElImage
              v-if="row.image_url"
              :src="row.image_url"
              fit="cover"
              class="thumb"
              :preview-src-list="[row.image_url]"
              preview-teleported
            >
              <template #error>
                <div class="thumb-error">
                  <ArtSvgIcon icon="ri:image-2-line" />
                  <span>加载失败</span>
                </div>
              </template>
            </ElImage>
            <div v-else class="thumb thumb-empty">
              <ArtSvgIcon icon="ri:image-add-line" />
              <span>无图片</span>
            </div>
            <ElButton class="manage-btn" @click="openImageDialog(row)">管理图片</ElButton>
          </div>
        </template>

        <!-- 超链接管理列 -->
        <template #link="{ row }">
          <div class="link-cell">
            <ElInput
              v-if="row.editingLink"
              v-model="row.link_url"
              size="small"
              placeholder="请输入超链接"
              @blur="saveLink(row)"
              @keyup.enter="saveLink(row)"
            />
            <ElButton v-else class="manage-btn" @click="row.editingLink = true">管理链接</ElButton>
          </div>
        </template>

        <!-- 状态列 -->
        <template #status="{ row }">
          <ElSwitch
            v-model="row.is_enabled"
            :active-value="true"
            :inactive-value="false"
            @change="handleStatusChange(row)"
          />
        </template>

        <!-- 排序列 -->
        <template #sort="{ row }">
          <ElInputNumber
            v-model="row.sort_order"
            :min="0"
            :max="999"
            size="small"
            controls-position="right"
            style="width: 90px"
            @change="handleSortChange(row)"
          />
        </template>

        <!-- 操作列 -->
        <template #operation="{ row }">
          <ElDropdown
            trigger="hover"
            placement="bottom-end"
            @command="(command) => handleOperation(command, row)"
          >
            <ElButton class="more-btn" text>
              <ArtSvgIcon icon="ri:more-2-line" />
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="edit">编辑</ElDropdownItem>
                <ElDropdownItem command="delete">删除</ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ArtTable>
    </ElCard>

    <!-- 新增/编辑弹窗 -->
    <ElDialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="620px"
      @close="handleDialogClose"
    >
      <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
        <ElFormItem label="标题" prop="title">
          <ElInput v-model="formData.title" placeholder="请输入焦点标题" maxlength="100" show-word-limit />
        </ElFormItem>
        <ElFormItem label="副标题" prop="subtitle">
          <ElInput
            v-model="formData.subtitle"
            type="textarea"
            :rows="3"
            placeholder="请输入副标题/描述"
            maxlength="200"
            show-word-limit
          />
        </ElFormItem>
        <ElFormItem label="图片" prop="image_url">
          <div class="form-image-section">
            <div v-if="formData.image_url" class="form-image-preview">
              <img v-if="!formImageError" :src="formData.image_url" alt="预览" class="preview-img" @error="formImageError = true" />
              <div v-else class="preview-img preview-img-error">图片加载失败，请检查地址或重新上传</div>
              <div class="form-image-actions">
                <ElUpload :show-file-list="false" :http-request="handleUpload" accept="image/jpeg,image/png,image/webp">
                  <ElButton type="primary" link size="small" :loading="uploading">
                    <ArtSvgIcon icon="ri:refresh-line" class="mr-1" />更换
                  </ElButton>
                </ElUpload>
                <ElButton type="danger" link size="small" @click="formData.image_url = ''">
                  <ArtSvgIcon icon="ri:delete-bin-line" class="mr-1" />删除
                </ElButton>
              </div>
            </div>
            <ElUpload
              v-else
              :show-file-list="false"
              :before-upload="handleBeforeUpload"
              :http-request="handleUpload"
              accept="image/jpeg,image/png,image/webp"
              drag
              class="form-drag-uploader"
            >
              <div class="form-drag-content">
                <ArtSvgIcon icon="ri:upload-cloud-2-line" class="form-drag-icon" />
                <p class="form-drag-title">将图片拖拽到此处，或<em>点击上传</em></p>
                <p class="form-drag-hint">支持 JPG / PNG / WebP 格式，建议尺寸 1920×800，单张不超过 5MB</p>
              </div>
            </ElUpload>
            <div class="form-image-tips">
              <ArtSvgIcon icon="ri:information-line" />
              <span>推荐图片格式：JPG、PNG、WebP；推荐尺寸：1920×800px；文件大小：≤ 5MB</span>
            </div>
            <ElDivider><span class="divider-text">或通过URL添加</span></ElDivider>
            <ElInput v-model="formData.image_url" placeholder="粘贴图片URL地址" clearable>
              <template #prefix><ArtSvgIcon icon="ri:link" /></template>
            </ElInput>
          </div>
        </ElFormItem>
        <ElFormItem label="超链接" prop="link_url">
          <ElInput v-model="formData.link_url" placeholder="请输入超链接（如 /products）" />
        </ElFormItem>
        <ElFormItem label="排序">
          <ElInputNumber v-model="formData.sort_order" :min="0" :max="999" />
          <span class="form-tip">数字越小越靠前</span>
        </ElFormItem>
        <ElFormItem label="状态">
          <ElSwitch v-model="formData.is_enabled" :active-value="true" :inactive-value="false" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="handleSubmit">确定</ElButton>
      </template>
    </ElDialog>

    <!-- 图片管理弹窗 -->
    <ElDialog v-model="imageDialogVisible" title="图片管理" width="620px" destroy-on-close>
      <div class="image-dialog">
        <div class="image-tip">
          <ArtSvgIcon icon="ri:information-fill" class="tip-icon" />
          <span>推荐尺寸：1920 × 800（首页 Banner 横幅，比例约 12:5），支持 JPG / PNG / WebP，单张 ≤ 5MB</span>
        </div>

        <div class="image-field">
          <span class="field-label">上传图片</span>
          <ElUpload
            class="dialog-uploader"
            drag
            :show-file-list="false"
            :before-upload="handleDialogBeforeUpload"
            :http-request="handleDialogUpload"
            accept="image/jpeg,image/png,image/webp"
          >
            <div class="upload-inner">
              <ArtSvgIcon icon="ri:upload-cloud-2-line" class="upload-icon" />
              <p class="upload-title">将图片拖拽到此处，或<em>点击上传</em></p>
              <p class="upload-hint">支持 JPG / PNG / WebP，单张 ≤ 5MB</p>
            </div>
          </ElUpload>
        </div>

        <div class="image-field">
          <span class="field-label">图片地址</span>
          <ElInput v-model="imageDialogUrl" placeholder="请输入图片地址" clearable />
        </div>

        <div class="image-field preview-field">
          <span class="field-label">预览</span>
          <div class="image-dialog-preview">
            <img v-if="imageDialogUrl && !dialogImageError" :src="imageDialogUrl" alt="预览" @error="dialogImageError = true" />
            <div v-else-if="imageDialogUrl && dialogImageError" class="preview-empty preview-error">图片加载失败，请检查地址或重新上传</div>
            <div v-else class="preview-empty">暂无图片，请上传或填写图片地址</div>
          </div>
        </div>
      </div>
      <template #footer>
        <ElButton @click="imageDialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="handleImageDialogSave">保存</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed, reactive, onMounted, watch } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import type { FormInstance, UploadRequestOptions } from 'element-plus'
  import type { ColumnOption } from '@/types'
  import { fetchBanners, createBanner, updateBanner, deleteBanner, uploadBannerImage, type BannerRow } from '@/api/banners'

  defineOptions({ name: 'HomeFocus' })

  type BannerView = BannerRow & { editingLink?: boolean }

  const allFocus = ref<BannerView[]>([])
  const loading = ref(false)
  const saving = ref(false)
  const uploading = ref(false)
  const formImageError = ref(false)
  const dialogImageError = ref(false)
  const searchKeyword = ref('')

  const pagination = ref({
    current: 1,
    size: 10,
    total: 0
  })

  const columns: ColumnOption[] = [
    { prop: 'globalIndex', label: '序号', type: 'globalIndex', width: 70, align: 'center' },
    { prop: 'title', label: '标题', minWidth: 180 },
    { prop: 'subtitle', label: '副标题', minWidth: 250, showOverflowTooltip: true },
    { prop: 'image', label: '图片管理', width: 160, align: 'center', useSlot: true, slotName: 'image' },
    { prop: 'link', label: '超链接管理', minWidth: 180, align: 'center', useSlot: true, slotName: 'link' },
    { prop: 'sort_order', label: '排序', width: 110, align: 'center', useSlot: true, slotName: 'sort' },
    { prop: 'is_enabled', label: '状态', width: 90, align: 'center', useSlot: true, slotName: 'status' },
    { prop: 'operation', label: '管理', width: 90, align: 'center', fixed: 'right', useSlot: true, slotName: 'operation' }
  ]

  const dialogVisible = ref(false)
  const dialogTitle = ref('新增焦点')
  const isEdit = ref(false)
  const formRef = ref<FormInstance>()

  const formData = reactive({
    id: '',
    title: '',
    subtitle: '',
    image_url: '',
    link_url: '/products',
    sort_order: 0,
    is_enabled: true
  })

  watch(() => formData.image_url, () => { formImageError.value = false })

  const formRules = {
    title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
    subtitle: [{ required: true, message: '请输入副标题', trigger: 'blur' }],
    image_url: [{ required: true, message: '请上传图片', trigger: 'change' }]
  }

  const imageDialogVisible = ref(false)
  const imageDialogUrl = ref('')
  const imageDialogRow = ref<BannerView | null>(null)

  watch(() => imageDialogUrl.value, () => { dialogImageError.value = false })

  const filteredFocus = computed(() => {
    const kw = searchKeyword.value.trim().toLowerCase()
    if (!kw) return allFocus.value
    return allFocus.value.filter((f) => f.title.toLowerCase().includes(kw))
  })

  const tableData = computed(() => {
    const { current, size } = pagination.value
    const start = (current - 1) * size
    pagination.value.total = filteredFocus.value.length
    return filteredFocus.value.slice(start, start + size)
  })

  const loadList = async () => {
    loading.value = true
    try {
      const data = await fetchBanners()
      allFocus.value = data.map((d) => ({ ...d, editingLink: false }))
      pagination.value.total = allFocus.value.length
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '加载焦点图失败')
    } finally {
      loading.value = false
    }
  }

  const handleSizeChange = (val: number) => {
    pagination.value.size = val
    pagination.value.current = 1
  }

  const handleCurrentChange = (val: number) => {
    pagination.value.current = val
  }

  const resetForm = () => {
    formData.id = ''
    formData.title = ''
    formData.subtitle = ''
    formData.image_url = ''
    formData.link_url = '/products'
    formData.sort_order = allFocus.value.length
    formData.is_enabled = true
  }

  const handleAdd = () => {
    isEdit.value = false
    dialogTitle.value = '新增焦点'
    resetForm()
    dialogVisible.value = true
  }

  const handleEdit = (row: BannerView) => {
    isEdit.value = true
    dialogTitle.value = '编辑焦点'
    formData.id = row.id
    formData.title = row.title
    formData.subtitle = row.subtitle
    formData.image_url = row.image_url
    formData.link_url = row.link_url || '/products'
    formData.sort_order = row.sort_order ?? 0
    formData.is_enabled = !!row.is_enabled
    dialogVisible.value = true
  }

  const handleDelete = async (row: BannerView) => {
    try {
      await ElMessageBox.confirm(`确定要删除焦点「${row.title}」吗？`, '提示', { type: 'warning' })
      await deleteBanner(row.id)
      ElMessage.success('删除成功')
      await loadList()
    } catch (e: any) {
      if (e === 'cancel' || e === 'close') return
      console.error(e)
      ElMessage.error(e?.message || '删除失败')
    }
  }

  const handleOperation = (command: string, row: BannerView) => {
    if (command === 'edit') handleEdit(row)
    else if (command === 'delete') handleDelete(row)
  }

  const handleSubmit = async () => {
    if (!formRef.value) return
    await formRef.value.validate(async (valid) => {
      if (!valid) return
      saving.value = true
      try {
        const payload = {
          title: formData.title.trim(),
          subtitle: formData.subtitle.trim(),
          image_url: formData.image_url,
          link_url: formData.link_url.trim() || '/products',
          sort_order: formData.sort_order ?? 0,
          is_enabled: formData.is_enabled
        }
        if (isEdit.value && formData.id) {
          await updateBanner(formData.id, payload)
          ElMessage.success('编辑成功')
        } else {
          await createBanner(payload)
          ElMessage.success('新增成功')
        }
        dialogVisible.value = false
        await loadList()
      } catch (e: any) {
        console.error(e)
        ElMessage.error(e?.message || '保存失败')
      } finally {
        saving.value = false
      }
    })
  }

  const handleDialogClose = () => {
    formRef.value?.resetFields()
    resetForm()
  }

  const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
  const MAX_SIZE_MB = 5

  const handleBeforeUpload = (file: File) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      ElMessage.error('仅支持 JPG / PNG / WebP 格式')
      return false
    }
    const sizeMb = file.size / 1024 / 1024
    if (sizeMb > MAX_SIZE_MB) {
      ElMessage.error(`图片大小不能超过 ${MAX_SIZE_MB}MB，当前 ${(sizeMb).toFixed(2)}MB`)
      return false
    }
    return true
  }

  const doUpload = async (file: File) => {
    uploading.value = true
    try {
      const { url } = await uploadBannerImage(file)
      return url
    } finally {
      uploading.value = false
    }
  }

  const handleUpload = async (options: UploadRequestOptions) => {
    try {
      const url = await doUpload(options.file as File)
      formData.image_url = url
      ElMessage.success('图片上传成功')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '图片上传失败')
    }
  }

  const openImageDialog = (row: BannerView) => {
    imageDialogRow.value = row
    imageDialogUrl.value = row.image_url || ''
    dialogImageError.value = false
    imageDialogVisible.value = true
  }

  const handleDialogBeforeUpload = (file: File) => handleBeforeUpload(file)

  const handleDialogUpload = async (options: UploadRequestOptions) => {
    try {
      const url = await doUpload(options.file as File)
      imageDialogUrl.value = url
      ElMessage.success('图片上传成功')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '图片上传失败')
    }
  }

  const handleImageDialogSave = async () => {
    if (!imageDialogRow.value) return
    saving.value = true
    try {
      await updateBanner(imageDialogRow.value.id, { image_url: imageDialogUrl.value })
      imageDialogRow.value.image_url = imageDialogUrl.value
      imageDialogVisible.value = false
      ElMessage.success('图片已保存')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '保存失败')
    } finally {
      saving.value = false
    }
  }

  const handleStatusChange = async (row: BannerView) => {
    try {
      await updateBanner(row.id, { is_enabled: row.is_enabled })
      ElMessage.success(`焦点「${row.title}」已${row.is_enabled ? '启用' : '禁用'}`)
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '状态更新失败')
      row.is_enabled = !row.is_enabled
    }
  }

  const handleSortChange = async (row: BannerView) => {
    try {
      await updateBanner(row.id, { sort_order: row.sort_order })
      allFocus.value.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '排序更新失败')
    }
  }

  const saveLink = async (row: BannerView) => {
    row.editingLink = false
    try {
      await updateBanner(row.id, { link_url: row.link_url || '/products' })
      ElMessage.success('链接已保存')
    } catch (e: any) {
      console.error(e)
      ElMessage.error(e?.message || '链接保存失败')
    }
  }

  onMounted(() => {
    loadList()
  })
</script>

<style lang="scss" scoped>
  .image-cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }

  .thumb {
    width: 120px;
    height: 56px;
    border-radius: 4px;
    border: 1px solid var(--el-border-color-lighter);
  }

  .thumb-empty,
  .thumb-error {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    font-size: 11px;
    color: var(--el-text-color-secondary);
    background: var(--el-fill-color-light);
  }

  .thumb-error {
    color: var(--el-color-danger);
    background: var(--el-color-danger-light-9);
  }

  .preview-img-error {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 200px;
    color: var(--el-color-danger);
    background: var(--el-color-danger-light-9);
    font-size: 14px;
  }

  .manage-btn {
    min-width: 88px;
    height: 32px;
    padding: 0 18px;
    border: none;
    border-radius: 6px;
    background-color: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;

    &:hover,
    &:focus {
      background-color: var(--el-color-primary-light-8);
      color: var(--el-color-primary);
    }
  }

  .more-btn {
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background-color: var(--el-fill-color-light);
    color: var(--el-text-color-secondary);
    cursor: pointer;
    transition: all 0.2s;

    :deep(svg) {
      font-size: 16px;
    }

    &:hover,
    &:focus {
      background-color: var(--el-color-primary-light-9);
      color: var(--el-color-primary);
    }
  }

  .image-dialog {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .image-tip {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    padding: 10px 14px;
    border-radius: 6px;
    background-color: var(--el-color-primary-light-9);
    color: var(--el-color-primary);
    font-size: 12px;
    line-height: 1.6;

    .tip-icon {
      margin-top: 2px;
      font-size: 14px;
      flex: none;
    }
  }

  .image-field {
    display: flex;
    align-items: flex-start;
    gap: 14px;

    > :not(.field-label) {
      flex: 1;
      min-width: 0;
    }
  }

  .field-label {
    width: 68px;
    flex: none;
    text-align: right;
    font-size: 14px;
    line-height: 32px;
    color: var(--el-text-color-regular);
  }

  .preview-field .field-label {
    line-height: normal;
    padding-top: 6px;
  }

  .dialog-uploader {
    width: 100%;

    :deep(.el-upload) {
      width: 100%;
    }

    :deep(.el-upload-dragger) {
      width: 100%;
      padding: 26px 16px;
      border: 1.5px dashed var(--el-color-primary-light-5);
      border-radius: 8px;
      background-color: transparent;
      transition: all 0.25s;
    }

    :deep(.el-upload-dragger:hover) {
      border-color: var(--el-color-primary);
      background-color: var(--el-color-primary-light-9);
    }
  }

  .upload-inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }

  .upload-icon {
    font-size: 30px;
    color: var(--el-color-primary);
  }

  .upload-title {
    margin: 0;
    font-size: 14px;
    color: var(--el-text-color-regular);

    em {
      color: var(--el-color-primary);
      font-style: normal;
      text-decoration: underline;
    }
  }

  .upload-hint {
    margin: 0;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .image-dialog-preview {
    height: 200px;
    border-radius: 6px;
    overflow: hidden;
    background-color: var(--el-fill-color-light);
    display: flex;
    align-items: center;
    justify-content: center;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  .preview-empty {
    font-size: 13px;
    color: var(--el-text-color-placeholder);
  }

  .preview-error {
    color: var(--el-color-danger);
  }

  .link-cell {
    display: flex;
    justify-content: center;
  }

  .form-image-section {
    width: 100%;
  }

  .form-image-preview {
    position: relative;
    width: 100%;
    height: 200px;
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--el-border-color-lighter);

    .preview-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .form-image-actions {
      position: absolute;
      top: 8px;
      right: 8px;
      display: flex;
      gap: 4px;
      padding: 2px 6px;
      border-radius: 4px;
      background: rgba(0, 0, 0, 0.5);
    }
  }

  .form-drag-uploader {
    width: 100%;

    :deep(.el-upload) {
      width: 100%;
    }

    :deep(.el-upload-dragger) {
      width: 100%;
      padding: 28px 20px;
      border: 2px dashed var(--el-border-color);
      border-radius: 8px;
      transition: all 0.25s;
    }

    :deep(.el-upload-dragger:hover) {
      border-color: var(--el-color-primary);
    }
  }

  .form-drag-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .form-drag-icon {
    font-size: 40px;
    color: var(--el-color-primary);
    opacity: 0.8;
  }

  .form-drag-title {
    margin: 0;
    font-size: 14px;
    color: var(--el-text-color-primary);

    em {
      color: var(--el-color-primary);
      font-style: normal;
      text-decoration: underline;
    }
  }

  .form-drag-hint {
    margin: 0;
    font-size: 12px;
    color: var(--el-text-color-secondary);
  }

  .form-image-tips {
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 8px;
    padding: 6px 10px;
    background-color: var(--el-fill-color-light);
    border-radius: 4px;
    font-size: 12px;
    color: var(--el-text-color-secondary);

    :deep(svg) {
      font-size: 14px;
      color: var(--el-color-info);
    }
  }

  .divider-text {
    font-size: 12px;
    color: var(--el-text-color-placeholder);
  }

  .form-tip {
    margin-left: 8px;
    color: var(--el-text-color-secondary);
    font-size: 12px;
  }
</style>
