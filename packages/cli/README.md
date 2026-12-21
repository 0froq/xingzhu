# @froq/xingzhu

Build annotated CJK learning fonts from the command line.

## Usage

```sh
npx @froq/xingzhu build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --mode parts --placement above \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset
```

Run `npx @froq/xingzhu help` for the full command summary.

## Options

| Option | Meaning |
| --- | --- |
| `--base <font.ttf>` | Base font, TTF or OTF |
| `--out <out.ttf>` | Output font path |
| `--scheme he\|aux` | `he` uses the built-in 8409-character 小鹤查形 data, `aux` reads a `char=code` map |
| `--aux-file <file>` | Map file for the `aux` scheme |
| `--mode parts\|code\|both` | Draw first and last components, auxiliary code letters or both |
| `--family <name>` | Output family name, defaults to `Xingzhu <BaseFamily>` |
| `--style <name>` | Output style name, defaults to `Regular` |
| `--chars <chars>` | Annotate only these characters, for debugging |
| `--subset` | Keep only annotated characters, annotation tokens and ASCII |
| `--placement inside\|above` | `inside` scales the base glyph down inside the em box, `above` keeps it at 100% and raises the ascender |
| `--base-scale`, `--base-shift`, `--ann-scale`, `--ann-y`, `--gap` | Layout overrides, defaults follow the `--placement` preset |

## Library

The same package also exports `buildFont` from `@froq/xingzhu-compiler` and the scheme helpers from `@froq/xingzhu-core`.

## License

MIT. See [LICENSE](LICENSE).

Generated fonts inherit their base font's license.
The built-in 小鹤查形 dataset is used for study only.
