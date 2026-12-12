# HeyGen 中转站接口接入手册

本文面向 Java 后台和 PowerShell 7 联调。网关地址为 `https://aitokens.website`，任务插件为 `byaiden_heygen` 1.4.0。参数和字段以插件版本 `888f9dc` 的实现为准。

## 1. 模型与路由

下表中的 `{taskId}` 均为 New API 公开任务 ID，通常以 `task_` 开头。原生风格接口统一以 `/byaiden_heygen` 开头。

| 模型 | 创建 | 查询 |
| --- | --- | --- |
| `heygen-avatar-iii` | `POST /byaiden_heygen/v3/videos` 或 `POST /v1/videos` | `GET /byaiden_heygen/v3/videos/{taskId}` 或 `GET /v1/videos/{taskId}` |
| `heygen-avatar-iv` | 同上 | 同上 |
| `heygen-avatar-v` | 同上 | 同上 |
| `heygen-avatar-6` | 同上 | 同上 |
| `heygen-avatar-6-turbo` | 同上 | 同上 |
| `heygen-video-translate` | `POST /byaiden_heygen/v3/video-translations` | `GET /byaiden_heygen/v3/video-translations/{taskId}` |
| `heygen-lipsync` | `POST /byaiden_heygen/v3/lipsyncs` | `GET /byaiden_heygen/v3/lipsyncs/{taskId}` |
| `heygen-image-1` | `POST /byaiden_heygen/v3/models/images` 或 `POST /v1/images/generations`、`POST /v1/images/edits` | `GET /byaiden_heygen/v3/models/images/{taskId}`。兼容接口在原请求内等结果。 |
| `heygen-avatar-clone` | `POST /byaiden_heygen/v3/avatars` | `GET /byaiden_heygen/v3/avatars/looks/{taskId}`。数字分身还有独立的本人授权任务。 |
| `heygen-voice-clone` | `POST /byaiden_heygen/v3/models/audio/voices` | `GET /byaiden_heygen/v3/models/audio/voices/{taskId}` |
| `heygen-video-agent` | `POST /byaiden_heygen/v3/video-agents`，续聊用 `POST /byaiden_heygen/v3/video-agents/{taskId}` | `GET /byaiden_heygen/v3/video-agents/{taskId}` |
| `heygen-hyperframes` | `POST /byaiden_heygen/v3/hyperframes/renders` | `GET /byaiden_heygen/v3/hyperframes/renders/{taskId}` |

## 2. 鉴权、ID 与 PowerShell 初始化

客户端使用 `Authorization: Bearer <中转站令牌>`。HeyGen API Key 配置在绑定 `byaiden_heygen` 的任务插件渠道。渠道和调用令牌需允许目标模型。原生 JSON 请求使用 UTF-8，示例都显式填写 `model`。原生视频省略模型时用 `engine.type` 推断，二者都省略时用 Avatar IV。其他原生路由省略模型时用对应默认模型。

| ID | 作用 |
| --- | --- |
| 中转站任务 ID | 用于查询、续聊、授权关联和下载。字段随接口变化，可能是顶层 `id`、`data.task_id`、`data.video_id`、`data.generation_id`、`data.session_id` 等。 |
| HeyGen 视频 ID | `/v1/videos/{taskId}` 的 `video_id`，或原生视频的 `data.heygen_video_id`。可关联 HeyGen 官方记录。 |
| HeyGen 形象 ID | 创建形象的 `data.avatar_item.id` 或查询 Look 的 `data.id`，后续填入 `avatar_id`。 |
| HeyGen 音色 ID | 音色接口的 `data.voice_id`。状态为 `ACTIVE` 后可填入后续视频的 `voice_id`。 |
| HeyGen 形象组 ID | `avatar_group.id` 或 `group_id`。发起网关授权时通过克隆任务 ID 查到对应组。 |

在 PowerShell 7 中运行以下公共配置。之后可以在同一窗口分别运行各节。替换 `YOUR_*`、`example.com` 和本地文件路径。每次运行创建示例都会提交一次新任务。

```powershell
$BaseUrl = 'https://aitokens.website'
$Native = "$BaseUrl/byaiden_heygen"
$Token = (Read-Host '请输入中转站令牌' -MaskInput).Trim()
$Headers = @{ Authorization = "Bearer $Token" }

function Invoke-HeyGenJson {
    param([string]$Uri, [hashtable]$Body)

    $Request = @{
        Uri         = $Uri
        Method      = 'Post'
        Headers     = $Headers
        ContentType = 'application/json; charset=utf-8'
        Body        = ($Body | ConvertTo-Json -Depth 20)
        TimeoutSec  = 660
        ErrorAction = 'Stop'
    }
    Invoke-RestMethod @Request
}

function Wait-NewApiTask {
    param([string]$TaskId, [int]$MaxChecks = 60)

    if ([string]::IsNullOrWhiteSpace($TaskId)) { throw '缺少中转站任务 ID' }

    for ($i = 0; $i -lt $MaxChecks; $i++) {
        $Task = Invoke-RestMethod -Uri "$BaseUrl/v1/tasks/$TaskId" -Headers $Headers -ErrorAction Stop
        Write-Host "$TaskId $($Task.status) $($Task.progress)"

        if ($Task.status -in @('SUCCESS', 'FAILURE')) { return $Task }
        if ($i + 1 -lt $MaxChecks) { Start-Sleep -Seconds 5 }
    }
    throw "等待超时，保留 $TaskId 稍后继续查询"
}

$Models = Invoke-RestMethod -Uri "$BaseUrl/v1/models" -Headers $Headers -ErrorAction Stop
$Models.data | Where-Object { $_.id -like 'heygen-*' } | Select-Object id
```

### 媒体字段

| 形式 | 示例 | 使用范围 |
| --- | --- | --- |
| 文件地址 | `{"type":"url","url":"https://example.com/file"}` | 各媒体接口。有些字段也接受 URL 字符串。用 HeyGen 能直接下载的 HTTPS 文件地址。 |
| 内联 Base64 | `{"type":"base64","media_type":"audio/wav","data":"..."}` | 形象和音色克隆、视频人像、图像、Video Agent 附件、HyperFrames ZIP。`data` 为文件字节的 Base64，`media_type` 按文件填写。 |
| multipart 文件 | 上传实际文件 | 兼容视频的 `input_reference` 和兼容图片编辑的 `image`、`reference_image` 等字段。 |
| HeyGen `asset_id` | 共享渠道会拒绝外部账号素材引用 | 用该接口接受的 URL 或 Base64 提交文件。 |

## 3. Avatar 数字人视频

### 原生接口输入

| 字段 | 类型、必填和约束 |
| --- | --- |
| `model` | string，选填，推荐显式传。本节五个模型之一。 |
| `type` | `avatar` 或 `image`。有 `image` 时可自动推断为 `image`。 |
| `avatar_id`、`image` | `type=avatar` 必填 `avatar_id`。`type=image` 必填 `image`，接受 URL 或 `image/*` Base64。两者互斥。 |
| `script`、`audio_url` | 二选一。`script` 最长 50,000 字符，`audio_url` 为 HTTP(S) 源音频文件。 |
| `voice_id` | 文案配已有形象时选填，可使用形象默认音色。文案配照片时必填。使用 `audio_url` 时省略。 |
| `voice_settings` | 文案模式选填。`speed` 0.5–1.5、`pitch` −50–50、`volume` 0–1、`locale` 字符串最多 35 字符、`engine_settings` 对象。 |
| `resolution` | 选填，范围见引擎表。 |
| `aspect_ratio`、`fit` | 比例 `16:9`、`9:16`、`4:5`、`5:4`、`1:1`、`auto`。适配方式 `contain`、`cover`。 |
| `output_format`、`remove_background` | `mp4` 或 `webm`。`remove_background` 为 boolean。 |
| `background` | 对象。`{"type":"color","value":"#FFFFFF"}` 或 `{"type":"image","url":"https://..."}`。与 `output_format=webm` 互斥。 |
| `caption` | 对象。可含 `file_format: "srt"` 和 `style: "default"`。 |
| `title`、`folder_id`、`brand_glossary_id` | 字符串，可指定标题、HeyGen 文件夹和术语表。 |
| `motion_prompt` | 动作描述。Avatar III 会拒绝此字段。 |
| `expressiveness` | Avatar IV 专用。`low`、`medium` 或 `high`。 |
| `service_tier` | `default` 或 `fast`。`fast` 仅限 Avatar 6 系列。 |
| `engine` | 对象。`type` 与模型一致，其他字段见下表。 |

| 模型 | `engine.type` | 分辨率 | 照片说话 | 额外 `engine` 字段 |
| --- | --- | --- | --- | --- |
| `heygen-avatar-iii` | `avatar_iii` | 720p、1080p、4k | 使用已有形象 | — |
| `heygen-avatar-iv` | `avatar_iv` | 720p、1080p、4k | 支持 | — |
| `heygen-avatar-v` | `avatar_v` | 720p、1080p、4k | 使用已有形象 | `more_blinking`（boolean）、`reference_look_id` |
| `heygen-avatar-6` | `heygen-avatar-6` | 1080p（默认）、2k | 支持 | `reference_look_id`、`motion_expressiveness`（`default` 或 `less`） |
| `heygen-avatar-6-turbo` | `heygen-avatar-6-turbo` | 1080p（默认）、2k | 支持 | 同 Avatar 6 |

表中的分辨率是插件接受范围。HeyGen 按具体形象、引擎和账户能力校验。可从克隆形象查询结果读取 `supported_api_engines`。原生创建由脚本或音频决定时长。回调字段、`audio_asset_id`、`output_upload` 和 `watermark` 会被拒绝。

### 原生接口输出

| 接口 | 读取 `data` 中的字段 |
| --- | --- |
| `POST /byaiden_heygen/v3/videos` | `video_id` 为网关任务 ID。`heygen_video_id` 为官方 ID。还有 `status`，可附 `output_format`、`resolution`。 |
| `GET /byaiden_heygen/v3/videos/{taskId}` | `id` 为网关任务 ID，另有 `status`。可含 `title`、`duration`（秒）、`created_at`、`completed_at`、`failure_code`、`failure_message`。 |
| 查询结果中的官方字段 | `heygen_video_id`、`heygen_video_page_url` 和有时效的 `heygen_video_url`。 |
| 查询结果中的网关产物地址 | `video_url`、`captioned_video_url`、`subtitle_url`、`thumbnail_url`，按实际结果返回。 |

等待或处理中可能为 `waiting`、`pending`、`queued`、`processing`、`running`、`in_progress`。`completed` 为成功，`failed`、`cancelled` 等为失败。下例测试 Avatar IV，修改 `$AvatarModel` 可测试同表其他模型。

```powershell
& {
    $AvatarModel = 'heygen-avatar-iv'
    $AvatarId = 'YOUR_LOOK_ID'
    $VoiceId = 'YOUR_ACTIVE_VOICE_ID'

    $Created = Invoke-HeyGenJson "$Native/v3/videos" @{
        model = $AvatarModel
        type = 'avatar'
        avatar_id = $AvatarId
        voice_id = $VoiceId
        script = '欢迎了解我们的产品。'
        aspect_ratio = '16:9'
        resolution = '1080p'
    }
    $Created.data | Format-List video_id, heygen_video_id, status
    $VideoTaskId = $Created.data.video_id
    Wait-NewApiTask $VideoTaskId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/videos/$VideoTaskId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 10
}
```

照片说话也可将模型改为 Avatar 6 或 6 Turbo。

```powershell
& {
    $Created = Invoke-HeyGenJson "$Native/v3/videos" @{
        model = 'heygen-avatar-iv'
        type = 'image'
        image = @{ type = 'url'; url = 'https://example.com/portrait.jpg' }
        voice_id = 'YOUR_ACTIVE_VOICE_ID'
        script = '这是照片说话测试。'
    }
    $PhotoTaskId = $Created.data.video_id
    Wait-NewApiTask $PhotoTaskId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/videos/$PhotoTaskId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 10
}
```

### OpenAI 兼容视频

`POST /v1/videos` 支持 JSON 或 multipart。`model` 选一个 Avatar 模型，`prompt` 对应原生 `script`。照片用 `input_reference`，可传 URL、媒体对象或同名 multipart 图片文件。`audio_url` 可代替 `prompt`。以下字段使用同一套原生规则，包括 `avatar_id`、`voice_id`、`type`、`title`、`folder_id`、`brand_glossary_id`、`resolution`、`aspect_ratio`、`fit`、`output_format`、`motion_prompt`、`expressiveness`、`service_tier`、`remove_background`、`voice_settings`、`background`、`caption`、`engine`。传入 `seconds` 或 `duration` 会被拒绝。

`size` 接受 `宽x高` 或分辨率字面量。宽高用于选择最接近的画幅。Avatar III、IV、V 按短边选择 720p、1080p、4K，阈值为 1080 和 2160。Avatar 6 系列以短边 1440 为 1080p 与 2K 的分界。显式 `resolution`、`aspect_ratio` 优先。

| 接口 | 响应 |
| --- | --- |
| `POST /v1/videos` | 顶层 `id`（网关任务 ID）、`object: "video"`、`model`、`status`、`progress`、`created_at`。需要在提交回执中同时获得官方 ID 时用原生创建。 |
| `GET /v1/videos/{taskId}` | 同上，另可含 `completed_at`、`seconds`（向上取整后的字符串）、`video_id`（官方 ID）、`video_page_url`、`video_url`（HeyGen 临时签名下载地址）。失败时检查 `error.code`、`error.message`。 |
| `GET /v1/videos/{taskId}/content` | 主视频二进制。其他产物可用第 10 节通用产物接口。 |

兼容状态主要为 `queued`、`in_progress`、`completed`、`failed`。`progress` 为数字。历史快照可能只保留部分官方字段。

```powershell
& {
    $Created = Invoke-HeyGenJson "$BaseUrl/v1/videos" @{
        model = 'heygen-avatar-iv'
        prompt = '欢迎了解我们的产品。'
        avatar_id = 'YOUR_LOOK_ID'
        voice_id = 'YOUR_ACTIVE_VOICE_ID'
        size = '1920x1080'
    }
    $VideoTaskId = $Created.id
    Wait-NewApiTask $VideoTaskId | Out-Host
    $Video = Invoke-RestMethod -Uri "$BaseUrl/v1/videos/$VideoTaskId" -Headers $Headers -ErrorAction Stop
    $Video | Format-List id, status, progress, video_id, video_page_url, video_url, seconds, error
}
```

## 4. 视频翻译与口型同步

| 字段 | 视频翻译 | 口型同步 | 说明 |
| --- | --- | --- | --- |
| `model` | `heygen-video-translate` | `heygen-lipsync` | 创建路由互相独立。 |
| `video` | 必填 | 必填 | URL 字符串或 `{type:"url",url:"…"}`。 |
| `audio` | 选填 | 必填 | URL 字符串或 URL 对象。口型同步用这段音频驱动画面。 |
| `output_language` 或 `output_languages` | 二选一 | — | 前者是字符串，后者是恰好一项的数组。每个目标语言单独提交。 |
| `input_language` | 选填 | — | 源语言字符串。 |
| `mode` | 选填 | 选填 | `speed`（默认）或 `precision`。 |
| `translate_audio_only` | 选填 | — | boolean，默认 `false`，只翻译音频时设为 `true`。 |
| `speaker_num` | 选填 | — | 整数 1–100。 |
| `brand_glossary_id`、`brand_voice_id` | 选填 | — | 术语表 ID。`brand_voice_id` 是兼容别名。 |
| `stock_voice_config` | 选填 | — | 对象，可含 `use_stock_voice`（boolean）和 `preferred_stock_voice_ids`（字符串数组）。 |
| `srt`、`srt_role` | 选填 | — | SRT URL，角色可为 `input` 或 `output`，依赖 `srt`。 |
| `start_time`、`end_time` | 选填 | 选填 | 0–86400 秒，结束时间大于开始时间。 |
| `fps_mode` | 选填 | 选填 | `vfr`、`cfr` 或 `passthrough`。 |
| `title`、`folder_id` | 选填 | 选填 | 字符串。 |
| `keep_the_same_format`、`enable_dynamic_duration`、`disable_music_track`、`enable_speech_enhancement`、`enable_watermark` | 选填 | 选填 | boolean。 |

两种接口都拒绝 `callback_url`、`callback_id` 和 `enable_caption`。翻译接口也拒绝 `output_uploads`。

翻译创建返回 `data.video_translation_ids`，数组内有一个网关任务 ID。查询 `data` 包含 `id`（网关任务 ID）、`status`，并可含 `title`、`input_language`、`output_language`、`duration`、`translate_audio_only`、`created_at`、`failure_code`、`failure_message`。可下载字段为 `video_url`、`audio_url`、`srt_caption_url`、`vtt_caption_url`。

```powershell
& {
    $Created = Invoke-HeyGenJson "$Native/v3/video-translations" @{
        model = 'heygen-video-translate'
        video = @{ type = 'url'; url = 'https://example.com/source-video.mp4' }
        output_language = 'English'
        mode = 'speed'
    }
    $TranslationTaskId = @($Created.data.video_translation_ids)[0]
    Wait-NewApiTask $TranslationTaskId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/video-translations/$TranslationTaskId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 10
}
```

口型同步创建返回 `data.lipsync_id`。查询 `data` 包含 `id`（同一个网关任务 ID）、`status`，可含 `title`、`duration`、`created_at`、`video_url`、`caption_url`、`failure_code`、`failure_message`。这两个路由都可用通用任务查看终态，原生成功状态为 `completed`。

```powershell
& {
    $Created = Invoke-HeyGenJson "$Native/v3/lipsyncs" @{
        model = 'heygen-lipsync'
        video = @{ type = 'url'; url = 'https://example.com/source-video.mp4' }
        audio = @{ type = 'url'; url = 'https://example.com/new-speech.wav' }
        mode = 'speed'
    }
    $LipSyncTaskId = $Created.data.lipsync_id
    Wait-NewApiTask $LipSyncTaskId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/lipsyncs/$LipSyncTaskId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 10
}
```

## 5. HeyGen Image 1

### 原生图片

| 字段 | 类型和必填情况 | 说明 |
| --- | --- | --- |
| `model` | string，建议传 | `heygen-image-1`。 |
| `identity_images` | array，必填 | 1–5 张同一人物照片，支持 HTTPS URL、图片对象、data URL、Base64。内联单张最多 5 MiB。 |
| `prompt` | string，二选一 | 场景描述，最多 16,000 字符，与 `reference_images` 至少传一个，也可同时传。 |
| `reference_images` | array，二选一 | 一个元素的场景参考图数组。 |
| `mode` | string，选填 | `identity_remix`。 |
| `aspect_ratio` | string，选填 | `1:1`、`2:3`、`3:2`、`3:4`、`4:3`、`4:5`、`5:4`、`9:16`、`16:9`。 |
| `num_images`、`seed` | integer，选填 | 数量 1–5，默认 1。随机种子 0–4294967295，Java 用 `Long`。 |

创建回执返回 `data.generation_id`（网关任务 ID）和 `data.status`。查询 `data` 含 `generation_id`、`status`、`images[]`，可再含 `model`、`num_images`、`created_at`、`failure_code`、`failure_message`。图片条目可含 `image_url`、`width`、`height`、`seed`。`completed` 时按数组获取图片，生成过程中数组可能为空。

```powershell
& {
    $Created = Invoke-HeyGenJson "$Native/v3/models/images" @{
        model = 'heygen-image-1'
        identity_images = @('https://example.com/portrait.jpg')
        prompt = '在明亮的展厅里拍摄一张半身照。'
        aspect_ratio = '4:5'
        num_images = 1
        seed = 42
    }
    $ImageTaskId = $Created.data.generation_id
    Wait-NewApiTask $ImageTaskId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/models/images/$ImageTaskId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 10
}
```

### OpenAI 兼容图片

`POST /v1/images/generations` 可发送 JSON。`POST /v1/images/edits` 可发送 JSON 或 multipart。模型为 `heygen-image-1`，`n` 为 1–5，默认 1。`size` 可以是 `宽x高`（选最接近的画幅）或 `auto`。显式 `aspect_ratio` 优先。人物照片可用 `identity_images`、`image` 或 `images`，合计 1–5 张。场景图用 `reference_images`。multipart 支持重复的 `image[]` 文件字段，单张可用 `image`，场景图用 `reference_image`。此外可传 `prompt`、`seed`、`response_format`（`url` 或 `b64_json`）及兼容字段 `user`。`stream` 可省略或设为 `false`。遮罩及 `quality`、`style`、`background`、`output_format`、`output_compression`、`moderation` 会被拒绝。

网关在原 HTTP 请求内等结果，成功返回顶层 `created`（Unix 秒）和 `data[]`。每条含 `url`，选择 `b64_json` 时可得到 `b64_json`，网关无法转换时仍可能保留 URL。宿主默认等待上限 600 秒，部署可配置。等待超时后任务可能仍在后台执行。需要保存任务 ID 和恢复查询时使用原生接口。

```powershell
& {
    $Images = Invoke-HeyGenJson "$BaseUrl/v1/images/generations" @{
        model = 'heygen-image-1'
        identity_images = @('https://example.com/portrait.jpg')
        prompt = '在明亮的展厅里拍摄一张半身照。'
        n = 1
        size = '1024x1280'
        response_format = 'url'
    }
    $Images.data | Format-List url
}
```

```powershell
& {
    $Form = @{
        model = 'heygen-image-1'
        image = (Get-Item -LiteralPath '.\portrait.jpg' -ErrorAction Stop)
        prompt = '换成室外日光环境。'
        n = '1'
        response_format = 'url'
    }
    $Request = @{
        Uri = "$BaseUrl/v1/images/edits"
        Method = 'Post'
        Headers = $Headers
        Form = $Form
        TimeoutSec = 660
        ErrorAction = 'Stop'
    }
    $Edited = Invoke-RestMethod @Request
    $Edited.data | Format-List url
}
```

## 6. 形象克隆和数字分身授权

### 创建和查询形象

| 字段 | 类型和必填情况 | 说明 |
| --- | --- | --- |
| `model` | string，建议传 | `heygen-avatar-clone`。 |
| `type` | string，必填 | `photo`（照片形象）或 `digital_twin`（视频训练的真人数字分身）。 |
| `name` | string，必填 | 形象名称，插件接受最多 2000 字符。 |
| `file` | HTTPS URL 或媒体对象，必填 | 照片内联 MIME 为 `image/*`。数字分身为 `video/*`，内联解码后最多 16,000,000 字节。 |

创建返回 `data.task_id`、`data.avatar_item`（可读 `id` 等 Look 字段）和可选 `data.avatar_group`。用 `GET /byaiden_heygen/v3/avatars/looks/{taskId}` 查询。`data.id` 是后续传给视频接口的 Look ID。其他字段有 `task_id`、`status`、`name`、`avatar_type`、`group_id`、`gender`、`tags`、`default_voice_id`、`supported_api_engines`、`image_width`、`image_height`、`preferred_orientation`、`preview_image_url`、`preview_video_url`、`error`，按上游结果返回。

- `pending`、`queued`、`processing` 时继续查询。
- `completed` 表示该训练步骤结束。照片形象可直接使用 Look ID。
- 数字分身在 `completed` 或 `pending_consent` 时可以发起授权。此时通用任务可能已是 `SUCCESS`，数字分身的实际可用性还要查看授权状态。
- `failed` 时读取 `data.error` 或通用 `fail_reason`。

```powershell
& {
    $Created = Invoke-HeyGenJson "$Native/v3/avatars" @{
        model = 'heygen-avatar-clone'
        type = 'photo'
        name = '测试照片形象'
        file = @{ type = 'url'; url = 'https://example.com/portrait.jpg' }
    }
    $CloneTaskId = $Created.data.task_id
    Wait-NewApiTask $CloneTaskId | Out-Host
    $Look = Invoke-RestMethod -Uri "$Native/v3/avatars/looks/$CloneTaskId" -Headers $Headers -ErrorAction Stop
    $Look.data | ConvertTo-Json -Depth 10
}
```

### 数字分身本人授权

用本人已授权的录制样本创建数字分身。训练进入可授权阶段后，向 `POST /byaiden_heygen/v3/avatars/{cloneTaskId}/consent` 提交 `{}`。路径填数字分身的**克隆任务 ID**。请求体可选 `model` 和 `reroute_url`（HTTPS）。授权由同一网关用户发起并沿用来源任务渠道。

创建授权返回 `data.task_id`（新的授权任务 ID）、`data.url`（供本人完成授权的页面）及可选 `data.avatar_group`。本人完成浏览器流程后，用新的授权任务 ID 查询 `GET /byaiden_heygen/v3/avatars/{consentTaskId}`。查询 `data` 可含 `task_id`、`id`（HeyGen 组 ID）、`consent_status`、`status`、`name`、`gender`、`created_at`、`looks_count`、`default_voice_id`、`error`。`consent_status=accepted` 后可用前一步的 Look ID。`pending` 时继续等，`rejected`、`declined` 或 `failed` 时读取失败详情。

```powershell
$Twin = Invoke-HeyGenJson "$Native/v3/avatars" @{
    model = 'heygen-avatar-clone'
    type = 'digital_twin'
    name = '测试数字分身'
    file = @{ type = 'url'; url = 'https://example.com/twin-training.mp4' }
}
$TwinTaskId = $Twin.data.task_id
$TwinState = Wait-NewApiTask $TwinTaskId
if ($TwinState.status -ne 'SUCCESS') { throw $TwinState.fail_reason }

$Consent = Invoke-HeyGenJson "$Native/v3/avatars/$TwinTaskId/consent" @{}
$ConsentTaskId = $Consent.data.task_id
$Consent.data | Format-List task_id, url
```

本人在浏览器完成授权后查询。

```powershell
$Group = Invoke-RestMethod -Uri "$Native/v3/avatars/$ConsentTaskId" -Headers $Headers -ErrorAction Stop
$Group.data | Format-List task_id, id, status, consent_status, error
```

## 7. 即时与专业音色克隆

| 字段 | 类型和必填情况 | 说明 |
| --- | --- | --- |
| `model` | string，建议传 | `heygen-voice-clone`。 |
| `mode` | string，必填 | `instant` 或 `professional`。专业模式需有可用训练名额。 |
| `name` | string，按模式 | 即时必填且最多 64 字符，专业可选且最多 256 字符。 |
| `audio` | array，必填 | 即时须恰好一段，专业 1–10 段。每项可用 HTTPS URL 或 Base64 对象。即时内联只接受 `audio/wav`、`audio/mpeg`，解码后最多 16,000,000 字节。 |
| `language` | string，选填 | 语言标识，最多 32 字符。合法语言由 HeyGen 校验。 |
| `remove_background_noise` | boolean，选填 | 即时模式。 |
| `gender`、`age`、`similarity` | string，选填 | 即时模式。分别支持 `male/female`、`young/old` 和 `medium/high/extra_high/max`。 |
| `image` | HTTPS URL 或 Base64，选填 | 即时模式的说话人图片。内联支持 JPEG、PNG、WebP，与 `gender`、`age` 互斥。 |

创建返回 `data.task_id`、`data.voice_id`、`data.status`。查询 `data` 还可包含 `mode`、`name`、`language`、`gender`、`locale`、`tags`、`created_at`、`preview_audio_url`、`failure_reason`。用中转站任务 ID 查，`PENDING` 时继续等待，`ACTIVE` 时可将 `voice_id` 传给视频或 Agent，`FAILED` 时读 `failure_reason`。预览音频按上游实际交付返回。

```powershell
& {
    $VoiceUrl = "$Native/v3/models/audio/voices"
    $Created = Invoke-HeyGenJson $VoiceUrl @{
        model = 'heygen-voice-clone'
        mode = 'instant'
        name = '我的测试音色'
        audio = @(@{ type = 'url'; url = 'https://example.com/authorized-recording.wav' })
    }
    $VoiceTaskId = $Created.data.task_id
    Wait-NewApiTask $VoiceTaskId | Out-Host
    $Voice = Invoke-RestMethod -Uri "$VoiceUrl/$VoiceTaskId" -Headers $Headers -ErrorAction Stop
    $Voice.data | Format-List task_id, status, voice_id, preview_audio_url, failure_reason
}
```

专业模式要求同一人录制的音频合计至少 20 分钟，总大小不超过 1,500,000,000 字节。插件校验录音条数，上游校验时长、文件大小和训练名额。替换以下录音地址后执行，查询路径和即时模式一致。

```powershell
$ProfessionalVoice = Invoke-HeyGenJson "$Native/v3/models/audio/voices" @{
    model = 'heygen-voice-clone'
    mode = 'professional'
    name = '专业音色测试'
    audio = @(
        @{ type = 'url'; url = 'https://example.com/authorized-part1.wav' }
        @{ type = 'url'; url = 'https://example.com/authorized-part2.wav' }
    )
}
$ProfessionalVoice.data | Format-List task_id, voice_id, status
```

站点已实测即时音色的创建和查询。测试任务返回了 `ACTIVE` 和 `voice_id`，本次没有预览字段。

## 8. Video Agent

### 首轮与续聊输入

| 字段 | 首轮 | 续聊 | 类型与说明 |
| --- | --- | --- | --- |
| `model` | 建议传 | 可传 | `heygen-video-agent`。 |
| `prompt` | 必填 | — | string，1–10,000 字符，创作要求。 |
| `message` | — | 必填 | string，1–10,000 字符，回复、补充或确认。 |
| `mode` | 选填 | 延续原会话模式 | `generate` 默认一次生成，`chat` 支持多轮。 |
| `avatar_id`、`voice_id`、`brand_kit_id` | 选填 | 选填 | string，上游形象、音色、品牌套件 ID。续聊时可覆盖当轮使用的值。 |
| `style_id`、`brand_glossary_id` | 选填 | — | string，上游样式、品牌术语表 ID。 |
| `orientation` | 选填 | — | `landscape` 或 `portrait`。 |
| `visibility`、`incognito_mode` | 选填 | — | 可见性固定为 `private`。`incognito_mode` 为 boolean。 |
| `files` | 选填 | 选填 | array，最多 20 个 HTTPS URL 或 Base64 媒体对象。 |

首轮为 `POST /byaiden_heygen/v3/video-agents`。续聊为 `POST /byaiden_heygen/v3/video-agents/{上一轮公开任务 ID}`。来源须是同一调用用户已经成功结束的 `chat` 轮次。续聊请求体传 `message`，路径传公开任务 ID。

### 返回与状态

创建、续聊、查询均返回 `data` 对象。`session_id` 是本轮网关任务 ID，每次续聊得到新值。`status` 是 Agent 状态，`turn_complete` 表示本轮网关任务达到成功终态。按上游响应还可能返回 `title`、`progress`（0–100）、`created_at`、`error`、`messages`。消息最多 40 条，最近消息在前，每项可有 `role`、`content`、`type`、`created_at`、`resource_ids`。

| 状态或字段 | 后台处理 |
| --- | --- |
| `thinking`、`generating` | 继续查询本轮。 |
| `reviewing` 或 `waiting_for_input`，且 `turn_complete=true` | 展示 Agent 的消息。收到人工确认或回复后，用本轮 `session_id` 发起下一轮。 |
| `completed`，且 `turn_complete=false` | 网关可能仍在查询成片。 |
| `completed` 且有 `video_url` | 本轮交付视频。可能附带 `thumbnail_url`、`subtitle_url`、`captioned_video_url`。 |
| `completed` 且 `turn_complete=true`，没有 `video_url` | 对话轮次结束，可以继续下一轮，本轮没有新视频。 |
| `failed` | 读取 `error.message`、`error.code` 或通用任务的 `fail_reason`。 |

有视频产物时，`video_id` 是网关任务 ID。`heygen_video_id` 为官方 ID，可在上游提供时出现。`duration` 为可选秒数。下载使用网关 `video_url` 或第 10 节的产物接口。

```powershell
& {
    $Created = Invoke-HeyGenJson "$Native/v3/video-agents" @{
        model = 'heygen-video-agent'
        mode = 'generate'
        prompt = '生成一段约 15 秒的中文产品介绍视频。'
        orientation = 'landscape'
    }
    $AgentTaskId = $Created.data.session_id
    Wait-NewApiTask $AgentTaskId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/video-agents/$AgentTaskId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 12
}
```

多轮测试分两次执行。先读取当前轮的消息和状态。

```powershell
$Chat = Invoke-HeyGenJson "$Native/v3/video-agents" @{
    model = 'heygen-video-agent'
    mode = 'chat'
    prompt = '先为这段产品介绍拟一份三镜头分镜。'
}
$TurnId = $Chat.data.session_id
Wait-NewApiTask $TurnId | Out-Host
$Turn = Invoke-RestMethod -Uri "$Native/v3/video-agents/$TurnId" -Headers $Headers -ErrorAction Stop
$Turn.data | ConvertTo-Json -Depth 12
```

根据当前轮的内容修改 `message`，再发下一轮。

```powershell
& {
    if (-not $Turn.data.turn_complete) { throw '当前轮尚未达到可续聊状态' }

    $Reply = Invoke-HeyGenJson "$Native/v3/video-agents/$TurnId" @{
        message = '确认分镜，使用中文旁白开始生成。'
    }
    $NextTurnId = $Reply.data.session_id
    Wait-NewApiTask $NextTurnId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/video-agents/$NextTurnId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 12
}
```

## 9. HyperFrames ZIP 渲染

使用 `heygen-hyperframes` 将包含 HTML、JS 和素材的 ZIP 工程渲染成视频。

| 字段 | 类型和必填情况 | 取值 |
| --- | --- | --- |
| `model` | string，建议传 | `heygen-hyperframes`。 |
| `project` | object，必填 | `{type:"url",url:"https://..."}` 或 `{type:"base64",media_type:"application/zip",data:"..."}`。默认入口为 ZIP 根目录的 `index.html`。 |
| `fps` | integer 或 string，选填 | 整数 1–240，或 `"24000/1001"`、`"30000/1001"`、`"60000/1001"`。上游默认 30，账户可有额外限制。 |
| `quality`、`format` | string，选填 | 质量为 `draft`、`standard`、`high`。格式为 `mp4`（默认）、`webm`、`mov`。 |
| `crf` | integer，选填 | MP4 0–51，WebM 0–63。上游渲染 MOV 时忽略此值。 |
| `max_bitrate`、`buffer_size` | string，选填 | 仅 MP4，例如 `"40M"`。`buffer_size` 依赖 `max_bitrate`。 |
| `resolution`、`aspect_ratio` | string，选填 | 分辨率 `1080p`、`4k`，比例 `16:9`、`9:16`、`1:1`、`4:5`。`4:5` 仅限 1080p。 |
| `composition` | string，选填 | ZIP 内相对路径，最多 512 字符，例如 `scenes/index.html`。 |
| `variables`、`strict_variables` | object、boolean，选填 | 覆盖变量和启用严格校验。 |
| `title`、`reverse_session_id` | string，选填 | 标题最多 500 字符。关联反向工程会话时传 `rvs_` 加 UUID。 |

创建返回 `data.render_id`（网关任务 ID）、`status`、`format`。查询 `data` 可含 `render_id`、`status`、`title`、`duration`、`fps`、`fps_exact`、`quality`、`format`、`resolution`、`aspect_ratio`、`composition`、`reference_background`、`created_at`、`completed_at`。`queued` 或 `rendering` 时继续查询，`completed` 时获取 `video_url` 和可选 `thumbnail_url`，`failed` 时查看 `failure_code`、`failure_message`、`failure_detail`。

```powershell
& {
    $Created = Invoke-HeyGenJson "$Native/v3/hyperframes/renders" @{
        model = 'heygen-hyperframes'
        project = @{ type = 'url'; url = 'https://example.com/composition.zip' }
        fps = 30
        format = 'mp4'
        resolution = '1080p'
        aspect_ratio = '16:9'
    }
    $RenderTaskId = $Created.data.render_id
    Wait-NewApiTask $RenderTaskId | Out-Host
    Invoke-RestMethod -Uri "$Native/v3/hyperframes/renders/$RenderTaskId" -Headers $Headers -ErrorAction Stop |
        ConvertTo-Json -Depth 10
}
```

本地 ZIP 可用下列对象替换 `project`。

```powershell
$Zip = (Get-Item -LiteralPath '.\composition.zip' -ErrorAction Stop).FullName
$InlineProject = @{
    type = 'base64'
    media_type = 'application/zip'
    data = [Convert]::ToBase64String([IO.File]::ReadAllBytes($Zip))
}
```

## 10. 通用任务与产物

| 接口 | 返回 |
| --- | --- |
| `GET /v1/tasks/{taskId}` | 顶层 `task_id`、`platform`、`status`、`progress`（百分数字符串）、`fail_reason`、`created_at`、`finished_at`。 |
| `GET /v1/tasks/{taskId}/artifacts` | 顶层 `task_id`、`artifacts[]`。每项有 `key`、`type`、`content_url`，可附 `mime_type`。 |
| `GET /v1/tasks/{taskId}/artifacts/{key}/content` | 获取二进制。可以用 Bearer 访问该路径，或直接访问列表返回的授权 `content_url`。 |
| `HEAD /v1/tasks/{taskId}/artifacts/{key}/content` | 产物响应头。 |

| 任务 | 产物 `key` |
| --- | --- |
| Avatar 视频、Video Agent | `video`、`captioned-video`、`subtitles`、`thumbnail` |
| 视频翻译 | `video`、`audio`、`captions-srt`、`captions-vtt` |
| 口型同步 | `video`、`captions` |
| HeyGen Image 1 | 从 `image-1` 起按输出顺序排列 |
| 形象克隆 | `avatar-preview`、`avatar-video-preview` |
| 音色克隆 | `voice-preview` |
| HyperFrames | `video`、`thumbnail` |

通用状态 `SUCCESS`、`FAILURE` 表示网关终态。形象授权和 Agent 有独立的业务状态。音色就绪、授权通过和 Agent 等待人工回复都可能没有产物。网关 `content_url` 带访问授权参数。按返回值原样访问，避免把 Bearer 发送到上游媒体域名。

```powershell
$TaskId = 'YOUR_GATEWAY_TASK_ID'
$Task = Invoke-RestMethod -Uri "$BaseUrl/v1/tasks/$TaskId" -Headers $Headers -ErrorAction Stop
$Task | Format-List task_id, platform, status, progress, fail_reason

$Artifacts = Invoke-RestMethod -Uri "$BaseUrl/v1/tasks/$TaskId/artifacts" -Headers $Headers -ErrorAction Stop
$Artifacts.artifacts | Format-Table key, type, mime_type

$Artifact = $Artifacts.artifacts | Where-Object key -eq 'video' | Select-Object -First 1
if ($Artifact) {
    $Extension = switch ($Artifact.mime_type) {
        'video/webm' { 'webm' }
        'video/quicktime' { 'mov' }
        default { 'mp4' }
    }
    $OutFile = Join-Path ([Environment]::GetFolderPath('Desktop')) "$TaskId.$Extension"
    Invoke-WebRequest -Uri $Artifact.content_url -OutFile $OutFile -ErrorAction Stop
    Get-Item -LiteralPath $OutFile | Select-Object FullName, Length
}
```

New API 还提供 `POST /v1/tasks/byaiden_heygen`，接受显式 `model` 和对应的原生请求体，回执顶层包含 `id`、`task_id`、`status`、`model`、`created_at`。需要授权和续聊的路径参数，或者需要在提交回执中读取官方资源标识时，用各模型的原生路由。通用提交查询示例见下文。

```powershell
& {
    $Created = Invoke-HeyGenJson "$BaseUrl/v1/tasks/byaiden_heygen" @{
        model = 'heygen-avatar-iv'
        type = 'avatar'
        avatar_id = 'YOUR_LOOK_ID'
        script = '这是一条联调视频。'
    }
    $Created | Format-List id, task_id, status, model, created_at
    Wait-NewApiTask $Created.task_id | Format-List
}
```

### 常见响应示例

下面是示意数据。ID 和链接为占位值。

```json
{
  "data": {
    "video_id": "task_example",
    "heygen_video_id": "video_example",
    "status": "waiting"
  }
}
```

```json
{
  "data": {
    "task_id": "task_voice_example",
    "voice_id": "voice_example",
    "status": "ACTIVE"
  }
}
```

```json
{
  "data": {
    "session_id": "task_turn_example",
    "status": "reviewing",
    "turn_complete": true,
    "messages": [
      { "role": "model", "type": "text", "content": "是否确认这一版分镜？" }
    ]
  }
}
```

## 11. Java 后台处理

1. 通过服务端配置注入网关 URL 和 Bearer 令牌。查询使用创建任务时所属网关用户的令牌。数字分身授权和 Agent 续聊绑定来源渠道，跨操作使用的形象和音色需要在同一个 HeyGen 工作区可见。
2. 按模型保存业务操作、模型、中转站任务 ID，并分别保留官方视频 ID、Look ID 和音色 ID。数字分身额外保存授权任务 ID。Agent 保存每轮的网关任务 ID 和来源轮次。
3. 原生响应用 `data` 包装。兼容视频、通用任务和产物响应是顶层对象，兼容图片是顶层 `created` 加 `data[]`。DTO 允许可选字段缺失。`created_at` 等 Unix 秒时间戳用 `Long`，`duration` 用 `BigDecimal` 或 `Double`，兼容视频的 `seconds` 用 `String`。通用任务的 `progress` 用 `String`，兼容视频和 Agent 的 `progress` 用数值类型。
4. POST 返回公开任务 ID 后立即保存，再异步 GET。轮询到本地超时可保存当时的状态并稍后继续。POST 发生网络中断时先记为提交结果未知，避免把一次预期提交变成多条任务。GET 遇到瞬时 `429`、`5xx` 或网络异常可按指数退避重试。
5. HTTP 非 2xx 读取 `error.code`、`error.type`、`error.message`，其中部分字段可能省略。HTTP 200 的业务状态也可能是失败，按接口检查 `failure_reason`、`failure_message`、`error` 或通用 `fail_reason`。
6. 需要保存产物时，读取 `artifacts[]` 后按 `key` 选择，并把二进制流写入存储。日志遮蔽令牌、授权页面 URL 和下载地址的签名参数。

| 联调现象 | 检查项 |
| --- | --- |
| `Invalid token` | 在同一网关调用 `GET /v1/models`，核对令牌状态和 Bearer 请求头。 |
| 原生路由 `404` | 核对路由前缀、启用的插件版本、公开任务 ID 和任务所有者。 |
| 模型不可用 | 检查渠道模型、令牌可用模型、用户分组、HeyGen 读写权限和所需计费配置。 |
| 历史视频只显示网关 ID | 查询依赖保存的快照。新视频提交时要保存官方 ID，可调用原生接口。 |
| 产物列表为空 | 检查所需产物是否实际交付。音色的 `ACTIVE` 可以只返回 `voice_id`。 |
| 下载失败 | 用产物列表中的完整 `content_url`。网关地址和上游签名下载地址可能使用不同域名。 |

插件字段和示例基于 [plugin.js](../plugin.js)。渠道与用量配置见 [README.zh-CN.md](../README.zh-CN.md)。续聊和授权的来源任务行为见 [接入决策记录](adr/0001-public-task-ids-for-heygen-workflows.md)。通用任务与产物结构对照 [New API 任务控制器](../../new-api/controller/task.go)。
