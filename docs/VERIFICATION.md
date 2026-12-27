# 验证记录 · v0.5.2

日期：2026-12-27；Windows，DSH Desktop `0.4.0-rc.1`，profile `desktop`（v0.5.1 的 2026-12-26 记录保留在下方）。

## 自动检查（最终轮）

| 项 | 结果 |
|---|---|
| `node scripts/build.mjs` | 通过；`client.js` 63,096 bytes，946 行 |
| `node scripts/build.mjs --check`（已包含在 `npm test`） | 通过：产物与当前 src/core/styles 逐字节同步 |
| `node --check index.js` / `src/core.js` / `src/ultra.js` / `src/client.js` / `client.js` | 通过 |
| `npm test` | **31 / 31 通过**：客户端/合同 24 项，宿主 7 项 |
| package | `0.5.2`；`engines.dsh: ^0.4.0-rc.1`；`optionalDependencies` + `bundledDependencies`：`@deepseek-ai/schemastery`、`@deepseek-ai/cosmokit` |
| `npm pack --dry-run --json --ignore-scripts --cache <TEMP>` | 通过：53 文件；含 src/scripts/test 与两套 vendored runtime |
| `plugin_manager set_plugin include:dsh-codex-effort-companion enabled:true` | `applied`（最终构建 HMR） |
| `cordis_inspect Config.listConfigs name:...`（此前已验） | `status: schema`，volatile `prompt`、`ultraFlash`、`ultraFlashText` |

## 本轮审计修复（均带回归）

1. **reduced-motion 不再白屏**：CSS `.cxc-flash-text { animation:none!important; opacity:1!important; ... }`、隐藏 glow；JS `prefersReducedMotion()` 为真时不启动 1.8s flash timer。测试：matchMedia stub true、CSS 断言、effect 条件。
2. **Prompt mirror 异步拒绝**：`createPromptSync` 对 Promise rejection 安装处理器，不重复并发 push；失败保持 lastFile 旧值，下一轮 read 重试；成功记 config/file 水位。测试：先 reject 后成功，attempt 1→2、unhandledRejection 数组空、稳定后不再写。
3. **恢复 Ultra 不闪关**：useState 初值直接 `readUltraFlag(ultraKey)`；host 同步 effect 要求 `ultraMode.key === ultraKey`，不会先 POST false。页面挂载且 selection 尚未来时也跳过。代码断言。
4. **错误变高后重定位**：打开弹窗期间 ResizeObserver(card) → reposition 同一函数；resize/scroll 仍保留并 disconnect。源码断言。
5. **快捷键不劫持**：全局 open 键盘 handler 先忽略 ctrl/meta/alt；仅在无修饰键处理方向/Home/End/R/T/Esc/Tab。`window.blur` 清 drag frame 并 cancelDrag。源码断言。
6. **切模型清失败态**：selectionKey effect 清 error/lastFailedRef 并 +seq 使旧请求失效。源码断言。
7. **不再有未用依赖/字段**：client.inject 精确 4 项 slots/modelDirectories/sessions/locale；latest 移除 selection/committedIndex；drag fraction 读最新 stops，不只打开时闭包。测试 exact inject 列表、audit regression 源码断言。
8. **文档/打包一致**：README 阻力门槛修正为末段 t≈73.5% 才吸附（总行程 `1-(1-t)/u`，4停靠点约91.2%）、GET 返回 sessions 数组、阻力函数归 core；files 补 src/scripts/test；bundleDependencies 使 dry-run 实际包含 runtime。

## 性能改动（v0.5.0 起保留）

| 热路径 | 改动 |
|---|---|
| pointermove | 同帧只记最新 x，rAF 合帧一次 setState；up/cancel/blur/close/unmount 取消挂起帧且 up 用最终 x |
| 星尘/星屑 | 40 颗粒子的动画从 layout `left` 改为 `translate3d` + opacity（will-change）；删旧 cxc-ultra-drift keyframe |
| 官方行样式 | WeakMap 缓存 each button/value；静态 7 个 style + ARIA 仅写一次，拖动帧仅变化中的 backgroundImage；paintNow 只查一次按钮；erase 清 cache |
| React | 22+18 星尘、18 bloom 粒子、图标、静态 style 节点 useMemo 复用；临时“全部重新分配”已消除 |
| 文档点击 | 普通页点击只做 eligible/containment 检查 return；仅菜单触发按钮排一次 rAF；outside down 只在真 menu 内查 effort row |
| 换页挂载 | 不调用 controller.load；设置 GET 只 open=true 时且同值不 setState |
| 源码 | core.js 250 / ultra.js 97 / client.js 600 / styles.css 212 行；均低于限制；build.mjs 可 --check 防陈旧产物 |

这些是结构性优化。**没有把“性能提升 100000%”当作可证实的百分比**：本轮没有 Chrome Performance / 长时间拖动 FPS 基准，因此不能给真实倍数。已实际移除的热点是每 pointer 事件 setState、每帧 40 个粒子 layout、每帧重复 DOM 写、每页多余 store/设置请求与 40 个静态 React 节点重建。

## 文件卫生

- 目录仅保留：client/index/ultra-prompt/package/cordis.patch/icon/LICENSE/README/THIRD_PARTY_NOTICES、src、scripts、test、locale、docs(DESIGN+VERIFICATION)、node_modules(vendored schema runtime)。无旧截图/临时文件/TODO/console.log/debugger。
- 未改任何其它插件；之前对 dsh-cost-meter 的页面切换抖动仅诊断，未继续处理颜色。

## 实机与未验证边界

- 已 HMR 应用，版本/Config/提示词注入历史记录此前实机验证；v0.5.1 完成后仅做构建和自动测试，没有在真实界面再次逐项操作快捷键/blur/ResizeObserver/reduced-motion。那些是源码 + 回归断言，非实拍结论。
- 深色、窄屏、reduced-motion 的真机回归与大样本 FPS 未做；Ultra 仍只是提示词注入，不提高真实额度/token 上限。

## v0.5.2 · DSH 0.4.0-rc.1 兼容修复

- `Runtime.getVersion` 返回 `0.4.0-rc.1`；`list_bundles` 显示旧行 `incompatible-version`：`engines.dsh: >=0.3.0-rc.5 <0.3.1-0` 拒绝当前版本，`rows: []`。
- 对照 `upgrade-guide` 的 `v0.4.0-alpha.1`、`v0.4.0-alpha.2`、`v0.4.0-alpha.3` 索引；无本项目实际使用的 slot/API 破坏（timer、agentLoop、workspace、transcript 宽度、client-commands/input-trigger、Cordis `.`→`:` service key 等未使用）。
- 0.4.0-rc.1 的 `dsh-client-ui-model-selection@0.4.0-rc.1` ModelSelect.tsx 仍有 `data-model-menu`、根 `role="menu"`、两个 root `menuitem`、trigger 的 `aria-haspopup="menu"`/`title`；`conversation.input.right` 在 Slots 中 available。
- 将 `engines.dsh` 改为 `^0.4.0-rc.1`、包版本升到0.5.2，`set_bundle dsh-codex-effort-companion enabled:true` 返回 applied；随后 `list_plugins` 显示 `include:dsh-codex-effort-companion` `enabled:true`、`fiberPhase:"active"`；`Config.listConfigs` 为 `schema`；Slots occupant `codex-effort-companion` `active:true`。
- 自动测试 **31 / 31** 通过，`build.mjs --check` 通过；未在 0.4 上逐项操作所有滑条手势（runtime 激活/注册已实测）。
