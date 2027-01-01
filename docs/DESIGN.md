# 设计与边界 · v0.5.2

## Ultra 虚拟档

`stopsFor` 从官方 `reasoning.efforts` 生成真实档位后调用 `ultraBaseFor`：仅当存在 id `max` 且不存在原生 `ultra` 时，末尾追加 `{ id:'__cxc_ultra__', name:'Ultra', ultra:true, baseId:'max' }`。没有 max 或已有原生 ultra 就不追加；原生 id 原样保留。`selectionForStop(ultra)` 仍发送 `reasoningEffort:'max'`，不伪造 wire 值。provider-default 在最左的语义与其它真实档位顺序都没变。

Ultra 的 `committedIndex` 由 `ultraActive` 决定；拖动中的 `settleIndex` 是乐观显示，失败回滚不会启用注入。`paintOfficial` 在 shown stop 为 Ultra 时把官方行右侧文本节点临时改为 `Ultra`（保留节点身份），离开时恢复官方标签；底栏仍是官方实际 max。

## 每会话状态

`ultraModeKey = sessionId + NUL + provider + NUL + model`。localStorage key `dsh-codex-effort-companion.ultra.v1` 保存启用 key 数组。选择 Ultra 成功后写入并打开；选择其它档位成功或当前 max 失效时清除；挂载/换模型按 key 恢复；外部把值改离 max 时自动撤销。30 秒心跳与 active 变化 POST 给宿主进程内 Set，页面重新挂载/heartbeat 修复宿主重启丢失的内存状态。

`.cxc-rail` 用 `applyUltraResistance(raw,stops)`：最后一段（从 Max 到 Ultra）的起点为 hinge `(ultraIndex-1)/(n-1)`；hinge 之前严格原值；hinge 到 1 用 `t^2.25` 缓入后归一化，所以单调、可逆、仍能到右边缘。末段归一化进度需达 `0.5^(1/2.25)≈73.5%` 才进入最近吸附区（原线性是 50%）；总行程门槛为 `1-(1-t)/u`。指针坐标 → fraction 都走这个函数；键盘 End/R 不经过阻力。

## 高能视觉层

参考 `wgica/dsh-codex-effort-slider-ultra@1.5.6` 的紫罗兰方向及演示视频封面，但不改 Max 的克制外观；仅 `ultra` 或拖入末段 `ultraSkin` 时加类：

- `.cxc-card.cxc-ultra`：紫色描边、外发光。
- `.cxc-rail.ultra`：呼吸能量光晕、饱和流光填充、加强的白扫光与斜向细纹、更大更亮的原星尘 + 18 颗新 `cxc-ultra-spark`，珠光白紫滑钮与扩散圆环。
- `.cxc-rail.dragging.resisting`：滑钮横向压扁为橡皮般的拉伸反馈，填充和阴影随阻力增强。
- 入场 `flash`：只有从非 Ultra 提交成功到 Ultra 才 +1；打开已 Ultra 不重播、失败不动画。标题在 1.8 秒显示 `ultraFlashText`，紫白高光由 `cxc-flash-text`（background-clip）与独立模糊 `cxc-flash-glow` 双层组成；`prefers-reduced-motion` 将时长压到 .01ms。

## 官方 Config 与文件双通道

`index.js` 导出由 `@deepseek-ai/schemastery` 生成的 `Config`（三项均 `.volatile()`）：`prompt`、`ultraFlash`、`ultraFlashText`。Config 挂载后官方插件行显示配置输入框；改值通过 Loader `_commitVolatile` 原地更新 getter，不重启。

`createPromptSync(config)` 保留 `lastConfig/lastFile/effective`：

- 初次读取以 `ultra-prompt.md`（去掉 BOM、trim）为准。
- 之后 Config 值变化 → 采纳新 Config、写回 `ultra-prompt.md`。
- 文件变化 → 采纳文件值，调用 `settings.mutate(ROW_ID,[{op:'set',path:['prompt'],value}])`（退回 `configEditor.edit`）推回官方输入框，best-effort 失败不阻断注入。
- 两边都未变 → 用上次 effective。空字符串是显式关闭注入；文件缺失回退默认句。

`mountUltraSection` 仍按 `context.agent.session.id` 命中会话集合才返回每次现读的 prompt；`interpolate:false`；异常返回空串。`createUltraHandler` GET 返回 `{sessions,promptBytes,ultraFlash,ultraFlashText}`；客户端仅取 `ultraFlash/ultraFlashText` 读显示配置，不改 prompt。POST 仅 loopback 同源（Host 必须 localhost/127.0.0.1/[::1]，Origin 同端口或 `dsh-app:`），≤4KB `{sessionId,ultra}`；`?probe` 真跑 `systemPrompt.assemble` 只回段存在/长度/非空。DSH 页面级 401 鉴权仍在其外层。

## 保留的 v0.2 行为与边界

- headless `conversation.input.right`、不新增可见按钮、model switching 全官方。
- `[data-model-menu]` 第二行 click capture 打开上方弹窗、无三角、原 272px 内部；`aria-haspopup/expanded/controls`。
- 连续 dragging 的其它档位；松手吸附；官方渐变文字；peak 双档均有星尘/抵达 bloom（进入 peak 区域触发，不再只看最末 index）。
- 官方 store 缓存投影只对 settled groups/current/report 换快照，忽略 pending；没有 busy/aria-busy 瞬态节点；卡片 overflow hidden 无 Max 滚动条。
- v0.2.2 的瞬时重绘修复未撤回；新加的 flash/ultra 状态只在落定 Ultra、拖入阻力和配置获取时更新。
- 限制：只注入提示词，不改变真实额度/窗口/团队工具可用性；已有 native ultra 的模型不附加合成效果/提示词；后台无 UI 的会话在宿主重启后要等心跳或重新挂载；其它插件若直接改 max 值且绕过本状态机，可能显示/注入不同步。

## v0.5 热路径与模块化

- 源码模块由构建脚本按 marker 内联：`src/core.js`（315 行，helper/色板/粒子/定位/官方 DOM bridge/归属缓存）、`src/ultra.js`（97 行，Ultra 状态/阻力曲线/设置桥）、`src/client.js`（620 行，React UI），`src/styles.css` 212 行，保留发布单产物。
- pointer 高频路径：window pointermove 只写 `dragXRef`，`dragFrameRef` 用 rAF 合帧，每帧最多一次 setState；pointerdown 缓存 rail `getBoundingClientRect()`，拖动帧不读取布局；scroll/resize/ResizeObserver 的重定位经 rAF 合帧并在事件时清 rail 缓存；pointerup 用当次 clientX 最终 fraction，先取消待执行帧；close/cancel/model switch/unmount 都取消并清缓存。
- 合成器路径：`.cxc-spark` / `.cxc-ultra-spark` 只动画 transform/opacity；旧的 `cxc-ultra-drift` left keyframe 已删。静态粒子节点、icon、style element 用 useMemo，避免拖动重渲染时重新分配 40 个元素。
- `paintOfficial`：WeakMap<button, cache>，缓存 row/haspopup/expanded/controls/gradient/styled；row/ARIA 仅在变化时写；渐变变化帧只写 `backgroundImage`，7 个静态 style 仅在首帧或样式缺失时补写；erase 删除 cache。
- click capture：先判断 eligible 与 target 是否在 `[data-model-menu][role=menu]` 内；只有触发按钮才在 rAF 延后一次 paint。菜单外无关点击不查询也不排程。outside pointerdown 只在真实菜单内才查 effort row。keydown 先排除修饰键和未处理键，再校验归属。
- 文件卫生：无旧截图 assets、无调试输出；host 保留可选的 Config/file sync 与只读 probe。

## v0.5.1 审计修复

- reduced-motion：CSS 强制 `.cxc-flash-text` 静态可见、隐藏 glow，JS `prefersReducedMotion()` 下不启动 flash。
- Prompt mirror：异步 settings/configEditor 回填接 rejection，不产生 unhandledRejection；失败保持未同步以便下一轮重试，成功后记录 config/file 水位，pending 期间不重复提交。
- Ultra 恢复：`useState` 初值直接读 localStorage；host 同步只在 `ultraMode.key === ultraKey` 后发一次，不会先 false 清掉宿主。
- 定位：打开期间 ResizeObserver(card) 跟错误状态增高；Esc/Tab 之外忽略 Ctrl/Cmd/Alt；`window.blur` 取消拖拽。
- 失败状态：selectionKey 变更新增 seq、清 error/lastFailedRef（旧重试请求失效）。重试快捷键 T，reset R 带 `aria-keyshortcuts`。
- 依赖/死字段：client inject 仅 4 个实际服务；latest 移除 selection/committedIndex；拖动始终读 latest stops。
- 打包：files 含 src/scripts/test；optionalDependencies + bundledDependencies 包含 schemastery/cosmokit；`npm pack --dry-run` 53 项、含两套 runtime。

## v0.5.2 · DSH 0.4.0-rc.1 兼容

- 运行版本从 0.3.0-rc.5 升至 0.4.0-rc.1；旧 engines `>=0.3.0-rc.5 <0.3.1-0` 的 upper bound 是唯一拒绝原因，改为 `^0.4.0-rc.1`（含后续 0.4.x，不含 0.5）。
- 阅读已安装 0.4.0-rc.1 的 upgrade-guide v0.4.0-alpha.1/2/3：清单中的 Cordis service key/timer/agentLoop/workspace/transcript-width/client commands 等改动不触及本插件实际 surfaces。
- 0.4 的 ModelSelect 仍有根 `[data-model-menu]`、`role="menu"`、前两个根 `menuitem`、第二个内的 span 值；trigger 仍有 `aria-haspopup="menu"`/`title`。`conversation.input.right` slot 仍存在、scope=session、registration shape 不变。
- `systemPrompt.section/getSectionOrder`、`webServer.register` 签名未变；Config schema、client slot occupant 在 0.4 上实测 active。

## 2026-12-31 · U1/F1 多 Conversation 归属隔离

- 背景：DSH 右侧栏可打开另一个根会话或 continuable 子代理聊天，主/侧栏 Conversation 会各挂一个 Studio；旧实现假设全页只有一个 effort 菜单，两个 Studio 会同时拦截同一行、双写按键、双画官方行。
- 归属边界：DSH `InputBar` 的 composer 卡片带 `[data-composer-session]`；`ModelSelect` 的触发器带 `aria-controls` 指向打开菜单的 `id`。因此先由 `menu.id` 找到唯一的 `trigger[aria-controls]`，再取其最近的 `[data-composer-session]`，与 Studio 的 `sessionId` 精确比较。
- 过滤面：click capture、键盘处理、官方行 `paintOfficial`/`eraseOfficial`、重新定位与菜单存活守卫、外部 pointerdown、模型触发器 `title` 抑制/恢复、卸载清理。找不到归属或菜单结构不符合时 fail-closed，不回退到全页第一个菜单。
- 交互归属：只有所属 Studio 会打开弹窗；其 `controller`、Ultra localStorage key、宿主 POST 都沿用该 `sessionId`。弹窗 `data-cxc-session` 仅作为不可见的归属标识，供测试和诊断使用。
- 热路径：`menuOwner` 用模块级 `WeakMap<menu, {id, trigger, session}>` 缓存归属；读取时校验菜单 id、trigger 仍连接、`aria-controls` 与当前 composer session，失配则重算/失效。`findOwnedMenu` 只遍历一次菜单并直接返回首个 owned 结果，避免重复解析；每个打开的菜单首帧扫描一次，后续拖动帧为缓存读取。
- 单 Conversation：仍通过同一个官方 DOM 锚点接管，未改样式、布局、组件结构或模型菜单行为。新增 `test/studio-multi.test.mjs` 以两个真实 Studio 实例实挂验证；`test/studio-harness.mjs` 是零依赖测试 DOM/React 壳。
