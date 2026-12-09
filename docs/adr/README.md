# Decision records

One decision per file. Records 0001–0019 are the Build plan's decisions; later ones were made while building. To add one, copy `template.md` (see AGENTS.md, "When to write a decision record").

| #    | Decision                                                                                                                    | Status                     |
| ---- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 0001 | [Use strict TypeScript](0001-language.md)                                                                                   | Accepted                   |
| 0002 | [Build on Manifest V3](0002-extension-platform.md)                                                                          | Accepted                   |
| 0003 | [Build with WXT](0003-build-framework.md)                                                                                   | Accepted                   |
| 0004 | [Write the side panel in Preact with Signals](0004-side-panel-ui.md)                                                        | Accepted                   |
| 0005 | [Keep in-tab code plain TypeScript under 15 KB](0005-in-tab-code.md)                                                        | Accepted, narrowed by 0028 |
| 0006 | [Model status changes as pure rules and a typed transition table](0006-status-transitions.md)                               | Accepted                   |
| 0007 | [Use a pnpm workspace with core, provider and extension packages](0007-repository-layout.md)                                | Accepted                   |
| 0008 | [Style with CSS variables](0008-styling.md)                                                                                 | Accepted                   |
| 0009 | [Render favicons from SVG at runtime](0009-icons.md)                                                                        | Accepted                   |
| 0010 | [Use Vitest with V8 coverage at 100%](0010-unit-tests.md)                                                                   | Accepted                   |
| 0011 | [Test in Chromium with Playwright and the extension loaded](0011-browser-tests.md)                                          | Accepted                   |
| 0012 | [Measure test quality with Stryker mutation testing](0012-test-quality.md)                                                  | Accepted                   |
| 0013 | [Enforce layers with dependency-cruiser in CI](0013-architecture-rules.md)                                                  | Accepted                   |
| 0014 | [Lint and format with Biome](0014-lint-and-format.md)                                                                       | Accepted                   |
| 0015 | [Run CI on GitHub Actions with Codecov and README badges](0015-ci.md)                                                       | Accepted                   |
| 0016 | [Automate releases with release-please and a Web Store upload](0016-releases.md)                                            | Accepted                   |
| 0017 | [Document decisions as ADRs and architecture as C4 diagrams](0017-documentation.md)                                         | Accepted                   |
| 0018 | [Publish the source on GitHub under MIT](0018-source.md)                                                                    | Accepted                   |
| 0019 | [Request provider permissions optionally, per provider](0019-provider-permissions.md)                                       | Accepted, narrowed by 0027 |
| 0020 | [Providers read a plain page snapshot](0020-providers-read-a-page-snapshot.md)                                              | Accepted                   |
| 0021 | [Test with in-memory port fakes and WXT's fakeBrowser](0021-fake-browser.md)                                                | Accepted                   |
| 0022 | [Classify status from neutral signals in a fixed priority order](0022-status-rules-input-and-priority.md)                   | Accepted                   |
| 0023 | [Apply verdicts through an explicit transition table, with an unread policy](0023-transition-table-and-unread-policy.md)    | Accepted, narrowed by 0028 |
| 0024 | [Give each marker its selector in the provider's watch scope](0024-marker-selectors-in-the-watch-scope.md)                  | Accepted                   |
| 0025 | [Read a copy of the page's session data through a read-only fetch tap](0025-read-only-session-data-tap.md)                  | Accepted                   |
| 0026 | [Unit test the DOM adapters with happy-dom](0026-happy-dom-for-dom-adapters.md)                                             | Accepted                   |
| 0027 | [Declare the in-tab scripts in the manifest until the settings screen exists](0027-static-in-tab-scripts-until-settings.md) | Accepted, extended by 0030 |
| 0028 | [Light a tab on a change, and clear it when the tab is shown](0028-what-lights-a-tab.md)                                    | Accepted                   |
| 0029 | [Report each tab's presentation to the background in one versioned message](0029-tab-to-background-message.md)              | Accepted                   |
| 0030 | [Count lit tabs per window on the badge, and keep session tabs loaded](0030-per-window-badge-and-keep-loaded.md)            | Accepted                   |
