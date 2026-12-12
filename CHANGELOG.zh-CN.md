---
changelogVersion: 1
plugin: "byaiden_heygen"
version: "1.5.0"
locale: "zh-CN"
---
# Changelog

## [1.5.0]

- 支持官方音色试听直链及临时即时音色清理，校验原任务归属和音色身份，不清理历史克隆。

## [1.4.1]

- 原生视频和 HyperFrames 查询成功后优先返回 HeyGen 视频和封面签名直链，单独保留网关备用下载地址。公开任务 ID 和计费逻辑不变。

## [1.3.0]

### Added

- HeyGen Image 1：模型 `heygen-image-1` 根据 1 到 5 张 `identity_images` 加上 `prompt`（最长 16,000 字符）、一项 `reference_images` 或两者，生成同一人物在新场景中的 1 到 5 张照片。通过 HeyGen 的 `POST /v3/models/images` 提交，在 `GET /v3/models/images/{generation_id}` 轮询，支持 `aspect_ratio`、`num_images` 和 `seed`。
- `heygen-image-1` 支持 OpenAI 图片接口（`POST /v1/images/generations` 和 `POST /v1/images/edits`，JSON 或 multipart）：`n` 是图片数量，`size` 换算成最接近的画幅，图片文件或 URL 作为人物照片。
- 用量 `image_count`（“图片生成单价”）：按请求的张数预扣，按 HeyGen 实际交付的张数结算。README 给出按 HeyGen 每张 $0.28 写的价格表达式，可显示为价格表。
- 图片任务提交时把网关任务 ID 作为 HeyGen 的 `Idempotency-Key` 发送，重复提交不会再生成一个收费任务。

### Changed

- HeyGen 返回 `cancelled` 的任务现在判为失败（并退回预扣额度），不再停留在未知状态。
- README 说明插件调用的所有 HeyGen 接口都是 v3 接口；HeyGen 的 v1、v2 接口已于 2026 年 10 月 31 日停用，插件从未使用，因此无需迁移。
