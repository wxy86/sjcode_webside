# Cloudflare 部署说明

本项目已部署到 Cloudflare（账号 `wxy155897@qq.com`）：

| 部分 | 地址 | 项目类型 |
|---|---|---|
| 官网前端 | https://sjcode-website.pages.dev | Cloudflare Pages（含 Pages Functions） |
| 后台管理 | https://sjcode-admin-32c.pages.dev | Cloudflare Pages |
| 验证码发信 API | https://sjcode-website.pages.dev/api/auth/send-verification-code | Pages Function（163 SMTP） |
| Supabase 保活 | https://supabase-keepalive.wxy155897.workers.dev | Worker + Cron（每天 04:00 UTC） |

数据 API 仍使用 Supabase 项目 `akfnncntacazfdaegsig`，前后台都从浏览器直连，无需额外部署。

## 目录与配置

- `Front end/wrangler.toml`：官网 Pages 配置（`sjcode-website`），`pages_build_output_dir = "./out"`
- `Front end/functions/`：Pages Functions，负责 `/api/auth/send-verification-code` 与 `/api/*` 404
- `back end/wrangler.toml`：后台 Pages 配置（`sjcode-admin`），`pages_build_output_dir = "./dist"`
- `cloudflare-keepalive/`：Supabase 保活 Worker，Cron `0 4 * * *`（每天北京时间 12:00 查询一次 Supabase）
- 密钥通过 Wrangler secret 保存，不写入仓库：
  - `sjcode-website`：`SUPABASE_ANON_KEY`、`SMTP_PASS`
  - `supabase-keepalive`：`SUPABASE_ANON_KEY`

## 更新部署命令

```powershell
# 官网前端
cd "Front end"
npm run build
npx wrangler pages deploy --project-name sjcode-website --branch main

# 后台管理
cd "back end"
pnpm build
npx wrangler pages deploy --project-name sjcode-admin --branch main

# Supabase 保活 Worker
cd cloudflare-keepalive
npx wrangler deploy
```
