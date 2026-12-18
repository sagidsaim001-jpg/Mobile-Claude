# Android Porting Status

Project: Mobile Claude Code  
Upstream baseline: OpenClaude Desktop `next-4.16336.0`  
Target: Android 13 / API 33 / ARMv7 (`armeabi-v7a`)  
Repository: `sagidsaim001-jpg/Mobile-Claude`  
Working branch: `android/arm32-port-foundation`

> Status is evidence-based. “Partial” means code exists but the Android implementation or end-to-end test is incomplete. No feature is marked complete without a passing implementation test on the target ABI.

## Initial audit findings (2026-12-18)

- The repository contains the desktop source under `next-4.16336.0/`; the current `main` head at audit time was `fea597542f5bece01bc27fd6b22723786ae9e693`.
- The mobile prototype is `app/mobile/` with `App.jsx`, Chat and Code screens, Drawer, Composer, styles and `bridge.js`.
- The original `app/mobile/bridge.js` was an in-memory stand-in containing hard-coded sample tasks, threads and messages; `session.send` returned `{ok:true}` without contacting a model. On this branch it has been replaced by an Android action transport. Unsupported actions now fail visibly; no sample sessions or fake successful sends are returned.
- The desktop action transport is exposed by `app/electron/preload.cjs` as `window.desktop.call(action, params)`, implemented through Electron IPC. It is not available in Android.
- Desktop process ownership and service logic live in `app/electron/main.cjs` and numerous modules under `app/electron/`.
- Desktop terminal implementation is `app/electron/terminal-service.cjs` plus `terminal-model.mjs`; it uses Node child processes and `node-pty`. The dependency is declared as `node-pty@1.2.0-beta.14`, and desktop packaging only includes the macOS arm64 prebuild. This is not evidence of ARMv7 Android compatibility.
- The desktop native computer-use implementation under `app/native/computer-use/` is Swift / Apple-platform code. It cannot be compiled as an Android implementation.
- `app/package.json` defines a Vite/React build and a macOS Electron packaging pipeline. It also depends on Electron 44, node-pty and Apple-specific native build scripts. This package is not itself an Android build.
- The root directory of the versioned source has no verified Android Gradle application yet. This branch introduces an Android project foundation separately from desktop source.

## Feature compatibility matrix

| Feature | Original source location | Android replacement / strategy | Status | Test |
|---|---|---|---|---|
| Mobile UI shell | `app/mobile/**` | React/Vite static bundle hosted in a locked-down Android WebView | Partial | Source inspected; Android bundle not yet wired |
| Mobile action transport | `app/mobile/bridge.js` | Typed action transport to Kotlin registry and real agent services | Partial | Mock arrays removed; native bridge transport wired; session/provider actions still unimplemented and correctly fail |
| Desktop IPC | `app/electron/preload.cjs`, `main.cjs` | Explicit allow-listed Android bridge; no arbitrary method exposure | Partial | Kotlin allow-list exposes `device.info` and `permissions.status`; unsupported actions fail closed; no end-to-end agent call yet |
| Agent runtime | `app/electron/codex.cjs`, `core-manager.cjs`, `cores/**`, `harness/**` | Provider adapters plus local/remote execution split | Blocked | Full dependency and runtime audit pending |
| Model providers | `app/electron/cores/**`, model settings modules | HTTP(S) provider clients or authenticated remote agent | Blocked | Provider-specific migration and live connection tests pending |
| Sessions/history | `app/electron/chat-history.cjs`, session modules | Room/SQLite persistence and session repository | Blocked | Not implemented |
| Files/workspaces | `app/electron/files.cjs`, `session-file-access.cjs`, `local-projects.mjs` | Storage Access Framework URI grants and scoped file service | Blocked | Not implemented |
| Terminal | `app/electron/terminal-service.cjs`, `terminal-model.mjs` | Android process runtime only if ABI/dependencies validate; otherwise authenticated remote terminal | Blocked | node-pty desktop prebuild is macOS arm64; ARMv7 PTY not validated |
| Changes/diff | `app/electron/diff-overview-service.mjs`, `git-status.cjs` | Git/workspace service with actual file snapshots and diff engine | Blocked | Not implemented |
| Preview | `app/electron/preview-service.cjs`, `preview-launch.mjs` | Isolated local HTTP preview and restricted WebView origin | Blocked | Not implemented |
| Side chat | `app/electron/btw-sessions.cjs`, `btw-plan-state.cjs` | Separate persisted child conversation/session | Blocked | Not implemented |
| Background tasks/workflows | `app/electron/background-tasks.cjs`, `workflow-service.cjs`, `routine-runner.mjs` | WorkManager for deferrable work; foreground service for user-visible ongoing execution; remote worker when required | Blocked | Not implemented |
| MCP | `app/electron/*mcp*`, agent tool modules | Streamable HTTP / supported transports, OAuth and explicit tool approvals | Blocked | Not implemented |
| Skills/plugins/hooks | `app/electron/extension-packs.cjs`, `plugin-options.cjs`, agent tools | Validated manifests, scoped permissions and runtime adapters | Blocked | Not implemented |
| Computer use | `app/electron/computer-use/**`, `app/native/computer-use/**` | Android AccessibilityService and user-consented MediaProjection; only public supported actions | Blocked | Swift source identified; Android service not implemented |
| Secure credentials | Desktop preferences / provider settings | Android Keystore-backed encrypted storage | Partial | Design selected; implementation pending |
| ARM32 packaging | `app/package.json` desktop package scripts | Android Gradle + NDK only for required native components; ABI verification in CI | Partial | Gradle project foundation added; no APK built yet |

## Platform and dependency constraints

1. Electron IPC, BrowserWindow, macOS AppKit/Swift, ScreenCaptureKit and macOS Accessibility APIs cannot be reused on Android.
2. Desktop `node-pty` is not automatically portable to Android. A working ARMv7 NDK build and Android process/PTY integration must be proven before local terminal is advertised.
3. The desktop project’s bundled core executables, Node runtime and native modules require a per-artifact ABI audit. x86_64, macOS arm64 and Android arm64 artifacts cannot be used in an ARMv7 APK.
4. Android AccessibilityService cannot provide unrestricted device control. MediaProjection requires explicit system consent and may be revoked. Secure surfaces and other apps' private data remain restricted.
5. Android background execution is constrained by Doze, foreground-service types and user-visible notification requirements. WorkManager is not a substitute for continuous terminal or agent execution.
6. A remote-agent mode is required for desktop-only tools, full Linux environments or unsupported native binaries. Remote mode must be visibly identified and authenticated.

## Work plan / next checkpoints

- [x] Confirm target repository, baseline and branch.
- [x] Inspect mobile prototype and confirm mock bridge.
- [x] Inspect Electron preload/IPC, main process, terminal service/model, core manager and package dependencies.
- [x] Identify Swift computer-use implementation and macOS-only packaging.
- [x] Add initial Android Gradle/Kotlin host and allow-listed action registry.
- [x] Remove sample task/thread/message data and fake send-success behavior from the mobile bridge and chat screen.
- [x] Add a dedicated Vite build that writes mobile assets into the Android app's packaged assets directory.
- [x] Add GitHub Actions Android build workflow and fail-closed action-registry unit tests.
- [ ] Inspect full `app/src/`, `harness/`, provider registry, action registry and all mobile UI dependencies.
- [ ] Implement and test React-to-Android bridge contract; remove mock data from production paths.
- [ ] Implement secure credential persistence and provider connection tests.
- [ ] Implement persistent sessions and SAF workspace/file access.
- [ ] Implement local/remote execution capability negotiation.
- [ ] Implement Android computer-use consent lifecycle.
- [ ] Add ARMv7 CI build, unit tests, APK ABI inspection and artifact upload.
- [ ] Validate installation and real provider interaction on physical ARM32 hardware.

## Current build/test evidence

- Repository and branch access: verified through GitHub.
- Source audit: initial high-value files inspected; full audit remains in progress.
- Android Gradle build: CI run #15 passed SDK installation, npm dependency installation and Vite production asset build. The unit-test task failed because local JVM tests called Android's stub `org.json.JSONObject` implementation (two tests failed with `RuntimeException`). Added Robolectric 4.14.1 and configured Android resources for unit tests; tests now run with `RobolectricTestRunner`. The workflow was also updated to checkout@v5, setup-node@v5 and setup-java@v5 to remove the reported Node 20 / setup-java v4 deprecation warnings. The corrected run has not yet completed.
- APK artifact: none produced in this checkpoint; APK packaging was skipped because unit tests failed in run #15.
- React bridge smoke test: not run yet. Native `device.info` and `permissions.status` actions exist; provider setup, session persistence and streaming generation remain unimplemented.
- ARMv7 device installation: not tested.
- AI provider request/streaming: not tested.
- No feature in the matrix is currently marked Complete.


## English UI localization (2026-12-18)

- Replaced Chinese user-facing labels, placeholders, status text, and accessibility labels in the mobile Composer, Drawer, and Code screen with English.
- Translated remaining Chinese comments in the mobile token stylesheet so the mobile source is consistently English-readable.
- Scanned all 14 mobile JavaScript/JSX/HTML/CSS/JSON source files for CJK characters; no Chinese/Japanese/Korean characters remain in those files.
- This is a source-level localization check. The Android bundle still needs a successful CI build and visual verification on a device.


## Provider-backed chat and local sessions (2026-12-18)

- Added an Anthropic provider settings panel to the mobile drawer. The user enters their own API key and model ID; the key is passed directly to the Android bridge and is not stored in browser storage.
- Added Android Keystore AES-GCM encryption for the saved provider key. The key is not returned by the provider status action.
- Added a private SQLite session/message store with session listing and message retrieval.
- Implemented a first non-streaming Anthropic Messages API request path for `session.send`. API errors are returned as visible errors; the app does not fabricate assistant replies.
- Updated the mobile chat to create a session on first send, refresh existing messages after replies, and refresh the recent-session drawer.
- Added Robolectric checks for provider status privacy and local session creation/listing.
- This is a first real provider-backed chat slice, not yet a complete coding agent. Streaming, tool-use loop, workspace/file access, safe terminal, Git operations, MCP, background workflows, and Android computer-use remain unimplemented. API usage may be billed by Anthropic; the app includes no free API credits.
- CI run #25 previously built the ARM32-target debug APK successfully (4,053,053-byte artifact ZIP containing a 4,336,352-byte APK). The new provider implementation is awaiting CI validation and has not been device-tested.
