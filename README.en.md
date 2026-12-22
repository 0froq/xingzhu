<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="packages/app/public/icon-dark.svg">
    <img src="packages/app/public/icon-light.svg" width="88" height="88" alt="Xingzhu">
  </picture>
</p>

# Xingzhu

<p align="center">
  <a href="README.md">中文</a> · <a href="README.en.md">English</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@froq/xingzhu"><img src="https://badgen.net/npm/v/@froq/xingzhu?color=333333&labelColor=cccccc" alt="npm"></a>
  <a href="https://github.com/0froq/xingzhu/stargazers"><img src="https://badgen.net/github/stars/0froq/xingzhu?color=333333&labelColor=cccccc&icon=star" alt="Stars"></a>
  <a href="LICENSE"><img src="https://badgen.net/badge/license/MIT/333333?labelColor=cccccc" alt="License"></a>
</p>

Xingzhu draws Chinese input annotations directly into CJK glyphs.
Text stays plain Unicode, so copy, search, and selection are unchanged.
Rime candidate windows show annotations by changing one `font_face`.

## Preview

![Xingzhu preview](assets/readme-preview.png)

Live studio: [xingzhu.froq.me](https://xingzhu.froq.me) · [中文](https://xingzhu.froq.me/) · [English](https://xingzhu.froq.me/en)

## What it is

Xingzhu turns a base TTF or OTF font into a renamed annotated font family.
Each annotated character carries its first and last components or auxiliary code above the glyph.
It works with the 8,409-character 小鹤查形 dataset and any custom `字=码` map.
The npm package does not bundle the 小鹤查形 data. Run `npx @froq/xingzhu fetch-data` to download it locally and pass it with `--data`.
Two layouts are available.
`inside` scales the base glyph down and keeps font metrics unchanged.
`above` keeps the base glyph at 100% and raises the ascender so the annotation sits above the em box.
Output supports TTF and WOFF2.
The browser studio runs the full compiler locally, so font files never leave the machine.

## Install

```sh
npx @froq/xingzhu fetch-data
npx @froq/xingzhu build \
  --base ~/Library/Fonts/LXGWWenKai-Regular.ttf \
  --scheme he --data ixdata.json --mode parts --placement above \
  --out dist/XingzhuWenKai-Regular.ttf \
  --family "Xingzhu WenKai" --subset
```

| Package | Role |
| --- | --- |
| [`@froq/xingzhu`](https://www.npmjs.com/package/@froq/xingzhu) | CLI and library entry |
| [`@froq/xingzhu-compiler`](https://www.npmjs.com/package/@froq/xingzhu-compiler) | Font compiler for Node and the browser |
| [`@froq/xingzhu-core`](https://www.npmjs.com/package/@froq/xingzhu-core) | Schemes, component data, and layout presets |

Custom maps and combined annotations:

```sh
npx @froq/xingzhu build --base <font.ttf> --out out.ttf \
  --scheme aux --aux-file map.txt --mode code --family "Xingzhu Custom"
```

Values in `map.txt` can be anything you want to display, for example `你=rx` or `你=亻 小`.

```sh
npx @froq/xingzhu build --base <font.ttf> --out out.ttf \
  --scheme he --data ixdata.json --mode both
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
pnpm test        # golden tests
pnpm test:matrix # font compatibility matrix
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

- [Furifont](https://github.com/antfu/furifont). Glyph annotation approach and monorepo layout.
- [LXGW WenKai](https://github.com/lxgw/LxgwWenKai). Built-in demo base font.
- [小鹤音形查形](https://www.flypy.cc/ix). Official 8,409-character component dataset.

## Star History

[![Star History Chart](https://api.star-history.com/chart?repos=0froq/xingzhu&type=date&legend=bottom-right)](https://www.star-history.com/?repos=0froq%2Fxingzhu&type=date&legend=bottom-right)

## License

MIT. See [LICENSE](LICENSE).

Font and data parts keep their own licenses:

- Font data derived from LXGW WenKai, including `packages/app/public/*.ttf`, is SIL OFL 1.1. See [OFL.txt](OFL.txt). Keep the copyright notice and do not sell the font by itself.
- The 小鹤查形 data in `packages/core/data/ixdata.json` and the site copy at `packages/app/public/ixdata.json` are used for study only. Confirm 小鹤 terms before bulk redistribution.
- Prebuilt fonts on GitHub Releases built from 霞鹜新致宋 and 霞鹜新晰黑 are licensed under the IPA Font License 1.0. Keep the matching license file when redistributing them.
