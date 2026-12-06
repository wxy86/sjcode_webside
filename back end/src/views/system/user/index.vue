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
        <!-- 状态列 -->
        <template #status="{ row }">
          <ElTag :type="getUserStatusConfig(row.status).type" effect="light" round>
            {{ getUserStatusConfig(row.status).text }}
          </ElTag>
        </template>

        <!-- 操作列 -->
        <template #operation="{ row }">
          <ElDropdown trigger="hover" placement="bottom-end" @command="(cmd) => handleCommand(cmd, row)">
            <ElButton class="more-btn" text>
              <ArtSvgIcon icon="ri:more-2-line" />
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="edit">
                  <ArtSvgIcon icon="ri:edit-line" class="mr-1" />编辑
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

  defineOptions({ name: 'User' })

  type UserListItem = Api.SystemManage.UserListItem

  // 用户列表演示数据（与参考设计保持一致）
  const MOCK_USERS: UserListItem[] = [
    { id: 1, avatar: '', status: '1', userName: 'Christopher', userGender: '男', nickName: 'Christopher', userPhone: '', userEmail: 'christopher.elcytjo@ioe.ir', userRoles: [], createBy: 'admin', createTime: '1991-03-22 17:06:15', updateBy: '', updateTime: '' },
    { id: 2, avatar: '', status: '2', userName: 'Maria', userGender: '女', nickName: 'Maria', userPhone: '', userEmail: 'maria.cpdk@bsdtel.ki', userRoles: [], createBy: 'admin', createTime: '1973-10-26 00:16:31', updateBy: '', updateTime: '' },
    { id: 3, avatar: '', status: '2', userName: 'Gary', userGender: '男', nickName: 'Gary', userPhone: '', userEmail: 'gary.oxfm@dpjbx.mil', userRoles: [], createBy: 'admin', createTime: '2011-08-01 04:55:28', updateBy: '', updateTime: '' },
    { id: 4, avatar: '', status: '3', userName: 'Matthew', userGender: '男', nickName: 'Matthew', userPhone: '', userEmail: 'matthew.hnet@msja.sn', userRoles: [], createBy: 'admin', createTime: '2004-06-16 10:03:15', updateBy: '', updateTime: '' },
    { id: 5, avatar: '', status: '3', userName: 'Jeffrey', userGender: '男', nickName: 'Jeffrey', userPhone: '', userEmail: 'jeffrey.tyxn@cprlk.np', userRoles: [], createBy: 'admin', createTime: '1999-01-22 00:32:42', updateBy: '', updateTime: '' },
    { id: 6, avatar: '', status: '4', userName: 'Joseph', userGender: '男', nickName: 'Joseph', userPhone: '', userEmail: 'joseph.lofnk@knlw.an', userRoles: [], createBy: 'admin', createTime: '1989-06-28 20:47:00', updateBy: '', updateTime: '' },
    { id: 7, avatar: '', status: '4', userName: 'Betty', userGender: '女', nickName: 'Betty', userPhone: '', userEmail: 'betty.leky@crec.td', userRoles: [], createBy: 'admin', createTime: '1971-11-19 17:03:50', updateBy: '', updateTime: '' },
    { id: 8, avatar: '', status: '2', userName: 'Eric', userGender: '男', nickName: 'Eric', userPhone: '', userEmail: 'eric.lsgm@lrduynam.sa', userRoles: [], createBy: 'admin', createTime: '2024-04-07 02:51:57', updateBy: '', updateTime: '' }
  ]

  /**
   * 本地分页查询用户列表
   */
  const fetchUserList = (
    params: Api.SystemManage.UserSearchParams
  ): Promise<Api.SystemManage.UserList> => {
    return new Promise((resolve) => {
      setTimeout(() => {
        const current = Number(params.current) || 1
        const size = Number(params.size) || 10
        let list = [...MOCK_USERS]
        if (params.userName) {
          const keyword = String(params.userName).toLowerCase()
          list = list.filter((item) => item.userName.toLowerCase().includes(keyword))
        }
        if (params.userEmail) {
          const keyword = String(params.userEmail).toLowerCase()
          list = list.filter((item) => item.userEmail.toLowerCase().includes(keyword))
        }
        if (params.status) {
          list = list.filter((item) => item.status === params.status)
        }
        const total = list.length
        resolve({
          records: list.slice((current - 1) * size, current * size),
          current,
          size,
          total
        })
      }, 200)
    })
  }

  // 弹窗相关
  const dialogType = ref<DialogType>('add')
  const dialogVisible = ref(false)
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
    '1': { type: 'success' as const, text: '在线' },
    '2': { type: 'info' as const, text: '离线' },
    '3': { type: 'warning' as const, text: '异常' },
    '4': { type: 'danger' as const, text: '封号' }
  } as const

  /**
   * 获取用户状态配置
   */
  const getUserStatusConfig = (status: string) => {
    return (
      USER_STATUS_CONFIG[status as keyof typeof USER_STATUS_CONFIG] || {
        type: 'info' as const,
        text: '未知'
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
    // 核心配置
    core: {
      apiFn: fetchUserList,
      apiParams: {
        current: 1,
        size: 10,
        ...searchForm.value
      },
      // 自定义分页字段映射，未设置时将使用全局配置 tableConfig.ts 中的 paginationKey
      // paginationKey: {
      //   current: 'pageNum',
      //   size: 'pageSize'
      // },
      columnsFactory: () => [
        { type: 'selection' }, // 勾选列
        { type: 'globalIndex', width: 70, label: '序号', align: 'center' }, // 序号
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
          fixed: 'right', // 固定列
          useSlot: true,
          slotName: 'operation'
        }
      ]
    },
    // 数据处理
    transform: {
      // 数据转换器 - 替换头像
      dataTransformer: (records) => {
        // 类型守卫检查
        if (!Array.isArray(records)) {
          console.warn('数据转换器: 期望数组类型，实际收到:', typeof records)
          return []
        }

        // 使用本地头像替换接口返回的头像
        return records.map((item, index: number) => {
          return {
            ...item,
            avatar: ACCOUNT_TABLE_DATA[index % ACCOUNT_TABLE_DATA.length].avatar
          }
        })
      }
    }
  })

  /**
   * 搜索处理
   * @param params 参数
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
  const deleteUser = (row: UserListItem): void => {
    ElMessageBox.confirm(`确定要注销该用户吗？`, '注销用户', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'error'
    }).then(() => {
      ElMessage.success('注销成功')
    })
  }

  /**
   * 操作列命令
   */
  const handleCommand = (command: string, row: UserListItem) => {
    if (command === 'edit') {
      showDialog('edit', row)
    } else if (command === 'delete') {
      deleteUser(row)
    }
  }

  /**
   * 处理弹窗提交事件
   */
  const handleDialogSubmit = async () => {
    try {
      dialogVisible.value = false
      currentUserData.value = {}
    } catch (error) {
      console.error('提交失败:', error)
    }
  }

  /**
   * 处理表格行选择变化
   */
  const handleSelectionChange = (selection: UserListItem[]): void => {
    selectedRows.value = selection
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
