<!-- 个人中心页面 -->
<template>
  <div class="w-full h-full p-0 bg-transparent border-none shadow-none">
    <div class="relative flex-b mt-2.5 max-md:block max-md:mt-1">
      <div class="w-112 mr-5 max-md:w-full max-md:mr-0">
        <div class="art-card-sm relative p-9 pb-6 overflow-hidden text-center">
          <img class="absolute top-0 left-0 w-full h-50 object-cover" src="@imgs/user/bg.webp" />
          <img
            class="relative z-10 w-20 h-20 mt-30 mx-auto object-cover border-2 border-white rounded-full bg-white"
            :src="userInfo.avatarUrl || defaultAvatar"
            :alt="userInfo.userName || '头像'"
          />
          <h2 class="mt-5 text-xl font-normal">{{ userInfo.userName || '未设置昵称' }}</h2>
          <p class="mt-3 text-sm text-g-600">{{ userInfo.bio || '这个人很懒，什么都没有留下' }}</p>

          <div class="w-75 mx-auto mt-7.5 text-left">
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:mail-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ userInfo.email || '未设置邮箱' }}</span>
            </div>
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:user-3-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ userInfo.realName || '未设置姓名' }}</span>
            </div>
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:phone-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ userInfo.phone || '未设置手机号' }}</span>
            </div>
            <div class="mt-2.5">
              <ArtSvgIcon icon="ri:map-pin-line" class="text-g-700" />
              <span class="ml-2 text-sm">{{ userInfo.address || '未设置地址' }}</span>
            </div>
          </div>

          <div class="mt-10">
            <h3 class="text-sm font-medium">账号角色</h3>
            <div class="flex flex-wrap justify-center mt-3.5">
              <div class="py-1 px-1.5 text-xs border border-g-300 rounded">
                {{ roleLabel }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex-1 overflow-hidden max-md:w-full max-md:mt-3.5">
        <div class="art-card-sm">
          <h1 class="p-4 text-xl font-normal border-b border-g-300">基本设置</h1>

          <ElForm
            :model="form"
            class="box-border p-5 [&>.el-row_.el-form-item]:w-[calc(50%-10px)] [&>.el-row_.el-input]:w-full [&>.el-row_.el-select]:w-full"
            ref="ruleFormRef"
            :rules="rules"
            label-width="86px"
            label-position="top"
          >
            <ElRow>
              <ElFormItem label="姓名" prop="realName">
                <ElInput v-model="form.realName" :disabled="!isEdit" placeholder="请输入姓名" />
              </ElFormItem>
              <ElFormItem label="性别" prop="gender" class="ml-5">
                <ElSelect
                  v-model="form.gender"
                  placeholder="请选择性别"
                  :disabled="!isEdit"
                  clearable
                >
                  <ElOption
                    v-for="item in genderOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </ElSelect>
              </ElFormItem>
            </ElRow>

            <ElRow>
              <ElFormItem label="昵称" prop="nickname">
                <ElInput v-model="form.nickname" :disabled="!isEdit" placeholder="请输入昵称" />
              </ElFormItem>
              <ElFormItem label="邮箱" prop="email" class="ml-5">
                <ElInput v-model="form.email" :disabled="!isEdit" placeholder="请输入邮箱" />
              </ElFormItem>
            </ElRow>

            <ElRow>
              <ElFormItem label="手机" prop="phone">
                <ElInput v-model="form.phone" :disabled="!isEdit" placeholder="请输入手机号" />
              </ElFormItem>
              <ElFormItem label="地址" prop="address" class="ml-5">
                <ElInput v-model="form.address" :disabled="!isEdit" placeholder="请输入地址" />
              </ElFormItem>
            </ElRow>

            <ElFormItem label="个人介绍" prop="bio">
              <ElInput
                type="textarea"
                :rows="4"
                v-model="form.bio"
                :disabled="!isEdit"
                placeholder="请输入个人介绍"
              />
            </ElFormItem>

            <div class="flex-c justify-end gap-3 [&_.el-button]:!w-27.5">
              <ElButton v-if="isEdit" @click="cancelEdit">取消</ElButton>
              <ElButton
                type="primary"
                class="w-22.5"
                v-ripple
                :loading="savingProfile"
                @click="editProfile"
              >
                {{ isEdit ? '保存' : '编辑' }}
              </ElButton>
            </div>
          </ElForm>
        </div>

        <div class="art-card-sm my-5">
          <h1 class="p-4 text-xl font-normal border-b border-g-300">更改密码</h1>

          <ElForm
            ref="pwdFormRef"
            :model="pwdForm"
            :rules="pwdRules"
            class="box-border p-5"
            label-width="86px"
            label-position="top"
          >
            <ElFormItem label="当前密码" prop="oldPassword">
              <ElInput
                v-model="pwdForm.oldPassword"
                type="password"
                :disabled="!isEditPwd"
                show-password
                autocomplete="current-password"
              />
            </ElFormItem>

            <ElFormItem label="新密码" prop="newPassword">
              <ElInput
                v-model="pwdForm.newPassword"
                type="password"
                :disabled="!isEditPwd"
                show-password
                autocomplete="new-password"
              />
            </ElFormItem>

            <ElFormItem label="确认新密码" prop="confirmPassword">
              <ElInput
                v-model="pwdForm.confirmPassword"
                type="password"
                :disabled="!isEditPwd"
                show-password
                autocomplete="new-password"
              />
            </ElFormItem>

            <div class="flex-c justify-end gap-3 [&_.el-button]:!w-27.5">
              <ElButton v-if="isEditPwd" @click="cancelEditPwd">取消</ElButton>
              <ElButton
                type="primary"
                class="w-22.5"
                v-ripple
                :loading="savingPwd"
                @click="editPwd"
              >
                {{ isEditPwd ? '保存' : '编辑' }}
              </ElButton>
            </div>
          </ElForm>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { useUserStore } from '@/store/modules/user'
  import { changePassword, fetchGetUserInfo, updateProfile } from '@/api/auth'
  import defaultAvatar from '@imgs/user/avatar-default.svg'
  import type { FormInstance, FormRules } from 'element-plus'

  defineOptions({ name: 'UserCenter' })

  const userStore = useUserStore()
  const userInfo = computed(() => userStore.getUserInfo)

  const isEdit = ref(false)
  const isEditPwd = ref(false)
  const savingProfile = ref(false)
  const savingPwd = ref(false)
  const ruleFormRef = ref<FormInstance>()
  const pwdFormRef = ref<FormInstance>()

  const roleLabel = computed(() => {
    const role = userInfo.value.role
    if (role === 'super') return '超级管理员'
    if (role === 'admin') return '管理员'
    return '普通用户'
  })

  /**
   * 用户信息表单
   */
  const form = reactive({
    realName: '',
    nickname: '',
    email: '',
    phone: '',
    address: '',
    gender: '',
    bio: ''
  })

  /**
   * 密码修改表单
   */
  const pwdForm = reactive({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  /**
   * 表单验证规则
   */
  const rules = reactive<FormRules>({
    realName: [{ max: 50, message: '长度不能超过 50 个字符', trigger: 'blur' }],
    nickname: [
      { required: true, message: '请输入昵称', trigger: 'blur' },
      { min: 2, max: 20, message: '长度在 2 到 20 个字符', trigger: 'blur' }
    ],
    email: [
      { required: true, message: '请输入邮箱', trigger: 'blur' },
      { type: 'email', message: '请输入正确的邮箱格式', trigger: 'blur' }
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
    ]
  })

  const pwdRules = reactive<FormRules>({
    oldPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
    newPassword: [
      { required: true, message: '请输入新密码', trigger: 'blur' },
      { min: 6, message: '新密码至少 6 位', trigger: 'blur' }
    ],
    confirmPassword: [
      { required: true, message: '请再次输入新密码', trigger: 'blur' },
      {
        validator: (_rule, value: string, callback: (error?: Error) => void) => {
          if (value !== pwdForm.newPassword) {
            callback(new Error('两次输入的密码不一致'))
            return
          }
          callback()
        },
        trigger: 'blur'
      }
    ]
  })

  /**
   * 性别选项
   */
  const genderOptions = [
    { value: '男', label: '男' },
    { value: '女', label: '女' }
  ]

  const fillForm = () => {
    const info = userInfo.value
    Object.assign(form, {
      realName: info.realName || '',
      nickname: info.userName || '',
      email: info.email || '',
      phone: info.phone || '',
      address: info.address || '',
      gender: info.gender || '',
      bio: info.bio || ''
    })
  }

  const loadProfile = async () => {
    try {
      const data = await fetchGetUserInfo(userStore.accessToken)
      userStore.setUserInfo(data)
      fillForm()
    } catch (error) {
      fillForm()
      console.error('加载个人资料失败:', error)
    }
  }

  onMounted(() => {
    fillForm()
    loadProfile()
  })

  /**
   * 切换用户信息编辑状态 / 保存
   */
  const editProfile = async () => {
    if (!isEdit.value) {
      fillForm()
      isEdit.value = true
      return
    }
    if (!ruleFormRef.value) return
    const valid = await ruleFormRef.value.validate().catch(() => false)
    if (!valid) return

    savingProfile.value = true
    try {
      const updated = await updateProfile(userStore.accessToken, {
        nickname: form.nickname.trim(),
        real_name: form.realName.trim(),
        phone: form.phone.trim(),
        gender: form.gender,
        address: form.address.trim(),
        bio: form.bio.trim(),
        avatar_url: userInfo.value.avatarUrl || '',
        email: form.email.trim()
      })
      userStore.setUserInfo(updated)
      fillForm()
      isEdit.value = false
      ElMessage.success('个人资料已保存')
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      savingProfile.value = false
    }
  }

  const cancelEdit = () => {
    fillForm()
    isEdit.value = false
    nextTick(() => ruleFormRef.value?.clearValidate())
  }

  /**
   * 切换密码编辑状态 / 保存
   */
  const editPwd = async () => {
    if (!isEditPwd.value) {
      pwdForm.oldPassword = ''
      pwdForm.newPassword = ''
      pwdForm.confirmPassword = ''
      isEditPwd.value = true
      return
    }
    if (!pwdFormRef.value) return
    const valid = await pwdFormRef.value.validate().catch(() => false)
    if (!valid) return

    savingPwd.value = true
    try {
      await changePassword(userStore.accessToken, pwdForm.oldPassword, pwdForm.newPassword)
      ElMessage.success('密码修改成功')
      pwdForm.oldPassword = ''
      pwdForm.newPassword = ''
      pwdForm.confirmPassword = ''
      isEditPwd.value = false
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '密码修改失败')
    } finally {
      savingPwd.value = false
    }
  }

  const cancelEditPwd = () => {
    pwdForm.oldPassword = ''
    pwdForm.newPassword = ''
    pwdForm.confirmPassword = ''
    isEditPwd.value = false
    nextTick(() => pwdFormRef.value?.clearValidate())
  }
</script>
