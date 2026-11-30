---
changelogVersion: 1
plugin: "byaiden_heygen"
version: "1.2.0"
locale: "zh-CN"
---
# Changelog

## [1.2.0]

### Added

- `POST /v3/videos` 和 OpenAI 视频接口支持 Avatar 6：模型 `heygen-avatar-6` 与 `heygen-avatar-6-turbo`，可用数字人形象或照片说话，输出 `1080p` 或 `2k`，支持 `motion_prompt`、`engine.motion_expressiveness` 和 `engine.reference_look_id`。
- Avatar 6 支持 `service_tier` 字段（`default` 或 `fast`）。加速档渲染更快，按默认档的 2 倍计费。
- Avatar 6 上报 `seconds`、`resolution`、`service_tier` 三项用量，README 提供两个模型的价格表达式，模型广场可显示为价格表。

### Changed

- 照片说话（`type` 为 `image`）现在也可以在 Avatar 6 模型上运行，不再只限 `heygen-avatar-iv`。
