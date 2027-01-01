# 验证记录 · v0.5.2

- **2026-12-31**：U1/F1 多 Conversation 归属修复（main 分支；尚未打新 tag，未包含在 v0.5.2 tag 中）— 见下节。
- **2026-12-27**：v0.5.2 与 DSH 0.4.0-rc.1 兼容修复（历史记录）。
- **2026-12-26**：v0.5.1 审计修复（历史记录）。

## 2026-12-31 · U1/F1 多 Conversation 归属修复（main 分支，尚未发版）

日期：2026-12-31；Windows，DSH Desktop `0.4.0-rc.2`，profile `desktop`。包版本仍 `0.5.2`（本轮 U1/F1 与性能改动已进入 main，尚未随现有 v0.5.2 tag 发布；不改 version/engines/Config/视觉）。

| 项 | 结果 |
|---|---|
| `node scripts/build.mjs` | 通过；`client.js` 68,489 bytes（build 报 1031 行，物理 1030 行） |
| `node scripts/build.mjs --check` | 通过：产物与当前 `src/*` 逐字节同步 |
| `node --check src/core.js` / `src/client.js` | 通过 |
| `npm test` | **33 / 33 通过**：客户端 24 + 宿主 7 + 多实例归属 2（1 项双实例交互、1 项归属解析） |
| 改动规模 | `src/core.js` 315 行（+74/-9）、`src/client.js` 620 行（+55/-35）；新增测试 365 行 + 测试壳 762 行；`package.json` 仅追加 test 脚本 |
| 运行态 | DSH Desktop `0.4.0-rc.2`；未重载/未启停插件，本轮未在共享 GUI 实机点选右侧会话 |

### 归属实现

- 归属链：`menu.id → trigger[aria-controls] → trigger.closest('[data-composer-session]') → 当前 Studio 的 sessionId`。每个 Studio 只解析自己的菜单；找不到触发器、composer 或会话标识时 fail-closed，不回退到全页第一个菜单。
- 覆盖：点击捕获、键盘处理、官方行绘制/清理、弹窗定位与菜单存活检查、外部 pointerdown、模型触发器 title 恢复、卸载清理；`paintOfficial`/`eraseOfficial`/`findModelTrigger` 都带 `sessionId`。
- 弹窗由所属 Studio 渲染，其 `controller.select`、Ultra localStorage、宿主 POST 均使用所属 `sessionId`；`section` 只按所属会话注入提示词。弹窗增加不可见 `data-cxc-session` 供测试识别。

### 回归与反向验证

- `test/studio-multi.test.mjs` 同时挂载主/侧栏两个真实 Studio（不是只测 helper）：
  - 点击任一边 effort 行只出现 **1 个 dialog**，只写所属 controller；
  - `ArrowLeft/ArrowRight/Home/End/R/T`（含失败后 T 重试）只影响弹窗所属会话；
  - pointer 拖动只写所属会话；
  - Ultra 只写所属会话的 localStorage key，POST 只带所属 `sessionId`；
  - 另一 Studio 重绘/清理不会覆盖当前官方行的渐变、Ultra 标签、`aria-controls`/`aria-expanded`；
  - 关闭弹窗释放 `aria-controls` 与键盘监听，卸载恢复官方 title；两个实例都挂载时 document click 监听诚实存在 2 个，打开一侧后 keydown 仅 1 个。
- 另测归属解析（`menuOwner`/`findOwnedMenu`/`findEffortButton`/`findModelTrigger`）与缺锚点 fail-closed。
- 用 HEAD 旧 `client.js` 临时回放同一回归：失败（侧栏 Studio 未接管自身 trigger title 处即失败，双弹窗/跨写测试在其后）；随后恢复当前构建字节并再次 `build --check` 通过。

### 未验证边界

- 没有在真实 GUI 打开右侧会话后手动点击/按键/拖动；没有刷新或重载当前插件。验收依赖最小 DOM/React 壳 + 已安装 DSH 0.4.0-rc.2 源码锚点核对，不是浏览器 E2E。
- 未改 `ultra-prompt.md`、Config、Ultra 恢复/首读同步逻辑或其它插件；`/coding`、自动续跑重启等联合场景仍按原审查报告边界看待。

### 盲审复核（2026-12-31）

- 4 名独立只读审查员分别复核硬性 bug、跨插件逻辑、提示词冲突、U1/F1 测试证据。结论：U1/F1 对不同 `sessionId` 的 Conversation 修复成立，未发现本轮新引入的 Blocker/P1；DSH `0.4.0-rc.2` 与审查员另行核对的 `0.4.0-rc.1` 源码锚点均匹配；旧构建回放可复现 title/双 dialog 失败。
- 残余 P2：归属最终只比较 `sessionId`，同一 session 出现两个 composer 时仍会双开/双写；当前内置 UI 对“主屏会话拖入自己右栏”明确拒绝（`trackSessionDrags` 的 `onScreen === id`）且默认资源去重，正常入口不可达，但公开 `openResource`/未来多实例仍是边界。测试壳是最小 DOM/React 仿真，不是真实浏览器 E2E。
- 既有非本轮问题（未修，详见工作区盲审归档 `plugin-conflict-audit/work/codex-effort-u1-blind-review.md`）：auto-resume × Ultra 内存态、Config/文件首读与并发写、Ultra 默认文案事实/团队/纪律冲突、DeepSeek 官方隐藏的 `off` 与生成中切档风险等。

### 性能复核（2026-12-31）

- 发现：U1/F1 初版让 `paintOfficial` 每帧重新解析归属；`findOwnedMenu` 还对同一菜单重复调用 `ownsMenu`，而 `menuOwner` 每次都要全页扫描 `button[aria-haspopup="menu"][aria-controls]`。这是本轮引入的可避免开销，不是旧版已有。
- 修复：`src/core.js` 新增 `MENU_OWNER_CACHE` WeakMap，按菜单缓存 trigger 与 composer session，并用 `id`/`isConnected`/`aria-controls`/当前 composer 校验缓存；`findOwnedMenu` 改为单次遍历并删去重复 `ownsMenu`。菜单首次解析仍需扫描一次，之后拖动帧为缓存读取。新增“热缓存查询只扫菜单、不扫 trigger”及“缓存随 composer 变更失效”的断言。
- 合成基准（headless Edge 159，真实 DOM；20,000 行历史 + 2 composer + 1 打开菜单 = 60,019 元素；2,500 次/组，预热 200 次，取 mean；缓存版为热缓存）：
  - 旧版按全页第一个菜单查找：约 **0.0010 ms/次**；
  - U1 未缓存归属解析：约 **0.1420 ms/次**；
  - U1 加缓存后：约 **0.0018 ms/次**（接近旧版；比未缓存降低约 98.7%）；
  - 15,019 元素页：未缓存 0.0343 ms → 缓存 0.0013 ms；19 元素空页几乎为 0。
- 基准测的是归属查询/按钮解析本身，不是完整 React 拖动帧，也不等同于真实 DSH GUI FPS（未做长时间拖动录制）；缓存后单帧归属查询已不再是可测热点。
- 本轮追加优化（均为行为不变、视觉不变）：
  - `paintOfficial` 拆分为“渐变更写”和“静态样式补写”：首帧写 8 个 style；之后渐变变化帧只写 `backgroundImage`（探针验证：首帧 8 写，渐变变化帧 1 写 `["backgroundImage"]`），未变化帧零写；
  - `onKeyDown` 先过滤修饰键与未处理键，再调用 `findEffortButton`；
  - pointerdown 缓存 rail 矩形，拖动期间 `fractionAtX` 不再每帧读 `getBoundingClientRect()`；选择/关闭/取消/失焦清缓存；
  - scroll/resize/ResizeObserver 的 `reposition` 用 rAF 合帧，事件时清 rail 缓存，cleanup 取消挂起帧；
  - 其它保持：pointermove 仅写最新 x 并由 rAF 合帧；paint 仍用 WeakMap 缓存；粒子仍走 transform/opacity 合成器路径。
- 残余低优先级项（未改，避免改变视觉/架构）：① `.cxc-fill` 的 width 与 `.cxc-knob` 的 left 仍由 `--cxc-pos` 驱动，属于既有布局成本；② 粒子/滤镜的 GPU 成本、真实 DSH 长拖动 FPS 未实测；③ 拖动中滚动/缩放时，下一次重定位最多延迟一个 rAF（并清 rail 缓存以取新几何）。

## 2026-12-27 · v0.5.2 兼容修复（历史记录）

日期：2026-12-27；Windows，DSH Desktop `0.4.0-rc.1`，profile `desktop`（v0.5.1 的 2026-12-26 记录保留在下方）。

### 自动检查（2026-12-27）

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
8. **文档/打包一致**：README 阻力门槛修正为末段 t≈73.5% 才吸附（总行程 `1-(1-t)/u`，4停靠点约91.2%）、GET 返回 sessions 数组、阻力函数归 `ultra.js`；files 补 src/scripts/test；bundleDependencies 使 dry-run 实际包含 runtime。

## 性能改动（v0.5.0 起保留）

| 热路径 | 改动 |
|---|---|
| pointermove | 同帧只记最新 x，rAF 合帧一次 setState；up/cancel/blur/close/unmount 取消挂起帧且 up 用最终 x |
| 星尘/星屑 | 40 颗粒子的动画从 layout `left` 改为 `translate3d` + opacity（will-change）；删旧 cxc-ultra-drift keyframe |
| 官方行样式 | WeakMap 缓存 each button/value；ARIA 仅在状态变化时写；静态 7 个 style 仅在首帧/样式缺失时补写，渐变变化帧只写 backgroundImage，渐变未变帧零写；paintNow 只查一次按钮；erase 清 cache |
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
