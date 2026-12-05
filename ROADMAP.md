# Rattil — approved development roadmap
Approved 2026-12-05. Quality, accuracy and daily usability take priority over adding sections. Preserve existing local records and Shamarli edition.
- V5.9 Reader mastery: verify verse boundary geometry before broadening text highlighting; improve render latency, adjacent-page preloading, desktop keyboard navigation and clarity.
- V6.0 Interactive recitation: active verse, automatic advance/page turns, verse/range repeat.
- V6.1 In-reader self-recitation: conceal/reveal, self-assessment, error tracking; do not claim automated voice assessment.
- V6.2 Assignment integration: open at assigned range, highlight memory/review, explicit completion inside reader, configurable review distribution. Assignments persist until recorded; preparation days are not completion days.
- V6.3 Mastery tracking: strong/weak coverage, monthly progress, frequent errors and review suggestions.
- V6.4 Reliability: offline, cross-device PDF loading, memory/battery, end-to-end mobile and desktop testing.
Deferred: Firebase sync, AI voice assessment, notifications.
Verification gates: exact PDF hash; verse-end coordinates are not full verse boundaries. No general text masks/highlighting until geometry is visually checked. Syntax checks do not establish browser correctness. Preserve explicit self-confirmation before recording completion.

## Final review status — 2026-12-05
V6.4.8: all eight application sections received source-level review and fixes. GitHub Actions run 47535369093 succeeded (PDF hash, verse-end data generation, bundled PDF renderer, deployment). Eight isolated logic checks passed: overlapping memorized verses, overlapping reading pages, completed khatma, balanced review allocation, persistent pending review, partial review, mastery counters, and page-map total. Inline JavaScript and service worker parse successfully. These are not end-to-end browser tests.
Release gate remaining: actual iPhone and desktop browser tests, offline cold start after preparation, audio playback and downloads, visual review of Shamarli page numbering and verse-end geometry. Full verse text highlighting remains experimental on page 9 only. Do not label V7.0 final until the remaining gates are resolved or explicitly deferred by the owner.

## Visual polish — release candidate V6.9
Owner-approved phases V6.5–V6.9 implemented: compact shell and home, focused Quran reader, compact range forms with previews, custom audio transport and compact juz map. Deployment run 47554463172 succeeded. Re-ran eight isolated logic tests successfully on V6.9; scripts parse. V7.0 remains gated by real device/browser and offline verification and visual verse geometry checks. No new functionality or changes to existing storage schemas intended in this visual phase.
