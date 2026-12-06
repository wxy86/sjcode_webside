export interface ProductModule {
  title: string;
  description: string;
}

export interface Product {
  slug: string;
  code: string;
  title: string;
  description: string;
  image: string;
  tags: string[];
  date: string;
  intro: string;
  highlights: string[];
  modules: ProductModule[];
  scenarios: string[];
}

export const products: Product[] = [
  {
    slug: 'lab-booking',
    code: 'P001',
    title: '实验室预约管理系统',
    description:
      '该系统使得师生们能够方便地对实验室内的各类等设备进行预约，通过管理设备的使用时间、次数、人员等等，起到对实验室设备维护与秩序的管理。',
    image: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80',
    tags: ['实验室', '设备预约', '使用管理'],
    date: '2023年6月8日',
    intro:
      '实验室预约管理系统面向高校实验室、机房与实训室的日常开放管理，将设备台账、时段预约、审批与使用记录统一到线上，减少人工登记与时段冲突，让有限的实验资源得到更合理的安排。',
    highlights: ['在线预约，随时查看空闲时段', '自动校验时段冲突，避免重复占用', '设备台账与维护记录统一管理', '使用数据可统计、可追溯'],
    modules: [
      { title: '设备管理', description: '维护实验室与设备的基础信息、开放状态和维护记录，设备情况一目了然。' },
      { title: '预约管理', description: '按日期与时段发起预约，支持审批、取消与改约，冲突时段自动拦截。' },
      { title: '使用记录', description: '记录每次预约的实际使用人、使用时长与设备状态，方便事后查询。' },
      { title: '统计分析', description: '按设备、时段、人员统计使用率与频次，为实验室开放安排提供依据。' }
    ],
    scenarios: ['高校实验室', '实训室', '公共机房', '创客空间']
  },
  {
    slug: 'document-review',
    code: 'P002',
    title: '文件执行与评审管理系统',
    description:
      '这是一款专注于处理高校外部与内部红头文件的执行与评审管理的软件。通过文件的上传、批复、执行、审批四个环节，通过手机端与网页端进行管理。',
    image: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1200&q=80',
    tags: ['文件管理', '审批流程', '红头文件'],
    date: '2023年6月9日',
    intro:
      '文件执行与评审管理系统围绕高校公文的上传、批复、执行、审批四个环节展开，支持网页端与手机端协同处理，帮助校办与职能处室掌握文件流转进度，减少纸质流转带来的延误与遗漏。',
    highlights: ['公文全流程线上流转', '批复与执行节点清晰可查', '手机端随时处理待办', '文件归档与检索方便'],
    modules: [
      { title: '文件登记', description: '上传外部来文与内部文件，登记文号、来源、密级等基础信息。' },
      { title: '批复流转', description: '按预设流程提交领导批复，支持会签、转办与退回。' },
      { title: '执行跟踪', description: '记录承办部门与办理进度，临期文件自动提醒。' },
      { title: '归档检索', description: '办理完成的文件自动归档，可按文号、标题、时间快速检索。' }
    ],
    scenarios: ['学校办公室', '党政办公室', '职能处室', '二级学院']
  },
  {
    slug: 'hr-management',
    code: 'P003',
    title: '人力资源管理系统 – 工资、绩效、考评、分析',
    description:
      '该系统是专为高等院校设计的一套综合管理软件，旨在提供高效、准确和自动化的人力资源管理解决方案。功能模块：绩效管理、工资管理、档案管理、文件管理等等。',
    image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1200&q=80',
    tags: ['人力资源', '绩效管理', '工资管理', '考评'],
    date: '2023年6月9日',
    intro:
      '人力资源管理系统面向高校人事与财务管理场景，将教职工档案、绩效考核、工资核算与考评分析整合在同一平台，减少多套表格反复核对的工作量，提升人事数据的准确性与一致性。',
    highlights: ['教职工档案集中管理', '绩效考核流程线上化', '工资核算规则灵活配置', '人事数据多维分析'],
    modules: [
      { title: '档案管理', description: '统一维护教职工基本信息、岗位、职称与合同等档案资料。' },
      { title: '绩效管理', description: '按部门与岗位设置考核指标，支持自评、互评与结果汇总。' },
      { title: '工资管理', description: '配置工资项目与核算规则，生成工资表并支持导出。' },
      { title: '考评分析', description: '对考核结果与人员结构进行统计分析，辅助人事决策。' }
    ],
    scenarios: ['人事处', '财务处', '教务处', '二级学院']
  },
  {
    slug: 'class-board',
    code: 'P004',
    title: '班牌系统 – 班级的综合信息窗口',
    description:
      '班牌系统是一种智能化的教育管理工具，旨在为高校提供全面而便捷的教学管理服务。作为安装在班级墙上的安卓设备，班牌系统通过安装专用APP实现功能，可自动更新班级信息。',
    image: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=1200&q=80',
    tags: ['班牌', '班级信息', '智能设备'],
    date: '2023年6月10日',
    intro:
      '班牌系统以安装在教室门口的安卓设备为载体，通过专用应用展示班级课表、通知公告与考勤信息，并可由后台统一发布内容，让班级信息更新更及时，减少纸质通知的传递成本。',
    highlights: ['班级信息自动更新', '课表与通知集中发布', '可与考勤数据联动展示', '后台统一管理设备内容'],
    modules: [
      { title: '班级信息', description: '展示班级名称、班主任、学生人数等基础信息。' },
      { title: '课表展示', description: '自动同步当周课程安排，临时调课可及时更新。' },
      { title: '通知公告', description: '后台发布班级与校级通知，班牌实时展示。' },
      { title: '设备管理', description: '统一管理班牌设备状态、内容模板与发布计划。' }
    ],
    scenarios: ['普通教室', '实训室', '实验室', '教学楼走廊']
  },
  {
    slug: 'academic-affairs',
    code: 'P005',
    title: '教务系统 – 排课、考务、成绩、评价',
    description:
      '教务系统通常都是院校教学信息化的核心系统，无论是教学计划、排课、考试、成绩管理、等等教学活动都离不开教务系统，全面支撑院校教学运转。',
    image: 'https://images.unsplash.com/photo-1562774053-701939374585?auto=format&fit=crop&w=1200&q=80',
    tags: ['排课', '考务', '成绩', '教学评价'],
    date: '2024年2月18日',
    intro:
      '教务系统是院校教学信息化的核心平台，覆盖教学计划、智能排课、考务管理、成绩管理与教学评价等环节，将教务处的日常业务串联起来，为师生提供统一的教学服务入口。',
    highlights: ['教学计划与开课管理', '智能排课减少人工冲突', '考务与成绩全流程管理', '教学评价数据自动汇总'],
    modules: [
      { title: '教学计划', description: '维护专业培养方案与学期开课计划，明确课程与学分要求。' },
      { title: '智能排课', description: '结合教师、教室与班级条件自动排课，冲突自动提示。' },
      { title: '考务管理', description: '安排考试时间与考场，管理监考与试卷相关事务。' },
      { title: '成绩管理', description: '支持成绩录入、审核与发布，生成成绩单与统计报表。' },
      { title: '教学评价', description: '组织学生评教与教师互评，汇总评价结果供教学改进参考。' }
    ],
    scenarios: ['教务处', '二级学院', '教学督导', '全体师生']
  },
  {
    slug: 'course-archive',
    code: 'P006',
    title: '课程档案管理智能系统',
    description:
      '在当今信息化教育的背景下，我们推出了全新的课程档案管理智能系统。该系统旨在通过先进的信息技术手段，优化教学流程，提升教学质量，为师生提供更为便捷的档案管理体验。',
    image: 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=80',
    tags: ['课程档案', '智能管理', '教学流程'],
    date: '2024年5月21日',
    intro:
      '课程档案管理智能系统面向课程建设与教学检查场景，帮助院校将课程标准、授课计划、教案、过程材料等资料按课程统一归档，实现教学档案的规范管理与快速调用。',
    highlights: ['课程资料按目录统一归档', '教学过程材料全程留痕', '关键词检索快速定位', '归档权限分级管控'],
    modules: [
      { title: '档案归档', description: '按课程建立档案目录，支持批量上传与分类存放。' },
      { title: '过程留痕', description: '记录资料上传、修改与审核时间，教学过程可回溯。' },
      { title: '检索调用', description: '支持按课程、学期、材料类型快速检索与预览。' },
      { title: '权限管控', description: '按角色分配查看、编辑与审核权限，保障资料安全。' }
    ],
    scenarios: ['教务处', '二级学院', '课程团队', '教学督导']
  },
  {
    slug: 'internship',
    code: 'P007',
    title: '实习易 – 实习生全过程管理',
    description:
      '实习易是一款针对职业院校实习生的实习进行全过程管理的产品。它通过企业端、教师端和学生端三个手机端，实现实习生在实习单位的全面和实时管理，注重过程可回溯、结果可统计。',
    image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80',
    tags: ['实习管理', '全过程', '企业端', '教师端', '学生端'],
    date: '2022年5月1日',
    intro:
      '实习易面向职业院校实习管理场景，通过企业端、教师端与学生端三个移动端协同，将实习报名、在岗记录、周报月报与考核评价串联起来，让实习过程可回溯、实习结果可统计。',
    highlights: ['企业、教师、学生三端协同', '实习过程记录实时上报', '周报月报在线提交与批阅', '实习结果自动统计汇总'],
    modules: [
      { title: '企业端', description: '企业发布实习岗位、确认学生到岗情况并填写实习评价。' },
      { title: '教师端', description: '指导教师查看学生实习动态，批阅周报月报并进行巡访记录。' },
      { title: '学生端', description: '学生签到打卡、提交实习日志与总结，随时查看实习任务。' },
      { title: '统计分析', description: '汇总实习人数、在岗率与考核结果，形成实习管理报表。' }
    ],
    scenarios: ['职业院校', '实习管理部门', '合作企业', '实习指导教师']
  },
  {
    slug: 'moral-education',
    code: 'P008',
    title: '德育系统 – 学生德育评价系统',
    description:
      '德育评分系统是一款针对高校学生德育考核与管理的产品。它通过设置加分减分指标，实现学生德育评价的全过程数字化管理和科学化评价，帮助教师更好管控学生在校表现。',
    image: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80',
    tags: ['德育评价', '学生管理', '加减分', '考核'],
    date: '2022年4月4日',
    intro:
      '德育系统面向高校学生日常管理与德育考核，通过设置加分减分指标，记录学生在校表现并自动汇总德育成绩，让评价过程更透明、结果更便于查询与统计。',
    highlights: ['加减分指标灵活配置', '日常表现随时记录', '德育成绩自动汇总', '班级与院系数据可对比'],
    modules: [
      { title: '指标设置', description: '按学校管理要求配置加分、减分项目与分值。' },
      { title: '过程记录', description: '教师与辅导员记录学生日常表现，附佐证材料。' },
      { title: '成绩汇总', description: '按学期自动汇总德育得分，生成个人与班级排名。' },
      { title: '评价报表', description: '输出德育评价报表，为评优评先提供数据参考。' }
    ],
    scenarios: ['学生工作处', '辅导员', '班主任', '二级学院']
  },
  {
    slug: 'dean-assistant',
    code: 'P009',
    title: '院长助手 – 学院概况数据统计与分析',
    description:
      '该系统通过对前其它各子系统的数据采集，可以在这个系统中分析出一系列相对客观的关于学院运行状况的评价数据，管理者通过这些数据直观的了解到学校的运行情况。',
    image: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80',
    tags: ['数据分析', '学院概况', '决策支持'],
    date: '2020年8月18日',
    intro:
      '院长助手通过对教务、学工、人事等子系统数据的采集与整合，形成学院运行状况的关键指标视图，帮助管理者直观了解教学、师资与学生管理的整体情况，为日常决策提供数据支撑。',
    highlights: ['多子系统数据汇总', '关键指标可视化展示', '学院概况一屏掌握', '支持按周期对比分析'],
    modules: [
      { title: '数据采集', description: '对接教务、学工、人事等系统，按需采集运行数据。' },
      { title: '指标分析', description: '围绕教学、师资、学生等维度构建分析指标。' },
      { title: '学院概况', description: '以图表形式展示学院整体运行情况，便于快速浏览。' },
      { title: '决策支持', description: '支持按学期与年度对比，辅助管理决策。' }
    ],
    scenarios: ['院领导', '学院办公室', '发展规划部门', '质量管理办公室']
  },
  {
    slug: 'repair-system',
    code: 'P010',
    title: '报修系统 – 校园资产管理的好帮手',
    description:
      '报修系统是为院校师生提供随时随地报修服务的系统，随时随地的报修看到损坏设备，让校园资产随时处在最优状态中，这就是报修系统的意义。',
    image: 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=1200&q=80',
    tags: ['报修', '校园资产', '设备维护'],
    date: '2020年8月18日',
    intro:
      '报修系统为院校师生提供便捷的在线报修入口，从问题上报、工单派发到维修完成全程留痕，帮助后勤部门及时掌握设备状况，让校园资产保持良好运行状态。',
    highlights: ['在线报修，随时提交问题', '工单自动派发与流转', '维修进度全程可查', '资产维修记录可统计'],
    modules: [
      { title: '在线报修', description: '师生填写故障描述并上传照片，快速提交报修申请。' },
      { title: '工单派发', description: '按区域与维修类型自动或手动派单给维修人员。' },
      { title: '维修跟踪', description: '记录接单、维修与完成时间，申请人可查看处理进度。' },
      { title: '资产台账', description: '关联设备资产信息，累计维修记录便于维护决策。' }
    ],
    scenarios: ['后勤管理处', '宿舍管理', '教学楼', '校园公共设施']
  }
];

export function getProduct(slug: string): Product | undefined {
  return products.find((item) => item.slug === slug);
}
