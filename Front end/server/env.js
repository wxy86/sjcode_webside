/**
 * 读取 .env 文件（无需额外依赖），已存在的 process.env 优先。
 */
const fs = require('fs');

function parseEnvContent(content) {
  const result = {};
  const text = String(content || '').replace(/^\uFEFF/, '');

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eq = line.indexOf('=');
    if (eq < 0) continue;

    const key = line.slice(0, eq).trim();
    if (!key) continue;

    let value = line.slice(eq + 1).trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    }
    value = value.replace(/\\n/g, '\n');
    result[key] = value;
  }

  return result;
}

function loadEnvFiles(files) {
  for (const file of files) {
    try {
      if (!fs.existsSync(file)) continue;
      const parsed = parseEnvContent(fs.readFileSync(file, 'utf8'));
      for (const [key, value] of Object.entries(parsed)) {
        if (process.env[key] === undefined) process.env[key] = value;
      }
    } catch (err) {
      console.warn(`[env] 读取 ${file} 失败:`, err.message);
    }
  }
}

module.exports = { loadEnvFiles, parseEnvContent };
