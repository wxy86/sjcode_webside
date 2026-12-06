'use client';

import * as React from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { Search, ChevronRight, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useAuth } from '@/components/auth/auth-provider';

// ============ 数据结构 ============
interface SubFeature {
  id: string;
  title: string;
  content: string;
}

interface FeatureModule {
  id: string;
  name: string;
  children: SubFeature[];
}

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface StepItem {
  id: string;
  title: string;
  content: string;
}

interface Product {
  id: string;
  name: string;
  category: string;
  overview: {
    lead: string;
    description: string;
    tags: string[];
  };
  faqs: FaqItem[];
  steps: StepItem[];
  tip: { title: string; content: string };
  modules: FeatureModule[];
}

type Selection =
  | { type: 'overview' }
  | { type: 'faq'; id: string }
  | { type: 'step'; id: string }
  | { type: 'tip' }
  | { type: 'feature'; id: string };

// ============ 产品数据 ============
const products: Product[] = [
  {
    id: 'jiaowu',
    name: '教务系统',
    category: '教学教务',
    overview: {
      lead: '教务系统排课、考务、成绩、评价。',
      description:
        '教务系统通常是院校教学信息化的核心系统，无论是教学计划、排课、考试、成绩管理、等等教学活动都离不开教务系统。',
      tags: ['教学计划', '智能排课', '考务管理', '成绩分析', '教学评价'],
    },
    faqs: [
      {
        id: 'jw-faq1',
        question: '教务系统适合什么规模的院校？',
        answer:
          '教务系统支持从几千人到数万人的院校使用，采用多校区、多院系的数据隔离与分级授权机制。无论中职、高职还是本科院校，都可以按实际规模灵活配置。',
      },
      {
        id: 'jw-faq2',
        question: '部署周期一般要多长？',
        answer:
          '标准部署周期约 2–4 周：第 1 周完成需求沟通与环境准备，第 2–3 周完成基础数据导入与流程配置，第 4 周进行培训与试运行。私有化部署会因服务器环境不同略有差异。',
      },
      {
        id: 'jw-faq3',
        question: '数据安全如何保障？',
        answer:
          '系统提供角色权限控制、操作日志留痕、敏感数据加密与每日自动备份；同时支持私有化部署，所有数据保存在学校自有服务器中，满足等保合规要求。',
      },
    ],
    steps: [
      {
        id: 'jw-step1',
        title: '第1步 · 需求沟通',
        content:
          '与学校教务部门沟通组织架构、专业与班级设置、现有业务流程与特殊管理规则，梳理需要迁移的历史数据范围。',
      },
      {
        id: 'jw-step2',
        title: '第2步 · 方案确认',
        content:
          '根据调研结果输出实施方案，明确系统范围、接口对接清单、部署方式、项目排期与各方负责人，双方确认后启动实施。',
      },
      {
        id: 'jw-step3',
        title: '第3步 · 部署上线',
        content:
          '完成服务器环境准备、系统部署、基础数据导入与流程配置，组织小范围试运行，验证排课、考务、成绩等核心流程。',
      },
      {
        id: 'jw-step4',
        title: '第4步 · 培训与运维',
        content:
          '面向管理员、教师与学生分角色开展培训，提供操作手册；上线后进入运维期，提供问题响应与系统升级服务。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 排课前先完成课程库、教师信息与教室资源维护，可显著提升一次排课成功率\n- 成绩发布前建议执行一次完整性检查，避免漏录或权重设置错误\n- 每学期结束时及时归档，便于历史数据统计与教学评估',
    },
    modules: [
      {
        id: 'jw-module1',
        name: '系统入门',
        children: [
          {
            id: 'jw-1',
            title: '教务系统快速上手指南',
            content: `## 教务系统快速上手指南

欢迎使用教务管理系统！本文档将帮助您快速了解系统的核心功能与操作流程。

### 1. 系统概述
教务管理系统是院校教学信息化的核心系统，覆盖教学计划、排课、考试、成绩管理、评价等全流程业务。

### 2. 首次登录
1. 使用管理员分配的账号与密码登录系统
2. 首次登录后请在「个人设置」中修改初始密码
3. 完善个人信息，确保手机号码与邮箱准确，便于接收通知

### 3. 功能模块导航
- **教学计划**：维护人才培养方案、课程库、学期开课计划
- **智能排课**：设置排课条件 → 自动排课 → 手动微调 → 发布课表
- **考务管理**：考试安排 → 考场分配 → 监考安排 → 成绩录入
- **成绩管理**：成绩录入 → 成绩审核 → 成绩发布 → 成绩单打印`,
          },
          {
            id: 'jw-2',
            title: '账号权限与角色说明',
            content: `## 账号权限与角色说明

### 角色划分
系统按职能划分为多种角色，每种角色拥有不同的功能权限：

- **超级管理员**：拥有所有功能的最高权限，负责系统初始化与配置
- **教务管理员**：负责教学计划维护、排课、考务、成绩审核发布
- **授课教师**：负责课程授课、成绩录入、评教查看
- **院系领导**：查看本院系教学数据统计与分析报表
- **学生**：查看课表、成绩、评教、考试安排

### 权限申请
如需额外权限，请联系单位超级管理员在「角色管理」中调整。`,
          },
        ],
      },
      {
        id: 'jw-module2',
        name: '智能排课',
        children: [
          {
            id: 'jw-3',
            title: '排课准备工作与条件设置',
            content: `## 排课准备工作与条件设置

### 一、排课准备工作
1. 在「课程库」中维护好本学期所有课程信息
2. 在「教师信息」中确认教师授课任务与时间偏好
3. 在「教室资源」中维护所有可用教室的容量与设备标签
4. 在「班级信息」中确认班级人数与合班关系

### 二、排课条件设置
- **硬性条件**（不可违反）：
  - 教师时间不可冲突
  - 教室容量不小于班级人数
  - 同一时间同教师/同班级/同教室只安排一节课
- **偏好条件**（尽量满足）：
  - 核心课程优先安排在上午
  - 同课程周内节次间隔均匀
  - 教师连堂不超过2节`,
          },
          {
            id: 'jw-4',
            title: '排课执行与手动微调',
            content: `## 排课执行与手动微调

### 排课执行
点击「开始智能排课」，系统将在30秒内完成初步排课。排课完成后可查看：
- 冲突率统计
- 偏好条件满足率
- 课表多维预览（班级课表 / 教师课表 / 教室课表）

### 手动微调
拖拽课表格子即可进行调课操作，系统会实时提示是否产生新的冲突。`,
          },
        ],
      },
      {
        id: 'jw-module3',
        name: '成绩管理',
        children: [
          {
            id: 'jw-5',
            title: '成绩录入与审核流程',
            content: `## 成绩录入与审核流程

### 流程说明
1. **授课教师录入成绩**：录入平时成绩、期中成绩、期末成绩，系统按权重自动计算总评
2. **课程负责人审核**：核对课程所有学生成绩是否完整
3. **教务管理员发布**：全年级成绩复核无误后统一发布
4. **学生查看**：学生在个人门户查看已发布的成绩单

### 成绩构成规则
系统支持自定义成绩构成权重：
- 平时成绩（30%）：出勤 + 作业 + 课堂表现
- 期中成绩（20%）：期中考试得分
- 期末成绩（50%）：期末考试得分`,
          },
        ],
      },
    ],
  },
  {
    id: 'kecheng',
    name: '课程档案管理系统',
    category: '教学教务',
    overview: {
      lead: '课程档案、教学材料、归档审核。',
      description:
        '课程档案管理系统用于统一沉淀课程建设成果，支持课程基本信息、教学大纲、教材教案、考核材料等档案的在线归档、审核与检索，帮助院校实现课程建设的规范化管理。',
      tags: ['课程库', '档案归档', '材料审核', '版本管理', '快速检索'],
    },
    faqs: [
      {
        id: 'kc-faq1',
        question: '课程档案需要准备哪些材料？',
        answer:
          '通常包括课程标准、教学大纲、授课计划、教材与教案、考核方案及代表性学生作品。系统提供材料清单模板，可按院校要求自定义。',
      },
      {
        id: 'kc-faq2',
        question: '档案更新后历史版本还能查看吗？',
        answer:
          '可以。每次提交归档都会生成新版本，历史版本完整保留，支持版本对比与追溯。',
      },
    ],
    steps: [
      {
        id: 'kc-step1',
        title: '第1步 · 建立课程库',
        content: '导入专业、课程与课程负责人信息，完成课程档案目录结构初始化。',
      },
      {
        id: 'kc-step2',
        title: '第2步 · 材料归档',
        content: '教师按目录上传课程材料，系统自动校验完整性与格式规范。',
      },
      {
        id: 'kc-step3',
        title: '第3步 · 审核发布',
        content: '院系与教务逐级审核，通过后发布归档，形成完整的课程档案台账。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 每学期初集中归档，避免期末材料堆积\n- 材料命名建议包含课程名与学期，便于检索\n- 归档前先用完整性检查，减少反复退回',
    },
    modules: [],
  },
  {
    id: 'paibian',
    name: '牌匾系统',
    category: '校园文化',
    overview: {
      lead: '牌匾申报、流程审批、台账管理。',
      description:
        '牌匾系统面向校园文化建设场景，支持牌匾内容的在线申报、逐级审批、编号台账与到期提醒，规范牌匾的制作、悬挂与更换流程。',
      tags: ['牌匾申报', '流程审批', '台账管理', '到期提醒'],
    },
    faqs: [
      {
        id: 'pb-faq1',
        question: '牌匾申报需要经过哪些审批环节？',
        answer:
          '默认流程为「申请人提交 → 部门负责人审核 → 宣传部门复核 → 校领导审批」，各环节可按学校实际管理要求自定义。',
      },
      {
        id: 'pb-faq2',
        question: '牌匾到期会提醒吗？',
        answer:
          '系统支持设置牌匾有效期，到期前自动推送提醒给责任人，避免超期悬挂。',
      },
    ],
    steps: [
      {
        id: 'pb-step1',
        title: '第1步 · 申报信息填写',
        content: '填写牌匾名称、用途、悬挂位置、尺寸材质与使用期限等信息。',
      },
      {
        id: 'pb-step2',
        title: '第2步 · 逐级审批',
        content: '按配置的审批流程逐级流转，审批意见与附件全程留痕。',
      },
      {
        id: 'pb-step3',
        title: '第3步 · 制作与台账',
        content: '审批通过后进入制作环节，系统自动生成编号并纳入牌匾台账统一管理。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 悬挂位置建议上传现场照片，便于后续核验\n- 定期导出牌匾台账，配合校园安全检查\n- 到期前一个月组织统一更换',
    },
    modules: [],
  },
  {
    id: 'shixiyi',
    name: '实习易',
    category: '实习管理',
    overview: {
      lead: '实习过程、签到周报、考核评价。',
      description:
        '实习易覆盖实习准备、过程管理与考核评价全过程，通过定位签到、周报批阅、企业与学校协同评价，让实习管理更透明、更高效。',
      tags: ['实习批次', '定位签到', '周报批阅', '企业评价', '成绩评定'],
    },
    faqs: [
      {
        id: 'sx-faq1',
        question: '学生实习签到定位不准确怎么办？',
        answer:
          '请先确认手机已开启定位权限与网络。若在室内信号较弱区域，可在签到页面手动刷新；异常签到会进入待审核列表，由指导教师确认。',
      },
      {
        id: 'sx-faq2',
        question: '企业导师如何参与实习评价？',
        answer:
          '学校可为合作企业开通企业导师账号，导师登录后即可查看所带学生、批阅周报并提交企业评价，结果自动汇总到综合成绩。',
      },
    ],
    steps: [
      {
        id: 'sx-step1',
        title: '第1步 · 创建实习批次',
        content: '设置实习起止时间、专业年级范围，导入学生名单并分配指导教师。',
      },
      {
        id: 'sx-step2',
        title: '第2步 · 过程跟踪',
        content: '学生每日签到、按周提交实习报告，教师在线批阅并记录指导过程。',
      },
      {
        id: 'sx-step3',
        title: '第3步 · 考核评价',
        content: '结合签到率、报告完成率与企业评分自动计算过程分，完成最终成绩评定。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 实习开始前统一完成企业信息备案，避免签到异常\n- 每周固定时间批阅周报，保持指导节奏\n- 考核前核对企业评分是否全部提交',
    },
    modules: [
      {
        id: 'sx-module1',
        name: '实习准备',
        children: [
          {
            id: 'sx-1',
            title: '创建实习批次与分配指导教师',
            content: `## 创建实习批次与分配指导教师

### 创建实习批次
1. 创建实习批次，设置实习起止时间、专业年级范围
2. 分配实习指导教师，设置每位教师指导的学生名单
3. 审核学生提交的实习单位与岗位信息`,
          },
        ],
      },
      {
        id: 'sx-module2',
        name: '过程管理',
        children: [
          {
            id: 'sx-2',
            title: '签到、周报与沟通',
            content: `## 签到、周报与沟通

### 每日签到
查看学生签到定位记录，异常签到自动预警。

### 周报/月报
审阅学生提交的实习周记与月报，填写指导评语。

### 沟通记录
与学生、企业导师的聊天记录全部存档。`,
          },
        ],
      },
      {
        id: 'sx-module3',
        name: '考核评价',
        children: [
          {
            id: 'sx-3',
            title: '实习考核与成绩评定',
            content: `## 实习考核与成绩评定

### 自动评分
根据过程数据（签到率、周报完成率、企业评分等）自动计算过程分。

### 综合评定
1. 录入学生实习答辩成绩
2. 综合评定学生最终实习成绩
3. 导出实习总结报告`,
          },
        ],
      },
    ],
  },
  {
    id: 'deyu',
    name: '德育系统',
    category: '学生工作',
    overview: {
      lead: '德育学分、活动记录、评优评先。',
      description:
        '德育系统以学生成长为主线，记录德育学分、志愿服务、社团活动与荣誉奖励，支持评价指标自定义与综合素质报告自动生成。',
      tags: ['德育学分', '活动记录', '素质评价', '评优评先'],
    },
    faqs: [
      {
        id: 'dy-faq1',
        question: '德育学分如何认定？',
        answer:
          '学校可自定义学分项目与分值，学生参与活动后由组织方审核认定，系统自动累计并生成学分档案。',
      },
      {
        id: 'dy-faq2',
        question: '综合素质报告可以导出吗？',
        answer:
          '支持按学生、班级或院系批量导出 PDF 报告，也可推送到学生个人门户查看。',
      },
    ],
    steps: [
      {
        id: 'dy-step1',
        title: '第1步 · 配置评价指标',
        content: '设置德育学分项目、分值规则与审核责任人。',
      },
      {
        id: 'dy-step2',
        title: '第2步 · 活动与记录',
        content: '组织活动并录入参与记录，学生可随时查看个人德育档案。',
      },
      {
        id: 'dy-step3',
        title: '第3步 · 评价与评优',
        content: '按学期汇总德育成绩，作为评优评先与综合素质评价依据。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 指标设置应提前向学生公示，确保透明\n- 活动记录及时审核，避免学期末集中处理\n- 评优前核对学分是否完整',
    },
    modules: [],
  },
  {
    id: 'yuanzhang',
    name: '院长助手',
    category: '决策分析',
    overview: {
      lead: '校情数据、决策看板、移动办公。',
      description:
        '院长助手汇聚教务、学工、实习、就业等核心数据，提供可视化决策看板与移动端审批，帮助管理者随时随地掌握校情动态。',
      tags: ['数据看板', '校情分析', '移动审批', '消息提醒'],
    },
    faqs: [
      {
        id: 'yz-faq1',
        question: '数据看板的数据来源是什么？',
        answer:
          '数据来自教务、学工、实习等业务系统，通过定时同步或接口对接汇聚到数据中心，确保口径统一、实时更新。',
      },
      {
        id: 'yz-faq2',
        question: '可以在手机上使用吗？',
        answer:
          '支持移动端访问，看板与待办审批均适配手机屏幕，重要事项通过消息提醒推送。',
      },
    ],
    steps: [
      {
        id: 'yz-step1',
        title: '第1步 · 数据接入',
        content: '梳理核心指标与数据来源，完成业务系统数据对接。',
      },
      {
        id: 'yz-step2',
        title: '第2步 · 看板配置',
        content: '按管理层关注重点配置校情看板与预警规则。',
      },
      {
        id: 'yz-step3',
        title: '第3步 · 推广应用',
        content: '开通管理账号，配置移动审批流程并组织使用培训。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 优先接入高频关注的 10 个核心指标\n- 定期校准统计口径，保证数据可信\n- 对异常指标设置预警阈值',
    },
    modules: [],
  },
  {
    id: 'wenjian',
    name: '文件执行与评审管理系统',
    category: '行政办公',
    overview: {
      lead: '文件流转、在线批阅、执行归档。',
      description:
        '文件执行与评审管理系统实现文件从起草、审批、下发到执行反馈、评审归档的全流程数字化，支持多端批阅与过程留痕。',
      tags: ['文件流转', '在线批阅', '任务执行', '评审归档'],
    },
    faqs: [
      {
        id: 'wj-faq1',
        question: '支持哪些类型的审批流程？',
        answer:
          '支持顺序审批、并行审批与会签审批，可按文件类型配置不同流程与办理人。',
      },
      {
        id: 'wj-faq2',
        question: '执行材料如何归档？',
        answer:
          '承办人上传执行材料后，系统随流程记录一并归档，支持按文号、部门、时间检索与审计。',
      },
    ],
    steps: [
      {
        id: 'wj-step1',
        title: '第1步 · 流程梳理',
        content: '梳理文件类型与流转环节，确定审批节点与办理人角色。',
      },
      {
        id: 'wj-step2',
        title: '第2步 · 流程配置',
        content: '在系统中配置审批流程、意见模板与消息提醒规则。',
      },
      {
        id: 'wj-step3',
        title: '第3步 · 试运行与推广',
        content: '选取典型文件试运行，确认无误后全面推广使用。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 为常用审批场景配置意见模板，提高批阅效率\n- 设置办理时限，逾期自动提醒\n- 定期检查归档完整性，便于审计',
    },
    modules: [
      {
        id: 'wj-module1',
        name: '文件上传与批阅',
        children: [
          {
            id: 'wj-1',
            title: '文件上传与流转配置',
            content: `## 文件上传与流转配置

### 文件上传
管理员录入文件，设置流转环节与办理人：
1. 填写文件标题、文号、发文单位
2. 上传文件附件（支持 PDF、Word、图片格式）
3. 设置流转节点与办理人

### 流转配置
- 顺序审批：按指定顺序依次审批
- 并行审批：多个节点同时审批
- 会签审批：所有节点均需审批通过`,
          },
          {
            id: 'wj-2',
            title: '文件批复与意见填写',
            content: `## 文件批复与意见填写

### 在线批阅
相关领导在线批阅、批示意见：
1. 收到待办通知后点击进入批阅页面
2. 查看文件详情与附件
3. 填写批阅意见
4. 选择「同意」「驳回」或「转办」

### 意见模板
系统支持预设常用意见模板，提高批阅效率。`,
          },
        ],
      },
      {
        id: 'wj-module2',
        name: '任务执行与归档',
        children: [
          {
            id: 'wj-3',
            title: '任务执行与进展跟踪',
            content: `## 任务执行与进展跟踪

### 任务接收
承办人接收任务后可：
- 查看任务要求与截止时间
- 上传执行过程材料
- 填写执行进展

### 进展跟踪
- 实时查看任务当前状态
- 历史流转记录完整存档
- 逾期任务自动提醒`,
          },
          {
            id: 'wj-4',
            title: '评审归档与查阅',
            content: `## 评审归档与查阅

### 自动归档
流程结束后评审结果自动归档，支持查阅与审计。

### 端侧支持
- **Web 端**：适合管理员与领导批阅
- **手机端**：适合承办人实时查看、上传执行材料、接收消息提醒`,
          },
        ],
      },
    ],
  },
  {
    id: 'renli',
    name: '人力资源管理系统',
    category: '人事管理',
    overview: {
      lead: '人事档案、招聘考勤、绩效考核。',
      description:
        '人力资源管理系统覆盖教职工招聘、入职、合同、考勤、绩效与离职全生命周期管理，帮助院校构建规范、高效的人事管理体系。',
      tags: ['人事档案', '招聘入职', '考勤管理', '绩效考核'],
    },
    faqs: [
      {
        id: 'rl-faq1',
        question: '能对接现有的考勤设备吗？',
        answer:
          '支持对接主流考勤机与门禁设备，也支持移动端定位打卡，考勤数据自动汇总到系统。',
      },
      {
        id: 'rl-faq2',
        question: '合同到期会提醒吗？',
        answer:
          '系统会自动提醒即将到期的劳动合同，避免漏签、迟签风险。',
      },
    ],
    steps: [
      {
        id: 'rl-step1',
        title: '第1步 · 组织与档案初始化',
        content: '导入组织架构、岗位与教职工基础档案。',
      },
      {
        id: 'rl-step2',
        title: '第2步 · 业务配置',
        content: '配置考勤规则、假期类型与绩效考核方案。',
      },
      {
        id: 'rl-step3',
        title: '第3步 · 上线运行',
        content: '完成设备对接与权限分配，正式启用日常人事业务。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 入职即建档，确保信息完整\n- 每月核对考勤异常，及时处理\n- 定期导出人事台账备份',
    },
    modules: [],
  },
  {
    id: 'baoxiu',
    name: '报修系统',
    category: '后勤服务',
    overview: {
      lead: '在线报修、智能派单、服务评价。',
      description:
        '报修系统支持师生通过网页或手机端快速报修，后台智能派单、进度跟踪、完工验收与服务评价，全面提升后勤维修响应效率。',
      tags: ['在线报修', '智能派单', '进度跟踪', '服务评价'],
    },
    faqs: [
      {
        id: 'bx-faq1',
        question: '报修后多久能有人处理？',
        answer:
          '系统根据报修类型与紧急程度自动派单，一般故障 2 小时内响应，紧急故障即时通知值班人员。',
      },
      {
        id: 'bx-faq2',
        question: '如何查看维修进度？',
        answer:
          '报修人可在「我的报修」中实时查看受理、派单、维修、完工的每一个状态。',
      },
    ],
    steps: [
      {
        id: 'bx-step1',
        title: '第1步 · 报修类型配置',
        content: '设置报修分类、紧急程度与对应维修班组。',
      },
      {
        id: 'bx-step2',
        title: '第2步 · 派单规则设置',
        content: '配置自动派单与转派规则，明确响应时限。',
      },
      {
        id: 'bx-step3',
        title: '第3步 · 上线运行',
        content: '开通师生入口与维修人员账号，启用服务评价。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 报修时上传现场照片，便于快速判断问题\n- 定期统计高频故障，提前检修\n- 完工后及时评价，帮助提升服务质量',
    },
    modules: [],
  },
  {
    id: 'shiyanshi',
    name: '实验室设备预约管理系统',
    category: '教学保障',
    overview: {
      lead: '设备台账、开放预约、扫码签到。',
      description:
        '实验室设备预约管理系统统一管理实验室与设备资源，支持开放时段配置、在线预约审核、扫码签到签退与使用率统计，提升实训资源利用率。',
      tags: ['设备台账', '开放预约', '扫码签到', '使用统计'],
    },
    faqs: [
      {
        id: 'sy-faq1',
        question: '预约冲突如何处理？',
        answer:
          '系统在预约时实时校验时段与设备占用情况，冲突时自动提示可选时段；需要审核的预约由管理员统一处理。',
      },
      {
        id: 'sy-faq2',
        question: '设备损坏如何登记？',
        answer:
          '使用结束后可在签退页面填写设备状态，发现损坏可一键报障并关联预约记录。',
      },
    ],
    steps: [
      {
        id: 'sy-step1',
        title: '第1步 · 资源初始化',
        content: '录入实验室、设备台账与可用状态，配置开放时段。',
      },
      {
        id: 'sy-step2',
        title: '第2步 · 预约规则设置',
        content: '设置预约时长上限、提前预约天数与审核规则。',
      },
      {
        id: 'sy-step3',
        title: '第3步 · 上线使用',
        content: '开通师生预约入口，启用扫码签到签退与使用统计。',
      },
    ],
    tip: {
      title: '使用小贴士',
      content:
        '- 预约前先查看设备状态，避免到现场才发现故障\n- 使用结束及时签退，释放时段\n- 定期查看使用率统计，优化开放安排',
    },
    modules: [
      {
        id: 'sy-module1',
        name: '设备与时段管理',
        children: [
          {
            id: 'sy-1',
            title: '实验室设备录入与状态维护',
            content: `## 实验室设备录入与状态维护

### 设备管理
录入实验室内的所有设备，维护可用状态：
1. 进入「设备管理」页面
2. 点击「新增设备」填写设备信息
3. 设置设备可用/维修/停用状态
4. 关联设备与所属实验室`,
          },
          {
            id: 'sy-2',
            title: '开放预约时段配置',
            content: `## 开放预约时段配置

### 时段管理
开放预约的日期与时段配置：
1. 选择实验室
2. 设置每周可预约的日期与时段
3. 配置单次预约时长上限
4. 设置提前预约天数限制`,
          },
        ],
      },
      {
        id: 'sy-module2',
        name: '预约与签到',
        children: [
          {
            id: 'sy-3',
            title: '教师/学生预约流程',
            content: `## 教师/学生预约流程

### 预约步骤
1. 选择实验室 → 选择日期时段 → 选择使用设备 → 填写使用事由
2. 提交后等待审核（免审核时段直接预约成功）
3. 预约成功后收到通知`,
          },
          {
            id: 'sy-4',
            title: '扫码签到签退',
            content: `## 扫码签到签退

### 签到签退
预约时段前 15 分钟可扫码签到进入实验室：
1. 在实验室入口扫描二维码签到
2. 使用结束后签退
3. 系统自动统计设备使用率
4. 填写设备使用情况反馈`,
          },
        ],
      },
    ],
  },
];

// ============ 工具函数 ============
function renderContent(content: string) {
  const lines = content.split('\n');
  const nodes: React.ReactNode[] = [];
  let inList = false;

  lines.forEach((line, i) => {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) { inList = false; }
      nodes.push(<div key={`sp-${i}`} className="h-3" />);
      return;
    }
    if (trimmed.startsWith('#### ')) {
      nodes.push(<h4 key={i} className="text-base font-semibold mt-4 mb-2">{trimmed.slice(5)}</h4>);
    } else if (trimmed.startsWith('### ')) {
      nodes.push(<h3 key={i} className="text-lg font-bold mt-5 mb-2">{trimmed.slice(4)}</h3>);
    } else if (trimmed.startsWith('## ')) {
      nodes.push(<h2 key={i} className="text-xl font-bold mt-6 mb-3 pb-2 border-b border-border/60">{trimmed.slice(3)}</h2>);
    } else if (trimmed.startsWith('- ') || trimmed.match(/^\d+\. /)) {
      if (!inList) {
        nodes.push(<ul key={`ul-${i}`} className="space-y-1.5 pl-6 my-3" />);
        inList = true;
      }
      const text = trimmed.replace(/^(-|\d+\.) +/, '');
      nodes.push(
        <li key={i} className="list-disc text-foreground/90 leading-relaxed">
          {text.includes('**') ? (
            <span dangerouslySetInnerHTML={{ __html: text.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold">$1</strong>') }} />
          ) : text}
        </li>
      );
    } else {
      if (inList) inList = false;
      const withStrong = trimmed.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold">$1</strong>');
      nodes.push(
        <p key={i} className="text-foreground/90 leading-7" dangerouslySetInnerHTML={{ __html: withStrong }} />
      );
    }
  });

  return nodes;
}

/** 去掉正文开头与标题重复的一级标题 */
function stripLeadingTitle(content: string, title: string) {
  const firstLine = content.split('\n')[0]?.trim() ?? '';
  if (firstLine.startsWith('## ') && firstLine.slice(3).trim() === title) {
    return content.split('\n').slice(1).join('\n').trimStart();
  }
  return content;
}

// ============ 主组件 ============
export default function HelpPage() {
  const { isAuthenticated, openAuth } = useAuth();
  const [authChecked, setAuthChecked] = React.useState(false);

  // Check auth on mount - trigger modal if not authenticated
  React.useEffect(() => {
    if (!isAuthenticated && !authChecked) {
      openAuth('login');
      setAuthChecked(true);
    }
  }, [isAuthenticated, authChecked, openAuth]);

  const [activeProductId, setActiveProductId] = React.useState(products[0].id);
  const [sidebarSearch, setSidebarSearch] = React.useState('');
  const [selection, setSelection] = React.useState<Selection>({ type: 'overview' });
  const [expanded, setExpanded] = React.useState<string[]>([
    'faq',
    'step',
    ...products[0].modules.map(m => m.id),
  ]);

  // 工单弹窗
  const [ticketOpen, setTicketOpen] = React.useState(false);
  const [ticketTitle, setTicketTitle] = React.useState('');
  const [ticketDesc, setTicketDesc] = React.useState('');

  const activeProduct = products.find(p => p.id === activeProductId)!;
  const searchTerm = sidebarSearch.trim().toLowerCase();
  const matches = React.useCallback(
    (text: string) => !searchTerm || text.toLowerCase().includes(searchTerm),
    [searchTerm]
  );

  const handleProductChange = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    setActiveProductId(productId);
    setSelection({ type: 'overview' });
    setExpanded(['faq', 'step', ...product.modules.map(m => m.id)]);
    setSidebarSearch('');
  };

  const toggleGroup = (groupId: string) => {
    setExpanded(prev =>
      prev.includes(groupId) ? prev.filter(id => id !== groupId) : [...prev, groupId]
    );
  };

  // 当前文章
  const currentArticle = React.useMemo(() => {
    if (selection.type === 'overview') {
      return { title: '产品概述', body: '' };
    }
    if (selection.type === 'faq') {
      const faq = activeProduct.faqs.find(f => f.id === selection.id);
      return faq ? { title: faq.question, body: faq.answer } : null;
    }
    if (selection.type === 'step') {
      const step = activeProduct.steps.find(s => s.id === selection.id);
      return step ? { title: step.title, body: step.content } : null;
    }
    if (selection.type === 'tip') {
      return { title: activeProduct.tip.title, body: activeProduct.tip.content };
    }
    for (const mod of activeProduct.modules) {
      const found = mod.children.find(c => c.id === selection.id);
      if (found) return { title: found.title, body: found.content };
    }
    return null;
  }, [selection, activeProduct]);

  const article = currentArticle ?? { title: '产品概述', body: '' };

  const selectionKey =
    selection.type === 'overview'
      ? 'overview'
      : selection.type === 'tip'
        ? 'tip'
        : selection.id;

  // 目录搜索过滤
  const filteredFaqs = activeProduct.faqs.filter(
    f => matches(f.question) || matches(f.answer)
  );
  const filteredSteps = activeProduct.steps.filter(
    s => matches(s.title) || matches(s.content)
  );
  const filteredModules = activeProduct.modules
    .map(mod => ({
      ...mod,
      children: mod.children.filter(c => matches(c.title) || matches(c.content)),
    }))
    .filter(mod => mod.children.length > 0);

  const showOverview = matches('产品概述');
  const showFaqGroup = filteredFaqs.length > 0;
  const showStepGroup = !searchTerm || filteredSteps.length > 0 || matches('使用小贴士');
  const showTip = matches('使用小贴士');

  const isGroupOpen = (groupId: string) => (searchTerm ? true : expanded.includes(groupId));

  // 工单提交
  const submitTicket = () => {
    if (!ticketTitle.trim()) {
      toast.error('请填写工单标题');
      return;
    }
    setTicketOpen(false);
    setTicketTitle('');
    setTicketDesc('');
    toast.success('工单已提交，我们会尽快与您联系');
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Toaster position="top-center" />

      {/* ========== 顶部标题区 ========== */}
      <section className="relative h-[33vh] min-h-[260px] flex items-center overflow-hidden">
        <div
          className="absolute inset-0 z-0 bg-cover bg-center"
          style={{ backgroundImage: "url('/images/jiaoshi.jpg')" }}
        />
        <div className="absolute inset-0 z-0 bg-black/[0.35]" />
        <div className="absolute inset-x-0 bottom-0 h-32 z-0 bg-gradient-to-t from-black/50 to-transparent" />

        <div className="relative z-10 w-full container mx-auto px-4 text-center">
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-3 py-1 text-xs font-medium tracking-wide text-white/90 backdrop-blur-sm">Help Center</p>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white drop-shadow-lg">
            帮助中心
          </h1>
          <p className="mt-3 text-white/[0.85] drop-shadow">
            按产品查找使用说明、常见问题与最佳实践
          </p>
        </div>
      </section>

      {/* ========== 产品选择标签条 ========== */}
      <section className="bg-background border-b border-border/60">
        <div className="container mx-auto px-4">
          <div className="flex items-center gap-1 overflow-x-auto py-3">
            {products.map(product => (
              <button
                key={product.id}
                onClick={() => handleProductChange(product.id)}
                className={cn(
                  'px-3.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap transition-all duration-300 flex-shrink-0',
                  activeProductId === product.id
                    ? 'bg-gradient-to-r from-primary to-sky-500 text-primary-foreground shadow-sm shadow-primary/25'
                    : 'text-foreground/70 hover:text-primary hover:bg-primary/10'
                )}
              >
                {product.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ========== 主内容区 ========== */}
      <section className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 items-start">
          {/* ---------- 左侧功能目录 ---------- */}
          <aside className="md:col-span-1 bg-background rounded-xl border border-border/70 overflow-hidden">
            <div className="p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">功能目录</h3>

              {/* 搜索框 */}
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="搜索功能"
                  className="pl-9 h-9 text-sm bg-background"
                  value={sidebarSearch}
                  onChange={e => setSidebarSearch(e.target.value)}
                />
              </div>

              {/* 目录树 */}
              <ScrollArea className="h-[calc(100vh-380px)] min-h-[280px]">
                <div className="space-y-0.5 pr-1">
                  {/* 产品概述 */}
                  {showOverview && (
                    <button
                      onClick={() => setSelection({ type: 'overview' })}
                      className={cn(
                        'w-full text-left px-3 py-2 rounded text-sm transition-colors',
                        selectionKey === 'overview'
                          ? 'bg-muted font-medium text-foreground'
                          : 'text-foreground/80 hover:bg-muted/60'
                      )}
                    >
                      产品概述
                    </button>
                  )}

                  {/* 常见问题 */}
                  {showFaqGroup && (
                    <div>
                      <button
                        onClick={() => toggleGroup('faq')}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded text-left text-sm transition-colors hover:bg-muted/60"
                      >
                        {isGroupOpen('faq') ? (
                          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="font-medium text-foreground truncate">常见问题</span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isGroupOpen('faq') && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="overflow-hidden"
                          >
                            <div className="pl-6 pr-1 space-y-1 mt-0.5">
                              {filteredFaqs.map(faq => (
                                <button
                                  key={faq.id}
                                  onClick={() => setSelection({ type: 'faq', id: faq.id })}
                                  className={cn(
                                    'w-full text-left px-3 py-2 rounded text-[13px] leading-5 transition-colors',
                                    selectionKey === faq.id
                                      ? 'bg-primary/10 border border-primary/[0.15] text-primary font-medium'
                                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                  )}
                                >
                                  {faq.question}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* 实施步骤 */}
                  {showStepGroup && (
                    <div>
                      <button
                        onClick={() => toggleGroup('step')}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded text-left text-sm transition-colors hover:bg-muted/60"
                      >
                        {isGroupOpen('step') ? (
                          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="font-medium text-foreground truncate">实施步骤</span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isGroupOpen('step') && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="overflow-hidden"
                          >
                            <div className="pl-6 pr-1 space-y-1 mt-0.5">
                              {filteredSteps.map(step => (
                                <button
                                  key={step.id}
                                  onClick={() => setSelection({ type: 'step', id: step.id })}
                                  className={cn(
                                    'w-full text-left px-3 py-2 rounded text-[13px] leading-5 transition-colors',
                                    selectionKey === step.id
                                      ? 'bg-primary/10 border border-primary/[0.15] text-primary font-medium'
                                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                  )}
                                >
                                  {step.title}
                                </button>
                              ))}

                              {showTip && (
                                <button
                                  onClick={() => setSelection({ type: 'tip' })}
                                  className={cn(
                                    'w-full text-left px-3 py-2 rounded text-[13px] leading-5 transition-colors',
                                    selectionKey === 'tip'
                                      ? 'bg-primary/10 border border-primary/[0.15] text-primary font-medium'
                                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                  )}
                                >
                                  使用小贴士
                                </button>
                              )}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {/* 功能模块文档 */}
                  {filteredModules.map(mod => (
                    <div key={mod.id}>
                      <button
                        onClick={() => toggleGroup(mod.id)}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded text-left text-sm transition-colors hover:bg-muted/60"
                      >
                        {isGroupOpen(mod.id) ? (
                          <ChevronUp className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        )}
                        <span className="font-medium text-foreground truncate">{mod.name}</span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isGroupOpen(mod.id) && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                            className="overflow-hidden"
                          >
                            <div className="pl-6 pr-1 space-y-1 mt-0.5">
                              {mod.children.map(child => (
                                <button
                                  key={child.id}
                                  onClick={() => setSelection({ type: 'feature', id: child.id })}
                                  className={cn(
                                    'w-full text-left px-3 py-2 rounded text-[13px] leading-5 transition-colors',
                                    selectionKey === child.id
                                      ? 'bg-primary/10 border border-primary/[0.15] text-primary font-medium'
                                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                  )}
                                >
                                  {child.title}
                                </button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}

                  {searchTerm &&
                    !showOverview &&
                    filteredFaqs.length === 0 &&
                    filteredSteps.length === 0 &&
                    !showTip &&
                    filteredModules.length === 0 && (
                      <div className="px-3 py-6 text-center text-sm text-muted-foreground">
                        未找到匹配的功能
                      </div>
                    )}
                </div>
              </ScrollArea>

              {/* 客服卡片 */}
              <div className="mt-4 rounded-lg border border-border/70 bg-muted/30 p-4">
                <p className="text-sm font-semibold text-foreground">没有找到答案？</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  直接联系我们的客服，会有人工协助您解决问题。
                </p>
                <button
                  onClick={() => setTicketOpen(true)}
                  className="mt-2 inline-flex items-center gap-1 text-sm font-medium text-foreground hover:underline"
                >
                  联系客服
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </aside>

          {/* ---------- 右侧帮助详情 ---------- */}
          <div className="md:col-span-1 bg-background rounded-xl border border-border/70 overflow-hidden min-h-[calc(100vh-260px)]">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${activeProduct.id}-${selectionKey}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              >
                {/* 顶部栏：面包屑 + 提交工单 */}
                <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-b border-border/60">
                  <nav className="flex items-center gap-1.5 text-sm text-muted-foreground overflow-hidden">
                    <span className="whitespace-nowrap">{activeProduct.category}</span>
                    <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
                    <span className="whitespace-nowrap">{activeProduct.name}</span>
                    <ChevronRight className="h-3.5 w-3.5 flex-shrink-0" />
                    <span className="text-foreground font-medium truncate">{article.title}</span>
                  </nav>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-shrink-0 text-xs"
                    onClick={() => setTicketOpen(true)}
                  >
                    提交工单
                  </Button>
                </div>

                {/* 标题 */}
                <div className="px-6 pt-6 pb-4">
                  <h1 className="text-3xl font-bold tracking-tight text-foreground">
                    {article.title}
                  </h1>
                </div>

                {/* 文章内容卡片 */}
                <div className="px-6 pb-10">
                  <div className="rounded-xl border border-border/70 bg-muted/20 p-6">
                    <p className="text-xs text-muted-foreground mb-4">帮助文章详情内容</p>

                    {selection.type === 'overview' ? (
                      <>
                        <h2 className="text-2xl font-bold text-foreground leading-snug">
                          {activeProduct.overview.lead}
                        </h2>
                        <p className="mt-4 text-sm leading-7 text-foreground/80">
                          {activeProduct.overview.description}
                        </p>
                        <div className="mt-6 flex flex-wrap gap-2">
                          {activeProduct.overview.tags.map(tag => (
                            <span
                              key={tag}
                              className="inline-flex items-center rounded border border-border/80 bg-background px-2.5 py-1 text-xs text-muted-foreground"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="help-article max-w-none">
                        {renderContent(stripLeadingTitle(article.body, article.title))}
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* ========== 提交工单弹窗 ========== */}
      <Dialog open={ticketOpen} onOpenChange={setTicketOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>提交工单</DialogTitle>
            <DialogDescription>
              请描述您遇到的问题，客服会尽快与您联系。
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Input
              placeholder="工单标题（必填）"
              value={ticketTitle}
              onChange={e => setTicketTitle(e.target.value)}
            />
            <Textarea
              placeholder="问题描述、所在产品与联系方式"
              rows={4}
              value={ticketDesc}
              onChange={e => setTicketDesc(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTicketOpen(false)}>
              取消
            </Button>
            <Button onClick={submitTicket}>提交</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
