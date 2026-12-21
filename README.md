# Xingzhu

<p align="center">
  <a href="https://www.npmjs.com/package/@froq/xingzhu"><img src="https://badgen.net/npm/v/@froq/xingzhu?color=333333&labelColor=cccccc" alt="npm"></a>
  <a href="https://github.com/0froq/xingzhu/stargazers"><img src="https://badgen.net/github/stars/0froq/xingzhu?color=333333&labelColor=cccccc&icon=star" alt="Stars"></a>
  <a href="LICENSE"><img src="https://badgen.net/badge/license/MIT/333333?labelColor=cccccc" alt="License"></a>
</p>

Xingzhu draws Chinese component annotations directly into CJK font glyphs.
Text stays plain Unicode, so copy, search and selection are unchanged.
Rime candidate windows show the annotations by changing one `font_face`.

## Preview

Live studio: [xingzhu.sayhola.workers.dev](https://xingzhu.sayhola.workers.dev)

## What it is

Xingzhu turns a base TTF or OTF font into a renamed annotated font family.
Every annotated character carries its first and last components or auxiliary code letters above the glyph.
It ships with the 8409-character 小鹤查形 dataset and also accepts custom `字=码` maps.
Two layouts are available.
`inside` scales the base glyph down and keeps font metrics unchanged.
`above` keeps the base glyph at 100% and raises the ascender so the annotation sits above the em box.
The browser studio runs the full compiler locally, so font files never leave the machine.

## Install

```sh
npx @froq/xingzhu build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --mode parts --placement above \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset
```

| Package | Role |
| --- | --- |
| [`@froq/xingzhu`](https://www.npmjs.com/package/@froq/xingzhu) | CLI and library entry |
| [`@froq/xingzhu-compiler`](https://www.npmjs.com/package/@froq/xingzhu-compiler) | Font compiler for Node and the browser |
| [`@froq/xingzhu-core`](https://www.npmjs.com/package/@froq/xingzhu-core) | Schemes, component data and layout presets |

Custom maps and combined annotations:

```sh
npx @froq/xingzhu build --base <font.ttf> --out out.ttf \
  --scheme aux --aux-file map.txt --mode code --family "Xingzhu Custom"

npx @froq/xingzhu build --base <font.ttf> --out out.ttf \
  --scheme he --mode both
```

See [CLI options](packages/cli/README.md) for every flag.

## Develop

```sh
pnpm install
pnpm data:fetch
pnpm build
pnpm dev
```

Other commands:

```sh
pnpm generate    # static site build
pnpm typecheck
pnpm deploy      # Cloudflare Workers via Void
```

The site is static and compiles fonts in the browser.
Deployment uses `void.config.ts` and `void.lock.json`.
Set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` for a new environment.

## Contributing

Issues and pull requests are welcome at [github.com/0froq/xingzhu](https://github.com/0froq/xingzhu).

## Contact

Email: [sayhola@froq.me](mailto:sayhola@froq.me)
GitHub: [@0froq](https://github.com/0froq)

## Acknowledgements

- [Furifont](https://github.com/antfu/furifont). The glyph annotation approach and monorepo layout.
- [LXGW WenKai](https://github.com/lxgw/LxgwWenKai). The built-in demo base font.
- [小鹤音形查形](https://www.flypy.cc/ix). The official 8409-character component dataset.

## Star History

[![Star History Chart](https://api.star-history.com/chart?repos=0froq/xingzhu&type=date&legend=bottom-right)](https://www.star-history.com/?repos=0froq%2Fxingzhu&type=date&legend=bottom-right)

## License

MIT. See [LICENSE](LICENSE).

These parts keep their own licenses:

- Font data derived from LXGW WenKai, including `packages/app/public/*.ttf`, is SIL OFL 1.1. See [OFL.txt](OFL.txt). Keep the copyright notice and do not sell the font by itself.
- The 小鹤查形 dataset in `packages/core/data/ixdata.json` and the compiled copy in `@froq/xingzhu-core` is used for study only. Confirm 小鹤 terms before bulk redistribution.
