# AGENT.md — AI 协作与开发规范

> 本文件是本仓库的**权威开发指南**。任何 AI Agent 或开发者在修改本项目前，必须先读完本文件；修改代码后必须遵守第 6 节的 Git 提交要求。

---

## 1. 项目概览

| | 官网前端 | 后台管理 |
|---|---|---|
| 目录 | `Front end/` | `back end/` |
| 框架 | Next.js 15（App Router，静态导出） | Vue 3 + Vite 7 |
| 语言 | TypeScript 5.2 | TypeScript 5.6 |
| UI | Tailwind CSS 3 + Radix/shadcn + Framer Motion | Element Plus + Tailwind CSS 4 |
| 状态 | React Context / localStorage | Pinia（含持久化插件） |
| 包管理 | **npm**（`package-lock.json`） | **pnpm**（`pnpm-lock.yaml`） |
| 启动 | `npm run dev` → `http://localhost:3000` | `pnpm dev` → `http://localhost:3006` |
| 构建 | `npm run build` → `out/`（静态文件） | `pnpm build` → `dist/` |
| 模板来源 | Modern Web Agency Portfolio | [Art Design Pro](https://github.com/Daymychen/art-design-pro) MIT |

> ⚠️ **命名陷阱**：`back end/` 是**后台管理前端页面**，不是独立后端服务。官网公开数据由前端用 `anon` key 直连 Supabase 读取；后台管理的数据读写全部走同源 Cloudflare Pages Function 代理（`back end/functions/api/admin/*`），代理校验会话后以服务端 `service_role` 访问 Supabase，浏览器不持有服务端密钥。`back end` 的登录接口 `/api/admin/login` 也由该 Pages Function 提供。

### 运行环境

- Node.js **≥ 20.19**
- pnpm **≥ 8.8**（仅后台管理需要）
- Git（远程走 **SSH**：`git@github.com:wxy86/sjcode_webside.git`）

---

## 2. 项目结构

```
wb/                                ← Git 仓库根（.git 在这里）
│
├── AGENT.md                       ← 本文件
├── README.md                      ← 面向人的项目说明
├── .gitignore                     ← 根级忽略规则
│
├── Front end/                     ← 🌐 官网前端（Next.js）
│   ├── app/                       ← 路由（App Router，每个目录一个 page.tsx）
│   │   ├── page.tsx               ← 首页 /
│   │   ├── services/              ← 服务 /services
│   │   ├── products/              ← 产品列表 /products
│   │   │   └── [slug]/            ← 产品详情 /products/:slug
│   │   ├── news/                  ← 新闻 /news
│   │   ├── about/                 ← 关于 /about
│   │   ├── contact/               ← 联系 /contact
│   │   ├── help/                  ← 帮助 /help（需登录）
│   │   ├── register/              ← 注册 /register
│   │   ├── layout.tsx             ← 根布局（主题、Provider）
│   │   └── globals.css            ← 全局样式 + Tailwind
│   ├── components/
│   │   ├── navbar.tsx / footer.tsx / hero-section.tsx / home-hero.tsx
│   │   ├── mode-toggle.tsx / theme-provider.tsx
│   │   ├── auth/                  ← auth-provider（登录态）、slider-captcha（滑块验证）
│   │   ├── news/                  ← 新闻卡片组件
│   │   └── ui/                    ← shadcn/ui 组件（button、dialog、table …）
│   ├── lib/
│   │   ├── supabase.ts            ← Supabase 客户端（读 NEXT_PUBLIC_* 环境变量）
│   │   ├── news.ts                ← 新闻数据访问 + 类型定义
│   │   ├── banners.ts             ← 轮播图数据访问
│   │   ├── products.ts            ← ⚠️ 产品数据是【硬编码静态数组】，不查数据库
│   │   └── utils.ts               ← cn() 等工具
│   ├── hooks/use-toast.ts
│   ├── public/images/             ← 静态图片
│   ├── out/                       ← 构建产物（已 gitignore）
│   ├── .env.local                 ← 本地环境变量（已 gitignore）
│   └── next.config.js             ← output: 'export'（纯静态导出）
│
├── back end/                      ← 🛠 后台管理（Vue3，基于 Art Design Pro）
│   ├── functions/                 ← Cloudflare Pages Functions（登录 / 退出 / Supabase 代理）
│   │   ├── _lib/supabase.js       ← 会话校验、SHA-256、service headers
│   │   └── api/admin/
│   │       ├── login.js / logout.js
│   │       └── supabase/[[path]].js
│   └── src/
│       ├── api/                   ← 数据访问层（news / banners / system-manage / auth）
│       │   ├── news.ts            ← 新闻增删改查 + 图片上传
│       │   ├── banners.ts         ← 轮播图增删改查 + 图片上传
│       │   ├── auth.ts            ← 登录（/api/admin/login）+ 个人资料 / 改密（代理 RPC）
│       │   └── system-manage.ts
│       ├── views/                 ← 页面
│       │   ├── dashboard/         ← 工作台（analysis / console / ecommerce）
│       │   ├── news/              ← 新闻列表、发布
│       │   ├── article/           ← 文章列表、详情、评论、发布
│       │   ├── product/           ← 产品管理（content-edit.vue）
│       │   ├── help-center/       ← 帮助文档（index.vue 列表 / content-edit.vue 富文本正文）
│       │   ├── template/banners/  ← 轮播图管理
│       │   ├── system/            ← 用户、角色、菜单、品牌
│       │   ├── contact/           ← 留言
│       │   ├── auth/              ← 登录、注册、忘记密码
│       │   ├── examples/、template/、widgets/  ← 模板演示
│       │   └── exception/         ← 403 / 404 / 500
│       ├── components/
│       │   ├── core/              ← 框架级组件（layouts、forms、charts、cards）
│       │   └── business/          ← 业务组件（comment-widget）
│       ├── store/modules/         ← Pinia：user / menu / setting / table / worktab
│       ├── router/                ← 路由注册、守卫、权限校验（core/ + guards/）
│       ├── api/ + utils/http/     ← axios 封装（拦截器、错误处理、状态码）
│       ├── utils/supabase.ts      ← Supabase 客户端（请求改写为 /api/admin/supabase/* 代理）
│       ├── directives/ hooks/ locales/ plugins/ types/ enums/
│       └── assets/styles/         ← SCSS（主题、暗色、Element Plus 覆盖）
│
├── cloudflare-keepalive/          ← Supabase 保活 Worker（Cron 0 4 * * *）
├── migrations/                    ← Supabase 迁移 SQL
├── .vscode/                       ← 编辑器配置（mcp.json 未提交）
├── back end/.env*                 ← 环境变量（.env 未提交）
└── back end/.husky/               ← ⚠️ 提交钩子（当前未生效，见 6.4）
```

---

## 3. 环境变量

**`.env` 系列文件全部被 gitignore，换机器必须重新创建。**

### `Front end/.env.local`
```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-key>
```

### `back end/.env`（通用）
```env
VITE_VERSION = 3.0.2
VITE_PORT = 3006
VITE_BASE_URL = /
VITE_ACCESS_MODE = frontend
VITE_OPEN_ROUTE_INFO = false
VITE_LOCK_ENCRYPT_KEY = <自定义密钥，勿提交>
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-key>
```

### `back end/.env.development`
```env
VITE_BASE_URL = /
VITE_API_PROXY_URL = <开发环境接口地址>   # Vite /api 代理目标
```

### `back end/.env.production`
```env
VITE_BASE_URL = /
VITE_API_URL = <生产环境接口前缀>
VITE_DROP_CONSOLE = true
```

> 🔒 `anon` / `publishable` key 设计上就是随前端公开的，可以提交到代码里读取；但 **`VITE_LOCK_ENCRYPT_KEY` 是真密钥，绝不能进仓库**。`SUPABASE_SERVICE_ROLE_KEY` 同样绝不能进入 `.env` / 源码 / Git，只能配置到 Cloudflare 项目 secret（`sjcode-admin`、`sjcode-website`）。

---

## 4. 数据库（Supabase）

### 4.1 连接信息

| 项 | 值 |
|---|---|
| 平台 | Supabase（PostgreSQL 15+） |
| Project Ref | `akfnncntacazfdaegsig` |
| URL | `https://akfnncntacazfdaegsig.supabase.co` |
| 认证 | 前端公开读与受限 RPC 使用 `anon` / `publishable` key；服务端（Cloudflare Pages Functions）使用仅存于 secret 的 `service_role` key |
| MCP | `.vscode/mcp.json` 已配置 supabase MCP（未提交到仓库） |
| 业务表所在 schema | `public` |

> 本项目**没有使用 Supabase Auth 做登录**。`auth.users` 表是平台自带的，代码未调用。前台与后台登录都走自建 `public.app_users` 表 + `security definer` RPC（密码为 bcrypt 哈希），不使用 Supabase Auth 与 Mock 接口。
>
> 登录成功后签发 30 天有效的 256 位随机会话令牌，数据库 `public.app_sessions` 仅保存其 SHA-256 哈希。前台通过 `auth_get_profile_session` / `auth_logout_session` 使用令牌；后台通过 Pages Function `/api/admin/login` 获取令牌，并在同源代理 `/api/admin/supabase/*` 的 `x-admin-session` 请求头中携带。

### 4.2 业务表

#### `public.news` — 新闻（3 行）

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键 |
| `slug` | text **UNIQUE** | — | URL 友好标识，`/news/:slug` |
| `title` | text | — | 标题 |
| `summary` | text | `''` | 摘要 |
| `image_url` | text | `''` | 封面图（Storage 公开 URL 或外链） |
| `published_at` | date | `CURRENT_DATE` | 发布日期（排序依据） |
| `sections` | jsonb | `'[]'` | 正文结构 `[{ heading?, paragraphs: string[] }]` |
| `content_html` | text | `''` | 富文本正文（wangEditor 产出） |
| `is_published` | boolean | `true` | 是否发布 |
| `created_at` | timestamptz | `now()` | 创建时间 |
| `updated_at` | timestamptz | `now()` | 更新时间 |

#### `public.banners` — 首页轮播图（4 行）

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键 |
| `title` | text | — | 主标题 |
| `subtitle` | text | `''` | 副标题 |
| `image_url` | text | `''` | 图片地址 |
| `link_url` | text | `'/products'` | 点击跳转链接 |
| `sort_order` | integer | `0` | 排序（升序展示） |
| `is_enabled` | boolean | `true` | 是否启用 |
| `created_at` | timestamptz | `now()` | 创建时间 |
| `updated_at` | timestamptz | `now()` | 更新时间 |

#### `public.product_categories` — 产品分类（后台维护）

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键 |
| `name` | text **UNIQUE** | — | 分类名称 |
| `sort_order` | integer | `0` | 排序（升序展示） |
| `is_enabled` | boolean | `true` | 是否启用（停用后不出现在产品表单下拉） |
| `created_at` | timestamptz | `now()` | 创建时间 |
| `updated_at` | timestamptz | `now()` | 更新时间 |

建表 SQL：`migrations/20261212_create_product_categories.sql`；
分类重命名与产品归类：`migrations/20261217_rework_product_categories.sql`。
当前分类（按 `sort_order`）：教学管理 / 学生管理 / 人事管理 / 行政办公 / 数据分析 / 后勤服务 / 其他；
产品对应：教务系统、实验室预约管理系统、课程档案管理智能系统 → 教学管理；班牌系统、实习易、德育系统 → 学生管理；人力资源管理系统 → 人事管理；文件执行与评审管理系统 → 行政办公；院长助手 → 数据分析；报修系统 → 后勤服务；测试产品 → 其他。
后台页面：`back end/src/views/system/product-category/index.vue`；
数据访问：`back_end_api/product-categories.ts`（表不存在时自动降级为本机 localStorage，默认分类与新分类保持一致）。

#### `public.help_documents` — 帮助文档（PDF 解析为 HTML）

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键 |
| `product_slug` | text | `''` | 所属产品 slug，前台按此分组 |
| `product_name` | text | — | 产品名称（展示用） |
| `title` | text | — | 文档标题 |
| `summary` | text | `''` | 列表摘要 |
| `file_name` | text | `''` | 原始 PDF 文件名 |
| `file_size` | bigint | `0` | PDF 字节数 |
| `file_url` | text | `''` | PDF 公开地址（Storage） |
| `content_html` | text | `''` | PDF 解析后的 HTML 正文（标题带 `help-sec-N` 锚点） |
| `toc` | jsonb | `'[]'` | 文档目录，结构 `[{ id, title, page, level }]`，`level` 为 1–3 |
| `page_count` | integer | `0` | 来源 PDF 页数 |
| `sort_order` | integer | `0` | 同一产品下排序（升序） |
| `is_published` | boolean | `true` | 是否在前台展示 |
| `created_at` | timestamptz | `now()` | 创建时间 |
| `updated_at` | timestamptz | `now()` | 更新时间 |

建表 SQL：`migrations/20261214_create_help_documents.sql`（含 Storage bucket 与策略）；
已有库补字段：`migrations/20261214_add_help_toc.sql`（`toc` 与 `page_count`）。
后台页面：`back end/src/views/help-center/index.vue`（上传 PDF → 自动解析 → 保存）；
`编辑` 弹窗只维护产品、标题、摘要、PDF、排序与上下架，不编辑正文；
`正文编辑` 为独立整页富文本编辑器：`back end/src/views/help-center/content-edit.vue`，
路由 `/help-center/content-edit?id=...`，使用 `ArtWangEditor` 直接编辑正文，右侧「目录」可改标题
（同步正文标题）、改 H1–H3 层级（同步标签）、排序、删除、添加与从正文重新提取；
WangEditor 不保留标题上的 `id`，保存时按标题文档顺序重新写入 `help-sec-N` 锚点，目录再按锚点回填；
WangEditor 也不识别 `<figure>`，打开扫描件正文时会先把 `figure > img + figcaption` 转成
`<p><img /></p><p>图注</p>`，避免保存后页面图片丢失；
后台依赖：`pdfjs-dist`（浏览器端解析，按需加载）与 `back end/src/utils/pdf-to-html.ts`；
PDF 解析资源：`scripts/copy-pdfjs-assets.mjs` 会在 `pnpm dev` / `pnpm build` 前把 `pdfjs-dist` 的
`cmaps` 与 `standard_fonts` 复制到 `public/pdfjs/`（中文 CID 字体 PDF 必须提供 CMap 才能提取文字）；
无可提取文字的扫描件会自动按页面图片（JPEG）写入 `content_html`，保证任意 PDF 都能展示；
数据访问：`back_end_api/help-documents.ts`；前台读取：`Front end/lib/help.ts`（优先使用 `toc`，
旧数据无目录时按 H2/H3 自动生成）。

#### `public.contact_settings` — 联系信息（单行配置）

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | text **PK** | `'default'` | 固定单行 |
| `address` | text | `''` | 地址 |
| `business_hours` | text | `''` | 咨询时间（可多行，前台原样换行展示） |
| `email` | text | `''` | 邮件地址 |
| `phone` | text | `''` | 联系电话 |
| `updated_at` | timestamptz | `now()` | 最后更新时间 |

建表 SQL：`migrations/20261215_create_contact_settings.sql`（含默认值，与前台原展示一致）。
后台页面：`back end/src/views/contact/index.vue` 顶部「联系信息」卡片（地址 / 咨询时间 / 邮件地址 / 联系电话 + 保存 / 恢复）；
数据访问：`back_end_api/contact-settings.ts`（`fetchContactSettings` / `saveContactSettings`）；
前台读取：`Front end/lib/contact-settings.ts`，`Front end/app/contact/page.tsx` 四张卡片按此渲染，读不到时回退默认值。

#### `public.visit_logs` — 访问日志（首页访问量统计 / 访问详情）

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键，前台插入后返回用于更新停留时长 |
| `visit_ip` | text | `''` | 访客 IP（前台通过 `api.vore.top` 获取，失败回退 `ipwho.is`，均失败记 `未知`） |
| `visit_region` | text | `''` | 访客地区（省 / 市，取不到记 `未知`） |
| `visitor_nickname` | text | `''` | 访客昵称（前台已登录注册用户取 localStorage `auth_user` 的昵称 / 姓名 / 邮箱，未登录为空，后台展示为「游客」） |
| `visit_path` | text | `'/'` | 访问页面路径 |
| `user_agent` | text | `''` | 浏览器 User-Agent（截断 400 字符） |
| `stay_seconds` | integer | `0` | 页面停留时长（秒），离开页面 / 隐藏标签页时回写 |
| `visited_at` | timestamptz | `now()` | 访问时间 |
| `created_at` | timestamptz | `now()` | 创建时间 |

索引：`visit_logs_visited_at_idx(visited_at desc)`、`visit_logs_ip_idx(visit_ip)`。
统计 RPC（均按北京时间 `Asia/Shanghai` 划分自然日，`security invoker`，授予 `anon` / `authenticated` execute）：
- `get_visit_stats()`：返回总访问量、今日 / 昨日访问、独立 IP（总 / 今日 / 昨日）、平均停留时长（总 / 今日 / 昨日），昨日为 0 时前端按 100%/0% 计算环比；
- `get_visit_trend(p_days integer default 7)`：返回近 N 天每日访问量（无访问日期补 0）；后台首页趋势卡片提供「七日 / 30天 / 90天」三个 Tab 切换（对应 `p_days = 7 / 30 / 90`）。
建表与 RPC SQL：`migrations/20261217_create_visit_logs.sql`；访客昵称字段：`migrations/20261217_add_visit_visitor_nickname.sql`。
后台访问详情表格列：序号 / 访问IP / 访问地区 / 用户昵称 / 访问时间。
前台上报：`Front end/lib/visits.ts`（`resolveVisitLocation` / `recordVisit` / `updateVisitStay` / `flushVisitStay`）+ `Front end/components/visit-tracker.tsx`（挂在根布局，按 `usePathname` 每次页面访问写一条记录，路由切换 / `visibilitychange` / `pagehide` 时补写停留时长）。
后台读取：`back_end_api/visits.ts`（`fetchVisitStats` / `fetchVisitTrend` / `fetchVisitLogs`），首页 `back end/src/views/home/index.vue`。

#### `public.app_users` — 用户账号表（后台用户管理 / 登录 / 个人中心 / 前台账号体系）

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键 |
| `nickname` | text **UNIQUE**(lower) | — | 昵称，登录可用昵称或邮箱 |
| `real_name` | text | `''` | 真实姓名 |
| `email` | text **UNIQUE**(lower) | — | 邮箱 |
| `password_hash` | text | — | bcrypt 哈希（pgcrypto `crypt`），**不对外返回** |
| `role` | text | `'user'` | `super` / `admin` / `user` |
| `status` | text | `'offline'` | `online` / `offline` / `abnormal` / `banned` |
| `avatar_url` | text | `''` | 头像地址 |
| `phone` | text | `''` | 手机号 |
| `gender` | text | `''` | 性别 |
| `address` | text | `''` | 地址 |
| `bio` | text | `''` | 个人介绍 |
| `last_login_at` | timestamptz | `null` | 最近登录时间 |
| `created_at` | timestamptz | `now()` | 创建时间 |
| `updated_at` | timestamptz | `now()` | 更新时间 |

建表 SQL：`migrations/20261216_create_app_users_and_auth.sql`（含 RPC）；演示账号清理与真实账号初始化见 `migrations/20261216_remove_demo_accounts.sql`。当前数据库中**只保留一个超级管理员账号**（`wxy155897@qq.com`），演示账号 Super / Admin / User / demo 已删除。

**所有读写都通过 `security definer` RPC 或服务端代理**，表本身对 `anon` / `authenticated` 无权限、RLS 开启。

安全迁移：`migrations/20261218_harden_rls_and_admin_sessions.sql`。加固后：
- 前台（`anon` / `authenticated`）只可执行 `auth_login_session`、`auth_get_profile_session`、`auth_logout_session`、`auth_register`、`auth_verify_code`、`auth_reset_password`；
- 需要登录态的操作使用随机会话令牌（`p_token`），不再接受前端传入的 `p_user_id`；
- 旧 `auth_login` / `auth_get_profile` / `auth_logout` / `auth_update_profile` / `auth_change_password`、全部 `admin_*`、`get_visit_*` 及内部 `_*` 函数仅授予 `service_role`，只能由 Cloudflare Pages Function 代理调用；
- 代理对 `p_user_id` / `p_operator_id` 强制覆盖为当前会话用户，普通用户仅允许访问自己的资料 / 改密 / 退出；
- 修改 / 重置密码时触发器 `app_users_revoke_sessions_on_password_change` 自动删除该用户的全部会话。

| RPC | 用途 |
|---|---|
| `auth_login_session(p_account, p_password)` | 前台 / 后台登录（昵称或邮箱），校验密码并签发随机会话令牌（返回脱敏用户信息 + token + 过期时间） |
| `auth_get_profile_session(p_token)` | 通过会话令牌读取当前用户资料（校验状态为 banned/abnormal 则拒绝） |
| `auth_logout_session(p_token)` | 通过会话令牌退出登录（删除会话，无其他会话时置离线） |
| `auth_login(p_account, p_password)` | 旧登录 RPC，仅 `service_role` 可执行（`auth_login_session` 内部调用） |
| `auth_register(p_nickname, p_email, p_password, p_code)` | 注册（需注册验证码） |
| `auth_send_verification_code(p_email, p_purpose)` | 发送验证码（`register` / `reset_password`），仅 `service_role`（由 `/api/auth/send-verification-code` 调用） |
| `auth_verify_code(p_email, p_purpose, p_code)` | 校验验证码（不消费），找回密码第 2 步使用 |
| `auth_reset_password(p_email, p_code, p_password)` | 重置密码，成功后自动注销该用户全部会话 |
| `auth_get_profile(p_user_id)` | 读取个人资料，仅 `service_role`（后台代理） |
| `auth_update_profile(...)` | 修改个人资料，仅 `service_role`（后台代理覆盖 `p_user_id`） |
| `auth_change_password(p_user_id, p_old_password, p_new_password)` | 修改密码，仅 `service_role`（成功后自动注销全部会话） |
| `auth_logout(p_user_id)` | 旧退出 RPC，仅 `service_role` |
| `admin_list_users(...)` | 后台用户列表（需 `p_operator_id`，代理强制覆盖为会话用户） |
| `admin_create_user(...)` / `admin_update_user(...)` | 后台新增 / 编辑用户（需 `p_operator_id`，代理覆盖） |
| `admin_delete_user(p_id, p_operator_id)` | 后台删除用户 |
| `admin_reset_password(p_id, p_password, p_operator_id)` | 后台重置密码（自动注销被重置用户的全部会话） |

前台匿名写入改为受限 RPC（`service_role`/匿名均通过安全定义函数写入）：
- `submit_message(p_name, p_organization, p_phone, p_email, p_demand_type, p_message)`：校验后插入 `messages` 并返回 id；
- `record_visit(p_visit_ip, p_visit_region, p_visitor_nickname, p_visit_path, p_user_agent)`：插入 `visit_logs` 并返回 id；
- `update_visit_stay(p_id, p_seconds)`：仅按 id 更新 `stay_seconds`（限制 0–86400 秒）。

后台管理类 RPC 会通过 `_require_admin(p_operator_id)` 校验操作者角色（`super` / `admin`），
且只有 `super` 能新增、修改、删除超级管理员账号。

#### `public.app_sessions` — 登录会话表

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键 |
| `user_id` | uuid **FK** | — | 关联 `app_users(id)`，`on delete cascade` |
| `token_hash` | text **UNIQUE** | — | 会话令牌的 SHA-256 哈希（仅存哈希，不存明文） |
| `expires_at` | timestamptz | — | 过期时间（登录时 `now() + 30 days`） |
| `created_at` | timestamptz | `now()` | 创建时间 |

索引：`app_sessions_user_id_idx`、`app_sessions_expires_at_idx`。RLS 开启；对 `anon` / `authenticated` 无任何表权限，仅 `service_role` 可访问，前台通过会话 RPC 间接访问。修改 / 重置密码的触发器会清理该用户全部会话。

#### `public.email_verification_codes` — 邮箱验证码

| 列 | 类型 | 默认值 | 说明 |
|---|---|---|---|
| `id` | uuid **PK** | `gen_random_uuid()` | 主键 |
| `email` | text | — | 目标邮箱 |
| `purpose` | text | — | `register` / `reset_password` |
| `code` | text | — | 6 位验证码 |
| `expires_at` | timestamptz | — | 过期时间（发送后 10 分钟） |
| `used_at` | timestamptz | `null` | 使用时间（非空即失效） |
| `created_at` | timestamptz | `now()` | 创建时间 |

与 `app_users` 一样：**表不开放直接访问，只能通过上述 RPC 使用**。

### 4.3 行级安全（RLS）与权限（2026-12-18 加固后）

业务表 **RLS 均已开启**。`anon` / `authenticated` 仅被授予以下 7 张表的 `SELECT` 权限，**没有任何业务表的 INSERT / UPDATE / DELETE 权限**；所有写操作由 `service_role`（后台 Pages Function 代理）或 `security definer` RPC 完成。

| 表 | 保留策略 | 操作 | 条件 | 适用角色 |
|---|---|---|---|---|
| news | `news_public_read` | SELECT | `is_published = true` | public |
| banners | `banners_public_read` | SELECT | `is_enabled = true` | public |
| products | `products_public_read` | SELECT | `is_published = true` | public |
| product_categories | `product_categories_public_read` | SELECT | `true` | public |
| help_documents | `help_documents_public_read` | SELECT | `is_published = true` | public |
| contact_settings | `contact_settings_public_read` | SELECT | `true` | public |
| brand_settings | `brand_public_select` | SELECT | `true` | public |
| messages | — | — | 无策略、无直接表权限，只能通过 `submit_message` RPC 写入（禁止匿名读取） | — |
| visit_logs | — | — | 无策略、无直接表权限，只能通过 `record_visit` / `update_visit_stay` RPC 写入，后台通过代理读取 | — |
| app_users | — | — | 无策略、无直接表权限，只能通过会话 RPC 或后台代理访问 | — |
| app_sessions | — | — | 无策略、无直接表权限，仅 `service_role` 与 security definer RPC 访问 | — |
| email_verification_codes | — | — | 无策略、无直接表权限，只能通过 security definer RPC 或 service_role 访问 | — |

> 原 `*_admin_*`、`brand_public_*`、`messages_public_insert`、`visit_logs_*` 等匿名写策略已全部删除；
> 后台写操作改由 `back end/functions/api/admin/supabase/[[path]].js` 校验会话后以 `service_role` 执行。
> 代理拒绝 `GET` 调用 RPC（防止绕过参数覆盖），并对 RPC 参数 `p_user_id` / `p_operator_id` 强制覆盖为当前会话用户。
> 管理员 / 普通用户的会话校验在代理层完成；普通用户仅可调用 `auth_get_profile` / `auth_update_profile` / `auth_change_password` / `auth_logout`（且参数被覆盖），其余接口返回 403。

### 4.4 存储（Storage）

| Bucket | 公开 | 用途 | 上传代码 |
|---|---|---|---|
| `news-images` | ✅ public | 新闻封面 | `back end/src/api/news.ts` → `uploadNewsImage()` |
| `banner-images` | ✅ public | 轮播图 | `back end/src/api/banners.ts` → `uploadBannerImage()` |
| `brand-images` | ✅ public | 品牌图片 | 后台品牌设置 |
| `product-images` | ✅ public | 产品图片 | 后台产品管理 |
| `help-documents` | ✅ public | 帮助文档 PDF 原件 | `back_end_api/help-documents.ts` → `uploadHelpPdf()` |
| `help-images` | ✅ public | 富文本正文图片（帮助文档 / 产品正文 / 文章正文） | `back_end_api/help-documents.ts` → `uploadHelpImage()`，`ArtWangEditor` 默认使用 |

对象路径规则：`news/<timestamp>-<random>.<ext>`、`banners/<timestamp>-<random>.<ext>`、`pdf/<timestamp>-<random>.pdf`、`images/<timestamp>-<random>.<ext>`。
`help-images` 限制：单文件 ≤ 5MB，仅支持 `image/jpeg`、`image/png`、`image/webp`、`image/gif`。建桶 SQL：`migrations/20261217_create_help_images_bucket.sql`。
加固后 `storage.objects` 仅保留每个 bucket 的公开 `SELECT` 策略（bucket 读取）；所有 `INSERT` / `UPDATE` / `DELETE` 策略已删除，并已收回 `anon` / `authenticated` 对 `storage.objects` 的写权限。后台图片 / PDF 上传、替换、删除统一走同源代理，由 `service_role` 执行。

### 4.5 数据流对照

| 数据 | 读 | 写 | 备注 |
|---|---|---|---|
| 新闻 | `Front end/lib/news.ts`（只取 `is_published = true`） | `back end/src/api/news.ts` | 列表按 `published_at` desc → `created_at` desc |
| 轮播图 | `Front end/lib/banners.ts`（只取 `is_enabled = true`，字段白名单） | `back end/src/api/banners.ts` | 按 `sort_order` 排序 |
| 产品 | `Front end/lib/products.ts`（**静态数组，10 条**） | 改代码而非改数据库 | 有 `getProduct(slug)` |
| 产品分类 | 后台产品表单下拉 / 分类管理页 | 后台「产品 → 产品分类」 | 表不存在时自动降级为本机 localStorage |
| 服务 | 前台 `Front end/app/services/page.tsx`（静态 4 项）；后台服务页初始数据同源 | 后台「服务」页（演示数据，改动存本机 localStorage `service-manage-list`，不影响前台静态数据） | 操作列为下拉菜单：正文编辑（功能详情）/ 编辑（名称、描述、状态）/ 删除 |
| 帮助文档 | `Front end/lib/help.ts`（只取 `is_published = true`） | 后台「帮助」上传 PDF → 解析 → `help_documents`；正文编辑插图上传 `help-images` 桶并把公开 URL 写入 `content_html` | 前台按产品分组、按 `sort_order` 排序；正文直接渲染 `content_html`，图片经 `sanitizeHtml` 保留（前台 `.help-article img` 自适应宽度） |
| 联系信息 | `Front end/lib/contact-settings.ts`（地址 / 咨询时间 / 邮件 / 电话，失败回退默认值） | 后台「联系管理 → 联系信息」保存 → `contact_settings` | 单行配置 `id = 'default'`，前台「联系我们」四张卡片展示 |
| 联系留言 | 后台「联系管理 → 留言」经代理读取 `messages` | 前台 `Front end/lib/messages.ts` 调用受限 RPC `submit_message`（匿名无表写权限） | 后台删除 / 更新经代理以 `service_role` 执行 |
| 访问统计 | 后台首页 `back end/src/views/home/index.vue` → `back_end_api/visits.ts`（RPC `get_visit_stats` / `get_visit_trend` + `visit_logs` 分页，均经代理） | 前台 `Front end/components/visit-tracker.tsx` → `Front end/lib/visits.ts` 调用受限 RPC `record_visit` / `update_visit_stay` 写入 / 更新 `visit_logs`（含 `visitor_nickname`） | 每次前台页面访问记一条记录；停留时长在路由切换 / 页面隐藏时回写；独立 IP 不含 `未知`；注册用户记录昵称，未登录显示「游客」 |
| 用户/登录 | 前台 `Front end/lib/auth.ts`（RPC：`auth_login_session` / `auth_get_profile_session` / `auth_logout_session` / 注册 / 验证码 / 找回密码）<br>后台 `back_end_api/auth.ts`（`/api/admin/login` 获取会话 + 代理 RPC：个人资料 / 改密） | `app_users`（密码哈希）+ `email_verification_codes` + `app_sessions`（令牌哈希） | 前台会话存 localStorage（`auth_user` + `auth_token`），后台会话令牌存 Pinia 持久化 store；后台用户管理走 `back_end_api/system-manage.ts`（经代理调用 `admin_*` RPC：列表 / 新增 / 编辑 / 删除 / 重置密码） |

### 4.6 修改数据库时的规则

1. **改表结构前先备份**，并确认对前端 `lib/*.ts` 和后台 `src/api/*.ts` 的影响。
2. 新增/修改列后，**必须同步更新本文件 4.2 表结构**。
3. 新增表后，**必须同步更新 4.5 数据流对照表**。
4. 任何 RLS 策略变更都要写进 4.3。
5. 迁移 SQL 用 Supabase 的 `apply_migration` 或 `migrations/` 目录管理，禁止直接在生产库手改不留记录。
6. 以上改动完成后，**连同代码一起做一次 git 提交**（见第 6 节）。

---

## 5. 代码约定

- **TypeScript 优先**，公共数据结构必须导出 interface（参考 `NewsRow`、`NewsPayload`、`Product`）。
- **前端命名**：组件 PascalCase（`navbar.tsx` 实际为小写文件名，保持与现有风格一致）；后台 Vue 组件目录 `xxx/index.vue`。
- **路径别名**（仅 `back end`）：`@` → `src`、`@views`、`@api`、`@utils`、`@stores`、`@styles`。
- **样式**：官网用 Tailwind 原子类；后台 SCSS 统一放在 `assets/styles/`，主题变量勿内联硬编码。
- **API 层**：所有 Supabase 调用收敛在 `src/api/*.ts` / `lib/*.ts`，**组件里不允许直接 `supabase.from(...)`**。
- **后台部署**：必须用 `npx wrangler pages deploy --project-name sjcode-admin --branch main` 上传 `dist/` 与 `back end/functions/`；本地后台登录 / 数据联调需用 `npx wrangler pages dev dist`，单纯 `pnpm dev` 的 `/api` 代理指向 Mock，不能走登录接口。
- **密钥边界**：`SUPABASE_SERVICE_ROLE_KEY` 只存在于 Cloudflare secret（`sjcode-admin`、`sjcode-website`）或本地未提交的 `.dev.vars`，禁止写入 `.env*`、源码、日志或 Git。
- **类型安全**：后台 `pnpm build` 会跑 `vue-tsc --noEmit`，类型错误会导致构建失败。
- **文案**：界面文案用中文，提交信息也用中文。
- **侧栏菜单**：一级菜单顺序由 `back end/src/router/modules/index.ts` 的 `routeModules` 决定，需与前台导航一致（首页 / 产品 / 服务 / 帮助 / 联系，公司新闻作为「首页」的子菜单挂在 `home.ts` 里，路由为 `/home/news/*`，旧地址 `/news/*` 由 `staticRoutes` 重定向）。
- **菜单高亮**：新增隐藏页面（`isHide: true`）时不要手动配 `meta.activePath`，三个菜单组件（侧栏 / 顶栏 / 水平）统一走 `src/hooks/core/useMenuActivePath.ts`，会自动回退到菜单中可见的祖先菜单。
- **不要**把 `node_modules/`、`.next/`、`out/`、`dist/`、`.env*`、私钥（`~/.ssh/id_*`）加入版本控制。

---

## 6. 🚨 Git 提交要求（强制）

### 6.1 核心规则

> **每一次代码修改，都必须做一次 git 提交。没有例外。**

- 改完就提交，**不要攒着**。一个功能、一个 bug 修复、一次重构、一次文档更新 = 一次提交。
- **提交是原子的**：一次提交只做一件事，改动应能独立说明、独立回滚。
- 提交前必须自查：
  ```powershell
  git status          # 确认改动清单符合预期，没有多余文件
  git diff            # 确认没有误删、没有把密钥/构建产物加进来
  ```
- 提交后必须确认：
  ```powershell
  git status -sb      # 应显示 ## main...origin/main，无待提交内容
  git log --oneline -3
  ```
- **每个工作单元结束时必须 `git push`**，保证 GitHub 上有最新备份。
- 若某次改动**不应该**提交（写错了、方向不对），用 `git restore`/`git reset` 撤销，**绝不留着一堆未提交的脏改动结束工作**。

### 6.2 提交信息格式

采用 Conventional Commits（后台仓库已配 commitlint + cz-git）：

```
<type>(<scope>): <中文描述>
```

| type | 用途 |
|---|---|
| `feat` | 新功能 |
| `fix` | 修复 bug |
| `docs` | 仅文档（README / AGENT.md） |
| `style` | 格式、样式，不影响逻辑 |
| `refactor` | 重构（非新功能、非修复） |
| `perf` | 性能优化 |
| `chore` | 构建、依赖、配置、杂项 |
| `test` | 测试 |

scope 可选：`front`、`back`、`db`、`docs`、`root`。

示例：
```
feat(front): 新闻详情页增加上一篇/下一篇导航
fix(back): 修复轮播图排序未按 sort_order 生效的问题
docs(db): 补充 banners 表列说明与 RLS 策略
chore(root): 更新 .gitignore 忽略 tsbuildinfo
```

### 6.3 标准操作流程

```powershell
# 1. 改代码 ……

# 2. 自检
git status
git diff

# 3. 提交（按改动范围 add，避免一次性 add -A 带入无关文件）
git add "Front end/app/news/page.tsx"
git commit -m "feat(front): 新闻详情页增加上一篇/下一篇导航"

# 4. 推送
git push

# 5. 确认干净
git status -sb        # 无未跟踪/未暂存文件
```

小技巧：只改了一个子目录时，用 `git add "Front end"` 或 `git add -p` 精确暂存。

### 6.4 已知限制

- **husky 钩子当前未生效**：`back end/.husky/` 里有 `pre-commit`（lint-staged）和 `commit-msg`（commitlint），但 Git 仓库根在上一级 `wb/`，`core.hooksPath` 未设置，所以**提交时不会自动跑 lint**。
  → 因此**提交前请手动执行**：
  ```powershell
  cd "back end"
  pnpm lint            # ESLint
  pnpm lint:stylelint  # 样式
  ```
  如需启用钩子，在仓库根执行：`git config core.hooksPath "back end/.husky"`（注意会让所有提交都走后台的钩子，需自行评估）。

### 6.5 分支

- 当前只用 `main`，直接提交推送。
- 若做较大改动，先开分支：`git checkout -b feat/xxx`，完成后合回 `main` 再删分支。

---

## 7. 修改后的自检清单

- [ ] 代码能通过 lint：`pnpm lint` / `npm run lint`
- [ ] 后台类型检查通过：`pnpm build`（含 `vue-tsc --noEmit`）
- [ ] 官网构建通过：`npm run build`（`output: 'export'`，有客户端-only 代码会失败）
- [ ] 没有把 `.env`、密钥、`node_modules`、构建产物加进暂存区
- [ ] **改了数据库 → 已更新本文件第 4 节**
- [ ] **已执行 `git commit`（且信息符合 6.2 规范）**
- [ ] **已执行 `git push`，`git status -sb` 显示与 origin 同步**

---

## 8. 常用命令速查

```powershell
# 官网前端
cd "Front end"; npm install; npm run dev      # localhost:3000
npm run build                                  # → out/

# 后台管理
cd "back end"; pnpm install; pnpm dev          # localhost:3006
pnpm build                                     # → dist/
pnpm clean:dev                                 # 清理模板演示数据
pnpm commit                                    # 交互式规范提交

# Git
git status -sb
git add -A && git commit -m "type(scope): 描述" && git push
git log --oneline -10
git diff HEAD~1                                # 看上一次改了什么
```
