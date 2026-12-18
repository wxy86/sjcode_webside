# Cloudflare 部署说明

本项目已部署到 Cloudflare（账号 `wxy155897@qq.com`）：

| 部分 | 地址 | 项目类型 |
|---|---|---|
| 官网前端 | https://sjcode-website.pages.dev | Cloudflare Pages（含 Pages Functions） |
| 后台管理 | https://sjcode-admin-32c.pages.dev | Cloudflare Pages（含 Pages Functions） |
| 验证码发信 API | https://sjcode-website.pages.dev/api/auth/send-verification-code | Pages Function（163 SMTP） |
| 后台登录 / 会话 API | https://sjcode-admin-32c.pages.dev/api/admin/login | Pages Function（签发随机会话令牌） |
| 后台数据代理 | https://sjcode-admin-32c.pages.dev/api/admin/supabase/* | Pages Function（校验会话后用 `service_role` 代理 Supabase） |
| Supabase 保活 | https://supabase-keepalive.wxy155897.workers.dev | Worker + Cron（每天 04:00 UTC） |

Supabase 项目仍为 `akfnncntacazfdaegsig`（https://akfnncntacazfdaegsig.supabase.co），未迁移、未重新部署。

## 安全架构（2026-12-18 加固后）

- **官网前端**仍使用公开的 `NEXT_PUBLIC_SUPABASE_ANON_KEY` 读取公开数据（新闻 / 轮播图 / 帮助文档 / 联系信息 / 品牌设置 / 产品分类），并通过受限 RPC 提交留言（`submit_message`）、记录访问（`record_visit` / `update_visit_stay`）、注册 / 登录 / 找回密码（`auth_*`）。
- **后台管理**不再在浏览器端使用 `anon` key 直接写库：
  - 登录：`POST /api/admin/login`，由 Pages Function 调用 `service_role` 校验账号密码并签发 30 天有效、256 位随机的会话令牌（数据库 `public.app_sessions` 只保存 SHA-256 哈希）。
  - 数据读写：后台 `supabase` 客户端把所有 `/rest/v1/*`、`/storage/v1/*` 请求改写为同源 `/api/admin/supabase/*`，并附带 `x-admin-session` 会话令牌。
  - 代理层校验会话与账号状态（`banned` / `abnormal` 拒绝），校验管理员角色；普通用户只能调用自己的资料 / 改密 / 退出 RPC；RPC 参数 `p_user_id` / `p_operator_id` 一律由代理层用会话用户覆盖，防止越权。
  - 退出：`POST /api/admin/logout`，删除服务端会话；修改 / 重置密码会通过数据库触发器自动注销该用户的全部会话。
  - 浏览器端不接触 `service_role` key。
- **匿名写权限全部收缩**：`anon` / `authenticated` 对业务表只有公开读（`SELECT`）权限；`messages`、`visit_logs`、`app_users`、`app_sessions`、`email_verification_codes` 无直接表权限；管理员 / 内部 RPC 仅授予 `service_role`。Storage 的匿名写策略已删除并收回 `storage.objects` 写权限，上传 / 删除由后台代理以 `service_role` 完成。
- 数据库迁移文件：`migrations/20261218_harden_rls_and_admin_sessions.sql`（已执行到生产库）。

## 目录与配置

- `Front end/wrangler.toml`：官网 Pages 配置（`sjcode-website`），`pages_build_output_dir = "./out"`
- `Front end/functions/`：Pages Functions，负责 `/api/auth/send-verification-code` 与 `/api/*` 404
- `back end/wrangler.toml`：后台 Pages 配置（`sjcode-admin`），`pages_build_output_dir = "./dist"`，`[vars] SUPABASE_URL`
- `back end/functions/`：后台 Pages Functions，构建部署 `dist` 时自动打包：
  - `api/admin/login.js`：管理员 / 普通用户登录并签发会话
  - `api/admin/logout.js`：注销会话
  - `api/admin/supabase/[[path]].js`：Supabase REST / Storage 安全代理
  - `_lib/supabase.js`：会话校验、SHA-256、service headers
- `cloudflare-keepalive/`：Supabase 保活 Worker，Cron `0 4 * * *`（每天北京时间 12:00 查询一次 Supabase）
- 密钥通过 Wrangler secret 保存，不写入仓库：
  - `sjcode-website`：`SUPABASE_ANON_KEY`、`SUPABASE_SERVICE_ROLE_KEY`、`SMTP_PASS`
  - `sjcode-admin`：`SUPABASE_SERVICE_ROLE_KEY`
  - `supabase-keepalive`：`SUPABASE_ANON_KEY`
  - 说明：验证码发送 Function 调用 `auth_send_verification_code`（该函数已收回 `anon` 执行权限），因此需要 `sjcode-website` 配置 `SUPABASE_SERVICE_ROLE_KEY`。

> `SUPABASE_SERVICE_ROLE_KEY` 是高权限服务端密钥，只能通过 `wrangler pages secret put` 或 Cloudflare Dashboard 配置，**禁止写入 `.env`、源码或提交到 Git**。

## 本地调试后台

后台登录与数据读写依赖同源 Pages Functions，直接 `pnpm dev`（Vite 的 `/api` 代理指向 Mock）无法使用登录与数据代理。本地联调请使用 Wrangler 启动构建产物：

```powershell
cd "back end"
pnpm build
# 新建不提交的 .dev.vars，内容示例：
# SUPABASE_URL=https://akfnncntacazfdaegsig.supabase.co
# SUPABASE_SERVICE_ROLE_KEY=<service_role key>
npx wrangler pages dev dist --port 3006
```

## 更新部署命令

```powershell
# 官网前端（静态导出 + Pages Functions）
cd "Front end"
npm run build
npx wrangler pages deploy --project-name sjcode-website --branch main

# 后台管理（Vite 构建 + Pages Functions）
cd "back end"
pnpm build
npx wrangler pages deploy --project-name sjcode-admin --branch main

# Supabase 保活 Worker
cd cloudflare-keepalive
npx wrangler deploy

# 查看 / 补设 secret（示例）
npx wrangler pages secret list --project-name sjcode-admin
npx wrangler pages secret put SUPABASE_SERVICE_ROLE_KEY --project-name sjcode-admin
npx wrangler pages secret put SUPABASE_SERVICE_ROLE_KEY --project-name sjcode-website
```

> 部署后台后不要再用 Cloudflare Dashboard 的 Git 自动构建覆盖（需保证 `back end/functions/` 与 `dist/` 一起上传）；本仓库以 `wrangler pages deploy` 手动直传为准。

## Supabase 保活说明

- 保活 Worker 每天 04:00 UTC（北京时间 12:00）通过 `GET /rest/v1/contact_settings?select=id&limit=1` 访问一次 Supabase REST 接口，用于避免免费项目因 7 天无访问被暂停/冻结；该请求使用公开 `anon` key，只读取公开表的一行 ID。
- 也可以手动访问 https://supabase-keepalive.wxy155897.workers.dev 触发一次检查，返回 `{ ok, status, duration_ms, rows, pinged_at }`；失败返回 HTTP 500 与错误信息。
- 查看定时任务是否生效：
  - Cloudflare Dashboard → Workers & Pages → `supabase-keepalive` → Settings → Triggers / Cron Triggers 应看到 `0 4 * * *`；
  - 该 Worker → Logs 查看 `[keepalive] ok` / `[keepalive] failed` 日志；或通过 Cloudflare API 查询 `workersInvocationsAdaptive`。
- ⚠️ 保活**只能解决「免费项目 7 天无访问被冻结」这一种情况**，不能保证 Supabase 永远可用。以下情况仍会导致网站数据不可用，需要人工处理：
  - Supabase 项目被手动暂停、删除或超过免费套餐配额；
  - Supabase 平台自身故障、网络不可达或数据库迁移失败；
  - `anon` / `service_role` key 被轮换但 Cloudflare secret 未同步更新；
  - Cloudflare Worker / Pages 被停用、删除、超出免费额度，或 Cron 触发被移除；
  - 数据库结构 / RLS 策略被后续手工修改破坏兼容性。
- 建议定期（如每月）手动访问一次保活 URL 与官网 / 后台，确认两端均能正常读写数据。
