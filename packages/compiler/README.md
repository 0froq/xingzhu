# @froq/xingzhu-compiler

在 Node 或浏览器里从基底字体编译带标注的学习字体。

## 用法

```js
import { buildFont } from '@froq/xingzhu-compiler'
import { loadHeScheme } from '@froq/xingzhu-core/he'
import { readFileSync } from 'node:fs'

const result = buildFont({
  base: readFileSync('LXGWWenKai-Regular.ttf'),
  scheme: loadHeScheme(),
  mode: 'parts',
  family: 'Xingzhu WenKai',
  subset: true,
  layout: { placement: 'above' },
})

console.log(result.annotated, result.glyphCount, result.buffer.byteLength)
```

传入 `Uint8Array` 就能在浏览器里运行同样的构建。

目前支持静态 TTF 和静态 OTF，OTF/CFF 会转换成 TTF 输出。可变字体、GPOS、GSUB、COLR 等当前编译器不会保留的表会在 `result.warnings` 里提示。

WOFF2 输出：

```js
import { buildWoff2 } from '@froq/xingzhu-compiler'

const result = await buildWoff2(options)
```

在浏览器里，第二个参数传入 `woff2.wasm` 的公开地址：`buildWoff2(options, '/woff2.wasm')`，或者对已有的 TTF 字节调用 `toWoff2(ttfBytes, '/woff2.wasm')`。

## 选项

| 选项 | 含义 |
| --- | --- |
| `base` | 基底字体字节，TTF 或 OTF |
| `scheme` | 来自 `@froq/xingzhu-core` 的 `Scheme` |
| `mode` | `parts`、`code` 或 `both` |
| `family`、`style` | 输出字体名称 |
| `subset` | 只保留标注字、注记字根和 ASCII |
| `layout` | `baseScale`、`baseShift`、`annScale`、`annY`、`gap` 和 `placement` |

## 许可

MIT。见 [LICENSE](LICENSE)。
