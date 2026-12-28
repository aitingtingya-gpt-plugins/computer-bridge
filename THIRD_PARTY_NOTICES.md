# Third-party notices

Desktop viewing on macOS uses [PyObjC](https://github.com/ronaldoussoren/pyobjc)
(MIT), installed by pip with its license. The native desktop integration was
implemented in Python with reference to the [Hammerspoon Spaces API](https://github.com/Hammerspoon/hammerspoon/tree/master/extensions/spaces),
[VirtualDesktop](https://github.com/MScholtes/VirtualDesktop) and
[VirtualDesktopAccessor](https://github.com/Ciantic/VirtualDesktopAccessor).
These projects are not bundled or required at run time.

Computer Bridge uses selected source files from DeepSeek Harness under the MIT
license. The upstream copyright, license and exact source hashes are preserved
in `src/computer_bridge/native/third_party/dsh/LICENSE` and
`src/computer_bridge/native/UPSTREAM.json`.

Work Tree is a separate product. This repository contains an optional connection
module, not the Work Tree implementation or its research projects.

The bundled HTML converter includes Turndown and the Joplin GFM plugin (MIT), and
Domino (BSD-2-Clause). Their complete license texts are preserved under
`src/computer_bridge/native/licenses/`. Runtime dependencies installed through npm
or pip retain their own package licenses.

Server and update-executor JavaScript bundles include complete license texts for
their bundled npm dependencies at the end of each file. Standalone Cloudflare
and server-module release files carry those notices in the file itself. ZIP
resources include the Computer Bridge MIT license and these notices; optional
Python module wheels include them in their distribution metadata.

The terminal chat interface uses prompt_toolkit 3.0.53 (BSD-3-Clause,
copyright Jonathan Slenders) and wcwidth 0.9.4 (MIT, copyright Jeff Quast,
with the additional Markus Kuhn permission notice included by upstream).
They are installed from their Python distributions, which retain the complete
license texts in their distribution metadata. Sources:
https://github.com/prompt-toolkit/python-prompt-toolkit and
https://github.com/jquast/wcwidth.

The server's MCP event delivery uses standardwebhooks 1.1.1. Its npm metadata
declares MIT while the upstream repository distributes the Apache License 2.0;
the exact upstream license and provenance are preserved in
`gateway/licenses/standardwebhooks-1.1.1.txt` and appended to server bundles.
Incremental attachment digests use @noble/hashes under MIT; bundled notices
are included by the same build process.

Chat Markdown uses markdown-it, markdown-it-texmath, markdown-it-footnote,
@mdit/plugin-tasklist and @mdit/plugin-cjk-friendly (MIT), highlight.js
(BSD-3-Clause), MathJax 4.1.3 and the MathJax TeX SVG font (Apache-2.0).
The browser renderer, local SVG preview and local semantic compiler bundles
carry complete dependency licenses. MathJax font provenance and license are in
`gateway/licenses/mathjax-tex-font-4.1.3.txt`.

Terminal presentation uses markdown-it-py 4.2.0 (MIT), mdit-py-plugins 0.6.1
(MIT), mdurl 0.1.2 (MIT), Pygments 2.21.0 (BSD-2-Clause), and TeXicode 1.0.5
(MIT, Darcy Zhang; https://github.com/dxddxx/TeXicode). Their license texts
are included under `src/computer_bridge/licenses/`. MathJax expands message-local
TeX into presentation trees; the terminal adapter reuses TeXicode's canvas
operations without modifying that package or evaluating mathematical expressions.

The browser conversation export bundle uses fflate 0.8.3 (MIT) for local ZIP creation and @noble/hashes 2.4.0 (MIT) for attachment SHA256 verification. Full dependency license texts are embedded in the generated browser bundle by build-chat.mjs.

## Super Agent domain core

The independent chat module vendors source from DeepSeek's
[dsh-superagent-prototype](https://github.com/deepseek-ai/dsh-superagent-prototype),
pinned to commit `8c32a9dc5d72c033816c6a8110b37f40cf94fba4` (MIT).
The complete upstream license is preserved at
`gateway/src/chat_module/super_agent/vendor/LICENSE`; source provenance and hashes
are recorded beside the vendored source. No DSH or Cordis runtime is imported.

## Chat goal and plan

The Chat goal parser, replay fold, continuation prompt, plan projection, and
planning instructions reuse DeepSeek Harness preview
`b830ec950faba0a46dda564be3e2d854afed94f1` under the MIT license. The complete
license and source paths, excerpt boundaries, and hashes are preserved in
`gateway/src/chat_module/interaction/vendor/`. Computer Bridge provides its own
persistence, event delivery, and human review; the DSH runtime is not imported.

## DeepSeek Harness tools and Computer Use

The computer runtime uses selected MIT-licensed sources from DeepSeek Harness
`dsh-v0.3.0-rc.2` (commit `3c8592f5417a5cb74e52832ac656260f3a3b58ee`).
The sandbox, tools, Computer Use and terminal inventories are in
`src/computer_bridge/native/{UPSTREAM,DSH_TOOLS,DSH_CUA,DSH_TERMINAL}.json`.
Each source tree retains the upstream license. The Bridge entry points configure
the providers and map their packaged entry paths.

Client installers include the original native components from
`@deepseek-ai/dsh-cua-macos` and `@deepseek-ai/dsh-cua-windows` 0.3.0-rc.2
(MIT, copyright 2026 DeepSeek). Package URLs, integrity digests and the native
file inventory are in `native/DSH_CUA_PLATFORMS.json`. The macOS application
carries its icon, cua-driver and frame-forwarding licenses under
`Contents/Resources`. Older clients can still connect to their own Cua Driver.

The optional in-browser PDF reader uses Mozilla PDF.js (pdfjs-dist 6.5.438, Apache-2.0). Its distribution and the notices for its character maps, fonts, color profiles, and decoders are installed alongside the reader in preview/v1/pdf-6.5.438/LICENSE.txt. The viewer loads these resources from the same Bridge origin.

The human remote terminal reuses the unmodified DeepSeek Harness
BrowserTerminal, TerminalFollower and TerminalRetention sources. Provenance,
hashes and the MIT license are in `native/DSH_TERMINAL.json` and
`native/third_party/dsh-terminal/LICENSE` under `src/computer_bridge`.
The pinned node-pty package supplies the platform PTY bindings and bundled
Windows ConPTY/OpenConsole components; its licenses accompany the npm package.
The headless xterm emulator and serialize addon use the xterm.js MIT license.

The web terminal loads xterm.js 6.0.0 and its fit addon 0.11.0 from the local
server assets. Their MIT license notices are included in the browser bundle.
