# @froq/xingzhu-compiler

Compile annotated learning fonts from a base font in Node or the browser.

## Use

```js
import { buildFont } from '@froq/xingzhu-compiler'
import { loadHeScheme } from '@froq/xingzhu-core'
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

Pass a `Uint8Array` to run the same build in a browser.

## Options

| Option | Meaning |
| --- | --- |
| `base` | Base font bytes, TTF or OTF |
| `scheme` | A `Scheme` from `@froq/xingzhu-core` |
| `mode` | `parts`, `code` or `both` |
| `family`, `style` | Output font names |
| `subset` | Keep only annotated characters, annotation tokens and ASCII |
| `layout` | `baseScale`, `baseShift`, `annScale`, `annY`, `gap` and `placement` |

## License

MIT. See [LICENSE](LICENSE).

Generated fonts inherit their base font's license.
