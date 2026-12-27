# DSH 0.4.0-rc.1 对齐记录

日期：2026-12-27。上游基线：`deepseek-harness` `dsh-v0.4.0-rc.1`。

本地环境：Linux x64、Node `24.22.3`、npm `11.19.1`、Electron `44.11.5`（内嵌 Node `24.22.3`），桌面测试在 Xvfb 下运行；网站与模型端点为确定性夹具。真实模型、真实 ERP 写入与 macOS 实机签名验收不在本轮结论内。

## 依赖与运行时基线

- 根包、`packages/plugin-sdk`、`packages/plugin-devkit`、Devkit 模板与 `catalog.ts` 对齐到 `@deepseek-ai/dsh-*@0.4.0-rc.1`。
- Vendor 依赖与官方 `0.4.0-rc.1` 一致：`@deepseek-ai/cordis@4.3.0`、`@deepseek-ai/cordis-plugin-group@1.3.0`、`@deepseek-ai/schemastery@3.21.0`、`@deepseek-ai/cosmokit@1.11.0`。
- Node 基线升级为 `^24.22.3 || >=26.13.1`（`.node-version` 同步为 `24.22.3`），Electron 升级为 `44.11.5`（内嵌 Node `24.22.3`，与官方桌面基线一致）。
- 移除已在上游 `0.3.0-rc.3` 退役的 `@deepseek-ai/dsh-workflow` 依赖；显式声明 `@deepseek-ai/dsh-brand@0.4.0-rc.1` 与 `@deepseek-ai/dsh-util-file-drag@0.4.0-rc.1`。

## 破坏性变更适配

1. **Cordis 4.3.0 根上下文符号键**：`src/runtime/sdk-server.ts` 将 `ctx.root.fiber.dispose()` 改为 `ctx[Context.root].fiber.dispose()`。
2. **`dsh-browser-use` 品牌导出变更**：`@deepseek-ai/dsh-browser-use/brand` 已移除；`packages/plugin-sdk/src/dsh.ts` 改为从 `@deepseek-ai/dsh-brand` 导入 `brandString`，并从 `@deepseek-ai/dsh-browser-use/types` 导入 `BrowserUseProviderName`。
3. **`dsh-client-ui-primitives` 客户端子路径与打包方式**：`0.4.0-rc.1` 根入口仅为 Cordis 宿主空桩，`lib/client.js` 采用 DSH Web 模块加载器格式。`src/ui/assistant-message.tsx` 与 `src/ui/task-card.tsx` 改为导入 `@deepseek-ai/dsh-client-ui-primitives/client`，并在 `vite.config.ts` 将该子路径别名到包导出的 `src/client/index.ts`。
4. **移除失效补丁行与更新运行时排除策略**：`src/runtime/dsh-runtime.ts` 移除已在 `0.2.2-rc.3` 下线的 `tool-working-directory` 禁用行；`scripts/runtime-file-policy.ts` 同步上游 `dsh-cua-macos` 跨平台二进制及 `koffi.lib` 排除规则。
5. **上游声明文件 `skipLibCheck`**：`@deepseek-ai/dsh-llm@0.4.0-rc.1` 的 `.d.ts` 在模块增强 `@deepseek-ai/dsh-llm/types` 的 `MessageSourceMap` 时存在重复导出冲突（TS2308），且引用了仅列于上游 `devDependencies` 的 `@deepseek-ai/dsh-package-manifest`。根 `tsconfig.json` 与 Devkit 插件模板 `tsconfig.json.txt` 对齐上游 `tsconfig.base.json` 启用 `skipLibCheck: true`，第一方严格类型检查与 typed lint 保持不变。

## 验证状态

- `npm run check:fresh`：通过（`format`、`docs`、`types`、`lint`、单元测试）。
- `npm run build`、`npm run build:plugins`：通过。
- `npm run test:devkit`：通过（1/1，包外 `npm pack`、脚手架创建、安装、`tsc` 检查与构建）。
- `node --test tests/runtime.integration.ts tests/native-approval.integration.ts tests/plugin-runtime.integration.ts`：通过（12/12）。
- `xvfb-run -a node --test tests/browser-boundary.integration.ts tests/desktop.integration.ts tests/desktop-shell.integration.ts tests/plugin-desktop.integration.ts tests/development-desktop.integration.ts tests/locale-desktop.integration.ts`：通过（7/7）。
- `npm run package:prepare`：通过（`Prepared 0.4.0-rc.1 runtime (85550 files), Electron 44.11.5/Node 24.22.3, linux/x64`）。
- `node node_modules/electron-builder/cli.js --linux dir --publish never -c.electronDist=node_modules/electron/dist` 与 `xvfb-run -a node scripts/verify-package.ts`：通过（空 `PATH` 下 16/16 随包集成测试、12 项 `app.asar` 品牌资源与 85550 个运行时文件校验全部通过）。

## 范围与限制

- 已发布的 `@guosheng_047/dsh-erp@0.1.2` 仍声明 `0.2.1-rc.3` 精确 peer，DSH `0.4.0-rc.1` 官方版本门禁会拒绝安装；遵循仓库约定不添加 `allow-version` 豁免，需待 `dsh-erp` 对齐 `0.4.0-rc.1` 并重新发布后再执行跨包联调（因此 `desktop-preview.yml` 中下载 `0.1.2` 的联调步骤预期会被门禁拦截）。
- 本机为无头 Linux x64 环境，未执行 macOS ARM64 DMG 打包、ad-hoc 签名与 `hdiutil` 挂载校验，也未执行 `DESKWORK_LIVE_MARKET=1` 与真实模型任务。
