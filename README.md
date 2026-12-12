# 澄 Lumen — CF-Server-Monitor 第三方主题

拟态流体毛玻璃探针主题：通透、多层景深、原生质感。真 `backdrop-filter` 玻璃（轻透 / 标准 / 深邃三档）、流体背景、自定义背景与配色。

## 分支与构建（四分支，与 CFSM-SAO 相同）

| 分支 | 用途 | 谁写入 |
| --- | --- | --- |
| `main` | 正式版源码 | 手动提交 / 合并 preview |
| `preview` | 测试版源码 | 手动提交 |
| `dist` | 正式版产物（根目录 `index.html` + `assets/`） | GitHub Actions 自动 |
| `dist-preview` | 测试版产物（根目录 `index.html` + `assets/`） | GitHub Actions 自动 |

`.github/workflows/build-theme.yml`：push 到 `main` 时构建（`bash tools/build.sh`）并把 `dist/` 内容发布到 `dist` 分支根目录；push 到 `preview` 时发布到 `dist-preview`。产物分支不存在会自动创建，存在则追加提交（不强推）。提交信息含源分支与源 SHA。

**不要手动修改 `dist` / `dist-preview` 分支**，改了也会被下一次构建覆盖。源码分支不提交 `dist/` 目录（已 `.gitignore`，Actions 构建时生成）；本地 `npm run build` 生成的 `dist/` 仅供本地 mock 测试。

### 测试流程

1. 改代码提交到 `preview` 分支。
2. 等 GitHub Actions 跑完（仓库 Actions 页看 `Build theme` 变绿，`dist-preview` 分支出现新提交）。
3. CF-Server-Monitor 后台自定义主题填测试地址验证：

   ```
   https://github.com/gg949/CFSM-Lumen/tree/dist-preview
   ```

4. 测试通过后把 `preview` 合并到 `main`，Actions 自动更新 `dist`，后台正式地址：

   ```
   https://github.com/gg949/CFSM-Lumen/tree/dist
   ```

锁定某个测好的版本：把地址里的分支名换成产物分支上那个构建提交的 40 位 SHA，例如 `https://github.com/gg949/CFSM-Lumen/tree/<SHA>`（注意是 `dist` / `dist-preview` 上的构建提交，不是源码分支提交；锁版后不会跟随更新，需手动换 SHA）。

## 安装（建仓）

产物仅 `index.html` + `assets/`，符合官方 theme-develop.md 约定，无外部 CDN 依赖，系统字体栈。

1. 在 GitHub 建仓库 `gg949/CFSM-Lumen`（Public，不要勾初始化 README），把源码包解压后的文件全部上传到 `main` 分支（`dist/` 不用传，已忽略；`.github/` 必须传，网页上传时注意隐藏文件夹别漏）。
2. 仓库 Settings → Actions → General → Workflow permissions 选 **Read and write permissions** 并保存（否则 Actions 没法推产物分支）。
3. 从 `main` 建 `preview` 分支（分支下拉框输入 `preview` 创建）。`dist` / `dist-preview` 不用建，Actions 首跑自动创建。
4. 等 Actions 首跑完成，CF-Server-Monitor 后台 → 主题设置 / 自定义主题填上面的 `tree/dist`（正式）或 `tree/dist-preview`（测试）地址，保存并启用，刷新首页。管理员登录后在主题右上角「主题设置」里调整外观，保存即对所有访客生效。


## 功能

- 首页：站点标题胶囊（读后台 `site_title`）、WS 实时状态、暂停/立即刷新；顶部四卡 在线服务器 / 实时带宽 / 活跃进程·活跃连接 / 资产概览
- 地区分类：洲分段 + 国家胶囊（旗帜 `/flags/<code>.svg`），状态/搜索/标签/排序叠加筛选
- 排序：默认 / CPU / 延迟 / 到期 / 实时网速 / 累积流量，再点同项翻转方向（文案仅名称+箭头）
- 卡片：旗帜在名称前、固定两行 meta、指标条（≥85% 转红）、剩余流量同行 + 18 段光谱条、延迟三线路并列（可切单线路）、点线路名切换（管理员可改每台机器线路名，访客可见不可改）、延迟满格分段状态条 + 丢包斜纹、紧凑列表
- 配色：经典标准 / EVA 初号机 / 命运石之门 / 云雾抹茶（CFSM-SAO 原值，四组独立颜色）+ 自定义 15 取色器
- 自定义背景：预设流体（极光 / 晚霞 / 海洋 / 森林 / 灰调）/ 自定义双色或纯色 / 图片 URL / 本地上传（dataURL）；模糊/遮罩/饱和滑杆带数值与恢复默认（6px · 18% · 110%）
- 字体颜色：主 / 次级 / 弱文字色取色器 + 文字明暗滑杆（整体变深/变浅），带恢复默认；不改跟随明暗自动适配，换背景图后文字看不清时调
- 详情页 `/#/server/:id`：系统/资源/网络三列、负载|Ping 双页、实时–7 天范围、3×2 图表、Ping 多线图（8 槽）、悬停十字 tooltip
- 资产详情：剩余价值/月均/到期汇总、CNY/USD/EUR、防窥打码；管理员可关访客可见
- 标签三档：不显示（默认）/ 仅卡片 / 全部显示
- 明暗跟随后台 `preferred_theme` 可手动覆盖；`prefers-reduced-motion` / `prefers-reduced-transparency` 降级；无 backdrop-filter 回退半透明实底
- 私有站 JWT、Turnstile、WS 订阅过滤/可见性重连/超时确认、错误态不静默跳转

## theme_options 结构

管理员保存经 `POST /api/theme_options` 写入，访客偏好存 localStorage（`cfsm_lumen_local`）。

```jsonc
{
  "material": "light|standard|deep",
  "appearance": "auto|light|dark",
  "bgMode": "preset|color|image", "bgPreset": "aurora|sunset|ocean|forest|mono",
  "bgColor1": "#4f8ff7", "bgColor2": "#9b6ff2", "bgSolid": false,
  "bgUrl": "https://… 或 dataURL（上传图注意体积）",
  "bgBlur": 6, "bgMask": 18, "bgSat": 110,   // 背景模糊/遮罩/饱和，默认 6/18/110
  "textInk": "", "textMut": "", "textWeak": "",  // 主/次级/弱文字色，空=跟随明暗
  "textToneInk/Mut/Weak 三档独立明暗": 0,                            // 文字明暗 -50(更深)..50(更浅)，0=原样
  "colorScheme": "classic|eva|divergence|aurora|custom",
  "customBase": "classic",
  "customScheme": { "spectrum": {"start","mid","high","end"},
                    "latency": {"excellent","good","moderate","elevated","critical"},
                    "loss": {"zero","loss"},
                    "metric": {"cpu","memory","disk","load","swap","speedIdle","speedLow","speedHigh","speedMax","trafficUp","trafficDown"} },
  "view": "card|compact", "latencyMode": "triple|single",
  "showRemaining": true, "showPrice": true, "showExpire": true,
  "tagDisplay": "off|card|all",          // 默认 off
  "allowVisitorAsset": true,             // 界面隐藏；真正保密请关后台 show_price
  "lineNames": { "<serverId>": { "ct": "沪电信", "node_1": "东京 IIJ" } },
  "lineChoice": { "<serverId>": ["ct","cu","cm"] }
}
```

默认：标准玻璃、经典标准配色、剩余流量开、三线路并列、标签不显示。

## 开发

```bash
npm run build   # src/ → dist/（index.html + assets/），含 node --check 与 gzip 体积
npm run mock    # 本地 mock API（12 台示例数据）+ 托管 dist，http://localhost:8791
```

源码：`src/index.html`、`src/assets/style.css`、`src/assets/app.js`（原生 JS，无构建依赖）。

## 说明

- 资产汇率 CNY:USD:EUR = 1:0.14:0.13 为示例值，正式使用请按需改 `app.js` 中 `RATES`。
- 背景与后台外观设置的背景图：主题 `bgMode=image` 优先于流体背景；后台 `background_image` 由默认主题注入，第三方主题不读取时以主题设置为准。
- 页脚 Powered by CF-Server-Monitor（title 为后端 version）+ Theme · CFSM-Lumen。

MIT License.
