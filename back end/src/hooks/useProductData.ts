import { ref } from 'vue'

/** 产品数据接口 */
export interface ProductItem {
  id: number
  title: string
  subtitle: string
  category: string
  description: string
  content: string
  tags: string[]
  date: string
  status: number
}

/** 产品分类列表 */
export const PRODUCT_CATEGORIES = [
  '教育',
  '建站',
  '管理',
  '服务',
  '其他'
]

/** 产品列表（共享数据源，供产品管理和帮助管理引用） */
const products = ref<ProductItem[]>(generateProducts())

/** 获取产品名称列表 */
const productOptions = ref<{ label: string; value: string }[]>(
  products.value.map((p) => ({ label: p.title, value: p.title }))
)

/** 生成产品数据 */
function generateProducts(): ProductItem[] {
  const data = [
    {
      title: '实验室预约管理系统',
      subtitle: '设备预约与使用管理',
      category: '教育',
      description: '该系统使得师生们能够方便地对实验室内的各类设备进行预约，通过管理设备的使用时间、次数、人员等，起到对实验室设备维护与秩序的管理。',
      content: '<h2>实验室预约管理系统</h2><p>该系统使得师生们能够方便地对实验室内的各类等设备进行预约，通过管理设备的使用时间、次数、人员等等，起到对实验室设备维护与秩序的管理。</p>',
      tags: ['实验室', '设备预约', '使用管理'],
      date: '2023-06-08'
    },
    {
      title: '文件执行与评审管理系统',
      subtitle: '红头文件全流程管理',
      category: '管理',
      description: '专注于处理高校外部与内部红头文件的执行与评审管理，通过文件的上传、批复、执行、审批四个环节进行管理。',
      content: '<h2>文件执行与评审管理系统</h2><p>这是一款专注于处理高校外部与内部红头文件的执行与评审管理的软件。</p>',
      tags: ['文件管理', '审批流程', '红头文件'],
      date: '2023-06-09'
    },
    {
      title: '人力资源管理系统',
      subtitle: '工资/绩效/考评/分析',
      category: '管理',
      description: '专为高等院校设计的综合管理软件，提供高效、准确和自动化的人力资源管理解决方案。',
      content: '<h2>人力资源管理系统</h2><p>该系统是专为高等院校设计的一套综合管理软件。</p>',
      tags: ['人力资源', '绩效管理', '工资管理'],
      date: '2023-06-09'
    },
    {
      title: '班牌系统',
      subtitle: '班级综合信息窗口',
      category: '教育',
      description: '智能化的教育管理工具，为高校提供全面而便捷的教学管理服务，安装在班级墙上的安卓设备。',
      content: '<h2>班牌系统</h2><p>班牌系统是一种智能化的教育管理工具。</p>',
      tags: ['班牌', '班级信息', '智能设备'],
      date: '2023-06-10'
    },
    {
      title: '教务系统',
      subtitle: '排课/考务/成绩/评价',
      category: '教育',
      description: '院校教学信息化的核心系统，涵盖教学计划、排课、考试、成绩管理等教学活动，全面支撑院校教学运转。',
      content: '<h2>教务系统</h2><p>教务系统通常都是院校教学信息化的核心系统。</p>',
      tags: ['排课', '考务', '成绩'],
      date: '2024-02-18'
    },
    {
      title: '课程档案管理智能系统',
      subtitle: '全过程数字化归档',
      category: '教育',
      description: '通过先进的信息技术手段，优化教学流程，提升教学质量，为师生提供更为便捷的档案管理体验。',
      content: '<h2>课程档案管理智能系统</h2><p>在当今信息化教育的背景下，我们推出了全新的课程档案管理智能系统。</p>',
      tags: ['课程档案', '智能管理'],
      date: '2024-05-21'
    },
    {
      title: '实习易',
      subtitle: '实习生全过程管理',
      category: '管理',
      description: '针对职业院校实习生的实习进行全过程管理，通过企业端、教师端和学生端三个手机端实现全面实时管理。',
      content: '<h2>实习易</h2><p>实习易是一款针对职业院校实习生的实习进行全过程管理的产品。</p>',
      tags: ['实习管理', '全过程'],
      date: '2022-05-01'
    },
    {
      title: '德育系统',
      subtitle: '学生德育评价系统',
      category: '教育',
      description: '针对高校学生德育考核与管理，通过设置加分减分指标，实现学生德育评价的全过程数字化管理。',
      content: '<h2>德育系统</h2><p>德育评分系统是一款针对高校学生德育考核与管理的产品。</p>',
      tags: ['德育评价', '学生管理'],
      date: '2022-04-04'
    },
    {
      title: '院长助手',
      subtitle: '学院概况数据统计分析',
      category: '管理',
      description: '通过对各子系统的数据采集，分析出关于学院运行状况的评价数据，管理者通过这些数据了解学校运行情况。',
      content: '<h2>院长助手</h2><p>该系统通过对前其它各子系统的数据采集，分析出评价数据。</p>',
      tags: ['数据分析', '学院概况'],
      date: '2020-08-18'
    },
    {
      title: '报修系统',
      subtitle: '校园资产管理好帮手',
      category: '服务',
      description: '为院校师生提供随时随地报修服务，随时随地的报修看到损坏设备，让校园资产随时处在最优状态。',
      content: '<h2>报修系统</h2><p>报修系统是为院校师生提供随时随地报修服务的系统。</p>',
      tags: ['报修', '校园资产'],
      date: '2020-08-18'
    }
  ]
  return data.map((p, i) => ({
    id: i + 1,
    ...p,
    status: 1
  }))
}

/** 当前正在编辑的产品ID */
const currentEditId = ref<number | null>(null)

/** 刷新产品选项 */
function refreshProductOptions() {
  productOptions.value = products.value.map((p) => ({
    label: p.title,
    value: p.title
  }))
}

/** 设置当前编辑产品 */
function setCurrentEdit(id: number) {
  currentEditId.value = id
}

/** 获取当前编辑产品 */
function getCurrentEdit() {
  if (currentEditId.value === null) return null
  return products.value.find((p) => p.id === currentEditId.value) || null
}

/**
 * 产品数据共享 Hook
 * 供产品管理、帮助管理等页面引用同一份产品列表
 */
export function useProductData() {
  return {
    products,
    productOptions,
    refreshProductOptions,
    currentEditId,
    setCurrentEdit,
    getCurrentEdit
  }
}
