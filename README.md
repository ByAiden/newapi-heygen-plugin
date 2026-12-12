---
translations:
  zh-CN: README.zh-CN.md
---
# HeyGen

**English** | [简体中文](README.zh-CN.md)

Generates avatar (digital human) videos through the [HeyGen API v3](https://developers.heygen.com/): a HeyGen avatar look, or any portrait photo, speaks a script or lip-syncs an audio track on the Avatar III, IV, V or Avatar 6 engine. It also translates videos into another language, re-syncs a video to new audio, and with HeyGen Image 1 makes photos of one person in new scenes.

The plugin targets HeyGen's v3 API only. The v1 and v2 endpoints (`/v2/video/generate`, `/v1/video_status.get`) passed their shutdown on October 31, 2026 and are being removed. Every call the plugin makes (`/v3/videos`, `/v3/video-translations`, `/v3/lipsyncs`, `/v3/avatars/looks/{look_id}` and `/v3/models/images`) is a v3 operation in HeyGen's API reference.

## Channel setup

- Install the plugin, then add a channel of the Task Plugin type and bind it to `byaiden_heygen`.
- The key is a HeyGen API key from the Developers page of the HeyGen app (pay-as-you-go API credits). The plugin sends it in HeyGen's `X-Api-Key` header. A restricted key needs write access to videos, video translations, lipsyncs and images (`images:write`), and read access to avatars and images (`images:read`).
- Leave the API address empty to use `https://api.heygen.com`.
- Add the models you offer to the channel. A channel can also offer them under other names through model mapping.

## Models and endpoints

| Model | HeyGen operation |
| --- | --- |
| `heygen-avatar-iii` | `POST /v3/videos` with engine `avatar_iii` |
| `heygen-avatar-iv` | `POST /v3/videos` with engine `avatar_iv` (HeyGen's default engine); also animates talking photos |
| `heygen-avatar-v` | `POST /v3/videos` with engine `avatar_v` |
| `heygen-avatar-6` | `POST /v3/videos` with engine `heygen-avatar-6` (Avatar 6, the quality model); 1080p or 2K, avatar looks and talking photos |
| `heygen-avatar-6-turbo` | `POST /v3/videos` with engine `heygen-avatar-6-turbo` (Avatar 6 Turbo, faster and cheaper); same options |
| `heygen-video-translate` | `POST /v3/video-translations` |
| `heygen-lipsync` | `POST /v3/lipsyncs` |
| `heygen-image-1` | `POST /v3/models/images` (HeyGen Image 1, mode `identity_remix`), polled at `GET /v3/models/images/{generation_id}` |

| Endpoint | What it does | Models |
| --- | --- | --- |
| `POST /v1/videos` | OpenAI video API. `prompt` is the script; `avatar_id` and `voice_id` choose the look and voice, or `input_reference` (a URL or a multipart upload) is a portrait to animate as a talking photo. `size` sets the aspect ratio and resolution (on Avatar 6 a short side of 1440 pixels or more is 2K, anything smaller 1080p). `audio_url` replaces the script. | avatar models |
| `POST /v3/videos` | HeyGen's own body, `type` `avatar` or `image`. Without `model`, `engine.type` picks the model, and Avatar IV is the default. On Avatar 6, `resolution` is `1080p` (default) or `2k`, `service_tier` is `default` or `fast`, and motion is set with `motion_prompt` and `engine.motion_expressiveness` (`default` or `less`); the top-level `expressiveness` is refused. | avatar models |
| `GET /v3/videos/{video_id}` | Reads an avatar video. | avatar models |
| `POST /v3/video-translations` | HeyGen's translation body, one target language per request (`output_language`, or `output_languages` with one entry). | `heygen-video-translate` |
| `GET /v3/video-translations/{video_translation_id}` | Reads a translation. | `heygen-video-translate` |
| `POST /v3/lipsyncs` | HeyGen's lipsync body: a `video` and the `audio` to sync it to. | `heygen-lipsync` |
| `GET /v3/lipsyncs/{lipsync_id}` | Reads a lipsync. | `heygen-lipsync` |
| `POST /v1/images/generations`, `POST /v1/images/edits` | OpenAI Images API. `prompt` describes the scene. The photos of the person go in `identity_images` (1 to 5 URLs, data URLs or HeyGen image objects), or on the edits endpoint in `image` as files or URLs. One scene photo goes in `reference_images` (or a `reference_image` file). `n` is the image count (1 to 5), `size` picks the nearest HeyGen aspect ratio (`auto` lets HeyGen choose), and `seed` is passed on. The reply comes once every image is ready. | `heygen-image-1` |
| `POST /v3/models/images` | HeyGen's own body: `identity_images` (1 to 5), a `prompt` of up to 16,000 characters and/or one `reference_images` entry, `aspect_ratio`, `num_images` (1 to 5, default 1) and `seed`. | `heygen-image-1` |
| `GET /v3/models/images/{generation_id}` | Reads an image generation. Each image comes with its gateway download address, `width`, `height` and `seed`. | `heygen-image-1` |

The HeyGen paths are also served under `/byaiden_heygen`. For OpenAI-style videos, clients poll `GET /v1/videos/{task_id}` and download from `GET /v1/videos/{task_id}/content`. Native video generation and HyperFrames queries prefer direct video and thumbnail links. Captions, subtitles, audio and generated images still use gateway downloads.

Avatar and voice ids come from HeyGen's list endpoints (`GET /v3/avatars/looks`, `GET /v3/models/audio/voices`), which the plugin does not proxy; look them up in the HeyGen app or with the API key directly. Before choosing an engine, check `supported_api_engines` on the look; HeyGen rejects an engine the look does not support.

## Avatar cloning, voice cloning, Video Agent and HyperFrames

Upload and activate plugin 1.5.0, then add the models below to the channel. Call the gateway with your New API token. A restricted HeyGen API key needs read and write permission for the operations you enable. Follow-up turns, temporary voice cleanup and avatar consent use the original channel. Keep the keys on that channel in the same HeyGen workspace.

Only disposable instant voices should set `temporary:true`. Archive the optional signed `preview_audio_url` privately before cleanup. After final rendering, POST `{"model":"heygen-voice-clone","voice_id":"original-voice-id"}` to `/byaiden_heygen/v3/models/audio/voices/{cloneTaskId}/cleanup` with the same account, correlation ID and a stable cleanup idempotency key. Only an owned, successful, ACTIVE temporary clone with matching IDs is eligible. Confirm `data.status=ok`. Upgrade inner gateways first and verify DELETE permission and zero-request billing before enabling callers.

| Model | Submit | Query |
| --- | --- | --- |
| `heygen-avatar-clone` | `POST /v3/avatars` | `GET /v3/avatars/looks/{task_id}` |
| `heygen-voice-clone` | `POST /v3/models/audio/voices` | `GET /v3/models/audio/voices/{task_id}` |
| `heygen-video-agent` | `POST /v3/video-agents` | `GET /v3/video-agents/{session_id}` |
| `heygen-hyperframes` | `POST /v3/hyperframes/renders` | `GET /v3/hyperframes/renders/{render_id}` |

- **Avatar cloning.** Send `type: "photo"` or `type: "digital_twin"`, `name`, and `file: { "type": "url", "url": "https://…" }`. Poll by `task_id`. The create response's `avatar_item.id` and query response's `id` identify the HeyGen look used for rendering. Once the digital twin is trained or shows `pending_consent`, POST `{}` to `/v3/avatars/{task_id}/consent`. The subject opens `data.url` to complete HeyGen's consent flow. Poll `GET /v3/avatars/{task_id}` with the consent response's new `task_id` until `consent_status` is `accepted`.
- **Voice cloning.** Send `mode: "instant"` or `mode: "professional"` and an `audio` array of URL or Base64 media objects. An instant clone requires `name` and one recording. A professional clone accepts 1 to 10 recordings and uses a training slot in the HeyGen workspace. Poll with `task_id` and use the returned `voice_id` when `status` is `ACTIVE`.
- **Video Agent.** Send `{"prompt":"…","mode":"generate"}` for a one-shot video, or set `"mode":"chat"` for a conversation. Poll by the returned `session_id` for `status`, `messages` and `turn_complete`. At `reviewing` or `waiting_for_input` with `turn_complete: true`, submit `{"message":"…"}` to `POST /v3/video-agents/{session_id}`. Each reply returns the new turn's ID. A rendered turn provides the gateway's `video_url` and the upstream `heygen_video_id`.
- **HyperFrames.** Submit `{"project":{"type":"url","url":"https://example.com/composition.zip"}}` or an inline ZIP as `type: "base64"`, `media_type: "application/zip"` and `data`. Poll by `render_id` and download from `video_url`.

Shared channels use public media URLs or inline Base64. Configure usage expressions to bill per clone request or output second. The consent operation reports zero `requests`, and Agent turns with no video report zero `seconds`. HyperFrames also reports its resolution and the configured billing band for frame rate (up to 30, up to 60, or above 60 fps).

### HeyGen video ID and links

Continue to pass the gateway `id` to `GET /v1/videos/{id}` and `GET /v1/videos/{id}/content`. The query also includes the provider's `video_id`, `video_page_url` and temporary signed `video_url` when available. The app page follows HeyGen's access rules. The gateway's `/content` endpoint can refresh the download after the signature expires. The standard `POST /v1/videos` receipt returns the gateway ID. Use the plugin's native `POST /byaiden_heygen/v3/videos` if the create receipt must include `data.heygen_video_id`.

Use the gateway token and public task ID for `GET /byaiden_heygen/v3/videos/{task_id}` and `GET /byaiden_heygen/v3/hyperframes/renders/{task_id}`. On success, `data.video_url` and `data.thumbnail_url` prefer the signed HeyGen links, also exposed as `heygen_video_url` and `heygen_thumbnail_url`. Gateway downloads remain available as `gateway_video_url` and `gateway_thumbnail_url` and serve as fallbacks. Never forward the gateway token to a media host or log signed URLs.

After upgrading, query a completed task by its original ID, compare `data.video_url` with `data.heygen_video_url`, then check that the video is readable. Queries do not refresh stored signatures. Historical chained tasks cannot recover links the middle gateway never returned. Try the gateway artifact download to refresh an expired link. A saved dashboard page at `app.heygen.com/videos/{video_id}` can recover the official ID only.

## Billing

HeyGen bills video operations per second of output and HeyGen Image 1 per image. The plugin reports these facts:

- Avatar III, IV and V: "Avatar video generation unit price" (`seconds`) and "Avatar type" (`avatar_type`: `digital_twin`, `studio_avatar` or `photo_avatar`). A script reserves its estimated speaking time (about 2.5 words or 4 CJK characters a second, at the voice speed, plus a margin); an audio track reserves 300 seconds. The look type is not known at submission, so a request reserves the dearest type of its engine (studio avatar on Avatar III, digital twin on IV and V; a talking photo is a photo avatar). While the video renders, the plugin reads the look from `GET /v3/avatars/looks/{id}` and the task settles on the duration HeyGen reports and the real look type.
- Avatar 6 (`heygen-avatar-6`, `heygen-avatar-6-turbo`): "Avatar video generation unit price" (`seconds`), "Output resolution" (`resolution`: `1080p` or `2k`) and "Service tier" (`service_tier`: `default` or `fast`). HeyGen prices Avatar 6 by resolution and tier, not by look type, so no look is read. Seconds are reserved like the other avatar models and settle on the reported duration; the resolution and tier are the ones the request sent (1080p and the default tier when omitted). The fast tier renders up to 2.5 times faster and costs twice the default rate.
- `heygen-video-translate`: "Video translation unit price" (`seconds`), "Translation mode" (`mode`: `speed` or `precision`) and "Whether only the audio is translated" (`audio_only`). It reserves the span between `start_time` and `end_time`, or 300 seconds without `end_time`, and settles on the reported duration.
- `heygen-lipsync`: "Lipsync unit price" (`seconds`) and "Lipsync mode" (`mode`), reserved and settled the same way.
- `heygen-image-1`: "Image generation unit price" (`image_count`). A request reserves the images it asks for (`num_images`, or `n` on the OpenAI Images API; 1 by default) and settles on the number of images HeyGen delivers. A failed or cancelled job delivers none and is refunded. With a fixed per-request price instead of an expression, the gateway multiplies that price by the image count.

Recommended task expressions at HeyGen's self-serve API list prices ([help center](https://help.heygen.com/en/articles/10060327-heygen-api-pricing-credits-explained), last updated November 9, 2026), in USD. Video prices are listed per minute and charged by the second: each video number is the per-second price, the minute price divided by 60, so the charge is the same as the per-minute price. The gateway's model page shows every expression below as a price table. Multiply each number by your margin rather than appending a factor such as `* 1.2`, which stops the page from showing the table; the gateway charges USD × 500000 quota.

`heygen-avatar-iii` (digital twin $0.60, studio and photo avatar $0.99 a minute):

```text
u("avatar_type") == "digital_twin" ? tier("digital twin", u("seconds") * 0.01) : tier("studio or photo", u("seconds") * 0.0165)
```

`heygen-avatar-iv` (photo avatar $2.31, digital twin and studio avatar $4.83 a minute):

```text
u("avatar_type") == "photo_avatar" ? tier("photo", u("seconds") * 0.0385) : tier("twin or studio", u("seconds") * 0.0805)
```

`heygen-avatar-v` (digital twin $7.20 a minute; HeyGen lists no other type on Avatar V):

```text
tier("base", u("seconds") * 0.12)
```

`heygen-avatar-6` (per second on the API dashboard's pricing page, November 2026: 1080p $0.10, 2K $0.145; the fast tier is twice that):

```text
u("service_tier") == "fast" && u("resolution") == "2k" ? tier("2k fast", u("seconds") * 0.29) : u("service_tier") == "fast" ? tier("1080p fast", u("seconds") * 0.2) : u("resolution") == "2k" ? tier("2k", u("seconds") * 0.145) : tier("1080p", u("seconds") * 0.1)
```

`heygen-avatar-6-turbo` (1080p $0.05, 2K $0.0875 a second; the fast tier is twice that):

```text
u("service_tier") == "fast" && u("resolution") == "2k" ? tier("2k fast", u("seconds") * 0.175) : u("service_tier") == "fast" ? tier("1080p fast", u("seconds") * 0.1) : u("resolution") == "2k" ? tier("2k", u("seconds") * 0.0875) : tier("1080p", u("seconds") * 0.05)
```

`heygen-video-translate` (speed audio only $0.57, speed with lip sync $0.81, precision $1.50 a minute):

```text
u("mode") == "precision" ? tier("precision", u("seconds") * 0.025) : u("audio_only") == true ? tier("speed audio only", u("seconds") * 0.0095) : tier("speed", u("seconds") * 0.0135)
```

`heygen-lipsync` (speed $0.84, precision $1.74 a minute):

```text
u("mode") == "precision" ? tier("precision", u("seconds") * 0.029) : tier("speed", u("seconds") * 0.014)
```

`heygen-image-1` ($0.28 per generated image, the same for every aspect ratio and for jobs of 1 to 5 images):

```text
tier("base", u("image_count") * 0.28)
```

HeyGen changes these prices from time to time and negotiated contract prices differ; check your HeyGen dashboard before saving.

## Example

```bash
curl https://your-gateway.example.com/v1/videos \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"model": "heygen-avatar-iv", "prompt": "Welcome to our product tour.", "avatar_id": "YOUR_LOOK_ID", "voice_id": "YOUR_VOICE_ID", "size": "1920x1080"}'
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
  -d '{"model": "heygen-image-1", "prompt": "A waist-up portrait by a train window, wearing a navy wool coat in soft daylight.", "identity_images": ["https://example.com/me-1.jpg", "https://example.com/me-2.jpg"], "n": 2, "size": "1024x1536", "response_format": "b64_json"}'
```

## Through another New API gateway

A second gateway can sell HeyGen through yours. Install this plugin, at the same version, on both gateways:

- On the gateway that calls HeyGen, set up the Task Plugin channel above.
- On the other gateway, create a **New API** channel (type 60). Its base URL is the first gateway's address and its key is a token from the first gateway. Pick `byaiden_heygen` under Upstream task plugins and add the HeyGen models.

The outer gateway sends HeyGen's own requests to the first gateway's `/byaiden_heygen/v3/...` paths with the token as a Bearer key. It polls them there and downloads the outputs through the first gateway's download addresses. On the first gateway, set the server address (`ServerAddress`) to an address the outer gateway can reach, because the download addresses are built from it. Each gateway bills its own users with its own task expressions; the expressions above work on both.

- Seconds settle on the duration HeyGen reports, on both gateways. Avatar 6 settles on the same resolution and tier on both. HeyGen Image 1 settles on the number of delivered images on both.
- The outer gateway cannot read the type of an avatar look, because the first gateway does not serve HeyGen's look list. It keeps the reserved type: studio avatar on Avatar III, digital twin on IV and V. On Avatar IV and V that costs the same as the real type. On Avatar III a digital-twin video is billed at the studio-avatar price on the outer gateway. A talking photo is always a photo avatar.

## Limits

- Media are public `http(s)` URLs; talking-photo images may also be base64 or a multipart upload. HeyGen Image 1 takes public `https` URLs (HeyGen follows no redirects and downloads up to 16 MiB), data URLs, base64 (up to 5 MiB of image data) or multipart uploads. HeyGen `asset_id` values are refused, since they name files in the gateway's own HeyGen account.
- HeyGen Image 1 makes 1 to 5 PNGs of one person per job, up to 3840 × 2160, all in the same shape. Each identity and reference photo must show exactly one person, or the job fails with `no_face_detected` or `multiple_faces_detected` and names the photo to replace.
- On `POST /v1/images/generations` and `/v1/images/edits`, a reply `url` is HeyGen's own presigned image link, which expires. Ask for `response_format` `b64_json` to receive the images themselves, or read the task on `GET /v3/models/images/{generation_id}` for gateway download addresses. `mask`, `quality`, `style`, `background`, `output_format` and streaming are refused; HeyGen Image 1 has no such options.
- An image submission sends the gateway task id as HeyGen's `Idempotency-Key`, so a resent submission returns the first job instead of starting (and charging for) a second one. HeyGen Image 1 jobs cannot be cancelled once submitted.
- `callback_url`, `callback_id`, `output_upload(s)` and `watermark` are refused; poll the task instead.
- One avatar scene runs up to 30 minutes. Studio (multi-scene), cinematic avatar, templates, HeyGen Video (`/v3/models/videos`) and the Avatar 6 Model API (`/v3/models/avatars`, a reference photo or video plus speech audio) are not offered; Avatar 6 is served on `/v3/videos`.
- Avatar 6 renders `1080p` or `2k` only, and only Avatar 6 renders `2k` or takes `service_tier` `fast`. A look must list the Avatar 6 engines in its `supported_api_engines`.
- A translation covers one target language; send one request per language.
- `seconds` cannot be set: the script or audio sets the video length.
- The native routes of a community plugin accept the gateway token as `Authorization: Bearer` only.
- HeyGen's output URLs are presigned and expire; downloads through the gateway fetch a fresh URL first.
