# Starry Mini-Apps｜星夜互动小程序合集

本仓库收录了 **3 款由不同 AI 模型主导创作的纯前端星夜互动作品**，全部采用零外部 CDN 依赖的原生 Web 技术构建（HTML / CSS / Canvas / Web Audio），符合轻量单页静默加载与即时交互规范。你可以直接通过在线导航页试玩，或下载独立运行包（`.zip`）离线体验。

- **在线入口首页**：[`./index.html`](./index.html)（深邃星夜玻璃拟态三列展台，支持桌面端与移动端自适应浏览）

---

## 封面展映｜Showcase

<table align="center">
  <tr>
    <td align="center">
      <a href="./apps/xinghedu/dist/index.html">
        <img src="./showcase/xinghedu-cover.png" width="240" alt="星河渡 v7.3.2 封面" />
      </a>
      <br />
      <strong>《星河渡》<code>v7.3.2</code></strong>
      <br />
      <sub>Gemini · 约 12h</sub>
    </td>
    <td align="center">
      <a href="./apps/jiexing/dist/index.html">
        <img src="./showcase/jiexing-cover.jpg" width="240" alt="借星 v1.8.0 封面" />
      </a>
      <br />
      <strong>《借星》<code>v1.8.0</code></strong>
      <br />
      <sub>GPT · 约 6h</sub>
    </td>
    <td align="center">
      <a href="./apps/orbit-dream/index.html">
        <img src="./showcase/orbit-dream-cover.png" width="240" alt="星轨织梦 v1.4.0 封面" />
      </a>
      <br />
      <strong>《星轨织梦》<code>v1.4.0</code></strong>
      <br />
      <sub>Claude Sonnet · 约 2h</sub>
    </td>
  </tr>
</table>

---

## 作品总览对比表｜Collection Overview

按制作投入时长降序排列：

| 作品 | 版本 | 制作模型 | 耗费时长 | 核心玩法与特色 | 在线试玩入口 | 运行包下载与精确字节大小 |
| :--- | :---: | :---: | :---: | :--- | :---: | :--- |
| **《星河渡》** | `v7.3.2` | `Gemini` | `约 12h` | 八境夏日祭与星河重逢诗谜长卷（稻野→浅溪→萤渡→风铃→灯津→星滩→古桥→花火），含 32 小节王道夏祭合成配乐、10 枚「夏夜拾光册」御朱印收集、水面涟漪/打水漂/流萤交互与 3:4 画签导出。 | [在线试玩](./apps/xinghedu/dist/index.html) | [`xinghedu-v7.3.2.zip`](./releases/xinghedu-v7.3.2.zip)<br/>`134,583 B` |
| **《借星》** | `v1.8.0` | `GPT` | `约 6h` | 按住瞄准、松手沿切线弹射穿星环的科幻星航游戏；包含经典八段与无尽深空菱门挑战、星站来信与签名收藏、五拍合奏唱片、多船体/尾焰/随航装置船坞改装及完整 Web Audio 合成音景。 | [在线试玩](./apps/jiexing/dist/index.html) | [`jiexing-v1.8.0.zip`](./releases/jiexing-v1.8.0.zip)<br/>`1,743,482 B` |
| **《星轨织梦》** | `v1.4.0` | `Claude Sonnet` | `约 2h` | 一指操作的轻量化轨道捕星游戏；轻触沿切线飞出捕获星辰、连线织出星座光轨，含脉冲星/巡游星/星尘星盾、织梦狂热模式、6 款皮肤、12 种星辰图鉴与 A 小调五声音阶自适应混响配乐。 | [在线试玩](./apps/orbit-dream/index.html) | [`orbit-dream-v1.4.0.zip`](./releases/orbit-dream-v1.4.0.zip)<br/>`13,165 B` |

---

## 作品详情｜Works

### 1. 《星河渡》 `v7.3.2` — `Gemini` · `约 12h`
- **在线试玩**：[`./apps/xinghedu/dist/index.html`](./apps/xinghedu/dist/index.html)
- **离线运行包**：[`./releases/xinghedu-v7.3.2.zip`](./releases/xinghedu-v7.3.2.zip)（`134,583` 字节）
- **交互与视听亮点**：八境夏日祭与星河重逢诗谜长卷（稻野 → 浅溪 → 萤渡 → 风铃 → 灯津 → 星滩 → 古桥 → 花火），内置 32 小节王道夏祭合成配乐、10 枚「夏夜拾光册」御朱印收集、水面涟漪 / 打水漂 / 流萤交互，并支持一键生成 3:4「夏夜光影签」导出。

### 2. 《借星》 `v1.8.0` — `GPT` · `约 6h`
- **在线试玩**：[`./apps/jiexing/dist/index.html`](./apps/jiexing/dist/index.html)
- **离线运行包**：[`./releases/jiexing-v1.8.0.zip`](./releases/jiexing-v1.8.0.zip)（`1,743,482` 字节）
- **交互与视听亮点**：按住瞄准、松手沿轨道切线弹射穿星环的科幻星航游戏；融合经典八段与无尽深空菱门挑战、星站来信与签名收藏、五拍合奏唱片、多船体 / 尾焰 / 随航装置船坞改装以及全套 Web Audio 合成音景。

### 3. 《星轨织梦》 `v1.4.0` — `Claude Sonnet` · `约 2h`
- **在线试玩**：[`./apps/orbit-dream/index.html`](./apps/orbit-dream/index.html)
- **离线运行包**：[`./releases/orbit-dream-v1.4.0.zip`](./releases/orbit-dream-v1.4.0.zip)（`13,165` 字节）
- **交互与视听亮点**：一指操作的轻量化轨道捕星游戏；轻触沿切线飞出捕获星辰并连线织出星座光轨，包含脉冲星 / 巡游星 / 星尘星盾、织梦狂热模式、6 款皮肤、12 种星辰图鉴以及 A 小调五声音阶自适应混响配乐。

---

## 本地运行与 GitHub Pages 部署｜Run & Deploy

### 本地运行（Local Preview）

由于部分作品使用模块化脚本或资源加载，请勿直接以 `file://` 协议双击打开，建议在仓库根目录启动本地静态 HTTP 服务：

```bash
python3 -m http.server 8000
```

启动后在浏览器访问 `http://127.0.0.1:8000/` 即可进入导航页并试玩全部三款作品。

### GitHub Pages 开启指引

本合集为 100% 纯前端静态仓库，根目录已内置 `.nojekyll` 文件，无需任何构建步骤即可直接托管：

1. 打开 GitHub 仓库页面的 **Settings** → **Pages**。
2. 在 **Build and deployment** 中将 **Source** 保持为 `Deploy from a branch`。
3. **Branch** 选择 `main`，目录选择 `/ (root)`，点击 **Save**。
4. 等待部署完成后，即可通过 `https://<username>.github.io/starry-mini-apps/` 直接在线体验导航页与三款作品。

---

## 目录结构｜Directory Structure

```text
starry-mini-apps/
├── .gitignore
├── .nojekyll
├── index.html                        # 在线试玩入口导航页（零外部依赖）
├── README.md                         # 合集说明文档
├── showcase/                         # 3:4 作品封面图
│   ├── xinghedu-cover.png            # 《星河渡》封面 (1,901,327 B)
│   ├── jiexing-cover.jpg             # 《借星》封面 (383,322 B)
│   └── orbit-dream-cover.png         # 《星轨织梦》封面 (1,224,444 B)
├── releases/                         # 独立离线运行包（与提审原包字节级一致）
│   ├── xinghedu-v7.3.2.zip           # 134,583 B
│   ├── jiexing-v1.8.0.zip            # 1,743,482 B
│   └── orbit-dream-v1.4.0.zip        # 13,165 B
└── apps/                             # 可直接在浏览器访问的源码与构建产物
    ├── xinghedu/                     # 《星河渡》v7.3.2 (Gemini · 约 12h)
    │   ├── dist/                     # 线上试玩目录 (index.html, style.css, app.js)
    │   ├── src/                      # 模块源码
    │   ├── scripts/                  # 构建脚本
    │   └── HANDOFF.md
    ├── jiexing/                      # 《借星》v1.8.0 (GPT · 约 6h)
    │   ├── dist/                     # 线上试玩目录 (index.html, style.css, *.js, art/)
    │   ├── authoring/                # 关卡与美术生成脚本
    │   └── 借星-游戏介绍.txt
    └── orbit-dream/                  # 《星轨织梦》v1.4.0 (Claude Sonnet · 约 2h)
        ├── index.html                # 线上试玩入口
        ├── style.css
        ├── app.js
        └── HANDOFF.md
```
