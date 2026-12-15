<!-- 用户管理页面 -->
<template>
  <div class="user-page art-full-height">
    <!-- 搜索栏 -->
    <UserSearch
      v-show="showSearchBar"
      v-model="searchForm"
      @search="handleSearch"
      @reset="resetSearchParams"
    ></UserSearch>

    <ElCard class="art-table-card">
      <!-- 表格头部 -->
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:show-search-bar="showSearchBar"
        :loading="loading"
        @refresh="refreshData"
      >
        <template #left>
          <ElSpace wrap>
            <ElButton type="primary" plain @click="showDialog('add')" v-ripple>新增用户</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <!-- 表格 -->
      <ArtTable
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        @selection-change="handleSelectionChange"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      >
        <!-- 角色列 -->
        <template #role="{ row }">
          <ElTag :type="getRoleConfig(row.role).type" effect="plain" round>
            {{ getRoleConfig(row.role).text }}
          </ElTag>
        </template>

        <!-- 状态列 -->
        <template #status="{ row }">
          <ElTag :type="getUserStatusConfig(row.status).type" effect="light" round>
            {{ getUserStatusConfig(row.status).text }}
          </ElTag>
        </template>

        <!-- 操作列 -->
        <template #operation="{ row }">
          <ElDropdown
            trigger="hover"
            placement="bottom-end"
            @command="(cmd) => handleCommand(cmd, row)"
          >
            <ElButton class="more-btn" text>
              <ArtSvgIcon icon="ri:more-2-line" />
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="edit">
                  <ArtSvgIcon icon="ri:edit-line" class="mr-1" />编辑
                </ElDropdownItem>
                <ElDropdownItem command="resetPassword">
                  <ArtSvgIcon icon="ri:lock-password-line" class="mr-1" />重置密码
                </ElDropdownItem>
                <ElDropdownItem command="delete" divided>
                  <ArtSvgIcon icon="ri:delete-bin-line" class="mr-1" />删除
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ArtTable>

      <!-- 用户弹窗 -->
      <UserDialog
        v-model:visible="dialogVisible"
        :type="dialogType"
        :submitting="submitting"
        :user-data="currentUserData"
        @submit="handleDialogSubmit"
      />
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ACCOUNT_TABLE_DATA } from '@/mock/temp/formData'
  import { useTable } from '@/hooks/core/useTable'
  import UserSearch from './modules/user-search.vue'
  import UserDialog from './modules/user-dialog.vue'
  import { ElMessageBox } from 'element-plus'
  import { DialogType } from '@/types'
  import { useUserStore } from '@/store/modules/user'
  import {
    createUser,
    deleteUser,
    fetchGetUserList,
    resetUserPassword,
    updateUser,
    type AppUserPayload
  } from '@/api/system-manage'

  defineOptions({ name: 'User' })

  type UserListItem = Api.SystemManage.UserListItem

  const userStore = useUserStore()

  /**
   * 远程分页查询用户列表
   */
  const fetchUserList = (
    params: Api.SystemManage.UserSearchParams
  ): Promise<Api.SystemManage.UserList> => {
    return fetchGetUserList(params, userStore.accessToken)
  }

  // 弹窗相关
  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
  const submitting = ref(false)
  const currentUserData = ref<Partial<UserListItem>>({})

  // 搜索栏显示状态
  const showSearchBar = ref(true)

  // 选中行
  const selectedRows = ref<UserListItem[]>([])

  // 搜索表单
  const searchForm = ref({
    userName: undefined as string | undefined,
    userEmail: undefined as string | undefined,
    status: undefined as string | undefined
  })

  // 用户状态配置
  const USER_STATUS_CONFIG = {
    online: { type: 'success' as const, text: '在线' },
    offline: { type: 'info' as const, text: '离线' },
    abnormal: { type: 'warning' as const, text: '异常' },
    banned: { type: 'danger' as const, text: '封号' }
  } as const

  const ROLE_CONFIG = {
    super: { type: 'danger' as const, text: '超级管理员' },
    admin: { type: 'warning' as const, text: '管理员' },
    user: { type: 'info' as const, text: '普通用户' }
  } as const

  const getUserStatusConfig = (status: string) => {
    return (
      USER_STATUS_CONFIG[status as keyof typeof USER_STATUS_CONFIG] || {
        type: 'info' as const,
        text: '未知'
      }
    )
  }

  const getRoleConfig = (role?: string) => {
    return (
      ROLE_CONFIG[(role || 'user') as keyof typeof ROLE_CONFIG] || {
        type: 'info' as const,
        text: '普通用户'
      }
    )
  }

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    getData,
    replaceSearchParams,
    resetSearchParams,
    handleSizeChange,
    handleCurrentChange,
    refreshData
  } = useTable({
    core: {
      apiFn: fetchUserList,
      apiParams: {
        current: 1,
        size: 10,
        ...searchForm.value
      },
      columnsFactory: () => [
        { type: 'selection' },
        { type: 'globalIndex', width: 70, label: '序号', align: 'center' },
        {
          prop: 'userName',
          label: '昵称',
          minWidth: 140,
          showOverflowTooltip: true
        },
        {
          prop: 'userEmail',
          label: '邮箱',
          minWidth: 220,
          showOverflowTooltip: true
        },
        {
          prop: 'role',
          label: '角色',
          width: 130,
          align: 'center',
          useSlot: true,
          slotName: 'role'
        },
        {
          prop: 'status',
          label: '状态',
          width: 110,
          align: 'center',
          useSlot: true,
          slotName: 'status'
        },
        {
          prop: 'createTime',
          label: '创建日期',
          width: 170,
          sortable: true,
          formatter: (row) => {
            const [date, time] = String(row.createTime || '').split(' ')
            return h('div', { class: 'create-time' }, [
              h('p', { class: 'create-date' }, date || '—'),
              h('p', { class: 'create-clock' }, time || '')
            ])
          }
        },
        {
          prop: 'operation',
          label: '操作',
          width: 90,
          align: 'center',
          fixed: 'right',
          useSlot: true,
          slotName: 'operation'
        }
      ]
    },
    transform: {
      dataTransformer: (records) => {
        if (!Array.isArray(records)) return []
        return records.map((item, index: number) => ({
          ...item,
          avatar: item.avatar || ACCOUNT_TABLE_DATA[index % ACCOUNT_TABLE_DATA.length].avatar
        }))
      }
    }
  })

  /**
   * 搜索处理
   */
  const handleSearch = (params: Api.SystemManage.UserSearchParams) => {
    replaceSearchParams(params)
    getData()
  }

  /**
   * 显示用户弹窗
   */
  const showDialog = (type: DialogType, row?: UserListItem): void => {
    dialogType.value = type
    currentUserData.value = row || {}
    nextTick(() => {
      dialogVisible.value = true
    })
  }

  /**
   * 删除用户
   */
  const deleteUserRow = (row: UserListItem): void => {
    ElMessageBox.confirm(`确定要删除用户「${row.userName}」吗？删除后不可恢复。`, '删除用户', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'error'
    })
      .then(async () => {
        try {
          await deleteUser(row.id, userStore.accessToken)
          ElMessage.success('删除成功')
          refreshData()
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '删除失败')
        }
      })
      .catch(() => {})
  }

  /**
   * 重置用户密码
   */
  const handleResetPassword = (row: UserListItem): void => {
    ElMessageBox.prompt(`为用户「${row.userName}」设置新密码`, '重置密码', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputType: 'password',
      inputPlaceholder: '请输入新密码（至少 6 位）',
      inputPattern: /^.{6,}$/,
      inputErrorMessage: '密码至少 6 位'
    })
      .then(async ({ value }) => {
        try {
          await resetUserPassword(row.id, value, userStore.accessToken)
          ElMessage.success('密码重置成功')
        } catch (error) {
          ElMessage.error(error instanceof Error ? error.message : '重置密码失败')
        }
      })
      .catch(() => {})
  }

  /**
   * 操作列命令
   */
  const handleCommand = (command: string, row: UserListItem) => {
    if (command === 'edit') {
      showDialog('edit', row)
    } else if (command === 'delete') {
      deleteUserRow(row)
    } else if (command === 'resetPassword') {
      handleResetPassword(row)
    }
  }

  /**
   * 处理弹窗提交事件
   */
  const handleDialogSubmit = async (payload: AppUserPayload) => {
    submitting.value = true
    try {
      if (dialogType.value === 'add') {
        await createUser(payload, userStore.accessToken)
        ElMessage.success('添加成功')
      } else {
        const id = currentUserData.value.id
        if (!id) throw new Error('用户信息缺失，请刷新后重试')
        // 编辑时未填写密码则清空，保持原密码不变
        const updatePayload: AppUserPayload = { ...payload }
        if (!updatePayload.password) delete updatePayload.password
        await updateUser(id, updatePayload, userStore.accessToken)
        ElMessage.success('更新成功')
      }
      dialogVisible.value = false
      currentUserData.value = {}
      refreshData()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '提交失败')
    } finally {
      submitting.value = false
    }
  }

  /**
   * 处理表格行选择变化
   */
  const handleSelectionChange = (selection: UserListItem[]): void => {
    selectedRows.value = selection as UserListItem[]
  }
</script>

<style lang="scss" scoped>
  :global(#art-table-header .button.active) {
    background-color: transparent !important;
  }

  :global(#art-table-header .button.active svg) {
    color: var(--el-text-color-regular) !important;
  }

  .create-time {
    line-height: 1.4;

    .create-date {
      color: var(--el-text-color-primary);
      font-size: 13px;
    }

    .create-clock {
      color: var(--el-text-color-secondary);
      font-size: 12px;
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
</style>
