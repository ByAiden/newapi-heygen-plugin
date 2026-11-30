---
changelogVersion: 1
plugin: "byaiden_heygen"
version: "1.2.0"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.2.0]

### Added

- Avatar 6 on `POST /v3/videos` and the OpenAI video API: models `heygen-avatar-6` and `heygen-avatar-6-turbo`, for avatar looks and talking photos, at `1080p` or `2k`, with `motion_prompt`, `engine.motion_expressiveness` and `engine.reference_look_id`.
- The `service_tier` field (`default` or `fast`) on Avatar 6. The fast tier renders sooner and is billed at twice the default rate.
- Avatar 6 reports the usage facts `seconds`, `resolution` and `service_tier`, and the README has price expressions for both models that show as price tables.

### Changed

- A talking photo (`type` `image`) now also runs on the Avatar 6 models, not only on `heygen-avatar-iv`.
