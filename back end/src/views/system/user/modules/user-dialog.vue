<template>
  <ElDialog
    v-model="dialogVisible"
    :title="dialogType === 'add' ? '添加用户' : '编辑用户'"
    width="560px"
    align-center
    destroy-on-close
  >
    <ElForm ref="formRef" :model="formData" :rules="rules" label-width="80px">
      <ElFormItem label="昵称" prop="nickname">
        <ElInput v-model="formData.nickname" placeholder="请输入昵称（2-20 个字符）" />
      </ElFormItem>
      <ElFormItem label="邮箱" prop="email">
        <ElInput v-model="formData.email" placeholder="请输入邮箱" />
      </ElFormItem>
      <ElFormItem label="密码" prop="password">
        <ElInput
          v-model="formData.password"
          type="password"
          show-password
          :placeholder="dialogType === 'add' ? '请输入密码（至少 6 位）' : '留空则不修改密码'"
          autocomplete="new-password"
        />
      </ElFormItem>
      <ElFormItem label="角色" prop="role">
        <ElSelect v-model="formData.role" placeholder="请选择角色" class="w-full">
          <ElOption
            v-for="role in roleOptions"
            :key="role.value"
            :label="role.label"
            :value="role.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="formData.status" placeholder="请选择状态" class="w-full">
          <ElOption
            v-for="status in statusOptions"
            :key="status.value"
            :label="status.label"
            :value="status.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="姓名" prop="realName">
        <ElInput v-model="formData.realName" placeholder="选填，真实姓名" />
      </ElFormItem>
      <ElFormItem label="手机号" prop="phone">
        <ElInput v-model="formData.phone" placeholder="选填，手机号" />
      </ElFormItem>
      <ElFormItem label="性别" prop="gender">
        <ElSelect v-model="formData.gender" placeholder="选填" clearable class="w-full">
          <ElOption label="男" value="男" />
          <ElOption label="女" value="女" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="地址" prop="address">
        <ElInput v-model="formData.address" placeholder="选填，联系地址" />
      </ElFormItem>
      <ElFormItem label="个人介绍" prop="bio">
        <ElInput v-model="formData.bio" type="textarea" :rows="3" placeholder="选填，个人介绍" />
      </ElFormItem>
    </ElForm>

    <template #footer>
      <div class="dialog-footer">
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="submitting" @click="handleSubmit"> 提交 </ElButton>
      </div>
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import type { FormInstance, FormRules } from 'element-plus'
  import type { AppUserPayload, AppUserRole, AppUserStatus } from '@/api/system-manage'

  interface Props {
    visible: boolean
    type: string
    submitting?: boolean
    userData?: Partial<Api.SystemManage.UserListItem>
  }

  interface Emits {
    (e: 'update:visible', value: boolean): void
    (e: 'submit', payload: AppUserPayload): void
  }

  const props = defineProps<Props>()
  const emit = defineEmits<Emits>()

  const roleOptions: Array<{ value: AppUserRole; label: string }> = [
    { value: 'super', label: '超级管理员' },
    { value: 'admin', label: '管理员' },
    { value: 'user', label: '普通用户' }
  ]

  const statusOptions: Array<{ value: AppUserStatus; label: string }> = [
    { value: 'online', label: '在线' },
    { value: 'offline', label: '离线' },
    { value: 'abnormal', label: '异常' },
    { value: 'banned', label: '封号' }
  ]

  // 对话框显示控制
  const dialogVisible = computed({
    get: () => props.visible,
    set: (value) => emit('update:visible', value)
  })

  const dialogType = computed(() => props.type)

  // 表单实例
  const formRef = ref<FormInstance>()

  // 表单数据
  const formData = reactive({
    nickname: '',
    email: '',
    password: '',
    role: 'user' as AppUserRole,
    status: 'offline' as AppUserStatus,
    realName: '',
    phone: '',
    gender: '',
    address: '',
    bio: ''
  })

  // 表单验证规则
  const rules: FormRules = {
    nickname: [
      { required: true, message: '请输入昵称', trigger: 'blur' },
      { min: 2, max: 20, message: '长度在 2 到 20 个字符', trigger: 'blur' }
    ],
    email: [
      { required: true, message: '请输入邮箱', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
    ],
    password: [
      {
        validator: (_rule, value: string, callback: (error?: Error) => void) => {
          if (props.type === 'add' && !value) {
            callback(new Error('请输入密码'))
            return
          }
          if (value && value.length < 6) {
            callback(new Error('密码至少 6 位'))
            return
          }
          callback()
        },
        trigger: 'blur'
      }
    ],
    phone: [
      {
        validator: (_rule, value: string, callback: (error?: Error) => void) => {
          if (value && !/^1[3-9]\d{9}$/.test(value)) {
            callback(new Error('请输入正确的手机号格式'))
            return
          }
          callback()
        },
        trigger: 'blur'
      }
    ],
    role: [{ required: true, message: '请选择角色', trigger: 'change' }],
    status: [{ required: true, message: '请选择状态', trigger: 'change' }]
  }

  /**
   * 初始化表单数据
   */
  const initFormData = () => {
    const isEdit = props.type === 'edit' && props.userData
    const row = props.userData

    Object.assign(formData, {
      nickname: isEdit && row ? row.userName || '' : '',
      email: isEdit && row ? row.userEmail || '' : '',
      password: '',
      role: (isEdit && row?.role ? row.role : 'user') as AppUserRole,
      status: (isEdit && row?.status ? row.status : 'offline') as AppUserStatus,
      realName: isEdit && row ? row.realName || '' : '',
      phone: isEdit && row ? row.userPhone || '' : '',
      gender: isEdit && row ? row.userGender || '' : '',
      address: isEdit && row ? row.address || '' : '',
      bio: isEdit && row ? row.bio || '' : ''
    })
  }

  watch(
    () => [props.visible, props.type, props.userData],
    ([visible]) => {
      if (visible) {
        initFormData()
        nextTick(() => {
          formRef.value?.clearValidate()
        })
      }
    },
    { immediate: true }
  )

  /**
   * 提交表单
   */
  const handleSubmit = async () => {
    if (!formRef.value) return

    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) return

    emit('submit', {
      nickname: formData.nickname.trim(),
      email: formData.email.trim(),
      password: formData.password || undefined,
      role: formData.role,
      status: formData.status,
      real_name: formData.realName.trim(),
      phone: formData.phone.trim(),
      gender: formData.gender,
      address: formData.address.trim(),
      bio: formData.bio.trim(),
      avatar_url: props.userData?.avatar || ''
    })
  }
</script>
