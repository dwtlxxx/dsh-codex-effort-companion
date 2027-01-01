# Codex effort studio · v0.5.2

增强 DSH 官方「推理等级」行：连续弹力滑条、同步渐变值，在条件满足时追加可选的 **Ultra** 档，并为它提供独占高能特效、进入阻力与可编辑的注入指令。

## 安装

```powershell
git clone https://github.com/dwtlxxx/dsh-codex-effort-companion.git
```

DSH Desktop → 插件 → 添加插件，选择克隆下来的目录并启用。仓库已包含用于官方配置表单的 MIT schema 运行时，不需要联网安装依赖。

## 修改接口：官方插件列表 → 本插件 → 配置

`index.js` 导出了 DSH 的 `Config` schema。插件管理页这一行现在有可编辑配置，保存即写入本 profile 的插件配置（volatile，下一轮生效，不重装/不重启）：

| 字段 | 默认 | 作用 |
|---|---|---|
| `prompt` | 默认 Ultra 指令 | Ultra 开启时折进该会话系统提示词；留空 = 只写回 max，不注入 |
| `ultraFlash` | `true` | 到达 Ultra 时播放扫光文字特效 |
| `ultraFlashText` | `更快消耗使用额度` | 到达特效文字；留空回退默认 |

`prompt` 同时与插件根目录的 [`ultra-prompt.md`](ultra-prompt.md) 双向同步：在官方插件页改了会写回该文件；直接编辑该文件也会在下一次读取时推送回官方配置输入框。无论改哪边，下一次模型装配就生效。文件缺失/读错会回退源码内置默认句。

这里的“无限 token + 子智能体”是注入指令，**不会实际提高账号额度、上下文窗口或 token 上限，也不安装/启用官方没有的团队工具**；它只是让模型按这段文字行动。注入只进入系统提示词，不改历史消息。

## Ultra 档

- **只有真实 `max` 且没有官方原生 `ultra` 时出现**；没有 max 或已有原生 ultra 的模型不追加、不覆盖。真实档位、provider-default 顺序与 wire 值不变。
- Ultra 写入的仍是模型真实的 `max`，不伪造等级。Max 与 Ultra 都是峰值外观，但 Ultra 有额外效果。
- 状态按 `session + provider + model` 存在 localStorage；同步给宿主进程内 Set，30 秒心跳和页面重新挂载时会重报。选择其它档位/失去资格时自动撤回。
- 官方行右侧在 Ultra 时显示 `Ultra`，底栏由官方继续显示实际 wire 值；切回 Max/其它档位恢复官方标签。

### Ultra 特效

参考了 [dsh-codex-effort-slider-ultra](https://github.com/wgica/dsh-codex-effort-slider-ultra) 与 [wgic 的演示视频](https://www.bilibili.com/video/BV1Zjxb65EKa/) 的紫色高能方向，同时保留 v0.1 的原卡片骨架：

- 卡片紫色描边与柔和外发光；轨道外围呼吸式能量光晕，填充更饱和的深紫→亮紫→淡紫流光。
- 更强的白色扫光、斜向能量细纹、原有 22 颗星尘在 Ultra 更亮更快，另追加 18 颗小星屑；滑钮变成珠光白紫，外圈有扩散光环。
- 从 Max 拉入 Ultra 时，滑钮被拉宽压扁，能量辉光随阻力增强。
- **到达 Ultra**（从别的档位落定，不是打开已在 Ultra 的浮窗）时，标题短暂换成参考视频里的「更快消耗使用额度」：**11px** 小字、紫白高光从左到右扫过、独立柔光层，约 1.8 秒后回到 `Ultra`。文字与开关由上面的官方 `Config` 管理；关闭后只保留常驻能量层。
- 到达粒子（bloom）的圆心跟随当前滑钮位置，不再写死在轨道最右端；停在 Max 时只在 Max 胶囊处绽放，不会偏到 Ultra。
- 底部官方模型触发按钮（`1214 DeepSeek-V4.1-Flash Max`）不再弹出浏览器/Windows 原生 `title` 提示框；只移除视觉 `title`，官方 `aria-label`、点击与菜单逻辑不动，离开本组件时恢复。
- 页面切换的挂载清理：不再额外调用官方 `controller.load()` 写 store；特效配置 GET 只在弹窗打开时进行并跳过相同值的 state 更新。浮窗关闭时本插件不占布局，也不做可见 UI 的挂载改动。

### 拖入阻力

从 Max 往 Ultra 的最后一段不再线性跟手：指针越过 Max 后先压缩末段进度，`applyUltraResistance` 用 `t^2.25` 的单调缓入曲线让滑钮只挪一小段、辉光逐渐变强；到最右边缘才到 Ultra。以末段归一化行程 `t` 计，需拉到约 `0.5^(1/2.25) ≈ 73.5%` 才会被吸附成 Ultra（线性时是 50%）；总行程门槛是 `1-(1-t)/u`（`u` 为 Ultra 的索引，即档位数-1），例如 4 停靠点约 91.2%、5 停靠点约 93.4%。往回拖没有方向滞回，真实档位（Max 及以下）仍是原线性 1:1。

## 宿主注入与安全

- 宿主在 `systemPrompt.section({ name: 'dsh-codex-effort-companion:ultra', order: getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX'), interpolate:false, text(context) })` 中按 `context.agent.session.id` 条件附加提示词；不在 Ultra、文件为空、异常时返回 `''`。已有会话中该段进入与退出会走 DSH 的 systemUpdates。
- `POST /dsh-codex-effort-companion/ultra` 仅接受回环 Host + 同源 Origin（或 Electron `dsh-app:`），JSON ≤4 KB，同步 `{sessionId,ultra}`。GET 返回 `sessions` 数组、`promptBytes` 与特效配置；`?probe=<sessionId>` 走真实装配只报告段是否存在/长度/有无文本。
- schema 依赖 `@deepseek-ai/schemastery`（MIT，vendored optionalDependency）；若缺失则 Config 为 undefined，不出现表单但文件注入/滑条仍可用（fail-open）。
- 必需宿主服务缺失不阻断滑条；不新增可见入口、不改官方模型行结构，不替换模型选择。

## v0.5 性能与精简

- **拖动限帧**：`pointermove` 只记最新 x，用 `requestAnimationFrame` 每帧最多一次 state 更新；抬起/取消/关闭时同步 flush 最后一帧并取消挂起 rAF，最终值不丢。
- **粒子走合成器**：22 颗星尘 + 18 颗 Ultra 星屑从动画 `left`（触发 layout）改为 `transform: translate3d` + opacity，并加 `will-change`，不再每帧重排轨道。
- **减少 DOM 写入**：`paintOfficial` 用 WeakMap 缓存每行已写属性；ARIA 仅在打开/关闭状态变化时写。渐变变化帧只写 `backgroundImage`，静态 7 个 style 仅在首帧/样式缺失时补写（渐变未变帧零写入）；退出时清缓存与内联样式。
- **减少 React 分配**：星尘/星屑/抵达粒子元素、图标、静态 `<style>` 按实例 `useMemo` 复用，拖动时不再每帧重建 40 个静态节点。
- **文档点击早退**：无菜单时普通点击不再查官方菜单/排 rAF；只有点带 `aria-haspopup=menu` 的触发按钮才延后画一次。
- **换页安静**：挂载不主动 load 官方 store；设置 GET 只在打开时请求，同值不 setState。
- **归属与拖动热路径（U1/F1 后）**：`menuOwner` 用 WeakMap 缓存 trigger/owner；pointerdown 缓存 rail rect，拖动帧不读 `getBoundingClientRect()`；scroll/resize/ResizeObserver 重定位用 rAF 合帧；键盘先过滤修饰键与未处理键，再做归属查询。
- **源码拆分**：`core.js` 315 行（色板/选择/装饰/官方行桥/归属缓存）、`ultra.js` 97 行（Ultra 状态/阻力曲线/设置桥）、`client.js` 620 行（React UI）、`styles.css` 212 行；构建内联为单产物 68,489 bytes（build 报 1031 行，物理 1030 行）。当前 `docs/` 只留两份文档，未引用的旧截图已移走。
- **审计收尾**：reduced-motion 下显示静态可见的扫光文字且不启动 1.8s 计时；文件→配置回填的 Promise 拒绝被捕获并在下一轮重试、不再 unhandledRejection；已存 Ultra 的会话恢复时不再先 POST 一次 false；错误文字撑高卡片时用 ResizeObserver 重新定位；Ctrl/Cmd/Alt 不再被快捷键劫持；窗口失焦/pointercancel 会取消拖拽；切模型会清掉失败态和旧 seq；移除未使用的 remote 注入与 latest 字段；拖拽始终读最新 stops。

## 兼容与验证

- 包 **0.5.2**，当前针对已安装 DSH Desktop `0.4.0-rc.2` 的源码与自动测试验证（未做真实 GUI E2E），`engines.dsh: ^0.4.0-rc.1`。
- v0.5.2 兼容性更新：旧 `engines.dsh` 上限拒绝了 0.4.0-rc.1；对照 0.4.0-alpha.1/2/3 升级指南，本插件使用的 slot、systemPrompt、webServer、模型菜单 DOM 钩子均保留。重载后插件 fiber `active`、Config 为 `schema`、客户端 `conversation.input.right` occupant `active:true`。
- **U1/F1 多 Conversation 归属修复（2026-12-31，main 分支；尚未打新 tag，未包含在 v0.5.2 tag 中）**：按 `menu.id → trigger[aria-controls] → closest('[data-composer-session]') → sessionId` 解析菜单归属；点击、键盘、指针、Ultra 同步、官方行绘制/ARIA 与模型触发器 title 均只作用于所属会话；无法解析归属时 fail-closed，不再回退到全页第一个菜单。归属解析按 menu 做 WeakMap 缓存，拖动帧不重复扫描 trigger；同时完成拖动热路径优化（渐变帧只写 backgroundImage、rail rect 缓存、重定位 rAF 合帧、键盘早退）。详见 [docs/DESIGN.md](docs/DESIGN.md) 与 [docs/VERIFICATION.md](docs/VERIFICATION.md)。
- `npm test`：先 `scripts/build.mjs --check` 验证产物不陈旧，再 **33 / 33** 通过（客户端 24 + 宿主 7 + 多实例归属 2；其中 1 项真实挂载两个 Studio，1 项测归属解析与热缓存）；`client.js` 68,489 bytes / 1031 行（build 口径）。
- 官方 Config 已被运行中的 `cordis_inspect` 识别为 `schema`（三项 volatile）；插件版本 HMR 应用成功。
- v0.3 期间确实观察到宿主 Ultra section 进入当前会话，离开 Ultra 后 DSH 提示该 section 的 earlier instructions 不再适用，说明条件注入/撤回路径工作。
- 这轮 v0.4 的最终视觉/阻力没有实机拖动截图：当时 DSH 窗口正在被另一会话的 UI 测试/费用面板使用，不能干扰。特效和阻力由构建、CSS/源码检查与纯函数测试确认；实际观感以你那边加载结果为准。
- 深色、窄屏、reduced-motion 未重新实机回归；未知其它修改同一 max 值的插件可能绕过本插件的状态机。

## 文件

- `index.js`：官方 `Config`、提示词双向同步、systemPrompt section、同源 HTTP 桥与探针。
- `ultra-prompt.md`：可直接编辑的注入文本（与插件页 `prompt` 同步）。
- `src/core.js`：色板/插值/档位/粒子公式、原美术图标、定位、官方行 DOM 桥与元数据缓存。
- `src/ultra.js`：Ultra 条件与阻力曲线、状态持久化、同源 POST、官方配置读取、reduced-motion 探测。
- `src/client.js`、`src/styles.css`：UI 状态机、滑条、原美术、Ultra 特效与抵达扫光；`client.js` 为构建产物。
- `test/contract.test.mjs`、`test/host.test.mjs`：客户端/宿主合同与回归测试。
- `test/studio-multi.test.mjs`、`test/studio-harness.mjs`：双 Studio 实挂回归与无依赖测试 DOM/React 壳。

```powershell
node scripts/build.mjs   # src/client.js + src/core.js + src/ultra.js + src/styles.css -> client.js
npm test                 # --check 产物 + 24 client + 7 host + 2 studio-multi
```

## 许可

MIT。原始色板/星尘数学来自 `ABING1111/dsh-codex-model-effort-selector@9f969c62`；Ultra 语义与扫光文字参考 `wgica/dsh-codex-effort-slider-ultra@1.5.6`（MIT，上游 `Microqian2th/dsh-codex-effort-slider`）；`@deepseek-ai/schemastery` 与 `@deepseek-ai/cosmokit` 为 DSH 生态 MIT 依赖。详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 与 [LICENSE](LICENSE)。
