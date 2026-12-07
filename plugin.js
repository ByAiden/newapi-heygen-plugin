// HeyGen API v3 (developers.heygen.com): avatar videos on the Avatar III, IV,
// V and Avatar 6 engines (a HeyGen avatar look, or any portrait photo on
// Avatar IV and Avatar 6, speaking a script or an audio track), video
// translation, lipsync, and HeyGen Image 1 portraits of one person in a new
// scene. Each job is one POST, polled at its own GET. Videos are billed per
// second of output, images per image. Every call uses a v3 path: HeyGen's v1
// and v2 APIs passed their October 31, 2026 shutdown.
const AVATAR6_MODELS = ["heygen-avatar-6", "heygen-avatar-6-turbo"];
const AVATAR_MODELS = ["heygen-avatar-iii", "heygen-avatar-iv", "heygen-avatar-v"].concat(AVATAR6_MODELS);
const TRANSLATE_MODEL = "heygen-video-translate";
const LIPSYNC_MODEL = "heygen-lipsync";
const IMAGE_MODEL = "heygen-image-1";
const ALL_MODELS = AVATAR_MODELS.concat([TRANSLATE_MODEL, LIPSYNC_MODEL, IMAGE_MODEL]);
// Avatar 6 engines carry the model id itself.
const ENGINES = { "heygen-avatar-iii": "avatar_iii", "heygen-avatar-iv": "avatar_iv", "heygen-avatar-v": "avatar_v", "heygen-avatar-6": "heygen-avatar-6", "heygen-avatar-6-turbo": "heygen-avatar-6-turbo" };
const ENGINE_TYPES = ["avatar_iii", "avatar_iv", "avatar_v", "heygen-avatar-6", "heygen-avatar-6-turbo"];
const DEFAULT_AVATAR_MODEL = "heygen-avatar-iv";

const AVATAR_TYPES = ["digital_twin", "studio_avatar", "photo_avatar"];
// The type a request reserves before HeyGen says which kind of look it named:
// the dearest one on each engine. A talking photo is always a photo avatar.
const RESERVED_AVATAR_TYPE = { "heygen-avatar-iii": "studio_avatar", "heygen-avatar-iv": "digital_twin", "heygen-avatar-v": "digital_twin" };

const RESOLUTIONS = ["720p", "1080p", "4k"];
// Avatar 6 renders 1080p or 2K, and only Avatar 6 renders 2K.
const AVATAR6_RESOLUTIONS = ["1080p", "2k"];
const REQUEST_RESOLUTIONS = ["720p", "1080p", "2k", "4k"];
const DEFAULT_AVATAR6_RESOLUTION = "1080p";
// The fast tier renders Avatar 6 sooner at twice the rate.
const SERVICE_TIERS = ["default", "fast"];
const MOTION_EXPRESSIVENESS = ["default", "less"];
const ASPECT_RATIOS = ["16:9", "9:16", "4:5", "5:4", "1:1", "auto"];
const FITS = ["contain", "cover"];
const EXPRESSIVENESS = ["high", "medium", "low"];
const OUTPUT_FORMATS = ["mp4", "webm"];
const MODES = ["speed", "precision"];
const FPS_MODES = ["vfr", "cfr", "passthrough"];
const SRT_ROLES = ["input", "output"];

// HeyGen Image 1 keeps the face in one to five photos of one person and puts
// it in the scene a prompt or one reference image describes, one to five PNGs
// a job, billed per image.
const IMAGE_ASPECT_RATIOS = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9"];
const MAX_IDENTITY_IMAGES = 5;
const MAX_IMAGES = 5;
const MAX_IMAGE_PROMPT = 16000;
const MAX_SEED = 4294967295;
// HeyGen reads up to 5 MiB of decoded image data from a base64 input.
const MAX_BASE64_IMAGE_BYTES = 5 * 1024 * 1024;

// HeyGen renders one avatar scene of up to 30 minutes.
const MAX_SECONDS = 1800;
const MAX_SCRIPT_LENGTH = 50000;
const MAX_TEXT_FIELD = 2000;
// A job whose length HeyGen only learns from the media (an audio track, a
// source video) holds this many seconds until the finished job reports its
// duration.
const UNKNOWN_MEDIA_SECONDS = 300;
// The host bounds second facts at one hour.
const MAX_FACT_SECONDS = 3600;
const MAX_LOOK_LOOKUPS = 3;

export const meta = {
  "apiVersion": 1,
  "key": "byaiden_heygen",
  "name": "HeyGen",
  "icon": "text:HG",
  "description": {
    "en": "HeyGen avatar videos on the Avatar III, IV, V and Avatar 6 engines (avatar looks and talking photos driven by a script or audio), video translation, lipsync and HeyGen Image 1 portraits of one person in new scenes",
    "zh": "HeyGen 数字人视频（Avatar III、IV、V 与 Avatar 6 引擎，形象或照片由文案或音频驱动）、视频翻译、口型同步，以及 HeyGen Image 1 同一人物的新场景照片"
  },
  "version": "1.3.0",
  "author": {
    "name": "ByAiden",
    "url": "https://github.com/ByAiden"
  },
  "website": "https://developers.heygen.com/",
  "baseUrl": "https://api.heygen.com",
  "models": [
    "heygen-avatar-iii",
    "heygen-avatar-iv",
    "heygen-avatar-v",
    "heygen-avatar-6",
    "heygen-avatar-6-turbo",
    "heygen-video-translate",
    "heygen-lipsync",
    "heygen-image-1"
  ],
  "fetchMode": "per_task",
  "upstreams": [
    "vendor",
    "new_api"
  ],
  "usageSchema": {
    "seconds": {
      "type": "number",
      "unit": "second",
      "description": {
        "en": "Avatar video generation unit price",
        "zh": "数字人视频生成单价"
      }
    },
    "avatar_type": {
      "enum": [
        "digital_twin",
        "studio_avatar",
        "photo_avatar"
      ],
      "description": {
        "en": "Avatar type",
        "zh": "数字人类型"
      },
      "enumLabels": {
        "digital_twin": {
          "en": "Digital twin",
          "zh": "数字分身"
        },
        "studio_avatar": {
          "en": "Studio avatar",
          "zh": "工作室数字人"
        },
        "photo_avatar": {
          "en": "Photo avatar",
          "zh": "照片数字人"
        }
      }
    }
  },
  "usageExamples": [
    {
      "label": "digital twin · 60s",
      "facts": {
        "seconds": 60,
        "avatar_type": "digital_twin"
      }
    },
    {
      "label": "photo avatar · 30s",
      "facts": {
        "seconds": 30,
        "avatar_type": "photo_avatar"
      }
    }
  ],
  "usageProfiles": [
    {
      "models": [
        "heygen-avatar-iii",
        "heygen-avatar-iv",
        "heygen-avatar-v"
      ],
      "schema": {
        "seconds": {
          "type": "number",
          "unit": "second",
          "description": {
            "en": "Avatar video generation unit price",
            "zh": "数字人视频生成单价"
          }
        },
        "avatar_type": {
          "enum": [
            "digital_twin",
            "studio_avatar",
            "photo_avatar"
          ],
          "description": {
            "en": "Avatar type",
            "zh": "数字人类型"
          },
          "enumLabels": {
            "digital_twin": {
              "en": "Digital twin",
              "zh": "数字分身"
            },
            "studio_avatar": {
              "en": "Studio avatar",
              "zh": "工作室数字人"
            },
            "photo_avatar": {
              "en": "Photo avatar",
              "zh": "照片数字人"
            }
          }
        }
      },
      "examples": [
        {
          "label": "digital twin · 60s",
          "facts": {
            "seconds": 60,
            "avatar_type": "digital_twin"
          }
        },
        {
          "label": "studio avatar · 60s",
          "facts": {
            "seconds": 60,
            "avatar_type": "studio_avatar"
          }
        },
        {
          "label": "photo avatar · 30s",
          "facts": {
            "seconds": 30,
            "avatar_type": "photo_avatar"
          }
        }
      ]
    },
    {
      "models": [
        "heygen-avatar-6",
        "heygen-avatar-6-turbo"
      ],
      "schema": {
        "seconds": {
          "type": "number",
          "unit": "second",
          "description": {
            "en": "Avatar video generation unit price",
            "zh": "数字人视频生成单价"
          }
        },
        "resolution": {
          "enum": [
            "1080p",
            "2k"
          ],
          "description": {
            "en": "Output resolution",
            "zh": "输出分辨率"
          },
          "enumLabels": {
            "1080p": {
              "en": "1080p",
              "zh": "1080p"
            },
            "2k": {
              "en": "2K",
              "zh": "2K"
            }
          }
        },
        "service_tier": {
          "enum": [
            "default",
            "fast"
          ],
          "description": {
            "en": "Service tier",
            "zh": "服务档位"
          },
          "enumLabels": {
            "default": {
              "en": "Default",
              "zh": "默认"
            },
            "fast": {
              "en": "Fast",
              "zh": "加速"
            }
          }
        }
      },
      "examples": [
        {
          "label": "1080p · 60s",
          "facts": {
            "seconds": 60,
            "resolution": "1080p",
            "service_tier": "default"
          }
        },
        {
          "label": "2K · 60s",
          "facts": {
            "seconds": 60,
            "resolution": "2k",
            "service_tier": "default"
          }
        },
        {
          "label": "1080p fast · 60s",
          "facts": {
            "seconds": 60,
            "resolution": "1080p",
            "service_tier": "fast"
          }
        },
        {
          "label": "2K fast · 60s",
          "facts": {
            "seconds": 60,
            "resolution": "2k",
            "service_tier": "fast"
          }
        }
      ]
    },
    {
      "models": [
        "heygen-video-translate"
      ],
      "schema": {
        "seconds": {
          "type": "number",
          "unit": "second",
          "description": {
            "en": "Video translation unit price",
            "zh": "视频翻译单价"
          }
        },
        "mode": {
          "enum": [
            "speed",
            "precision"
          ],
          "description": {
            "en": "Translation mode",
            "zh": "翻译模式"
          },
          "enumLabels": {
            "speed": {
              "en": "Speed",
              "zh": "快速"
            },
            "precision": {
              "en": "Precision",
              "zh": "精准"
            }
          }
        },
        "audio_only": {
          "type": "boolean",
          "description": {
            "en": "Whether only the audio is translated",
            "zh": "是否仅翻译音频"
          }
        }
      },
      "examples": [
        {
          "label": "speed · 60s",
          "facts": {
            "seconds": 60,
            "mode": "speed",
            "audio_only": false
          }
        },
        {
          "label": "speed audio only · 60s",
          "facts": {
            "seconds": 60,
            "mode": "speed",
            "audio_only": true
          }
        },
        {
          "label": "precision · 60s",
          "facts": {
            "seconds": 60,
            "mode": "precision",
            "audio_only": false
          }
        }
      ]
    },
    {
      "models": [
        "heygen-lipsync"
      ],
      "schema": {
        "seconds": {
          "type": "number",
          "unit": "second",
          "description": {
            "en": "Lipsync unit price",
            "zh": "口型同步单价"
          }
        },
        "mode": {
          "enum": [
            "speed",
            "precision"
          ],
          "description": {
            "en": "Lipsync mode",
            "zh": "口型同步模式"
          },
          "enumLabels": {
            "speed": {
              "en": "Speed",
              "zh": "快速"
            },
            "precision": {
              "en": "Precision",
              "zh": "精准"
            }
          }
        }
      },
      "examples": [
        {
          "label": "speed · 60s",
          "facts": {
            "seconds": 60,
            "mode": "speed"
          }
        },
        {
          "label": "precision · 60s",
          "facts": {
            "seconds": 60,
            "mode": "precision"
          }
        }
      ]
    },
    {
      "models": [
        "heygen-image-1"
      ],
      "schema": {
        "image_count": {
          "type": "number",
          "unit": "count",
          "description": {
            "en": "Image generation unit price",
            "zh": "图片生成单价"
          }
        }
      },
      "examples": [
        {
          "label": "1 image",
          "facts": {
            "image_count": 1
          }
        },
        {
          "label": "5 images",
          "facts": {
            "image_count": 5
          }
        }
      ]
    }
  ],
  "routes": [
    {
      "method": "POST",
      "path": "/v3/videos",
      "type": "submit",
      "decode": "createVideo",
      "render": "videoCreated"
    },
    {
      "method": "GET",
      "path": "/v3/videos/:video_id",
      "type": "query",
      "taskIdParam": "video_id",
      "render": "videoStatus"
    },
    {
      "method": "POST",
      "path": "/v3/video-translations",
      "type": "submit",
      "decode": "createTranslation",
      "render": "translationCreated"
    },
    {
      "method": "GET",
      "path": "/v3/video-translations/:video_translation_id",
      "type": "query",
      "taskIdParam": "video_translation_id",
      "render": "translationStatus"
    },
    {
      "method": "POST",
      "path": "/v3/lipsyncs",
      "type": "submit",
      "decode": "createLipsync",
      "render": "lipsyncCreated"
    },
    {
      "method": "GET",
      "path": "/v3/lipsyncs/:lipsync_id",
      "type": "query",
      "taskIdParam": "lipsync_id",
      "render": "lipsyncStatus"
    },
    {
      "method": "POST",
      "path": "/v3/models/images",
      "type": "submit",
      "decode": "createImage",
      "render": "imageCreated"
    },
    {
      "method": "GET",
      "path": "/v3/models/images/:generation_id",
      "type": "query",
      "taskIdParam": "generation_id",
      "render": "imageStatus"
    }
  ],
  "protocols": [
    {
      "name": "openai_video",
      "models": [
        "heygen-avatar-iii",
        "heygen-avatar-iv",
        "heygen-avatar-v",
        "heygen-avatar-6",
        "heygen-avatar-6-turbo"
      ]
    },
    {
      "name": "openai_image",
      "models": [
        "heygen-image-1"
      ]
    }
  ]
};

function trimmed(value) {
  return String(value === undefined || value === null ? "" : value).trim();
}

function plainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}

function present(value) {
  return value !== undefined && value !== null;
}

function given(value) {
  return present(value) && value !== "";
}

function optionalString(value, name, max) {
  if (!present(value)) return "";
  if (typeof value !== "string") throw new Error(name + " must be a string");
  const text = value.trim();
  if (max && text.length > max) throw new Error(name + " must be at most " + max + " characters");
  return text;
}

function requiredString(value, name) {
  const text = optionalString(value, name, MAX_TEXT_FIELD);
  if (!text) throw new Error(name + " is required");
  return text;
}

function optionalBoolean(value, name) {
  if (!present(value)) return undefined;
  if (typeof value !== "boolean") throw new Error(name + " must be true or false");
  return value;
}

function optionalNumber(value, name, min, max) {
  if (!present(value)) return undefined;
  if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) throw new Error(name + " must be a number from " + min + " to " + max);
  return value;
}

function enumValue(value, name, allowed) {
  const text = trimmed(value).toLowerCase();
  if (!allowed.includes(text)) throw new Error(name + " must be one of " + allowed.join(", "));
  return text;
}

function rejectFields(source, fields, reason) {
  for (const field of fields) {
    if (present(source[field])) throw new Error(field + " is not supported" + (reason ? "; " + reason : ""));
  }
}

function rejectUnknown(source, allowed, label) {
  for (const key of Object.keys(source)) {
    if (!allowed.includes(key)) throw new Error((label ? label + "." : "") + key + " is not supported");
  }
}

// A media input is a public URL, given as a string or HeyGen's
// {type: "url", url}, or inline base64 data, as {type: "base64", media_type,
// data} or a gateway file placeholder. An asset_id would name a file in the
// gateway's own HeyGen account, which callers must not reach.
function assetInput(value, name, options) {
  if (typeof value === "string") {
    if (!value.trim()) throw new Error(name + " must not be empty");
    return { type: "url", url: value.trim() };
  }
  const object = plainObject(value);
  if (!object) throw new Error(name + " must be a URL or an object");
  const type = trimmed(object.type).toLowerCase() || (present(object.url) ? "url" : present(object.data) ? "base64" : "");
  if (type === "asset_id" || present(object.asset_id)) throw new Error(name + ".asset_id is not supported; pass a url" + (options.base64 ? " or base64 data" : ""));
  if (type === "url") {
    rejectUnknown(object, ["type", "url"], name);
    const url = optionalString(object.url, name + ".url", 0);
    if (!/^https?:\/\//i.test(url)) throw new Error(name + ".url must be an http(s) URL");
    return { type: "url", url: url };
  }
  if (type === "base64") {
    if (!options.base64) throw new Error(name + " must be a URL");
    rejectUnknown(object, ["type", "media_type", "data"], name);
    const mediaType = optionalString(object.media_type, name + ".media_type", 100).toLowerCase();
    if (!mediaType) throw new Error(name + ".media_type is required with base64 data");
    if (options.prefix && mediaType.indexOf(options.prefix) !== 0) throw new Error(name + ".media_type must be an " + options.prefix + "* type");
    if (plainObject(object.data) && object.data.__fileRef) return { type: "base64", media_type: mediaType, data: object.data };
    const data = optionalString(object.data, name + ".data", 0);
    if (!data) throw new Error(name + ".data must not be empty");
    return { type: "base64", media_type: mediaType, data: data };
  }
  throw new Error(name + ".type must be url" + (options.base64 ? " or base64" : ""));
}

function backgroundSetting(value) {
  const object = plainObject(value);
  if (!object) throw new Error("background must be an object");
  rejectUnknown(object, ["type", "value", "url", "asset_id"], "background");
  const type = enumValue(object.type, "background.type", ["color", "image"]);
  if (type === "color") {
    const color = optionalString(object.value, "background.value", 20);
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) throw new Error("background.value must be a hex color such as #ffffff");
    if (present(object.url) || present(object.asset_id)) throw new Error("a color background takes value only");
    return { type: "color", value: color };
  }
  if (present(object.asset_id)) throw new Error("background.asset_id is not supported; pass a url");
  if (present(object.value)) throw new Error("an image background takes url, not value");
  const url = optionalString(object.url, "background.url", 0);
  if (!/^https?:\/\//i.test(url)) throw new Error("background.url must be an http(s) URL");
  return { type: "image", url: url };
}

function captionSetting(value) {
  const object = plainObject(value);
  if (!object) throw new Error("caption must be an object such as {\"file_format\": \"srt\"}");
  rejectUnknown(object, ["file_format", "style"], "caption");
  const caption = {};
  if (present(object.file_format)) caption.file_format = enumValue(object.file_format, "caption.file_format", ["srt"]);
  if (present(object.style)) caption.style = enumValue(object.style, "caption.style", ["default"]);
  return caption;
}

function voiceSettings(value) {
  const object = plainObject(value);
  if (!object) throw new Error("voice_settings must be an object");
  rejectUnknown(object, ["speed", "pitch", "volume", "locale", "engine_settings"], "voice_settings");
  const out = {};
  const speed = optionalNumber(object.speed, "voice_settings.speed", 0.5, 1.5);
  const pitch = optionalNumber(object.pitch, "voice_settings.pitch", -50, 50);
  const volume = optionalNumber(object.volume, "voice_settings.volume", 0, 1);
  if (speed !== undefined) out.speed = speed;
  if (pitch !== undefined) out.pitch = pitch;
  if (volume !== undefined) out.volume = volume;
  const locale = optionalString(object.locale, "voice_settings.locale", 35);
  if (locale) out.locale = locale;
  if (present(object.engine_settings)) {
    if (!plainObject(object.engine_settings)) throw new Error("voice_settings.engine_settings must be an object");
    out.engine_settings = object.engine_settings;
  }
  return out;
}

const VIDEO_FIELDS = [
  "model", "type", "avatar_id", "image", "script", "voice_id", "audio_url", "voice_settings", "title", "folder_id", "resolution", "aspect_ratio", "fit",
  "background", "remove_background", "caption", "output_format", "brand_glossary_id", "motion_prompt", "expressiveness", "engine", "service_tier",
];

// Validates a HeyGen avatar video body (type avatar or image) and keeps only
// documented fields. The engine comes from the model.
function videoRequest(source) {
  rejectFields(source, ["callback_url", "callback_id"], "query the video instead");
  rejectFields(source, ["audio_asset_id"], "pass audio_url");
  rejectFields(source, ["output_upload", "watermark"]);
  rejectUnknown(source, VIDEO_FIELDS);
  const type = present(source.type) ? enumValue(source.type, "type", ["avatar", "image"]) : present(source.image) ? "image" : "avatar";
  const body = { type: type };
  if (type === "avatar") {
    if (present(source.image)) throw new Error("image is only valid for type image");
    body.avatar_id = requiredString(source.avatar_id, "avatar_id");
  } else {
    if (present(source.avatar_id)) throw new Error("avatar_id is only valid for type avatar");
    if (!present(source.image)) throw new Error("image is required for type image");
    body.image = assetInput(source.image, "image", { base64: true, prefix: "image/" });
  }
  const script = optionalString(source.script, "script", MAX_SCRIPT_LENGTH);
  const audioURL = optionalString(source.audio_url, "audio_url", 0);
  if (script && audioURL) throw new Error("script and audio_url cannot be combined");
  if (!script && !audioURL) throw new Error("script or audio_url is required");
  if (script) {
    body.script = script;
    const voice = optionalString(source.voice_id, "voice_id", MAX_TEXT_FIELD);
    if (voice) body.voice_id = voice;
    else if (type === "image") throw new Error("voice_id is required with a script on type image");
  } else {
    if (!/^https?:\/\//i.test(audioURL)) throw new Error("audio_url must be an http(s) URL");
    if (present(source.voice_id)) throw new Error("voice_id is only valid with a script");
    body.audio_url = audioURL;
  }
  if (present(source.voice_settings)) {
    if (!script) throw new Error("voice_settings is only valid with a script");
    body.voice_settings = voiceSettings(source.voice_settings);
  }
  for (const key of ["title", "folder_id", "brand_glossary_id"]) {
    const text = optionalString(source[key], key, MAX_TEXT_FIELD);
    if (text) body[key] = text;
  }
  if (present(source.resolution)) body.resolution = enumValue(source.resolution, "resolution", REQUEST_RESOLUTIONS);
  if (present(source.service_tier)) body.service_tier = enumValue(source.service_tier, "service_tier", SERVICE_TIERS);
  if (present(source.aspect_ratio)) body.aspect_ratio = enumValue(source.aspect_ratio, "aspect_ratio", ASPECT_RATIOS);
  if (present(source.fit)) body.fit = enumValue(source.fit, "fit", FITS);
  if (present(source.output_format)) body.output_format = enumValue(source.output_format, "output_format", OUTPUT_FORMATS);
  if (present(source.background)) {
    if (body.output_format === "webm") throw new Error("background cannot be combined with output_format webm");
    body.background = backgroundSetting(source.background);
  }
  const removeBackground = optionalBoolean(source.remove_background, "remove_background");
  if (removeBackground !== undefined) body.remove_background = removeBackground;
  if (present(source.caption)) body.caption = captionSetting(source.caption);
  const motion = optionalString(source.motion_prompt, "motion_prompt", MAX_TEXT_FIELD);
  if (motion) body.motion_prompt = motion;
  if (present(source.expressiveness)) body.expressiveness = enumValue(source.expressiveness, "expressiveness", EXPRESSIVENESS);
  if (present(source.engine)) {
    const engine = plainObject(source.engine);
    if (!engine) throw new Error("engine must be an object");
    rejectUnknown(engine, ["type", "reference_look_id", "more_blinking", "motion_expressiveness"], "engine");
    const out = {};
    if (present(engine.type)) out.type = enumValue(engine.type, "engine.type", ENGINE_TYPES);
    const reference = optionalString(engine.reference_look_id, "engine.reference_look_id", MAX_TEXT_FIELD);
    if (reference) out.reference_look_id = reference;
    const blinking = optionalBoolean(engine.more_blinking, "engine.more_blinking");
    if (blinking !== undefined) out.more_blinking = blinking;
    if (present(engine.motion_expressiveness)) out.motion_expressiveness = enumValue(engine.motion_expressiveness, "engine.motion_expressiveness", MOTION_EXPRESSIVENESS);
    body.engine = out;
  }
  return { action: type === "image" ? "talking_photo" : "avatar_video", body: body };
}

function isAvatar6(model) {
  return AVATAR6_MODELS.includes(model);
}

// The engine options each model takes, checked against the model the
// channel sends upstream.
function checkEngine(body, model) {
  const engine = ENGINES[model];
  const options = body.engine || {};
  const six = isAvatar6(model);
  if (options.type && options.type !== engine) throw new Error("engine.type " + options.type + " does not match model " + model + "; use the model that names the engine");
  if (body.type === "image" && model !== "heygen-avatar-iv" && !six) throw new Error("type image (talking photo) runs on heygen-avatar-iv, heygen-avatar-6 and heygen-avatar-6-turbo only");
  if (present(options.more_blinking) && model !== "heygen-avatar-v") throw new Error("engine.more_blinking is only valid on heygen-avatar-v");
  if (present(options.reference_look_id) && model !== "heygen-avatar-v" && !six) throw new Error("engine.reference_look_id is only valid on heygen-avatar-v, heygen-avatar-6 and heygen-avatar-6-turbo");
  if (present(options.motion_expressiveness) && !six) throw new Error("engine.motion_expressiveness is only valid on heygen-avatar-6 and heygen-avatar-6-turbo");
  if (body.expressiveness && six) throw new Error("expressiveness is not accepted on " + model + "; use engine.motion_expressiveness");
  if (body.expressiveness && model !== "heygen-avatar-iv") throw new Error("expressiveness is only valid on heygen-avatar-iv");
  if (body.motion_prompt && model === "heygen-avatar-iii") throw new Error("motion_prompt is not supported on heygen-avatar-iii");
  if (six) {
    if (body.resolution && !AVATAR6_RESOLUTIONS.includes(body.resolution)) throw new Error("resolution on " + model + " must be one of " + AVATAR6_RESOLUTIONS.join(", "));
  } else {
    if (body.resolution === "2k") throw new Error("resolution 2k is only rendered by heygen-avatar-6 and heygen-avatar-6-turbo");
    if (body.service_tier === "fast") throw new Error("service_tier fast is only valid on heygen-avatar-6 and heygen-avatar-6-turbo");
  }
}

const MEDIA_FIELDS = ["keep_the_same_format", "enable_dynamic_duration", "disable_music_track", "enable_speech_enhancement", "enable_watermark"];

// The span start_time / end_time select, which also sets what HeyGen bills.
function timeRange(source, body) {
  const start = optionalNumber(source.start_time, "start_time", 0, 86400);
  const end = optionalNumber(source.end_time, "end_time", 0, 86400);
  if (start !== undefined) body.start_time = start;
  if (end !== undefined) {
    if (end <= (start || 0)) throw new Error("end_time must be after start_time");
    body.end_time = end;
  }
}

function mediaOptions(source, body) {
  for (const key of MEDIA_FIELDS) {
    const value = optionalBoolean(source[key], key);
    if (value !== undefined) body[key] = value;
  }
  for (const key of ["title", "folder_id"]) {
    const text = optionalString(source[key], key, MAX_TEXT_FIELD);
    if (text) body[key] = text;
  }
  if (present(source.fps_mode)) body.fps_mode = enumValue(source.fps_mode, "fps_mode", FPS_MODES);
  timeRange(source, body);
}

const TRANSLATION_FIELDS = [
  "model", "video", "output_language", "output_languages", "input_language", "audio", "mode", "translate_audio_only", "speaker_num", "brand_glossary_id",
  "brand_voice_id", "stock_voice_config", "srt", "srt_role", "title", "folder_id", "fps_mode", "start_time", "end_time",
].concat(MEDIA_FIELDS);

// One translation per request: HeyGen returns one job per target language,
// and a gateway task follows one of them.
function translationRequest(source) {
  rejectFields(source, ["callback_url", "callback_id"], "query the translation instead");
  rejectFields(source, ["output_uploads"]);
  rejectFields(source, ["enable_caption"], "captions are always generated");
  rejectUnknown(source, TRANSLATION_FIELDS);
  if (!present(source.video)) throw new Error("video is required");
  const body = { video: assetInput(source.video, "video", { base64: false }) };
  let language = optionalString(source.output_language, "output_language", 200);
  if (present(source.output_languages)) {
    if (!Array.isArray(source.output_languages) || source.output_languages.length !== 1)
      throw new Error("output_languages must hold exactly one language; send one request per language");
    if (language) throw new Error("use output_language or output_languages, not both");
    language = optionalString(source.output_languages[0], "output_languages[0]", 200);
  }
  if (!language) throw new Error("output_language is required");
  body.output_languages = [language];
  const input = optionalString(source.input_language, "input_language", 200);
  if (input) body.input_language = input;
  body.mode = present(source.mode) ? enumValue(source.mode, "mode", MODES) : "speed";
  body.translate_audio_only = optionalBoolean(source.translate_audio_only, "translate_audio_only") || false;
  if (present(source.speaker_num)) {
    if (typeof source.speaker_num !== "number" || !Number.isInteger(source.speaker_num) || source.speaker_num < 1 || source.speaker_num > 100)
      throw new Error("speaker_num must be an integer from 1 to 100");
    body.speaker_num = source.speaker_num;
  }
  if (present(source.audio)) body.audio = assetInput(source.audio, "audio", { base64: false });
  if (present(source.srt)) body.srt = assetInput(source.srt, "srt", { base64: false });
  if (present(source.srt_role)) {
    if (!body.srt) throw new Error("srt_role requires srt");
    body.srt_role = enumValue(source.srt_role, "srt_role", SRT_ROLES);
  }
  const glossary = optionalString(source.brand_glossary_id, "brand_glossary_id", MAX_TEXT_FIELD) || optionalString(source.brand_voice_id, "brand_voice_id", MAX_TEXT_FIELD);
  if (glossary) body.brand_glossary_id = glossary;
  if (present(source.stock_voice_config)) {
    const config = plainObject(source.stock_voice_config);
    if (!config) throw new Error("stock_voice_config must be an object");
    rejectUnknown(config, ["use_stock_voice", "preferred_stock_voice_ids"], "stock_voice_config");
    const out = {};
    const use = optionalBoolean(config.use_stock_voice, "stock_voice_config.use_stock_voice");
    if (use !== undefined) out.use_stock_voice = use;
    if (present(config.preferred_stock_voice_ids)) {
      if (!Array.isArray(config.preferred_stock_voice_ids) || config.preferred_stock_voice_ids.some((id) => typeof id !== "string" || !id.trim()))
        throw new Error("stock_voice_config.preferred_stock_voice_ids must be an array of voice ids");
      out.preferred_stock_voice_ids = config.preferred_stock_voice_ids.map((id) => id.trim());
    }
    body.stock_voice_config = out;
  }
  mediaOptions(source, body);
  return { action: "video_translation", body: body };
}

const LIPSYNC_FIELDS = ["model", "video", "audio", "mode", "title", "folder_id", "fps_mode", "start_time", "end_time"].concat(MEDIA_FIELDS);

function lipsyncRequest(source) {
  rejectFields(source, ["callback_url", "callback_id"], "query the lipsync instead");
  rejectFields(source, ["enable_caption"], "captions are always generated");
  rejectUnknown(source, LIPSYNC_FIELDS);
  if (!present(source.video)) throw new Error("video is required");
  if (!present(source.audio)) throw new Error("audio is required");
  const body = { video: assetInput(source.video, "video", { base64: false }), audio: assetInput(source.audio, "audio", { base64: false }) };
  body.mode = present(source.mode) ? enumValue(source.mode, "mode", MODES) : "speed";
  mediaOptions(source, body);
  return { action: "lipsync", body: body };
}

const IMAGE_FIELDS = ["model", "mode", "identity_images", "reference_images", "prompt", "aspect_ratio", "num_images", "seed"];

function wholeNumber(value, field, min, max) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) throw new Error(field + " must be an integer from " + min + " to " + max);
  return value;
}

// One image for HeyGen Image 1: an https URL (a string or {type: "url", url}),
// a data URL, {type: "base64", media_type, data}, or a gateway file
// placeholder. HeyGen follows no redirects and takes https only. An asset_id
// would name a file in the gateway's own HeyGen account and is refused.
function imageInput(value, field) {
  let input = value;
  if (typeof value === "string") {
    const match = /^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i.exec(value.trim());
    if (match) input = { type: "base64", media_type: match[1].toLowerCase(), data: match[2] };
  }
  const out = assetInput(input, field, { base64: true, prefix: "image/" });
  if (out.type === "url" && !/^https:\/\//i.test(out.url)) throw new Error(field + " must be an https URL");
  if (out.type === "base64" && typeof out.data === "string" && Math.floor((out.data.replace(/=+$/, "").length * 3) / 4) > MAX_BASE64_IMAGE_BYTES)
    throw new Error(field + " must hold at most 5 MiB of image data");
  return out;
}

function imageList(value, field, max) {
  if (!Array.isArray(value) || value.length < 1 || value.length > max) throw new Error(field + " must be an array of 1 to " + max + " image" + (max > 1 ? "s" : ""));
  return value.map((item, index) => imageInput(item, field + "[" + index + "]"));
}

// Validates a HeyGen Image 1 body and keeps only documented fields. The image
// count is always sent, so what is generated is what was reserved.
function imageRequest(source) {
  rejectFields(source, ["callback_url", "callback_id"], "query the generation instead");
  rejectFields(source, ["reference_image"], "send reference_images as a one-item array");
  rejectUnknown(source, IMAGE_FIELDS);
  if (present(source.mode) && trimmed(source.mode) !== "identity_remix") throw new Error("mode must be identity_remix");
  if (!present(source.identity_images)) throw new Error("identity_images is required: 1 to " + MAX_IDENTITY_IMAGES + " photos of the person");
  const body = { identity_images: imageList(source.identity_images, "identity_images", MAX_IDENTITY_IMAGES) };
  if (present(source.reference_images)) body.reference_images = imageList(source.reference_images, "reference_images", 1);
  if (present(source.prompt)) {
    const prompt = optionalString(source.prompt, "prompt", MAX_IMAGE_PROMPT);
    if (!prompt) throw new Error("prompt must not be blank");
    body.prompt = prompt;
  }
  if (!body.prompt && !body.reference_images) throw new Error("prompt or reference_images is required");
  if (present(source.aspect_ratio)) body.aspect_ratio = enumValue(source.aspect_ratio, "aspect_ratio", IMAGE_ASPECT_RATIOS);
  body.num_images = present(source.num_images) ? wholeNumber(source.num_images, "num_images", 1, MAX_IMAGES) : 1;
  if (present(source.seed)) body.seed = wholeNumber(source.seed, "seed", 0, MAX_SEED);
  return { action: "image_generation", body: body };
}

function modelKind(model) {
  if (AVATAR_MODELS.includes(model)) return "video";
  if (model === IMAGE_MODEL) return "image";
  if (model === TRANSLATE_MODEL) return "translation";
  if (model === LIPSYNC_MODEL) return "lipsync";
  return "";
}

function actionKind(action) {
  if (action === "avatar_video" || action === "talking_photo") return "video";
  if (action === "video_translation") return "translation";
  if (action === "lipsync") return "lipsync";
  if (action === "image_generation") return "image";
  return "";
}

// The model the channel sends upstream: the mapped name first, then the
// client's.
function upstreamModel(identity) {
  const names = [identity.upstreamModel, identity.model].map(trimmed).filter(Boolean);
  for (const name of names) {
    if (ALL_MODELS.includes(name)) return name;
  }
  throw new Error((names[0] || "model") + " is not a supported HeyGen model; use " + ALL_MODELS.join(", "));
}

function requestFor(source, model) {
  const kind = modelKind(model);
  if (kind === "video") {
    const request = videoRequest(source);
    checkEngine(request.body, model);
    return request;
  }
  if (kind === "image") return imageRequest(source);
  if (kind === "translation") return translationRequest(source);
  return lipsyncRequest(source);
}

// Seconds of speech a script takes: about 2.5 words a second, or 4 CJK
// characters a second, at the voice's speed, rounded up generously.
function scriptSeconds(script, speed) {
  const cjk = (script.match(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g) || []).length;
  const rest = script.replace(/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\uf900-\ufaff]/g, " ");
  const words = rest.split(/\s+/).filter(Boolean).length;
  const letters = rest.replace(/\s+/g, "").length;
  const seconds = (cjk * 0.3 + Math.max(words * 0.5, letters * 0.1)) / (speed || 1) + 2;
  return Math.min(Math.ceil(seconds), MAX_SECONDS);
}

function spanSeconds(body) {
  if (present(body.end_time)) return Math.min(Math.ceil(body.end_time - (body.start_time || 0)), MAX_FACT_SECONDS);
  return UNKNOWN_MEDIA_SECONDS;
}

// The two facts that price an Avatar 6 second: resolution and service tier.
function avatar6Facts(source) {
  const object = plainObject(source) || {};
  return {
    resolution: AVATAR6_RESOLUTIONS.includes(object.resolution) ? object.resolution : DEFAULT_AVATAR6_RESOLUTION,
    service_tier: object.service_tier === "fast" ? "fast" : "default",
  };
}

function reservedFacts(request, model) {
  const body = request.body;
  const kind = modelKind(model);
  if (kind === "video") {
    const seconds = body.script ? scriptSeconds(body.script, body.voice_settings && body.voice_settings.speed) : UNKNOWN_MEDIA_SECONDS;
    // Avatar 6 has one price per resolution and tier, whatever the look.
    if (isAvatar6(model)) return Object.assign({ seconds: seconds }, avatar6Facts(body));
    return { seconds: seconds, avatar_type: body.type === "image" ? "photo_avatar" : RESERVED_AVATAR_TYPE[model] };
  }
  if (kind === "image") return { image_count: body.num_images };
  if (kind === "translation") return { seconds: spanSeconds(body), mode: body.mode, audio_only: body.translate_audio_only === true };
  return { seconds: spanSeconds(body), mode: body.mode };
}

function submitIntent(model, request) {
  return { kind: "submit", model: model, action: request.action, requestBody: Object.assign({}, request.body, { model: model }) };
}

// A body's model, or the given default when it names none. An alias that a
// channel maps passes on to the gateway, which checks it.
function bodyModel(body, fallback, kind) {
  const model = trimmed(body.model);
  if (!model) return fallback;
  if (ALL_MODELS.includes(model) && modelKind(model) !== kind) throw new Error(model + " is not served on this endpoint");
  return model;
}

function jsonBody(ctx) {
  if (!ctx.body || ctx.body.kind !== "json") throw new Error("JSON body required");
  const body = plainObject(ctx.body.value);
  if (!body) throw new Error("request body must be an object");
  return body;
}

// HeyGen wraps every reply in {data: ...}; the gateway may hold either form.
function unwrap(value) {
  const object = plainObject(value);
  if (!object) return {};
  const inner = plainObject(object.data);
  return inner && !present(object.status) && !present(object.id) ? inner : object;
}

// On a New API channel the same plugin answers on another gateway, which
// serves HeyGen's paths under the plugin's key and takes the gateway token as
// a Bearer token instead of HeyGen's X-Api-Key.
const PLUGIN_KEY = "byaiden_heygen";

function viaGateway(ctx) {
  return Boolean(ctx.upstream && ctx.upstream.kind === "new_api");
}

function apiRoot(ctx) {
  return ctx.baseUrl + (viaGateway(ctx) ? "/" + PLUGIN_KEY : "");
}

function headers(ctx, json) {
  const out = { Accept: "application/json" };
  if (viaGateway(ctx)) out.Authorization = ctx.authHeader || "Bearer " + ctx.apiKey;
  else out["X-Api-Key"] = ctx.apiKey;
  if (json) out["Content-Type"] = "application/json";
  return out;
}

const PATHS = { video: "/v3/videos", translation: "/v3/video-translations", lipsync: "/v3/lipsyncs", image: "/v3/models/images" };

function taskKind(ctx) {
  const kind = actionKind(ctx.action);
  if (kind) return kind;
  try {
    return modelKind(upstreamModel(ctx));
  } catch (_error) {
    return "video";
  }
}

function statusURL(ctx, kind, id) {
  return apiRoot(ctx) + PATHS[kind] + "/" + encodeURIComponent(id);
}

// The deliverables of a finished job, each with its HeyGen URL.
function artifactEntries(kind, data) {
  const object = unwrap(data);
  if (object.status !== "completed") return [];
  // HeyGen Image 1 lists its PNGs in output order. Through a gateway without
  // a public address an image may come without its URL; it still counts.
  if (kind === "image") {
    const images = Array.isArray(object.images) ? object.images.slice(0, MAX_IMAGES) : [];
    return images.map(function (image, index) {
      const item = plainObject(image) || {};
      return { key: "image-" + (index + 1), type: "image", url: trimmed(item.image_url), mimeType: "image/png" };
    });
  }
  const fields =
    kind === "translation"
      ? [["video", "video_url", "video"], ["audio", "audio_url", "audio"], ["captions-srt", "srt_caption_url", "file"], ["captions-vtt", "vtt_caption_url", "file"]]
      : kind === "lipsync"
        ? [["video", "video_url", "video"], ["captions", "caption_url", "file"]]
        : [["video", "video_url", "video"], ["captioned-video", "captioned_video_url", "video"], ["subtitles", "subtitle_url", "file"], ["thumbnail", "thumbnail_url", "image"]];
  const entries = [];
  for (const field of fields) {
    const url = trimmed(object[field[1]]);
    if (!url) continue;
    entries.push({ key: field[0], type: field[2], url: url, mimeType: mimeType(field[0], url) });
  }
  return entries;
}

function mimeType(key, url) {
  const path = trimmed(url).split("?")[0].toLowerCase();
  if (/\.webm$/.test(path)) return "video/webm";
  if (/\.mp4$/.test(path)) return "video/mp4";
  if (/\.mp3$/.test(path)) return "audio/mpeg";
  if (/\.wav$/.test(path)) return "audio/wav";
  if (/\.vtt$/.test(path) || key === "captions-vtt") return "text/vtt";
  if (/\.srt$/.test(path) || key === "captions-srt" || key === "captions" || key === "subtitles") return "application/x-subrip";
  if (/\.png$/.test(path)) return "image/png";
  if (/\.jpe?g$/.test(path) || key === "thumbnail") return "image/jpeg";
  if (key === "audio") return "audio/mpeg";
  return "video/mp4";
}

function failureReason(data) {
  const object = unwrap(data);
  const message = trimmed(object.failure_message);
  const code = trimmed(object.failure_code);
  if (message && code) return message + " (" + code + ")";
  return message || code || "HeyGen job failed";
}

// HeyGen's job object without account details (folder, delivery targets,
// callback ids, the HeyGen app page). Output URLs become the gateway's
// download addresses, which outlast HeyGen's presigned links.
function publicJob(kind, data, taskId, artifacts) {
  const object = unwrap(data);
  const keep =
    kind === "translation"
      ? ["title", "status", "output_language", "input_language", "duration", "translate_audio_only", "created_at", "failure_code", "failure_message"]
      : kind === "lipsync"
        ? ["title", "status", "duration", "created_at", "failure_code", "failure_message"]
        : ["title", "status", "created_at", "completed_at", "duration", "failure_code", "failure_message"];
  const out = { id: taskId };
  for (const key of keep) {
    if (object[key] !== undefined) out[key] = object[key];
  }
  const urlFields = { video: "video_url", audio: "audio_url", "captions-srt": "srt_caption_url", "captions-vtt": "vtt_caption_url", captions: "caption_url", "captioned-video": "captioned_video_url", subtitles: "subtitle_url", thumbnail: "thumbnail_url" };
  for (const entry of artifactEntries(kind, data)) {
    const artifact = artifacts ? artifacts[entry.key] : null;
    if (artifact && trimmed(artifact.url)) out[urlFields[entry.key]] = trimmed(artifact.url);
  }
  return { data: out };
}

// HeyGen's image generation without its image ids. Image URLs become the
// gateway's download addresses, and are left out when the gateway has none.
function publicImageJob(data, taskId, artifacts) {
  const object = unwrap(data);
  const out = { generation_id: taskId };
  for (const key of ["status", "model", "num_images", "created_at", "failure_code", "failure_message"]) {
    if (object[key] !== undefined) out[key] = object[key];
  }
  const images = Array.isArray(object.images) ? object.images.slice(0, MAX_IMAGES) : [];
  out.images = images.map(function (image, index) {
    const item = plainObject(image) || {};
    const entry = {};
    const artifact = artifacts ? artifacts["image-" + (index + 1)] : null;
    if (artifact && trimmed(artifact.url)) entry.image_url = trimmed(artifact.url);
    for (const key of ["width", "height", "seed"]) {
      if (item[key] !== undefined) entry[key] = item[key];
    }
    return entry;
  });
  return { data: out };
}

function jobView(kind, data, taskId, artifacts) {
  return kind === "image" ? publicImageJob(data, taskId, artifacts) : publicJob(kind, data, taskId, artifacts);
}

function statusPresenter(kind) {
  return function (ctx, task) {
    // The gateway can fail a job HeyGen still reports as running, after poll
    // failures or the task timeout.
    const vendorStatus = unwrap(task.data).status;
    if (task.status === "FAILURE" && vendorStatus !== "failed" && vendorStatus !== "cancelled") {
      const reply = jobView(kind, task.data, task.task_id, null);
      reply.data.status = "failed";
      reply.data.failure_code = "gateway_failed";
      reply.data.failure_message = task.fail_reason || "HeyGen job failed";
      return reply;
    }
    return jobView(kind, task.data, task.task_id, ctx.artifacts);
  };
}

export const native = {
  // HeyGen's own POST /v3/videos body. The engine picks the model when the
  // body names none (an Avatar 6 engine type is its model id); without either
  // it is Avatar IV, HeyGen's default.
  createVideo: function (ctx) {
    const body = jsonBody(ctx);
    let fallback = DEFAULT_AVATAR_MODEL;
    const engine = plainObject(body.engine);
    if (engine && present(engine.type)) {
      const type = enumValue(engine.type, "engine.type", ENGINE_TYPES);
      fallback = AVATAR_MODELS.filter((name) => ENGINES[name] === type)[0];
    }
    const model = bodyModel(body, fallback, "video");
    const request = videoRequest(body);
    if (AVATAR_MODELS.includes(model)) checkEngine(request.body, model);
    return submitIntent(model, request);
  },
  videoCreated: function (ctx, task) {
    const object = unwrap(task.data);
    const data = { video_id: task.task_id, status: trimmed(object.status) || "pending" };
    if (object.output_format) data.output_format = object.output_format;
    if (object.resolution) data.resolution = object.resolution;
    return { data: data };
  },
  videoStatus: statusPresenter("video"),
  createTranslation: function (ctx) {
    const body = jsonBody(ctx);
    return submitIntent(bodyModel(body, TRANSLATE_MODEL, "translation"), translationRequest(body));
  },
  translationCreated: function (ctx, task) {
    return { data: { video_translation_ids: [task.task_id] } };
  },
  translationStatus: statusPresenter("translation"),
  createLipsync: function (ctx) {
    const body = jsonBody(ctx);
    return submitIntent(bodyModel(body, LIPSYNC_MODEL, "lipsync"), lipsyncRequest(body));
  },
  lipsyncCreated: function (ctx, task) {
    return { data: { lipsync_id: task.task_id } };
  },
  lipsyncStatus: statusPresenter("lipsync"),
  // HeyGen's own POST /v3/models/images body.
  createImage: function (ctx) {
    const body = jsonBody(ctx);
    return submitIntent(bodyModel(body, IMAGE_MODEL, "image"), imageRequest(body));
  },
  imageCreated: function (ctx, task) {
    return { data: { generation_id: task.task_id, status: "pending" } };
  },
  imageStatus: statusPresenter("image"),
  error: function (ctx, error) {
    return { error: { code: error.code || "invalid_request", message: error.message } };
  },
};

function stripModel(body) {
  const out = Object.assign({}, body);
  delete out.model;
  return out;
}

export function buildSubmitRequest(ctx) {
  const model = upstreamModel(ctx);
  const request = requestFor(stripModel(ctx.requestBody || {}), model);
  const body = request.body;
  // Avatar 6 has to be named on image requests too, and its resolution is
  // sent even when it is the default, so what renders is what was reserved.
  if (modelKind(model) === "video" && (body.type === "avatar" || isAvatar6(model))) body.engine = Object.assign({}, body.engine, { type: ENGINES[model] });
  if (isAvatar6(model) && !body.resolution) body.resolution = DEFAULT_AVATAR6_RESOLUTION;
  // HeyGen Image 1 requires its model in the body; the upstream gateway picks
  // the model, and its price, from the body.
  if (modelKind(model) === "image" || viaGateway(ctx)) body.model = model;
  const out = {
    url: apiRoot(ctx) + PATHS[modelKind(model)],
    method: "POST",
    headers: headers(ctx, true),
    body: body,
    action: request.action,
  };
  // A resent image submission with the gateway task id returns the first
  // job instead of starting (and charging for) a second one.
  const key = trimmed(ctx.publicTaskId);
  if (modelKind(model) === "image" && !viaGateway(ctx) && /^[A-Za-z0-9_:.-]{1,255}$/.test(key)) out.headers["Idempotency-Key"] = key;
  return out;
}

// The id HeyGen returns, and for an avatar look the id whose type settles
// the price.
export function parseSubmitResponse(ctx, resp) {
  const object = unwrap(resp.body);
  const kind = modelKind(upstreamModel(ctx));
  let id = "";
  if (kind === "translation") {
    const ids = Array.isArray(object.video_translation_ids) ? object.video_translation_ids : [];
    if (ids.length !== 1) throw new Error("HeyGen returned " + ids.length + " translation ids; expected one");
    id = trimmed(ids[0]);
  } else if (kind === "lipsync") {
    id = trimmed(object.lipsync_id);
  } else if (kind === "image") {
    id = trimmed(object.generation_id);
  } else {
    id = trimmed(object.video_id);
  }
  if (!id) throw new Error("HeyGen did not return a job id");
  const result = { taskId: id, taskData: object };
  const body = ctx.requestBody || {};
  if (kind === "image") return result;
  if (kind === "video" && isAvatar6(upstreamModel(ctx))) result.state = avatar6Facts(body);
  else if (kind === "video") result.state = body.type === "image" ? { avatar_type: "photo_avatar" } : { avatar_id: trimmed(body.avatar_id), lookups: 0 };
  else result.state = { mode: MODES.includes(body.mode) ? body.mode : "speed", audio_only: body.translate_audio_only === true };
  return result;
}

export function extractUsage(ctx) {
  // Per-second billing has no ratio to scale; a per-call image price is
  // multiplied by the image count.
  if (ctx.usagePurpose === "billing_ratios" && modelKind(protocolModel(ctx)) !== "image") return null;
  const model = upstreamModel(ctx);
  return reservedFacts(requestFor(stripModel(ctx.requestBody || {}), model), model);
}

export function buildQueryRequest(ctx) {
  return { url: statusURL(ctx, taskKind(ctx), ctx.taskId), method: "GET", headers: headers(ctx, false) };
}

// Reads the type of the avatar look a video uses (digital twin, studio or
// photo avatar), which sets its per-second price. A failed lookup is tried
// again on a later poll, a few times at most.
function lookState(ctx) {
  const state = plainObject(ctx.state);
  // An upstream gateway does not serve HeyGen's look list.
  if (viaGateway(ctx)) return null;
  if (!state || state.avatar_type || !trimmed(state.avatar_id) || (state.lookups || 0) >= MAX_LOOK_LOOKUPS) return null;
  const next = Object.assign({}, state, { lookups: (state.lookups || 0) + 1 });
  try {
    const response = utils.fetch({ url: apiRoot(ctx) + "/v3/avatars/looks/" + encodeURIComponent(state.avatar_id), headers: headers(ctx, false) });
    const type = response.status === 200 ? trimmed(unwrap(response.body).avatar_type) : "";
    if (AVATAR_TYPES.includes(type)) next.avatar_type = type;
  } catch (_error) {
    // Keep polling; settlement falls back to the reserved type.
  }
  return next;
}

export function parseTaskResult(ctx, body, response) {
  const object = unwrap(body);
  const kind = taskKind(ctx);
  const status = trimmed(object.status).toLowerCase();
  let result;
  if (status === "waiting" || status === "pending" || status === "queued") result = { status: "QUEUED" };
  else if (status === "processing" || status === "running" || status === "in_progress") result = { status: "IN_PROGRESS" };
  else if (status === "completed") {
    const entries = artifactEntries(kind, object);
    // A gateway's image entries may lack URLs when it has no public address.
    const ready = kind === "image" ? entries.length > 0 && (viaGateway(ctx) || entries.every((entry) => entry.url)) : entries.some((entry) => entry.key === "video" || entry.key === "audio");
    result = ready ? { status: "SUCCESS", progress: "100%" } : { status: "FAILURE", reason: "HeyGen returned no output" };
  } else if (status === "failed" || status === "cancelled" || status === "canceled") result = { status: "FAILURE", reason: failureReason(object) };
  else return { status: "UNKNOWN", reason: "unrecognized status: " + status };
  if (kind === "video" && result.status !== "FAILURE") {
    const state = lookState(ctx);
    if (state) result.state = state;
  }
  return result;
}

function settledAvatarType(task, result, model) {
  const states = [plainObject(result && result.plugin_state), plainObject(task.state)];
  for (const state of states) {
    if (state && AVATAR_TYPES.includes(state.avatar_type)) return state.avatar_type;
  }
  return RESERVED_AVATAR_TYPE[model];
}

// Settles on the duration HeyGen reports for the finished job. Without one
// the reservation stands.
export function extractUsageOnComplete(task, result, body) {
  const object = unwrap(body);
  if (object.status !== "completed") return null;
  // HeyGen Image 1 settles on the images it delivered.
  if (modelKind(protocolModel(task)) === "image") {
    const count = artifactEntries("image", object).length;
    return count > 0 ? { image_count: count } : null;
  }
  const duration = Number(object.duration);
  if (!(duration > 0) || !Number.isFinite(duration)) return null;
  const seconds = Math.min(Math.ceil(duration), MAX_FACT_SECONDS);
  const model = upstreamModel(task);
  const kind = modelKind(model);
  if (kind === "video" && isAvatar6(model)) {
    // Without the stored request facts the reservation stands.
    const kept = plainObject(task.state);
    if (!kept || !AVATAR6_RESOLUTIONS.includes(kept.resolution)) return null;
    return Object.assign({ seconds: seconds }, avatar6Facts(kept));
  }
  if (kind === "video") return { seconds: seconds, avatar_type: settledAvatarType(task, result, model) };
  const state = plainObject(task.state) || {};
  const mode = MODES.includes(state.mode) ? state.mode : "speed";
  if (kind === "translation") return { seconds: seconds, mode: mode, audio_only: object.translate_audio_only === true || state.audio_only === true };
  return { seconds: seconds, mode: mode };
}

export function listArtifacts(task) {
  if (task.status !== "SUCCESS") return [];
  return artifactEntries(taskKind(task), task.data).map(function (entry) {
    return { key: entry.key, type: entry.type, mimeType: entry.mimeType };
  });
}

function artifactURL(kind, data, key) {
  for (const entry of artifactEntries(kind, data)) {
    if (entry.key === key) return entry.url;
  }
  return "";
}

// HeyGen's output URLs are presigned and expire, so a download asks HeyGen
// for fresh ones first and falls back to the URL from the last poll.
export function buildContentRequest(ctx) {
  const kind = taskKind(ctx);
  let url = "";
  if (trimmed(ctx.upstreamTaskId)) {
    try {
      const response = utils.fetch({ url: statusURL(ctx, kind, ctx.upstreamTaskId), headers: headers(ctx, false) });
      if (response.status === 200) url = artifactURL(kind, response.body, ctx.artifactKey);
    } catch (_error) {
      url = "";
    }
  }
  if (!url) url = artifactURL(kind, ctx.data, ctx.artifactKey);
  if (!url) throw new Error("artifact_not_found");
  return { url: url, method: ctx.clientRequest.method, credentialless: true };
}

function nearestRatio(width, height, ratios) {
  let best = ratios ? ratios[0] : "16:9";
  let nearest = Infinity;
  for (const ratio of ratios || ["16:9", "9:16", "4:5", "5:4", "1:1"]) {
    const sides = ratio.split(":").map(Number);
    const distance = Math.abs(Math.log(width / height) - Math.log(sides[0] / sides[1]));
    if (distance < nearest) {
      nearest = distance;
      best = ratio;
    }
  }
  return best;
}

// An OpenAI WIDTHxHEIGHT size picks the nearest HeyGen aspect ratio and the
// resolution of its shorter side (on Avatar 6, 1080p or 2k); a bare
// resolution is taken as it is.
function sizeOptions(size, six) {
  const text = trimmed(size).toLowerCase();
  if (REQUEST_RESOLUTIONS.includes(text)) return { resolution: text };
  const parts = text.replace("*", "x").split("x");
  const width = Number(parts[0]);
  const height = Number(parts[1]);
  if (parts.length !== 2 || !(width > 0) || !(height > 0)) throw new Error("size must be WIDTHxHEIGHT or one of " + RESOLUTIONS.join(", "));
  const shorter = Math.min(width, height);
  // Avatar 6 renders 1080p at least, and 2K from a 1440 pixel short side.
  if (six) return { aspect_ratio: nearestRatio(width, height), resolution: shorter >= 1440 ? "2k" : "1080p" };
  return { aspect_ratio: nearestRatio(width, height), resolution: shorter >= 2160 ? "4k" : shorter >= 1080 ? "1080p" : "720p" };
}

function booleanField(value, name) {
  if (value === undefined || typeof value === "boolean") return value;
  if (value === "true" || value === "false") return value === "true";
  throw new Error(name + " must be true or false");
}

function jsonField(value, name) {
  if (typeof value !== "string") return value;
  try {
    return JSON.parse(value);
  } catch (_error) {
    throw new Error(name + " must be a JSON object");
  }
}

// The OpenAI video API: prompt is the script, input_reference a portrait to
// animate (a talking photo), size the aspect ratio and resolution, plus
// HeyGen's avatar_id, voice_id, audio_url and the other video fields. The
// script sets the length, so seconds is refused.
function openAIVideoRequest(req, model) {
  if (given(req.seconds) || given(req.duration)) throw new Error("seconds is not supported; the script or audio sets the video length");
  const source = {};
  const passthrough = ["avatar_id", "voice_id", "audio_url", "title", "folder_id", "brand_glossary_id", "resolution", "aspect_ratio", "fit", "output_format", "motion_prompt", "expressiveness", "service_tier"];
  for (const key of passthrough) {
    if (given(req[key])) source[key] = req[key];
  }
  if (given(req.prompt)) source.script = req.prompt;
  if (given(req.size)) {
    const sized = sizeOptions(req.size, isAvatar6(model));
    if (!source.resolution) source.resolution = sized.resolution;
    if (!source.aspect_ratio && sized.aspect_ratio) source.aspect_ratio = sized.aspect_ratio;
  }
  const image = given(req.input_reference) ? req.input_reference : req.image;
  if (given(image)) source.image = image;
  if (given(req.type)) source.type = req.type;
  const removeBackground = booleanField(req.remove_background, "remove_background");
  if (removeBackground !== undefined) source.remove_background = removeBackground;
  for (const key of ["voice_settings", "background", "caption", "engine"]) {
    if (given(req[key])) source[key] = jsonField(req[key], key);
  }
  for (const key of ["callback_url", "callback_id"]) {
    if (given(req[key])) source[key] = req[key];
  }
  return videoRequest(source);
}

function openAIImage(value) {
  const object = plainObject(value);
  if (object && present(object.image_url)) return typeof object.image_url === "string" ? object.image_url : plainObject(object.image_url) ? object.image_url.url : object.image_url;
  return value;
}

function protocolModel(ctx) {
  try {
    return upstreamModel({ upstreamModel: ctx.upstreamModel, model: ctx.model });
  } catch (_error) {
    return "";
  }
}

// Multipart text fields, each given once.
function formFields(body) {
  const req = {};
  const fields = body.fields || {};
  for (const name of Object.keys(fields)) {
    if (fields[name].length > 1) throw new Error(name + " must be provided once");
    req[name] = fields[name][0];
  }
  return req;
}

// Image lists from the OpenAI Images API: a URL or data URL string, a JSON
// array (also as a multipart text field), or OpenAI's {image_url} objects.
function imageField(value, field) {
  let list = value;
  if (typeof value === "string") {
    const text = value.trim();
    if (text.charAt(0) === "[" || text.charAt(0) === "{") list = jsonField(text, field);
  }
  if (!Array.isArray(list)) list = [list];
  return list.map(openAIImage);
}

function uploadedImage(file, field) {
  const mimeType = trimmed(file.mimeType).toLowerCase();
  if (!/^image\/[a-z0-9.+-]+$/.test(mimeType)) throw new Error(field + " must be an image");
  return { type: "base64", media_type: mimeType, data: { __fileRef: file.ref, encoding: "base64", maxBytes: MAX_BASE64_IMAGE_BYTES } };
}

const OPENAI_IMAGE_FIELDS = ["model", "prompt", "n", "size", "aspect_ratio", "seed", "response_format", "user", "stream", "image", "images", "identity_images", "reference_images"];

// The OpenAI Images API for HeyGen Image 1: prompt, n (1 to 5 images), size
// (the nearest HeyGen aspect ratio) and seed. The photos of the person go in
// identity_images, or on the edits endpoint as image files or URLs; one scene
// reference goes in reference_images or a reference_image file.
function openAIImageRequest(req, files) {
  rejectFields(req, ["mask"], "HeyGen Image 1 takes no mask");
  rejectFields(req, ["quality", "style", "background", "output_format", "output_compression", "moderation"], "HeyGen Image 1 delivers PNG at its own quality");
  rejectUnknown(req, OPENAI_IMAGE_FIELDS);
  if (present(req.stream) && req.stream !== false && req.stream !== "false") throw new Error("stream is not supported; the images are returned once all of them are ready");
  if (present(req.response_format) && req.response_format !== "url" && req.response_format !== "b64_json") throw new Error("response_format must be url or b64_json");
  const source = {};
  if (present(req.prompt)) source.prompt = req.prompt;
  for (const key of ["n", "seed"]) {
    if (!given(req[key])) continue;
    const value = typeof req[key] === "string" ? Number(req[key]) : req[key];
    source[key === "n" ? "num_images" : "seed"] = value;
  }
  if (given(req.aspect_ratio)) source.aspect_ratio = req.aspect_ratio;
  else if (given(req.size) && trimmed(req.size).toLowerCase() !== "auto") {
    const parts = trimmed(req.size).toLowerCase().replace("*", "x").split("x");
    const width = Number(parts[0]);
    const height = Number(parts[1]);
    if (parts.length !== 2 || !(width > 0) || !(height > 0)) throw new Error("size must be WIDTHxHEIGHT or auto");
    source.aspect_ratio = nearestRatio(width, height, IMAGE_ASPECT_RATIOS);
  }
  const identity = [];
  const reference = [];
  for (const key of ["identity_images", "image", "images"]) {
    if (given(req[key])) identity.push(...imageField(req[key], key));
  }
  if (given(req.reference_images)) reference.push(...imageField(req.reference_images, "reference_images"));
  for (const file of files) {
    if (/^image(\[\d*\])?$/.test(file.field) || /^identity_images(\[\d*\])?$/.test(file.field)) identity.push(uploadedImage(file, file.field));
    else if (/^reference_images?(\[\d*\])?$/.test(file.field)) reference.push(uploadedImage(file, file.field));
    else throw new Error("unexpected file field: " + file.field);
  }
  if (identity.length) source.identity_images = identity;
  if (reference.length) source.reference_images = reference;
  return imageRequest(source);
}

export const protocols = {
  openai_video: {
    decodeRequest: function (ctx) {
      if (!ctx.body || (ctx.body.kind !== "json" && ctx.body.kind !== "multipart")) throw new Error("JSON or multipart body required");
      let req;
      if (ctx.body.kind === "json") {
        req = plainObject(ctx.body.value);
        if (!req) throw new Error("JSON object required");
        if (present(req.input_reference)) req = Object.assign({}, req, { input_reference: openAIImage(req.input_reference) });
      } else {
        req = formFields(ctx.body);
        const files = ctx.body.files || [];
        for (const file of files) {
          if (file.field !== "input_reference") throw new Error("unexpected file field: " + file.field);
        }
        if (files.length > 1) throw new Error("input_reference must be provided once");
        if (files.length) {
          if (!/^image\//.test(files[0].mimeType || "")) throw new Error("input_reference must be an image");
          req.input_reference = { type: "base64", media_type: files[0].mimeType.toLowerCase(), data: { __fileRef: files[0].ref, encoding: "base64" } };
        }
      }
      const model = protocolModel(ctx);
      const request = openAIVideoRequest(req, model);
      if (AVATAR_MODELS.includes(model)) checkEngine(request.body, model);
      return submitIntent(ctx.model, request);
    },
    // The host owns id, status, progress and timestamps.
    render: function (ctx, task) {
      const object = unwrap(task.data);
      const output = { object: "video" };
      if (Number(object.duration) > 0) output.seconds = String(Math.ceil(Number(object.duration)));
      if (task.status === "FAILURE") output.error = { code: trimmed(object.failure_code) || "video_generation_failed", message: task.fail_reason || failureReason(object) };
      return output;
    },
  },
  openai_image: {
    decodeRequest: function (ctx) {
      if (!ctx.body || (ctx.body.kind !== "json" && ctx.body.kind !== "multipart")) throw new Error("JSON or multipart body required");
      if (ctx.body.kind === "json") {
        const req = plainObject(ctx.body.value);
        if (!req) throw new Error("JSON object required");
        return submitIntent(ctx.model, openAIImageRequest(req, []));
      }
      return submitIntent(ctx.model, openAIImageRequest(formFields(ctx.body), ctx.body.files || []));
    },
    // The host owns response_format: for b64_json it downloads these URLs.
    render: function (ctx, task) {
      const entries = artifactEntries("image", task.data).filter((entry) => entry.url);
      return { data: entries.map((entry) => ({ url: entry.url })) };
    },
  },
};
