<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="packages/app/public/icon-dark.svg">
    <img src="packages/app/public/icon-light.svg" width="88" height="88" alt="形注">
  </picture>
</p>

# 形注 Xingzhu

<p align="center">
  <a href="README.md">中文</a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@froq/xingzhu"><img src="https://badgen.net/npm/v/@froq/xingzhu?color=333333&labelColor=cccccc" alt="npm"></a>
  <a href="https://github.com/0froq/xingzhu/stargazers"><img src="https://badgen.net/github/stars/0froq/xingzhu?color=333333&labelColor=cccccc&icon=star" alt="Stars"></a>
  <a href="LICENSE"><img src="https://badgen.net/badge/license/MIT/333333?labelColor=cccccc" alt="License"></a>
</p>

形注把中文形码标注直接画进中日韩字体字形里。
文本保持纯 Unicode，复制、搜索和选中都不变。
Rime 候选窗只要换一个 `font_face` 就能显示标注。

## 预览

![形注预览](assets/readme-preview.png)

在线工作台：[xingzhu.froq.me](https://xingzhu.froq.me)

## 是什么

形注把基底 TTF 或 OTF 字体转换成重命名后的标注字体系列。
每个标注字在字形上方带有首末字根或辅助码字母。
内置小鹤查形 8409 字数据，也支持自定义 `字=码` 码表。
npm 包不包含小鹤查形数据，可用 `npx @froq/xingzhu fetch-data` 下载到本地后通过 `--data` 传入。
提供两种排布。
`inside` 缩小基底字形，字体度量不变。
`above` 保持基底字形 100%，抬高 ascender，让标注落在 em box 上方。
输出支持 TTF 和 WOFF2。
浏览器工作台在本地运行完整编译器，字体文件不会离开本机。

## 安装

```sh
npx @froq/xingzhu fetch-data
npx @froq/xingzhu build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --data ixdata.json --mode parts --placement above \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset
```

| 包 | 用途 |
| --- | --- |
| [`@froq/xingzhu`](https://www.npmjs.com/package/@froq/xingzhu) | 命令行和库入口 |
| [`@froq/xingzhu-compiler`](https://www.npmjs.com/package/@froq/xingzhu-compiler) | Node 和浏览器通用的字体编译器 |
| [`@froq/xingzhu-core`](https://www.npmjs.com/package/@froq/xingzhu-core) | 方案、字根数据和排布预设 |

自定义码表和组合标注：

```sh
npx @froq/xingzhu build --base <font.ttf> --out out.ttf \
  --scheme aux --aux-file map.txt --mode code --family "Xingzhu Custom"
```

`map.txt` 的值可以是任意要显示的内容，例如 `你=rx` 或 `你=亻 小`。

```sh
npx @froq/xingzhu build --base <font.ttf> --out out.ttf \
  --scheme he --data ixdata.json --mode both
```

完整参数见 [CLI 选项](packages/cli/README.md)。

## 开发

```sh
pnpm install
pnpm data:fetch
pnpm build
pnpm dev
```

其他命令：

```sh
pnpm generate    # 构建静态站点
pnpm typecheck
pnpm deploy      # 通过 Void 部署到 Cloudflare Workers
```

站点是静态页面，在浏览器里编译字体。
部署使用 `void.config.ts` 和 `void.lock.json`。
新环境需要设置 `CLOUDFLARE_API_TOKEN` 和 `CLOUDFLARE_ACCOUNT_ID`。

## 参与

欢迎在 [github.com/0froq/xingzhu](https://github.com/0froq/xingzhu) 提 issue 和 pull request。

## 联系

邮箱：[sayhola@froq.me](mailto:sayhola@froq.me)
GitHub：[@0froq](https://github.com/0froq)

## 致谢

- [Furifont](https://github.com/antfu/furifont)。字形标注思路和 monorepo 结构。
- [霞鹜文楷](https://github.com/lxgw/LxgwWenKai)。内置演示基底字体。
- [小鹤音形查形](https://www.flypy.cc/ix)。官方 8409 字字根数据。

## Star 历史

[![Star History Chart](https://api.star-history.com/chart?repos=0froq/xingzhu&type=date&legend=bottom-right)](https://www.star-history.com/?repos=0froq%2Fxingzhu&type=date&legend=bottom-right)

## 许可

MIT。见 [LICENSE](LICENSE)。

以下部分保留各自的许可：

- 基于霞鹜文楷的字体数据，包括 `packages/app/public/*.ttf`，采用 SIL OFL 1.1。见 [OFL.txt](OFL.txt)。保留版权声明，不要单独出售字体。
- `packages/core/data/ixdata.json` 与站点 `packages/app/public/ixdata.json` 里的小鹤查形数据仅供学习使用。批量再分发前请先确认小鹤条款。
- GitHub Release 里基于霞鹜新致宋、霞鹜新晰黑生成的预置字体遵循 IPA Font License 1.0，分发时请保留对应的许可文件。
