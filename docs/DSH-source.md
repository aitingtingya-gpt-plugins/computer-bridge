# DeepSeek Harness in Computer Bridge 0.2.8-beta

The Bridge client uses selected files from DeepSeek Harness `0.3.0-rc.2`.
The four manifests in `src/computer_bridge/native/` pin the same upstream
commit and record the paths and SHA256 digests of the original files.

| Manifest | Component | Files |
|---|---|---:|
| `UPSTREAM.json` | Sandbox | 23 |
| `DSH_TOOLS.json` | Tools and scheduling | 173 |
| `DSH_CUA.json` | Computer Use | 118 |
| `DSH_TERMINAL.json` | Terminal | 13 |

The originals and their licenses are under `third_party/` next to the manifests.
Bridge supplies the transport, tool selection, permission checks and build entry
points separately. The scheduler can run up to ten compatible calls in parallel.

## Native desktop components

`DSH_CUA_PLATFORMS.json` pins the source archives, integrity digests and
individual file hashes for macOS arm64, macOS x64 and Windows x64. The build
downloads the two platform packages from the npm registry and verifies each
file before packaging. The installer reuses a matching helper for the current
OS user or installs the bundled helper. Installing the DSH application is
optional. Desktop control requires full device access, the desktop switch and
any permissions required by the operating system.

## Runtime ownership

- DSH PowerShell/Bash executors select and invoke the shell. Its subprocess
  implementation owns native Jobs, process ranges, cancellation and exit waits.
- DSH OutputCollector owns bounded text presentation. Bridge records original
  byte streams and exposes stdin through its transport.
- Bridge owns operation IDs, receipts and persistence. The command lifecycle
  delegates to DSH ShellProcess without loading a model or agent-session loop.
- DSH LocalFileSystem owns text storage and literal editing. Its readByteRange
  serves byte transport, and buildWindow computes line windows.
- DSH search, HTTP, HTML conversion and image normalization run behind Bridge
  adapters. Patches, binary writes, downloads, move/delete and definition
  adapters are Bridge extensions.

## Tool behavior

Byte reads use `offset` and `length`. Line reads use `line_offset` and
`line_limit`; mixing the two window types is rejected. Search uses ripgrep
pattern semantics. HTTP fetch follows the pinned upstream redirect and size
limits. `raw_complete` distinguishes complete response bytes from a bounded
prefix.

Windows reports the PowerShell family and macOS reports bash. Command results
identify the selected shell. Input is UTF-8 bytes; a native consumer owns how it
decodes stdin.

## Building the integration

Keep snapshot updates explicit and retain upstream license texts. Sandbox and
tool snapshots are separate inputs. Build aliases and Bridge adapters are
maintained outside the immutable source files.

From the repository root, run `python scripts/source_integrity.py` to verify
snapshot hashes and runtime dependency boundaries. The release build invokes
this check before packaging. License locations are listed in
[Third-party notices](../THIRD_PARTY_NOTICES.md).
