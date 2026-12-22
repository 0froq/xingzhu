# @froq/xingzhu-core

形注的标注方案、字根数据和排布预设。

## 用法

```js
import { ABOVE_LAYOUT, DEFAULT_LAYOUT, parseAuxScheme, planAnnotation } from '@froq/xingzhu-core'
import { loadHeScheme } from '@froq/xingzhu-core/he'
import { readFileSync } from 'node:fs'

const scheme = loadHeScheme(readFileSync('ixdata.json', 'utf8'))
const custom = parseAuxScheme('你=rx\n好=ao')
const plan = planAnnotation(scheme.chars['你'], 'parts')
```

`loadHeScheme` 接受用户自行提供的 `ixdata.json` 内容，可以是字符串或已解析的对象。小鹤查形数据不会打进 npm 包。
`parseAuxScheme` 读取任意 `char=code` 码表。
`planAnnotation` 按 `parts`、`code` 或 `both` 模式挑选注记 token。

## 排布预设

| 预设 | 基底字形 | 度量 |
| --- | --- | --- |
| `DEFAULT_LAYOUT` | 缩到 em box 内的 70% | 不变 |
| `ABOVE_LAYOUT` | 100% | 抬高 `hhea.ascent` 和 `usWinAscent` 以容纳注记 |

## 许可

MIT。见 [LICENSE](LICENSE)。

小鹤查形数据由用户自行提供，不随包分发。
