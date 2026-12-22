# @froq/xingzhu

在命令行里生成带形码标注的中文字体。

## 用法

```sh
npx @froq/xingzhu fetch-data
npx @froq/xingzhu build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --data ixdata.json --mode parts --placement above \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset
```

运行 `npx @froq/xingzhu help` 查看完整命令摘要。

## 选项

| 选项 | 含义 |
| --- | --- |
| `--base <font.ttf>` | 基底字体，TTF 或 OTF |
| `--out <out.ttf>` | 输出字体路径 |
| `--scheme he\|aux` | `he` 使用小鹤查形数据，`aux` 读取任意 `字=内容` 码表，内容可以是字母或字根字符 |
| `--data <ixdata.json>` | `he` 方案的数据文件，可用 `fetch-data` 下载到本地 |
| `--aux-file <file>` | `aux` 方案的码表文件 |
| `--mode parts\|code\|both` | 画首末字根、辅助码字母或两者 |
| `--family <name>` | 输出字体家族名，默认 `Xingzhu <BaseFamily>` |
| `--style <name>` | 输出样式名，默认 `Regular` |
| `--chars <chars>` | 只标注这些字，便于调试 |
| `--subset` | 只保留标注字、注记字根和 ASCII |
| `--placement inside\|above` | `inside` 在 em box 内缩小基底字形，`above` 保持 100% 并抬高 ascender |
| `--format ttf\|woff2` | 输出格式，默认 `ttf` |
| `--base-scale`、`--base-shift`、`--ann-scale`、`--ann-y`、`--gap` | 排布覆盖值，默认跟随 `--placement` 预设 |

## 库

同一个包也导出 `@froq/xingzhu-compiler` 的 `buildFont` 和 `@froq/xingzhu-core` 的方案辅助函数。

## 许可

MIT。见 [LICENSE](LICENSE)。
