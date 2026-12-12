---
locale: zh-CN
---
# HeyGen

[English](README.md) | **简体中文**

通过 [HeyGen API v3](https://developers.heygen.com/) 生成数字人视频：HeyGen 的数字人形象或任意人像照片，在 Avatar III、IV、V 或 Avatar 6 引擎上朗读文案或对口型播放一段音频。插件还支持把视频翻译成另一种语言、把视频口型同步到新的音频，以及用 HeyGen Image 1 生成同一人物在新场景中的照片。

插件只使用 HeyGen 的 v3 接口。v1、v2 接口（`/v2/video/generate`、`/v1/video_status.get`）已于 2026 年 10 月 31 日停用，正在被移除。插件调用的所有接口（`/v3/videos`、`/v3/video-translations`、`/v3/lipsyncs`、`/v3/avatars/looks/{look_id}` 和 `/v3/models/images`）都是 HeyGen 接口文档中的 v3 接口。

## 渠道设置

- 安装插件后，新建“任务插件”类型的渠道，并绑定 `byaiden_heygen`。
- 密钥填写 HeyGen 应用 Developers 页面创建的 API Key（按量付费的 API 额度）。插件通过 HeyGen 的 `X-Api-Key` 请求头发送。受限密钥需要视频、视频翻译、口型同步和图片（`images:write`）的写权限，以及数字人形象和图片（`images:read`）的读权限。
- API 地址留空即使用 `https://api.heygen.com`。
- 在渠道中添加要提供的模型，也可以通过模型映射以其他名称提供。

## 模型与接口

| 模型 | HeyGen 操作 |
| --- | --- |
| `heygen-avatar-iii` | `POST /v3/videos`，引擎 `avatar_iii` |
| `heygen-avatar-iv` | `POST /v3/videos`，引擎 `avatar_iv`（HeyGen 默认引擎）；也支持照片说话 |
| `heygen-avatar-v` | `POST /v3/videos`，引擎 `avatar_v` |
| `heygen-avatar-6` | `POST /v3/videos`，引擎 `heygen-avatar-6`（Avatar 6 质量版）；1080p 或 2K，支持数字人形象和照片说话 |
| `heygen-avatar-6-turbo` | `POST /v3/videos`，引擎 `heygen-avatar-6-turbo`（Avatar 6 Turbo，更快更便宜）；选项相同 |
| `heygen-video-translate` | `POST /v3/video-translations` |
| `heygen-lipsync` | `POST /v3/lipsyncs` |
| `heygen-image-1` | `POST /v3/models/images`（HeyGen Image 1，模式 `identity_remix`），在 `GET /v3/models/images/{generation_id}` 轮询 |

| 接口 | 功能 | 模型 |
| --- | --- | --- |
| `POST /v1/videos` | OpenAI 视频接口。`prompt` 是朗读文案；`avatar_id` 和 `voice_id` 指定形象和声音，或用 `input_reference`（URL 或 multipart 上传）提供一张人像做照片说话。`size` 决定画幅和分辨率（Avatar 6 上短边不小于 1440 像素为 2K，其余为 1080p）。`audio_url` 可代替文案。 | 数字人模型 |
| `POST /v3/videos` | HeyGen 原生请求体，`type` 为 `avatar` 或 `image`。未写 `model` 时由 `engine.type` 选择模型，都没有时默认 Avatar IV。Avatar 6 的 `resolution` 为 `1080p`（默认）或 `2k`，`service_tier` 为 `default` 或 `fast`，动作用 `motion_prompt` 和 `engine.motion_expressiveness`（`default` 或 `less`）控制，不接受顶层的 `expressiveness`。 | 数字人模型 |
| `GET /v3/videos/{video_id}` | 查询数字人视频。 | 数字人模型 |
| `POST /v3/video-translations` | HeyGen 翻译请求体，每个请求一个目标语言（`output_language`，或只含一项的 `output_languages`）。 | `heygen-video-translate` |
| `GET /v3/video-translations/{video_translation_id}` | 查询翻译任务。 | `heygen-video-translate` |
| `POST /v3/lipsyncs` | HeyGen 口型同步请求体：`video` 与要同步的 `audio`。 | `heygen-lipsync` |
| `GET /v3/lipsyncs/{lipsync_id}` | 查询口型同步任务。 | `heygen-lipsync` |
| `POST /v1/images/generations`、`POST /v1/images/edits` | OpenAI 图片接口。`prompt` 描述场景。人物照片放在 `identity_images`（1 到 5 个 URL、data URL 或 HeyGen 图片对象），编辑接口也可以用 `image` 以文件或 URL 提供。一张场景参考图放在 `reference_images`（或 `reference_image` 文件）。`n` 是图片数量（1 到 5），`size` 换算成最接近的 HeyGen 画幅（`auto` 由 HeyGen 决定），`seed` 原样传递。所有图片生成完后才返回。 | `heygen-image-1` |
| `POST /v3/models/images` | HeyGen 原生请求体：`identity_images`（1 到 5 张）、最长 16,000 字符的 `prompt` 和/或一项 `reference_images`、`aspect_ratio`、`num_images`（1 到 5，默认 1）和 `seed`。 | `heygen-image-1` |
| `GET /v3/models/images/{generation_id}` | 查询图片生成任务。每张图片带网关下载地址、`width`、`height` 和 `seed`。 | `heygen-image-1` |

HeyGen 路径同时在 `/byaiden_heygen` 前缀下提供。OpenAI 风格的视频通过 `GET /v1/videos/{task_id}` 轮询，从 `GET /v1/videos/{task_id}/content` 下载。原生视频生成与 HyperFrames 查询优先返回官方视频和封面直链；字幕、音频和生成图片仍使用网关下载地址。

数字人形象和声音的 ID 来自 HeyGen 的列表接口（`GET /v3/avatars/looks`、`GET /v3/models/audio/voices`），插件不代理这些接口，请在 HeyGen 应用中或直接用 API Key 查询。选择引擎前请查看形象的 `supported_api_engines`，形象不支持的引擎会被 HeyGen 拒绝。

## 形象克隆、音色克隆、Video Agent 和 HyperFrames

将插件上传并启用为 1.5.0，然后在渠道中添加下表的模型。使用 New API 令牌调用这些接口。启用限制权限的 HeyGen 密钥时，给所用操作配置对应的读写权限。形象授权、临时音色清理和 Video Agent 续聊使用创建任务时的渠道，渠道内的密钥应属于同一个 HeyGen 工作区。

仅一次性口播在即时克隆时发送 `temporary:true`。成功查询可取得限时的官方 `preview_audio_url`，请先私有归档。最终视频成功后，由后台用原令牌向 `/byaiden_heygen/v3/models/audio/voices/{克隆任务号}/cleanup` 提交 POST，正文为 `{"model":"heygen-voice-clone","voice_id":"原音色标识"}`，沿用关联号和独立的固定清理幂等键。网关校验来源任务归属及渠道，插件只对成功、ACTIVE、标记为临时且标识一致的音色调用官方 DELETE。仅 `data.status=ok` 确认清理。插件申报 `requests=0`，部署时需验证渠道计费表达式和密钥的删除权限。级联网关从最内层开始全部升级，再发布调用方。普通音色和历史任务不适用。

| 模型 | 创建 | 查询 |
| --- | --- | --- |
| `heygen-avatar-clone` | `POST /v3/avatars` | `GET /v3/avatars/looks/{task_id}` |
| `heygen-voice-clone` | `POST /v3/models/audio/voices` | `GET /v3/models/audio/voices/{task_id}` |
| `heygen-video-agent` | `POST /v3/video-agents` | `GET /v3/video-agents/{session_id}` |
| `heygen-hyperframes` | `POST /v3/hyperframes/renders` | `GET /v3/hyperframes/renders/{render_id}` |

- **克隆形象**。提交 `type: "photo"` 或 `type: "digital_twin"`、`name` 和 `file: { "type": "url", "url": "https://…" }`。用返回的 `task_id` 查询训练，`avatar_item.id`（创建）或 `id`（查询）是能传给视频接口的 HeyGen 形象 ID。数字分身训练完成或进入 `pending_consent` 后，用该任务的 `task_id` 调用 `POST /v3/avatars/{task_id}/consent`，请求体为 `{}`。让本人打开返回的 `data.url` 完成授权，随后用授权响应的新 `task_id` 调用 `GET /v3/avatars/{task_id}`，等待 `consent_status` 为 `accepted`。
- **克隆音色**。提交 `mode: "instant"` 或 `mode: "professional"` 和 `audio` 数组，数组元素是 URL 或 Base64 媒体对象。即时克隆需要 `name` 和一段录音，专业克隆接受 1 至 10 段。用 `task_id` 查询，`status` 为 `ACTIVE` 时可在视频请求里使用返回的 `voice_id`。专业音色创建使用 HeyGen 工作区已有的训练名额。
- **Video Agent**。提交 `{"prompt":"…","mode":"generate"}` 一次成片，或用 `"mode":"chat"` 进入多轮对话。用响应的 `session_id` 查询本轮。查询同时返回 `status`、`messages` 和 `turn_complete`。在 `reviewing` 或 `waiting_for_input` 且 `turn_complete` 为 `true` 时，用本轮的 `session_id` 向 `POST /v3/video-agents/{session_id}` 发送 `{"message":"…"}`。每次回复都返回新的 `session_id`。成片轮次的 `video_url` 是网关下载地址，`heygen_video_id` 是 HeyGen 返回的成片标识。
- **HyperFrames**。提交 `{"project":{"type":"url","url":"https://example.com/composition.zip"}}`，也可用 `type: "base64"`、`media_type: "application/zip"` 和 `data` 内联 ZIP。使用返回的 `render_id` 查询，完成后从 `video_url` 下载。

共享渠道使用公开媒体 URL 或内联 Base64。支持按克隆请求次数和输出视频秒数配置价格。形象授权的 `requests` 为 0，无成片的 Agent 对话轮次按 `seconds = 0` 结算，HyperFrames 还报告分辨率和帧率档位（至多 30、至多 60、超过 60 fps）。要按这些字段结算，请在管理后台为模型设置用量表达式。

### 查询 HeyGen 官方视频信息

视频接口的 `id` 仍用于 `GET /v1/videos/{id}` 和 `GET /v1/videos/{id}/content`。查询响应在有值时还会返回 `video_id`（HeyGen 官方视频 ID）、`video_page_url`（HeyGen 应用页面）和 `video_url`（临时签名下载地址）。页面按 HeyGen 的权限打开，签名过期后可继续用网关的 `/content` 下载。原版 New API 的 `POST /v1/videos` 创建回执提供网关 ID。如果提交时就需要官方 ID，请用插件原生接口 `POST /byaiden_heygen/v3/videos` 并读取 `data.heygen_video_id`。

`GET /byaiden_heygen/v3/videos/{task_id}` 与 `GET /byaiden_heygen/v3/hyperframes/renders/{task_id}` 仍使用网关令牌和公开任务 ID。任务成功后，`data.video_url` 和 `data.thumbnail_url` 优先使用 HeyGen 签名直链，另以 `heygen_video_url`、`heygen_thumbnail_url` 标明来源。网关制品地址保留在 `gateway_video_url`、`gateway_thumbnail_url`，没有可识别直链时才用于对应主字段。下载直链时不要发送网关令牌，也不要记录签名参数。

升级后可用原任务 ID 复查，确认 `data.status=completed` 且 `data.video_url` 与 `data.heygen_video_url` 相同，再验证能读取视频。查询不会刷新已保存的签名；历史级联任务如果没有保存官方链接，插件无法还原。可尝试网关制品下载刷新过期地址。`app.heygen.com/videos/{video_id}` 形式的管理页面只用于恢复官方 ID。

## 计费

HeyGen 的视频操作按输出秒数计费，HeyGen Image 1 按图片张数计费。插件上报以下用量：

- Avatar III、IV、V：“数字人视频生成单价”（`seconds`）和“数字人类型”（`avatar_type`：`digital_twin`、`studio_avatar` 或 `photo_avatar`）。文案按估算的朗读时长预扣（约每秒 2.5 个英文单词或 4 个中日韩字符，按语速换算并留有余量）；音频预扣 300 秒。提交时还不知道形象类型，因此按该引擎最贵的类型预扣（Avatar III 为工作室数字人，IV、V 为数字分身；照片说话为照片数字人）。渲染期间插件通过 `GET /v3/avatars/looks/{id}` 读取形象类型，任务完成后按 HeyGen 返回的时长和实际类型结算。
- Avatar 6（`heygen-avatar-6`、`heygen-avatar-6-turbo`）：“数字人视频生成单价”（`seconds`）、“输出分辨率”（`resolution`：`1080p` 或 `2k`）和“服务档位”（`service_tier`：`default` 或 `fast`）。HeyGen 对 Avatar 6 按分辨率和档位定价，与形象类型无关，因此不读取形象。秒数的预扣方式与其他数字人模型相同，完成后按返回时长结算；分辨率和档位取请求里的值（未填时为 1080p 和默认档）。加速档渲染最多快 2.5 倍，价格是默认档的 2 倍。
- `heygen-video-translate`：“视频翻译单价”（`seconds`）、“翻译模式”（`mode`：`speed` 或 `precision`）和“是否仅翻译音频”（`audio_only`）。按 `start_time` 到 `end_time` 的区间预扣，没有 `end_time` 时预扣 300 秒，完成后按返回时长结算。
- `heygen-lipsync`：“口型同步单价”（`seconds`）和“口型同步模式”（`mode`），预扣与结算方式同上。
- `heygen-image-1`：“图片生成单价”（`image_count`）。按请求的张数预扣（`num_images`，OpenAI 图片接口为 `n`；默认 1 张），完成后按 HeyGen 实际交付的张数结算。失败或取消的任务不交付图片，预扣额度退回。如果不用表达式而用按次固定价格，网关会把该价格乘以图片张数。

以下是按 HeyGen 自助 API 标价（[帮助中心](https://help.heygen.com/en/articles/10060327-heygen-api-pricing-credits-explained)，2026 年 11 月 9 日更新）写的推荐任务表达式，单位为美元。视频按分钟标价、按秒计费：视频表达式里的数字都是每秒单价（每分钟标价除以 60），收费与按分钟标价完全相同。下面所有表达式都能在模型广场显示成价格表。加价时把每个数字乘以利润系数，不要在末尾追加 `* 1.2` 之类的系数，否则模型广场无法显示价格表；网关按 美元 × 500000 扣额度。

`heygen-avatar-iii`（数字分身每分钟 $0.60，工作室和照片数字人 $0.99）：

```text
u("avatar_type") == "digital_twin" ? tier("digital twin", u("seconds") * 0.01) : tier("studio or photo", u("seconds") * 0.0165)
```

`heygen-avatar-iv`（照片数字人每分钟 $2.31，数字分身和工作室数字人 $4.83）：

```text
u("avatar_type") == "photo_avatar" ? tier("photo", u("seconds") * 0.0385) : tier("twin or studio", u("seconds") * 0.0805)
```

`heygen-avatar-v`（数字分身每分钟 $7.20；HeyGen 未列出 Avatar V 的其他类型价格）：

```text
tier("base", u("seconds") * 0.12)
```

`heygen-avatar-6`（API 后台价格页的每秒单价，2026 年 11 月：1080p $0.10，2K $0.145；加速档为 2 倍）：

```text
u("service_tier") == "fast" && u("resolution") == "2k" ? tier("2k fast", u("seconds") * 0.29) : u("service_tier") == "fast" ? tier("1080p fast", u("seconds") * 0.2) : u("resolution") == "2k" ? tier("2k", u("seconds") * 0.145) : tier("1080p", u("seconds") * 0.1)
```

`heygen-avatar-6-turbo`（每秒 1080p $0.05，2K $0.0875；加速档为 2 倍）：

```text
u("service_tier") == "fast" && u("resolution") == "2k" ? tier("2k fast", u("seconds") * 0.175) : u("service_tier") == "fast" ? tier("1080p fast", u("seconds") * 0.1) : u("resolution") == "2k" ? tier("2k", u("seconds") * 0.0875) : tier("1080p", u("seconds") * 0.05)
```

`heygen-video-translate`（快速模式仅音频每分钟 $0.57，快速模式含口型 $0.81，精准模式 $1.50）：

```text
u("mode") == "precision" ? tier("precision", u("seconds") * 0.025) : u("audio_only") == true ? tier("speed audio only", u("seconds") * 0.0095) : tier("speed", u("seconds") * 0.0135)
```

`heygen-lipsync`（快速每分钟 $0.84，精准 $1.74）：

```text
u("mode") == "precision" ? tier("precision", u("seconds") * 0.029) : tier("speed", u("seconds") * 0.014)
```

`heygen-image-1`（每张生成图片 $0.28，所有画幅相同，每个任务 1 到 5 张都按此价格）：

```text
tier("base", u("image_count") * 0.28)
```

HeyGen 会不定期调整价格，单独签约的价格也不同；保存前请在 HeyGen 后台核对。

## 示例

```bash
curl https://your-gateway.example.com/v1/videos \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"model": "heygen-avatar-iv", "prompt": "欢迎了解我们的产品。", "avatar_id": "YOUR_LOOK_ID", "voice_id": "YOUR_VOICE_ID", "size": "1920x1080"}'
```

```bash
curl https://your-gateway.example.com/v3/video-translations \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"video": {"type": "url", "url": "https://example.com/talk.mp4"}, "output_language": "Spanish (Spain)", "mode": "speed"}'
```

```bash
curl https://your-gateway.example.com/v1/images/generations \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"model": "heygen-image-1", "prompt": "火车窗边的半身像，穿藏青色羊毛大衣，柔和的日光。", "identity_images": ["https://example.com/me-1.jpg", "https://example.com/me-2.jpg"], "n": 2, "size": "1024x1536", "response_format": "b64_json"}'
```

## 经由另一个 New API 网关

另一个网关可以通过你的网关转售 HeyGen。两个网关都要安装本插件的同一版本：

- 直接调用 HeyGen 的网关按上文创建任务插件渠道。
- 另一个网关创建 **New API** 渠道（类型 60）：Base URL 填第一个网关的地址，密钥填第一个网关的令牌，在「上游任务插件」中选择 `byaiden_heygen`，并添加 HeyGen 模型。

外层网关把 HeyGen 原生请求发到第一个网关的 `/byaiden_heygen/v3/...` 路径，用令牌作为 Bearer 密钥，在那里轮询任务，并通过第一个网关的下载地址取回结果。请把第一个网关的服务器地址（`ServerAddress`）设成外层网关能访问的地址，下载地址由它生成。每个网关用自己的任务表达式向自己的用户计费，上面的表达式在两个网关上都适用。

- 两个网关都按 HeyGen 返回的时长结算秒数。Avatar 6 在两个网关上按相同的分辨率和档位结算。HeyGen Image 1 在两个网关上都按实际交付的张数结算。
- 第一个网关不提供 HeyGen 的形象列表，外层网关读不到形象类型，按预扣类型结算：Avatar III 为工作室数字人，IV 和 V 为数字分身。Avatar IV 和 V 上这与实际类型价格相同；Avatar III 上数字分身视频在外层网关按工作室数字人的价格计费。照片数字人始终按照片数字人计费。

## 限制

- 媒体须为公开的 `http(s)` URL；照片说话的图片也可以是 base64 或 multipart 上传。HeyGen Image 1 接受公开的 `https` URL（HeyGen 不跟随重定向，最多下载 16 MiB）、data URL、base64（图片数据最多 5 MiB）或 multipart 上传。HeyGen 的 `asset_id` 会被拒绝，因为它指向网关自己 HeyGen 账号中的文件。
- `callback_url`、`callback_id`、`output_upload(s)` 和 `watermark` 会被拒绝，请轮询任务。
- HeyGen Image 1 每个任务生成 1 到 5 张同一人物的 PNG，最大 3840 × 2160，同一任务的图片尺寸相同。每张人物照片和参考图都必须只有一个人，否则任务以 `no_face_detected` 或 `multiple_faces_detected` 失败，并指出需要替换的照片。
- 在 `POST /v1/images/generations` 和 `/v1/images/edits` 上，返回的 `url` 是 HeyGen 自己的预签名图片链接，会过期。需要图片本身时请设置 `response_format` 为 `b64_json`，或在 `GET /v3/models/images/{generation_id}` 查询任务以获得网关下载地址。`mask`、`quality`、`style`、`background`、`output_format` 和流式输出会被拒绝，HeyGen Image 1 没有这些选项。
- 图片任务提交时把网关任务 ID 作为 HeyGen 的 `Idempotency-Key` 发送，重复提交会返回第一次的任务，不会再生成（和收费）一次。HeyGen Image 1 任务提交后无法取消。
- 单个数字人场景最长 30 分钟。不提供 Studio 多场景、电影感数字人、模板、HeyGen Video（`/v3/models/videos`）和 Avatar 6 的模型接口（`/v3/models/avatars`，参考照片或视频加语音）；Avatar 6 通过 `/v3/videos` 提供。
- Avatar 6 只输出 `1080p` 或 `2k`，也只有 Avatar 6 能输出 `2k` 或使用 `service_tier` `fast`。形象的 `supported_api_engines` 里须列有 Avatar 6 引擎。
- 每个翻译请求只对应一种目标语言，多种语言请分别提交。
- 不能设置 `seconds`：视频时长由文案或音频决定。
- 社区插件的原生路由只接受 `Authorization: Bearer` 形式的网关令牌。
- HeyGen 的输出链接是有时效的预签名地址；通过网关下载时会先获取新地址。
