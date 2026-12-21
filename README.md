# 形注 Xingzhu

给任意 CJK 字体生成「带形码注记的学习字体」。灵感来自 [antfu/furifont](https://github.com/antfu/furifont)：把注释直接画进字形，文本保持纯字符，Rime 候选窗只要换 `font_face` 就能显示，不需要插件或悬浮窗。


## 仓库结构

参照 Furifont 的 monorepo 拆分：

```
packages/
  core/        注记方案、官方查形数据、布局默认值（纯 TS，可浏览器/Node）
  compiler/    字体编译器，基于 fonteditor-core，Node 和浏览器共用
  cli/         命令行工具 xingzhu
  app/         Nuxt 网站：上传基底字体，浏览器本地生成并下载学习字体
scripts/fetch-ixdata.mjs   更新小鹤官方查形数据
```

## 快速开始

```sh
pnpm install
pnpm data:fetch   # 下载小鹤官方查形数据（不随仓库分发）
pnpm build
pnpm dev          # 打开网站
```

命令行：

```sh
node packages/cli/bin.mjs build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --mode parts \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset
```

其他可用方案：

```sh
# 只标辅助码（鹤形 rx、墨奇码等，任意 字=码 文件）
node packages/cli/bin.mjs build --base <font.ttf> --out out.ttf \
  --scheme aux --aux-file ../rime-flypy/lua/aux_code/moqi_aux_code.txt \
  --mode code --family "Xingzhu Moqi"

# 形部 + 辅助码
node packages/cli/bin.mjs build --base <font.ttf> --out out.ttf --scheme he --mode both
```

## 参数

- `--scheme he|aux`：`he` 使用小鹤官方查形数据（8409 字，字段含全码、首末字根、拆分）；`aux` 读取 `字=码` 文本文件
- `--mode parts|code|both`：注记显示首末形部、辅助码或两者
- `--chars`：只标注指定字符（调试）
- `--subset`：只保留标注字、注记字根和 ASCII
- `--base-scale`、`--ann-scale`、`--ann-y`、`--gap`、`--base-shift`：布局参数，默认 0.70 / 0.34 / 0.62 / 0.03 / -0.02

## Web 网站

- 上传 TTF/OTF 基底字体，在浏览器里用 `@xingzhu/compiler` 本地生成，不上传服务器
- 支持选择注记方案、模式、字号比例、输出家族名和 subset
- 生成后自动通过 `FontFace` 应用预览（44pt 大字和 20pt 候选条），可直接下载 TTF
- `--scheme aux` 对应网页里的自定义码表上传
- 内置示例字体 `packages/app/public/demo-xingzhu.ttf`，用于未上传基底时的预览

## 技术细节

- 基底字体保留原有 cmap、字宽和 ascender/descender/lineGap；只替换被标注字的轮廓，把原字缩到下方、注记画在 em box 上方内部，避免候选窗行高跳动。
- 生成前会先快照所有需要的原始字形轮廓，注记字根不会读到已经被标注的版本，避免递归注记。
- 生成字体自动改名（默认 `Xingzhu <BaseFamily>`），不覆盖原字体。
- 官方数据只覆盖 8409 字，其他字保留原字形，由字体 fallback 负责；多字符描述型字根会回退到辅助码字母。

## 部署

网站是纯静态站点：字体生成在浏览器本地完成，不需要服务端。已用 Void 部署：

```sh
pnpm deploy
```

- 目标：Cloudflare Worker 静态资源（`appType: 'static'`），配置在 `void.config.ts`
- 当前地址：<https://xingzhu.sayhola.workers.dev>
- `void.lock.json` 记录已部署资源，随仓库提交；新环境部署需要 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`
- 构建时会把 `packages/core/data/ixdata.json` 打进产物，Void 的构建命令是 `pnpm generate`

如果以后需要服务端能力（例如服务端上传处理、字体存储、统计），再把 `appType` 改成 `framework` 并加 Nuxt server routes。

## 数据与许可

- 官方查形数据：`packages/core/data/ixdata.json`，来自 `https://www.flypy.cc/ix/ixdata.json`，可用 `pnpm data:fetch` 更新。仅作学习用途，批量分发前请确认小鹤相关条款。
- 生成器代码 MIT，见 `LICENSE`。
- 生成字体继承基底字体的许可，例如 `LXGW WenKai` 为 SIL OFL 1.1；派生字体需遵守 OFL，包括改名等要求。
