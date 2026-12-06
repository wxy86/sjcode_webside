# sjcode_webside

公司官网项目代码备份，包含**官网前端**和**后台管理系统**两个子项目，共用同一个 Supabase 数据库。

| | 目录 | 技术栈 | 说明 |
|---|---|---|---|
| 🌐 官网前端 | [`Front end/`](./Front%20end) | Next.js 15 · React 18 · TypeScript · Tailwind CSS · Radix/shadcn · Framer Motion | 静态导出的对外展示站 |
| 🛠 后台管理 | [`back end/`](./back%20end) | Vue 3 · Vite 7 · TypeScript · Element Plus · Tailwind CSS 4 · Pinia · ECharts | 内容管理后台（基于 [Art Design Pro](https://github.com/Daymychen/art-design-pro) 模板） |

> ⚠️ 目录名 `back end` 容易误导：它**不是服务端接口**，而是一个 Vue3 的后台管理前端页面。项目目前没有独立的后端服务，数据直接通过 Supabase 客户端读写。

---

## 📁 目录结构

```
wb/
├── Front end/          # 官网前端（Next.js，App Router）
│   ├── app/            # 页面路由
│   ├── components/     # 组件（navbar / footer / news / auth / ui）
│   └── lib/            # supabase 客户端、数据源（news / products / banners）
├── back end/           # 后台管理（Vue3 + Vite）
│   └── src/
│       ├── views/      # 页面（dashboard / article / news / product / system …）
│       ├── api/        # 接口封装（banners / news / system-manage / auth）
│       ├── store/      # Pinia（user / menu / setting / table / worktab）
│       └── router/     # 路由与权限
├── .vscode/            # 编辑器配置
└── .gitignore          # 根级忽略规则
```

### 官网页面

`/` 首页 · `/services` 服务 · `/products` 产品（含 `/products/[slug]` 详情）· `/news` 新闻 · `/about` 关于 · `/contact` 联系 · `/help` 帮助 · `/register` 注册

### 后台模块

`dashboard` 工作台 · `article` 文章 · `news` 新闻 · `product` 产品 · `contact` 留言 · `system` 系统管理（用户/角色/菜单/品牌）· `template` 模板 · `widgets` 组件 · `examples` 示例 · `auth` 登录注册 · `exception` 异常页

---

## 🚀 本地运行

### 环境要求

- **Node.js ≥ 20.19**
- 官网前端用 **npm**，后台管理用 **pnpm ≥ 8.8**

### 1️⃣ 官网前端

```bash
cd "Front end"
npm install
npm run dev        # http://localhost:3000
```

构建静态站点（产物在 `out/`）：

```bash
npm run build
```

### 2️⃣ 后台管理

```bash
cd "back end"
pnpm install
pnpm dev           # http://localhost:3006
```

其他脚本：

```bash
pnpm build         # vue-tsc 类型检查 + vite 打包 → dist/
pnpm serve         # 预览构建产物
pnpm lint          # ESLint
pnpm lint:stylelint
pnpm lint:prettier
pnpm commit        # 交互式规范提交（cz-git）
pnpm clean:dev     # 清理模板演示数据，得到干净的开发基线
```

---

## ⚙️ 环境变量

两个子项目都通过 **Supabase** 读写数据，需要先准备环境变量。**`.env` 系列文件不会被提交**（见 `.gitignore`），换机器后要自己补。

### `Front end/.env.local`

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<publishable-key>
```

### `back end/.env`（通用，提交时不含此文件）

```env
VITE_VERSION = 3.0.2
VITE_PORT = 3006
VITE_BASE_URL = /
VITE_ACCESS_MODE = frontend
VITE_OPEN_ROUTE_INFO = false
VITE_LOCK_ENCRYPT_KEY = <锁屏加密密钥，自定义>

VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-key>
```

### `back end/.env.development`

```env
VITE_BASE_URL = /
# Vite 代理目标（解决跨域）
VITE_API_PROXY_URL = <开发环境接口地址>
```

### `back end/.env.production`

```env
VITE_BASE_URL = /
VITE_API_URL = <生产环境接口地址前缀>
VITE_DROP_CONSOLE = true
```

> 🔑 Supabase 的 `anon` / `publishable` key 本来就会随前端打包公开，属于正常用法；但 **`VITE_LOCK_ENCRYPT_KEY` 是真正的密钥**，请勿提交到仓库。仓库是 Public 的，改配置前先确认没有敏感值。

---

## 🗄 数据

前后端共用一个 Supabase 项目，目前代码里用到的表/数据源：

| 位置 | 数据源 |
|---|---|
| `Front end/lib/news.ts` · `back end/src/api/news.ts` | 新闻 |
| `Front end/lib/products.ts` · `back end/src/api/` | 产品 |
| `Front end/lib/banners.ts` · `back end/src/api/banners.ts` | 轮播图 |
| `back end/src/api/auth.ts` · `src/store/modules/user.ts` | 登录 / 用户 |

---

## 🔄 备份流程（Git）

远程：`git@github.com:wxy86/sjcode_webside.git`（SSH，密钥认证）

```bash
git add -A
git commit -m "feat: xxx"
git push
```

### 已忽略、不会上传的内容

- `node_modules/`、`.next/`、`out/`、`dist/`、`*.tsbuildinfo`
- `back end/.env`、`Front end/.env.local`（含密钥）
- `.vscode/*`（除 `settings.json` / `launch.json` / `extensions.json`）
- 日志、`.DS_Store`、`.cursorrules`

---

## 📄 许可

- `back end/` 基于 [Art Design Pro](https://github.com/Daymychen/art-design-pro)，遵循其 MIT License
- `Front end/` 模板遵循其自带的 LICENSE
