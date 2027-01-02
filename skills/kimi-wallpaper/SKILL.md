---
name: kimi-wallpaper
description: 给 Kimi Code 换背景图：设置本地图片或内置渐变，调整透明度/模糊/遮罩/面板透明度，开关主界面会话统计与 Kimi 会员配额页面，排查壁纸或统计不显示、客户端更新后丢失的问题。
---

# Kimi 壁纸

这个插件把壁纸铺在 **Kimi Code 页面本身**的最底层，不是独立窗口。主聊天区保持透明，侧栏、聊天头部和右侧面板改成半透明，所以壁纸能透出来，文字仍然可读。插件提供 skill / command / hook；页内脚本由 `install` 命令写入 Kimi Code 的 `resources/desktop-dist`。

## 快速命令

插件根目录：`$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper`（Windows 上通常是 `C:\Users\<你>\.kimi-code\plugins\managed\kimi-wallpaper`）。

```bash
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" install   # 安装/更新页内壁纸，并启动自动修复
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" remove    # 移除注入，并关闭自动修复
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" status    # 注入、当前壁纸、自动修复
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" set "D:\Pictures\wall.jpg" --dim 0.45
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" preset midnight
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" config --glass 0.7 --blur 6
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" config --stats off   # 关闭主界面统计页面
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" reset     # 恢复默认极光渐变
node "$KIMI_CODE_HOME/plugins/managed/kimi-wallpaper/lib/cli.mjs" doctor    # 逐项自检
```

安装或更新页内脚本后，页面 HTML 只在窗口创建/刷新时读取：可以打开 **设置 → 壁纸 → 重新加载** 立即刷新，或**完整退出并重新打开 Kimi Code**。Kimi Code 1.6.0 里 `Ctrl+R` 在内嵌浏览器打开时只刷新浏览器页，不再保证刷新主界面。SessionStart hook 会静默确保注入存在，但同样要页面刷新才生效。

## 三种换图方式

1. **CLI 设置本地图片**：`set <图片路径>`。图片会复制到 `$KIMI_CODE_HOME/wallpaper/wallpaper.<ext>`，再同步到页面的 `assets/kimi-wallpaper/`。支持 png / jpg / jpeg / webp / gif / avif / bmp。
2. **设置 › 壁纸**：打开 Kimi Code 设置，左侧导航底部（“已归档的会话”下面）有“壁纸”页签。可以选本地图片、切换内置渐变、调整铺放方式/对齐、调透明度/模糊/遮罩/面板透明度，还可以开关“悬浮提示跟随主题”（鼠标悬停气泡改用半透明毛玻璃背景）。页内选的图片存在浏览器 IndexedDB 里，不上传、不写磁盘；切换过渐变后点“本地图片”可以切回。代码块、文件变更卡、进度卡、输入框和用户气泡会显示为半透明卡片，带边框和轻阴影；输入框上方使用 CSS 渐变遮罩，聊天文字会在输入框上方淡出。项目列表、下拉菜单、上下文用量菜单（`.ctx-card`）等弹出层保留约 80% 主题底色和 20px 模糊，亮壁纸上也能读清；`+` / `@` / `/` 菜单打开时输入框容器会临时暂停自身的模糊，避免 backdrop root 挡住菜单的毛玻璃；上下文用量菜单 `.ctx-card` 不关闭输入框模糊，由 `kimi-token-usage` 的 `#ktu-native-backdrop` 模糊垫层提供背景。
3. **内置渐变**：`preset aurora|sunset|midnight|forest|paper|none`。`none` 会关闭壁纸层，恢复 Kimi Code 原背景。

壁纸页的改动保存在 `localStorage['kimi-wallpaper.settings.v1']`，优先级高于 CLI 写的 `config.json`。如果选过“本地图片”，CLI 的 `set` 不会自动覆盖它；在壁纸页点“用插件图片”即可切回 CLI 配置。

## 主界面统计页面

新会话主界面会在 Logo 和输入框上方显示半透明毛玻璃统计卡片，显示时自动把 KIMI Code Logo 与输入框下移让位；在 **设置 → 壁纸 → 统计页面 → 主界面统计页面** 开关（或用 CLI `config --stats on|off`）。

- **概览**：会话数（当前 / 历史）、消息数、Token 总量（主会话 / 子代理占比）、活跃天数、缓存命中率、最常用模型，随顶部范围切换的用量图（`全部` 为升级版近 30 周日历热力图：带周几/月份坐标轴、右上角动态“峰值单日”读数、进入或从对话切回主页时的粒子扫光入场动效、OKLab 连续色彩插值与 12 组渐变配色（在 设置 → 壁纸 → 统计页面 → 热力图渐变 切换，含 10 组电影胶片渐变 + 星云霓虹 + 冰川原蓝），悬停时聚焦高亮单格、淡化其余格子并弹出接入原生 `.ui-tip-surface` 的详情卡，包含均值倍率/周几均值/该周日均/活跃日排名；`30天` / `7天` 为同步配色的每日 Token 用量柱状图）、参考书换算（内置 293 本中外书目，每次从折算册数最小倍数 2 倍以内的较长书目中随机选一本，悬停可看每本约多少 tokens）和等价 API 价格（USD）；可按项目、全部 / 30天 / 7天、含历史筛选。点击日期弹出“当日模型排行”（当日总量、消息数、等价价格、各模型排名/占比/进度条），点击空白、关闭按钮、Esc 或滚动页面收起。
- **展开/收起**：三个标签页都可展开，展开/收起采用两阶段过渡：先拉伸宽度，再用 FLIP 平移筛选控件/展开按钮/主内容并同步高度与侧栏滑入滑出（首帧不跳动），始终启用；展开宽度自动对齐下方聊天输入栏，宽度足够时左右边缘一致。“概览”展开后变为左侧统计、右侧“实时配额”分栏，可点“同步”刷新配额或“详情 ›”跳到模型配额页；更窄窗口自动堆叠。
- **模型**：模型 Token 堆叠柱状图（悬停看明细与等价价格）和模型列表（输入 / 输出 / 缓存命中率 / 等价 API 价格 / 占比），前 6 个可展开。
- **等价 API 价格**：按普通输入 / 输出 / 缓存读取 / 缓存写入分别计价，只统计已匹配到价格的模型；未收录模型会在页脚/悬停提示标出且不计入总额。价格库来自插件内置的 `models.dev` 快照 `lib/pricing-db.json`，首次运行会复制到 `~/.kimi-code/wallpaper/pricing-db.json`，可直接编辑 `models` 添加或覆盖模型单价（USD / 每 100 万 tokens；`cache_read` / `cache_write` 缺失时回退输入价），下次统计刷新（最多约 20 秒）生效；只使用基础档位价格，不算超长上下文阶梯价。
- **模型配额**：只显示 Kimi 自带会员配额：5 小时窗口、周配额、本月总量、本月代码额度（接口返回时）及重置倒计时，支持“立即刷新额度与配额”。未登录、未开通会员、接口无数据或版本不支持时显示友好空状态与重试按钮，不展示技术报错。
- 数据来自本机 `~/.kimi-code/sessions/` 已保存会话的主代理 + 子代理日志；`lib/stats.mjs` 生成 `assets/kimi-wallpaper/stats.json`（内含解析后的 `pricing.models` 单价与每次用量的缓存写入 token），`lib/pricing.mjs` 负责读取本地价格库并匹配模型，看门狗监听会话日志变化自动刷新。会员配额由页面同源读取 `/api/v1/oauth/usage`（旧版客户端回退根路径 `/oauth/usage`），不展示第三方模型，不打印凭据。
- 排查：
  - 统计卡片不显示：先确认“设置 → 壁纸 → 统计页面”开关开启；`status` 查看注入和看门狗；确认 `assets/kimi-wallpaper/stats.json` 存在（`install` 会生成）。
  - 配额显示未登录：先在 Kimi Code 里登录，再在“模型配额”页点“立即刷新额度与配额”或空状态里的“登录后重试”。
  - 配额显示未开通会员/暂无配额：属于正常空状态，只影响会员配额展示，会话统计与模型用量仍可用；开通会员后点“重新检查”。
  - 数字没有及时更新：等待看门狗监听刷新或重新打开新会话主界面；`install` 可立即重算统计素材。

## 参数

`set` 和 `config` 支持：

| 参数 | 范围 | 说明 |
| --- | --- | --- |
| `--fit` | `cover` / `contain` / `tile` | 铺满 / 完整显示 / 平铺 |
| `--position` | `center` / `top` / `bottom` / `left` / `right` | 图片对齐位置；图片被裁切时可把主体移到主区 |
| `--opacity` | 0–1 | 壁纸本身透明度 |
| `--blur` | 0–32 | 壁纸模糊像素 |
| `--dim` | 0–0.9 | 主题色遮罩强度，越大文字越清楚 |
| `--glass` | 0–0.95 | 侧栏/面板的透明度，越大面板越透明 |
| `--tips` | `on` / `off` | 鼠标悬停提示气泡是否跟随主题改成半透明毛玻璃 |
| `--stats` | `on` / `off` | 新会话主界面是否显示统计页面 |
| `--heatmap-theme` | 12 组内置渐变 ID | 统计热力图与每日柱图渐变配色（默认 `california-haze`） |

默认值：`cover`、`center`、`1`、`0`、`0.35`、`0.6`、`on`。

## 自动修复（Kimi Code 更新）

`install` 会拉起一个常驻的 Node 看门狗（`lib/watch.mjs`），用 `fs.watch` 监听 `desktop-dist`/`index.html` 并在变化后立即检查，另每 **20 秒**兜底一次：

- `desktop-dist/index.html` 里的注入标记是否还在；
- `assets/kimi-wallpaper/kimi-wallpaper.js` 是否与当前插件源码一致；
- `assets/kimi-wallpaper/config.json` 是否与数据目录一致；
- 配置里的图片是否还在。

Kimi Code 更新会替换 `desktop-dist` 并很快重启客户端。看门狗在安装器写入 `index.html` 时就补注入，尽量赶在新窗口加载页面前完成；如果被覆盖会再次触发。检测到更新安装器运行时，只在 `index.html` 完整（有 `</html>` 和脚本标签）时写入，避免写入半截文件。插件升级、脚本过期、文件误删也会自动修。更新器和客户端启动之间的窗口只有几秒，如果壁纸没出现，先 `status`，再用设置页的“重新加载”或完整重启。

状态和日志：

- `$KIMI_CODE_HOME/wallpaper/watch.json`：`pid`、`lastCheckAt`、`lastAction`、`lastError`。
- `$KIMI_CODE_HOME/wallpaper/watch.log`：每次修复/错误的记录。
- `$KIMI_CODE_HOME/wallpaper/inpage-disabled.json`：`remove` 写入的关闭标记；`install` 删除它。

`remove` 会先关闭自动修复再删注入，避免“刚删掉又被装回来”；`install` 重新开启。

**限制**：自动修复以当前用户权限运行，不能自行提权。如果 Kimi Code 装在只读/需要管理员权限的目录，更新后需要用管理员身份运行一次 `install`。

## 排查

- **设置里没有“壁纸”页签/壁纸没变化**：先 `status`。`installed=false` 就 `install`，然后打开设置 → 壁纸点“重新加载”，或完整重启 Kimi Code。1.6.0 的 Ctrl+R 可能只刷新内嵌浏览器。确认 Kimi Code 安装目录可写；如果提示没有权限，用管理员身份运行一次 `install`。
- **Kimi Code 更新后消失**：先看 `status` 的“自动修复”和“最近检查”。如果看门狗没运行，`install` 会重启它；如果目录需要管理员权限，用管理员身份执行。
- **壁纸太花、文字看不清**：在面板里调高“主题遮罩”或“面板透明度”，也可以 `config --dim 0.5 --glass 0.75`。
- **图片没显示**：确认 `set` 的路径存在且是支持的格式；`doctor` 会检查配置里的图片是否还在。页内选的图片如果被浏览器清掉 IndexedDB，会回退到插件图片或渐变。如果只有某一块区域没透出壁纸，在页面里按 `Ctrl+Shift+W` 打开诊断面板，它会列出该区域中心元素的逐级背景/滤镜/层级；把结果或截图发给助手即可定位选择器。
- **想恢复原背景**：`preset none`；想彻底移除注入用 `remove`，再重启 Kimi Code。
- **想彻底卸载插件**：先 `remove`，重启 Kimi Code，再用 `/plugins remove kimi-wallpaper`。

## 边界

- 只修改 `resources/desktop-dist/index.html` 里一段带标记的 `<script>`，并把素材放到 `resources/desktop-dist/assets/kimi-wallpaper/`；不改 `app.asar`，不改可执行文件。
- 自动修复只在本机运行，只读写 Kimi Code 安装目录和 `$KIMI_CODE_HOME/wallpaper/`，不联网。
- 页内脚本只请求同源的 `/assets/kimi-wallpaper/config.json`、`stats.json`、配置里的图片和 `/api/v1/oauth/usage`、`/api/v1/oauth/userinfo`（旧版客户端回退根路径）；“模型配额”页使用当前页面登录态令牌请求同源接口，不向第三方发送数据，不在界面输出 token。
- 壁纸页通过给设置弹窗追加一个“壁纸”页签工作，复用 Kimi Code 自己的分组卡片、开关、分段控件和按钮；关闭设置后自动清理，不影响页面其他区域。
