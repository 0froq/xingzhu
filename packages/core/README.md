# @froq/xingzhu-core

Annotation schemes, component data and layout presets for Xingzhu.

## Use

```js
import { ABOVE_LAYOUT, DEFAULT_LAYOUT, loadHeScheme, parseAuxScheme, planAnnotation } from '@froq/xingzhu-core'

const scheme = loadHeScheme()
const custom = parseAuxScheme('你=rx\n好=ao')
const plan = planAnnotation(scheme.chars['你'], 'parts')
```

`loadHeScheme` returns the 8409-character 小鹤查形 dataset.
`parseAuxScheme` reads any `char=code` map.
`planAnnotation` selects the tokens for `parts`, `code` or `both` mode.

## Layout presets

| Preset | Base glyph | Metrics |
| --- | --- | --- |
| `DEFAULT_LAYOUT` | 70% inside the em box | Unchanged |
| `ABOVE_LAYOUT` | 100% | `hhea.ascent` and `usWinAscent` raised for the annotation |

## License

MIT. See [LICENSE](LICENSE).

The bundled 小鹤查形 dataset is used for study only.
