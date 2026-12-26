# Third-party notices

The visual language and several adapted parameters in this plugin come from:

- **dsh-codex-model-effort-selector** — <https://github.com/ABING1111/dsh-codex-model-effort-selector>
- Source snapshot: commit `9f969c62` (package version 1.1.5)
- License: MIT, Copyright (c) 2026 dsh-codex-model-effort-selector contributors

The original MIT text is retained verbatim here:

```text
MIT License

Copyright (c) 2026 dsh-codex-model-effort-selector contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

Specifically adapted: the per-effort light/dark fill and ink palettes, the blue-to-violet hue progression, the peak gradient/sparkle/bloom formulas and the 272px card design grammar.

The optional Ultra semantics (virtual stop mapped to real max, per-session instruction, editable prompt, scoped local bridge) were studied from:

- **dsh-codex-effort-slider-ultra** — <https://github.com/wgica/dsh-codex-effort-slider-ultra>
- Source snapshot: package version `1.5.6`, GitHub `main` at 2026-11-01
- License: MIT, Copyright (c) 2026 dsh-codex-effort-slider contributors
- Upstream: <https://github.com/Microqian2th/dsh-codex-effort-slider> (MIT)

```text
MIT License

Copyright (c) 2026 dsh-codex-effort-slider contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

The v0.3 implementation is newly written for this companion: the virtual-stop condition, client localStorage/sync state machine, host prompt-file reader and its route, docs and tests. No reference plugin files are installed or required. See `docs/DESIGN.md` for the boundary.

## Vendored schema runtime

The official plugin-page form uses the following unmodified MIT packages under `node_modules/@deepseek-ai/` (optional dependencies, versions copied from the reference snapshot):

- `@deepseek-ai/schemastery` 3.18.5 — Copyright (c) 2021-present Shigma
- `@deepseek-ai/cosmokit` 1.8.6 — Copyright (c) 2021-present Shigma

Both retain their own MIT `LICENSE` files. Permission is hereby granted under the MIT terms reproduced above.

No code, assets, trademarks or icons from Codex, OpenAI, or DeepSeek are bundled. Inline SVG paths are original or MIT-upstream-adapted line icons.
