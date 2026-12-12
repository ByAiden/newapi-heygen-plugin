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
const AVATAR_CLONE_MODEL = "heygen-avatar-clone";
const VOICE_CLONE_MODEL = "heygen-voice-clone";
const AVATAR_CLONE_PATH = "/v3/avatars";
const VOICE_CLONE_PATH = "/v3/models/audio/voices";
const CLONE_KINDS = ["avatar_clone", "avatar_consent", "voice_clone"];
const AGENT_MODEL = "heygen-video-agent";
const HYPERFRAMES_MODEL = "heygen-hyperframes";
const ALL_MODELS = AVATAR_MODELS.concat([
  TRANSLATE_MODEL, LIPSYNC_MODEL, IMAGE_MODEL, AVATAR_CLONE_MODEL, VOICE_CLONE_MODEL, AGENT_MODEL, HYPERFRAMES_MODEL,
]);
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
    "en": "HeyGen avatars, voice cloning, Video Agent, HyperFrames and media generation",
    "zh": "HeyGen 形象和音色克隆、Video Agent、HyperFrames 与媒体生成"
  },
  "version": "1.5.0",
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
    "heygen-image-1",
    "heygen-avatar-clone",
    "heygen-voice-clone",
    "heygen-video-agent",
    "heygen-hyperframes"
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
    },
    {
      "models": [
        "heygen-avatar-clone",
        "heygen-voice-clone"
      ],
      "schema": {
        "requests": {
          "type": "number",
          "unit": "count",
          "description": {
            "en": "Clone unit price",
            "zh": "克隆单价"
          }
        }
      },
      "examples": [
        {
          "label": "Example",
          "facts": {
            "requests": 1
          }
        }
      ]
    },
    {
      "models": [
        "heygen-video-agent"
      ],
      "schema": {
        "seconds": {
          "type": "number",
          "unit": "second",
          "description": {
            "en": "Video Agent generation unit price",
            "zh": "Video Agent 成片单价"
          }
        }
      },
      "examples": [
        {
          "label": "Example",
          "facts": {
            "seconds": 60
          }
        }
      ]
    },
    {
      "models": [
        "heygen-hyperframes"
      ],
      "schema": {
        "seconds": {
          "type": "number",
          "unit": "second",
          "description": {
            "en": "HyperFrames rendering unit price",
            "zh": "HyperFrames 渲染单价"
          }
        },
        "resolution": {
          "enum": [
            "1080p",
            "4k"
          ],
          "description": {
            "en": "Resolution",
            "zh": "分辨率"
          }
        },
        "frame_rate": {
          "enum": ["up_to_30", "up_to_60", "above_60"],
          "description": {
            "en": "Frame rate band",
            "zh": "帧率档位"
          }
        }
      },
      "examples": [
        {
          "label": "Example",
          "facts": {
            "seconds": 60,
            "resolution": "1080p",
            "frame_rate": "up_to_30"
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
    },
    {
      "method": "POST",
      "path": "/v3/avatars",
      "type": "submit",
      "decode": "createAvatarClone",
      "render": "avatarCloneCreated"
    },
    {
      "method": "POST",
      "path": "/v3/avatars/:group_id/consent",
      "type": "submit",
      "decode": "createAvatarConsent",
      "render": "avatarConsentCreated"
    },
    {
      "method": "POST",
      "path": "/v3/models/audio/voices",
      "type": "submit",
      "decode": "createVoiceClone",
      "render": "voiceCloneCreated"
    },
    {
      "method": "POST",
      "path": "/v3/models/audio/voices/:voice_id/cleanup",
      "type": "submit",
      "decode": "cleanupVoice",
      "render": "voiceCleaned"
    },
    {
      "method": "POST",
      "path": "/v3/video-agents",
      "type": "submit",
      "decode": "createAgent",
      "render": "agentCreated"
    },
    {
      "method": "POST",
      "path": "/v3/video-agents/:session_id",
      "type": "submit",
      "decode": "sendAgentMessage",
      "render": "agentCreated"
    },
    {
      "method": "POST",
      "path": "/v3/hyperframes/renders",
      "type": "submit",
      "decode": "createHyperframes",
      "render": "hyperframesCreated"
    },
    {
      "method": "GET",
      "path": "/v3/avatars/looks/:look_id",
      "type": "query",
      "taskIdParam": "look_id",
      "render": "avatarCloneLookStatus"
    },
    {
      "method": "GET",
      "path": "/v3/avatars/:group_id",
      "type": "query",
      "taskIdParam": "group_id",
      "render": "avatarCloneGroupStatus"
    },
    {
      "method": "GET",
      "path": "/v3/models/audio/voices/:voice_id",
      "type": "query",
      "taskIdParam": "voice_id",
      "render": "voiceCloneStatus"
    },
    {
      "method": "GET",
      "path": "/v3/video-agents/:session_id",
      "type": "query",
      "taskIdParam": "session_id",
      "render": "agentStatus"
    },
    {
      "method": "GET",
      "path": "/v3/hyperframes/renders/:render_id",
      "type": "query",
      "taskIdParam": "render_id",
      "render": "hyperframesStatus"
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
  if (model === AVATAR_CLONE_MODEL) return "avatar_clone";
  if (model === VOICE_CLONE_MODEL) return "voice_clone";
  if (model === AGENT_MODEL) return "agent";
  if (model === HYPERFRAMES_MODEL) return "hyperframes";
  return "";
}

function actionKind(action) {
  if (action === "temporary_voice_clone") return "voice_clone";
  if (action === "avatar_video" || action === "talking_photo") return "video";
  if (action === "video_translation") return "translation";
  if (action === "lipsync") return "lipsync";
  if (action === "image_generation") return "image";
  if (CLONE_KINDS.includes(action)) return action;
  if (action === "agent_create" || action === "agent_message") return "agent";
  if (action === "hyperframes_render") return "hyperframes";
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

function requestFor(source, model, action) {
  const kind = modelKind(model);
  if (kind === "video") {
    const request = videoRequest(source);
    checkEngine(request.body, model);
    return request;
  }
  if (kind === "image") return imageRequest(source);
  if (kind === "translation") return translationRequest(source);
  if (kind === "avatar_clone") return action === "avatar_consent" ? avatarConsentRequest(source) : avatarCloneRequest(source);
  if (kind === "voice_clone") return voiceCloneRequest(source);
  if (kind === "agent") return agentRequest(source, action === "agent_message");
  if (kind === "hyperframes") return { action: "hyperframes_render", body: hyperframesBody(source) };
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
  if (CLONE_KINDS.includes(kind)) return { requests: request.action === "avatar_consent" ? 0 : 1 };
  if (kind === "agent") return { seconds: UNKNOWN_MEDIA_SECONDS };
  if (kind === "hyperframes") return { seconds: UNKNOWN_MEDIA_SECONDS, resolution: body.resolution || "1080p", frame_rate: hyperframesFrameRate(body.fps) };
  return { seconds: spanSeconds(body), mode: body.mode };
}

function hyperframesFrameRate(value) {
  const fps = HYPERFRAMES_FPS_RATES.includes(value) ? Number(value.split("/")[0]) / 1001 : value;
  if (typeof fps !== "number" || !Number.isFinite(fps) || fps <= 30) return "up_to_30";
  return fps <= 60 ? "up_to_60" : "above_60";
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

const PATHS = {
  video: "/v3/videos", translation: "/v3/video-translations", lipsync: "/v3/lipsyncs",
  image: "/v3/models/images", agent: "/v3/video-agents", hyperframes: "/v3/hyperframes/renders",
};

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
  if (kind === "agent") id = agentSessionId(id);
  if (kind === "video") id = cloneUpstreamID(id, "video");
  return apiRoot(ctx) + PATHS[kind] + "/" + encodeURIComponent(id);
}

// The deliverables of a finished job, each with its HeyGen URL.
function artifactEntries(kind, data, state) {
  if (CLONE_KINDS.includes(kind)) return cloneArtifactEntries(kind, data);
  if (kind === "hyperframes") return hyperframesArtifactEntries(data);
  if (kind === "agent") {
    const object = unwrap(data);
    return artifactEntries("video", state && state.video ? state.video : object);
  }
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

// A chained gateway may have already replaced the original media with its
// own /content URL. Never label that address as a HeyGen download.
function directMediaURL(value) {
  if (typeof value !== "string") return "";
  const url = trimmed(value);
  if (!/^https:\/\/[a-z0-9.-]+(?::443)?\/[^\s\\#]+$/i.test(url)) return "";
  if (/\/v1\/(?:tasks\/[^/]+\/artifacts\/[^/]+|videos\/[^/]+)\/content(?:\?|$)/i.test(url)) return "";
  return url;
}

function presentMedia(out, object, artifacts) {
  const chained = /^(task_|resp_)/i.test(trimmed(object.id || object.render_id));
  for (const key of ["video", "thumbnail"]) {
    const field = key + "_url";
    const gateway = artifacts && artifacts[key] && trimmed(artifacts[key].url);
    const raw = directMediaURL(object[field]);
    const legacyCDN = /^https:\/\/(?:[a-z0-9-]+\.)+heygen\.(?:ai|com)\//i.test(raw);
    const direct = directMediaURL(object["heygen_" + field]) || (!chained || legacyCDN ? raw : "");
    if (gateway) out["gateway_" + field] = gateway;
    if (direct) out["heygen_" + field] = direct;
    if (direct || gateway) out[field] = direct || gateway;
  }
}

function heygenVideoDetails(object, taskId, includeDownload) {
  const official = {};
  const pageURL = trimmed(object.heygen_video_page_url || object.video_page_url);
  if (/^https:\/\/app\.heygen\.com\//i.test(pageURL)) official.heygen_video_page_url = pageURL;

  const explicitId = trimmed(object.heygen_video_id || object.video_id);
  const polledId = trimmed(object.id);
  const isProviderId = (id) => Boolean(id && id !== taskId && !/^(task_|resp_)/i.test(id));
  const directPoll = isProviderId(polledId);
  // Old tasks may have a rewritten id. The HeyGen dashboard's /videos/{id}
  // path preserves the video ID. Share pages have their own identifiers.
  const dashboard = /^https:\/\/app\.heygen\.com\/videos\/([A-Za-z0-9_-]+)\/?(?:[?#].*)?$/i.exec(pageURL);
  if (isProviderId(explicitId)) official.heygen_video_id = explicitId;
  else if (directPoll) official.heygen_video_id = polledId;
  else if (dashboard && isProviderId(dashboard[1])) official.heygen_video_id = dashboard[1];

  if (includeDownload) {
    const rawVideoURL = trimmed(object.video_url);
    const legacyCDN = /^https:\/\/(?:[a-z0-9-]+\.)+heygen\.ai\//i.test(rawVideoURL);
    const videoURL = trimmed(object.heygen_video_url) || (directPoll || legacyCDN ? rawVideoURL : "");
    if (/^https:\/\//i.test(videoURL)) official.heygen_video_url = videoURL;
  }
  return official;
}

function publicJob(kind, data, taskId, artifacts) {
  const object = unwrap(data);
  const keep =
    kind === "translation"
      ? ["title", "status", "output_language", "input_language", "duration", "translate_audio_only", "created_at", "failure_code", "failure_message"]
      : kind === "lipsync"
        ? ["title", "status", "duration", "created_at", "failure_code", "failure_message"]
        : ["title", "status", "created_at", "completed_at", "duration", "failure_code", "failure_message"];
  const out = { id: taskId };
  if (kind === "video") Object.assign(out, heygenVideoDetails(object, taskId));
  for (const key of keep) {
    if (object[key] !== undefined) out[key] = object[key];
  }
  const urlFields = { video: "video_url", audio: "audio_url", "captions-srt": "srt_caption_url", "captions-vtt": "vtt_caption_url", captions: "caption_url", "captioned-video": "captioned_video_url", subtitles: "subtitle_url", thumbnail: "thumbnail_url" };
  for (const entry of artifactEntries(kind, data)) {
    if (kind === "video" && (entry.key === "video" || entry.key === "thumbnail")) continue;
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
    const reply = jobView(kind, task.data, task.task_id, ctx.artifacts);
    if (kind === "video" && task.status === "SUCCESS" && vendorStatus === "completed") {
      presentMedia(reply.data, unwrap(task.data), ctx.artifacts);
    }
    return reply;
  };
}

function cloneMedia(value, name, prefix, maxBytes) {
  const source = typeof value === "string" ? { type: "url", url: value } : value;
  if (!plainObject(source)) throw new Error(name + " is required");
  const asset = assetInput(source, name, { base64: true, prefix: prefix });
  if (asset.type === "url" && !/^https:\/\/[^/\s?#]+(?:[/?#][^\s]*)?$/i.test(asset.url)) {
    throw new Error(name + ".url must be a public HTTPS URL");
  }
  if (maxBytes && asset.type === "base64" && typeof asset.data === "string") {
    const bytes = Math.floor(asset.data.replace(/\s|=/g, "").length * 3 / 4);
    if (bytes > maxBytes) throw new Error(name + ".data is limited to " + maxBytes + " bytes after decoding");
  }
  return asset;
}

function avatarCloneRequest(source) {
  rejectUnknown(source, ["model", "type", "name", "file"]);
  const type = enumValue(source.type, "type", ["photo", "digital_twin"]);
  return {
    action: "avatar_clone",
    body: {
      type: type,
      name: requiredString(source.name, "name"),
      file: type === "photo" ? cloneMedia(source.file, "file", "image/") : cloneMedia(source.file, "file", "video/", 16000000),
    },
  };
}

function avatarConsentRequest(source) {
  rejectUnknown(source, ["model", "avatar_task_id", "reroute_url"]);
  const body = { avatar_task_id: requiredString(source.avatar_task_id, "avatar_task_id") };
  const reroute = optionalString(source.reroute_url, "reroute_url", MAX_TEXT_FIELD);
  if (reroute) {
    if (!/^https:\/\/[^/\s?#]+(?:[/?#][^\s]*)?$/i.test(reroute)) throw new Error("reroute_url must be an HTTPS URL");
    body.reroute_url = reroute;
  }
  return { action: "avatar_consent", body: body };
}

function voiceCloneRequest(source) {
  const mode = enumValue(source.mode, "mode", ["instant", "professional"]);
  const allowed = ["model", "mode", "name", "language", "audio", "temporary"];
  if (present(source.temporary) && (mode !== "instant" || typeof source.temporary !== "boolean")) throw new Error("temporary requires an instant voice");
  if (mode === "instant") allowed.push("remove_background_noise", "gender", "age", "similarity", "image");
  rejectUnknown(source, allowed);
  const body = { mode: mode };
  const name = optionalString(source.name, "name", mode === "instant" ? 64 : 256);
  if (name) body.name = name;
  else if (mode === "instant") throw new Error("name is required");
  const language = optionalString(source.language, "language", 32);
  if (language) body.language = language;
  const maxRecordings = mode === "instant" ? 1 : 10;
  if (!Array.isArray(source.audio) || !source.audio.length || source.audio.length > maxRecordings) {
    throw new Error(mode === "instant" ? "audio must contain exactly one recording" : "audio must contain 1 to 10 recordings");
  }
  body.audio = source.audio.map((recording, index) => {
    const field = "audio[" + index + "]";
    const asset = cloneMedia(recording, field, "audio/", mode === "instant" ? 16000000 : undefined);
    if (mode === "instant" && asset.type === "base64" && !["audio/mpeg", "audio/wav"].includes(asset.media_type)) {
      throw new Error(field + ".media_type must be audio/mpeg or audio/wav for an instant voice");
    }
    return asset;
  });
  if (mode === "instant") {
    if (present(source.image)) {
      if (present(source.gender) || present(source.age)) throw new Error("image cannot be combined with gender or age");
      const image = cloneMedia(source.image, "image", "image/");
      if (image.type === "base64" && !["image/jpeg", "image/png", "image/webp"].includes(image.media_type)) {
        throw new Error("image.media_type must be image/jpeg, image/png or image/webp");
      }
      body.image = image;
    }
    if (present(source.gender)) body.gender = enumValue(source.gender, "gender", ["male", "female"]);
    if (present(source.age)) body.age = enumValue(source.age, "age", ["young", "old"]);
    if (present(source.similarity)) body.similarity = enumValue(source.similarity, "similarity", ["medium", "high", "extra_high", "max"]);
    const removeNoise = optionalBoolean(source.remove_background_noise, "remove_background_noise");
    if (removeNoise !== undefined) body.remove_background_noise = removeNoise;
  }
  if (source.temporary === true) body.temporary = true;
  return { action: body.temporary ? "temporary_voice_clone" : "voice_clone", body: body };
}

function cleanupRequest(ctx) {
  const input = ctx.requestBody || {};
  const origin = Array.isArray(ctx.originTasks) && ctx.originTasks.find((t) => t.taskId === input.clone_task_id);
  if (!origin || origin.action !== "temporary_voice_clone" || origin.status !== "SUCCESS") throw new Error("owned temporary voice required");
  const data = unwrap(origin.data);
  const id = trimmed(data.voice_id);
  const upstream = cloneUpstreamID(origin.upstreamTaskId, "voice");
  if (data.status !== "ACTIVE" || !/^[A-Za-z0-9_-]{1,192}$/.test(id) || id !== input.voice_id ||
      !trimmed(origin.upstreamTaskId).startsWith("voice:") || !/^[A-Za-z0-9_-]{1,192}$/.test(upstream) ||
      (!viaGateway(ctx) && upstream !== id)) throw new Error("voice identity mismatch");
  const chained = viaGateway(ctx);
  const out = { url: apiRoot(ctx) + VOICE_CLONE_PATH + "/" + upstream + (chained ? "/cleanup" : ""),
    method: chained ? "POST" : "DELETE", headers: headers(ctx, chained), action: "voice_cleanup" };
  out.headers["Idempotency-Key"] = "voice-cleanup:" + origin.taskId;
  if (chained) out.body = {model: VOICE_CLONE_MODEL, voice_id: id};
  return out;
}

function avatarLook(value) {
  const data = unwrap(value);
  return plainObject(data.avatar_item) || (data.avatar_type && data.id ? data : null);
}

function avatarGroup(value) {
  const data = unwrap(value);
  return plainObject(data.avatar_group) || (data.id && (present(data.looks_count) || Object.prototype.hasOwnProperty.call(data, "consent_status")) ? data : null);
}

function cloneSubmitTarget(ctx, kind, source) {
  if (kind === "avatar_clone") return { path: AVATAR_CLONE_PATH, body: avatarCloneRequest(source).body };
  if (kind === "voice_clone") return { path: VOICE_CLONE_PATH, body: voiceCloneRequest(source).body };

  const input = avatarConsentRequest(source).body;
  const origin = Array.isArray(ctx.originTasks) && ctx.originTasks.find((task) => task.taskId === input.avatar_task_id);
  const look = origin && origin.action === "avatar_clone" && avatarLook(origin.data);
  if (!look || look.avatar_type !== "digital_twin") throw new Error("an owned digital twin creation task is required for consent");
  if (origin.status !== "SUCCESS") throw new Error("a completed digital twin creation task is required for consent");
  const group = avatarGroup(origin.data);
  const groupID = viaGateway(ctx)
    ? cloneUpstreamID(origin.upstreamTaskId, "look")
    : trimmed(look.group_id || (group && group.id));
  if (!groupID) throw new Error("HeyGen has not returned a group for this digital twin");
  const body = input.reroute_url ? { reroute_url: input.reroute_url } : {};
  return { path: AVATAR_CLONE_PATH + "/" + encodeURIComponent(groupID) + "/consent", body: body };
}

// Tag the internal polling ID so the host does not rewrite the reusable
// look or group ID in the public task data.
function cloneUpstreamID(taskId, prefix) {
  const id = trimmed(taskId);
  return id.startsWith(prefix + ":") ? id.slice(prefix.length + 1) : id;
}

function parseCloneSubmit(ctx, kind, value) {
  const data = unwrap(value);
  let id;
  let prefix;
  if (kind === "avatar_clone") {
    const look = avatarLook(data);
    id = viaGateway(ctx) ? data.task_id : look && look.id;
    prefix = "look";
  } else if (kind === "avatar_consent") {
    const group = avatarGroup(data);
    id = viaGateway(ctx) ? data.task_id : group && group.id;
    prefix = "group";
  } else {
    id = viaGateway(ctx) ? data.task_id : data.voice_id;
    prefix = "voice";
  }
  if (!trimmed(id)) throw new Error("HeyGen did not return a resource ID for " + kind);
  const temporary = ctx.action === "temporary_voice_clone";
  if (temporary && viaGateway(ctx) && data.temporary !== true) throw new Error("upstream did not confirm temporary voice");
  return { taskId: prefix + ":" + id, taskData: temporary ? {...data, temporary: true} : data };
}

function buildCloneQuery(ctx, kind) {
  const id = ctx.taskId || ctx.upstreamTaskId;
  let path;
  if (kind === "avatar_clone") path = AVATAR_CLONE_PATH + "/looks/" + encodeURIComponent(cloneUpstreamID(id, "look"));
  else if (kind === "avatar_consent") path = AVATAR_CLONE_PATH + "/" + encodeURIComponent(cloneUpstreamID(id, "group"));
  else path = VOICE_CLONE_PATH + "/" + encodeURIComponent(cloneUpstreamID(id, "voice"));
  return { url: apiRoot(ctx) + path, method: "GET", headers: headers(ctx, false) };
}

function cloneFailure(data) {
  const object = plainObject(data) || {};
  const error = plainObject(object.error);
  return (error && trimmed(error.message || error.code)) || trimmed(object.failure_reason || object.failure_message || object.failure_code);
}

function parseClonePoll(ctx, kind, value) {
  const data = unwrap(value);
  const item = kind === "avatar_clone" ? avatarLook(data) : kind === "avatar_consent" ? avatarGroup(data) : data;
  if (!item) return { status: "UNKNOWN", reason: "HeyGen returned no resource" };
  const status = trimmed(item.status).toLowerCase();
  if (status === "failed") return { status: "FAILURE", reason: cloneFailure(item) || "HeyGen " + kind + " failed" };
  if (kind === "avatar_consent") {
    const consent = trimmed(item.consent_status).toLowerCase();
    if (consent === "accepted") return { status: "SUCCESS", progress: "100%" };
    if (consent === "rejected" || consent === "declined" || consent === "failed") {
      return { status: "FAILURE", reason: cloneFailure(item) || "HeyGen did not accept avatar consent" };
    }
    return { status: "IN_PROGRESS" };
  }
  if ((kind === "voice_clone" && status === "active") || (kind === "avatar_clone" && status === "completed")) {
    return { status: "SUCCESS", progress: "100%" };
  }
  if (kind === "avatar_clone" && item.avatar_type === "digital_twin" && status === "pending_consent") return { status: "SUCCESS", progress: "100%" };
  if (["processing", "pending", "queued"].includes(status)) return { status: status === "queued" ? "QUEUED" : "IN_PROGRESS" };
  return { status: "UNKNOWN", reason: "unrecognized status: " + status };
}

function cloneArtifactEntries(kind, value) {
  const data = unwrap(value);
  if (kind === "voice_clone") {
    const url = trimmed(data.preview_audio_url);
    return trimmed(data.status).toLowerCase() === "active" && url ? [{ key: "voice-preview", type: "audio", url: url, mimeType: "audio/wav" }] : [];
  }
  if (kind !== "avatar_clone") return [];
  const look = avatarLook(data);
  if (!look || look.status !== "completed") return [];
  const entries = [];
  if (trimmed(look.preview_image_url)) entries.push({ key: "avatar-preview", type: "image", url: look.preview_image_url, mimeType: mimeType("thumbnail", look.preview_image_url) });
  if (trimmed(look.preview_video_url)) entries.push({ key: "avatar-video-preview", type: "video", url: look.preview_video_url, mimeType: mimeType("video", look.preview_video_url) });
  return entries;
}

function cloneFields(source, fields) {
  const output = {};
  for (const key of fields) if (present(source[key])) output[key] = source[key];
  return output;
}

function renderAvatarLook(ctx, value) {
  const fields = ["id", "name", "avatar_type", "group_id", "gender", "tags", "default_voice_id", "supported_api_engines", "image_width", "image_height", "preferred_orientation", "status", "error"];
  const out = cloneFields(value, fields);
  const artifacts = ctx.artifacts || {};
  if (artifacts["avatar-preview"] && artifacts["avatar-preview"].url) out.preview_image_url = artifacts["avatar-preview"].url;
  if (artifacts["avatar-video-preview"] && artifacts["avatar-video-preview"].url) out.preview_video_url = artifacts["avatar-video-preview"].url;
  return out;
}

function renderAvatarGroup(value) {
  return cloneFields(value, ["id", "name", "gender", "created_at", "looks_count", "default_voice_id", "consent_status", "status", "error"]);
}

function renderCloneFailure(task, destination) {
  if (task.status === "FAILURE") {
    destination.status = "failed";
    if (!destination.error) destination.error = { message: task.fail_reason || "HeyGen task failed" };
  }
}

const cloneNative = {
  createAvatarClone: function (ctx) {
    const source = jsonBody(ctx);
    return submitIntent(bodyModel(source, AVATAR_CLONE_MODEL, "avatar_clone"), avatarCloneRequest(source));
  },
  avatarCloneCreated: function (ctx, task) {
    const look = avatarLook(task.data);
    const group = avatarGroup(task.data);
    const out = { task_id: task.task_id };
    if (look) out.avatar_item = renderAvatarLook(ctx, look);
    if (group) out.avatar_group = renderAvatarGroup(group);
    return { data: out };
  },
  avatarCloneLookStatus: function (ctx, task) {
    const look = avatarLook(task.data);
    if (!look) throw new Error("task is not an avatar look");
    const out = renderAvatarLook(ctx, look);
    out.task_id = task.task_id;
    renderCloneFailure(task, out);
    return { data: out };
  },
  avatarCloneGroupStatus: function (ctx, task) {
    const group = avatarGroup(task.data);
    if (!group) throw new Error("task is not an avatar group");
    const out = renderAvatarGroup(group);
    out.task_id = task.task_id;
    renderCloneFailure(task, out);
    return { data: out };
  },
  createAvatarConsent: function (ctx) {
    const source = !ctx.body || ctx.body.kind === "none" ? {} : jsonBody(ctx);
    rejectUnknown(source, ["model", "reroute_url"]);
    const taskId = requiredString(ctx.params && ctx.params.group_id, "group_id");
    const model = bodyModel(source, AVATAR_CLONE_MODEL, "avatar_clone");
    const intent = submitIntent(model, avatarConsentRequest({ avatar_task_id: taskId, reroute_url: source.reroute_url }));
    intent.originTaskIds = [taskId];
    return intent;
  },
  avatarConsentCreated: function (ctx, task) {
    const data = unwrap(task.data);
    const group = avatarGroup(data);
    const out = { task_id: task.task_id };
    if (group) out.avatar_group = renderAvatarGroup(group);
    if (trimmed(data.url)) out.url = data.url;
    return { data: out };
  },
  createVoiceClone: function (ctx) {
    const source = jsonBody(ctx);
    return submitIntent(bodyModel(source, VOICE_CLONE_MODEL, "voice_clone"), voiceCloneRequest(source));
  },
  voiceCloneCreated: function (ctx, task) {
    const data = unwrap(task.data);
    const out = { task_id: task.task_id, voice_id: data.voice_id, status: trimmed(data.status) || "PENDING" };
    if (data.temporary === true) out.temporary = true;
    return { data: out };
  },
  cleanupVoice: function (ctx) {
    const source = jsonBody(ctx);
    rejectUnknown(source, ["model", "voice_id"]);
    const taskId = requiredString(ctx.params && ctx.params.voice_id, "voice task");
    if (!/^task_[A-Za-z0-9_-]{1,187}$/.test(taskId)) throw new Error("public clone task required");
    const intent = submitIntent(bodyModel(source, VOICE_CLONE_MODEL, "voice_clone"), {action: "voice_cleanup",
      body: {clone_task_id: taskId, voice_id: requiredString(source.voice_id, "voice_id")}});
    intent.originTaskIds = [taskId];
    return intent;
  },
  voiceCleaned: function (ctx, task) {
    if (unwrap(task.data).status !== "ok" || task.status === "FAILURE") throw new Error("cleanup unconfirmed");
    return {data:{status:"ok"}};
  },
  voiceCloneStatus: function (ctx, task) {
    const data = unwrap(task.data);
    if (!trimmed(data.voice_id)) throw new Error("task is not a cloned voice");
    const out = cloneFields(data, ["voice_id", "mode", "name", "language", "gender", "status", "created_at", "failure_reason", "tags", "locale"]);
    const preview = ctx.artifacts && ctx.artifacts["voice-preview"];
    const direct = task.status === "SUCCESS" && data.status === "ACTIVE" && directMediaURL(data.preview_audio_url);
    if (direct) out.preview_audio_url = direct;
    else if (preview && preview.url) out.preview_audio_url = preview.url;
    out.task_id = task.task_id;
    if (task.status === "FAILURE") {
      out.status = "FAILED";
      if (!out.failure_reason) out.failure_reason = task.fail_reason || "HeyGen voice clone failed";
    }
    return { data: out };
  },
};

const HYPERFRAMES_FPS_RATES = ["24000/1001", "30000/1001", "60000/1001"];
const HYPERFRAMES_FIELDS = [
  "model", "project", "fps", "quality", "format", "crf", "max_bitrate", "buffer_size",
  "resolution", "aspect_ratio", "composition", "variables", "strict_variables", "title", "reverse_session_id",
];

function hyperframesProject(value) {
  const project = plainObject(value);
  if (!project) throw new Error("project must be a ZIP source object");
  if (project.type === "asset_id" || present(project.asset_id)) {
    throw new Error("project.asset_id is not supported; pass a URL or inline ZIP");
  }
  const type = enumValue(project.type, "project.type", ["url", "base64"]);
  if (type === "url") return assetInput(project, "project", { base64: false });

  rejectUnknown(project, ["type", "media_type", "data"], "project");
  const mediaType = optionalString(project.media_type, "project.media_type", 100).toLowerCase();
  if (mediaType !== "application/zip") throw new Error("project.media_type must be application/zip");
  const data = optionalString(project.data, "project.data", 0);
  if (!data || !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length % 4 === 1 ||
      (data.endsWith("=") && data.length % 4 !== 0)) {
    throw new Error("project.data must be base64-encoded ZIP data");
  }
  return { type: "base64", media_type: mediaType, data: data };
}

function hyperframesBody(source) {
  rejectFields(source, ["callback_url", "callback_id"], "query the render instead");
  rejectUnknown(source, HYPERFRAMES_FIELDS);
  const body = { project: hyperframesProject(source.project) };
  if (present(source.fps)) {
    if (typeof source.fps === "number") body.fps = wholeNumber(source.fps, "fps", 1, 240);
    else {
      if (!HYPERFRAMES_FPS_RATES.includes(source.fps)) {
        throw new Error("fps must be an integer from 1 to 240 or one of " + HYPERFRAMES_FPS_RATES.join(", "));
      }
      body.fps = source.fps;
    }
  }
  if (present(source.quality)) body.quality = enumValue(source.quality, "quality", ["draft", "standard", "high"]);
  if (present(source.format)) body.format = enumValue(source.format, "format", ["mp4", "webm", "mov"]);
  const format = body.format || "mp4";
  if (present(source.crf)) body.crf = wholeNumber(source.crf, "crf", 0, format === "mp4" ? 51 : 63);
  for (const field of ["max_bitrate", "buffer_size"]) {
    if (!present(source[field])) continue;
    if (format !== "mp4") throw new Error(field + " is only supported for mp4");
    const value = optionalString(source[field], field, 0);
    if (!/^\d+(\.\d+)?[kKmMgG]?$/.test(value)) throw new Error(field + " must be a bitrate such as 40M");
    body[field] = value;
  }
  if (body.buffer_size && !body.max_bitrate) throw new Error("buffer_size requires max_bitrate");
  if (present(source.resolution)) body.resolution = enumValue(source.resolution, "resolution", ["1080p", "4k"]);
  if (present(source.aspect_ratio)) body.aspect_ratio = enumValue(source.aspect_ratio, "aspect_ratio", ["16:9", "9:16", "1:1", "4:5"]);
  if (body.resolution === "4k" && body.aspect_ratio === "4:5") throw new Error("aspect_ratio 4:5 is only supported at 1080p");

  if (present(source.composition)) {
    const path = optionalString(source.composition, "composition", 512);
    if (!path || /^[\\/]/.test(path) || /[\\:\0]/.test(path) || path.split("/").includes("..")) {
      throw new Error("composition must be a path relative to the project root");
    }
    body.composition = path;
  }
  if (present(source.variables)) {
    const variables = plainObject(source.variables);
    if (!variables) throw new Error("variables must be an object");
    body.variables = variables;
  }
  if (present(source.strict_variables)) body.strict_variables = optionalBoolean(source.strict_variables, "strict_variables");
  if (present(source.title)) body.title = optionalString(source.title, "title", 500);
  if (present(source.reverse_session_id)) {
    const id = optionalString(source.reverse_session_id, "reverse_session_id", 40);
    if (!/^rvs_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id)) {
      throw new Error("reverse_session_id must be an rvs_ session ID");
    }
    body.reverse_session_id = id;
  }
  return body;
}

function decodeHyperframes(ctx) {
  const source = jsonBody(ctx);
  const model = bodyModel(source, HYPERFRAMES_MODEL, "hyperframes");
  return submitIntent(model, { action: "hyperframes_render", body: hyperframesBody(source) });
}

const HYPERFRAMES_VIDEO_MIME_TYPES = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime" };

function hyperframesArtifactEntries(data) {
  const object = unwrap(data);
  if (object.status !== "completed") return [];
  const entries = [];
  const videoURL = trimmed(object.video_url);
  if (videoURL) {
    const format = trimmed(object.format);
    const videoMime = HYPERFRAMES_VIDEO_MIME_TYPES[format];
    entries.push({ key: "video", type: "video", url: videoURL, mimeType: typeof videoMime === "string" ? videoMime : mimeType("video", videoURL) });
  }
  const thumbnailURL = trimmed(object.thumbnail_url);
  if (thumbnailURL) {
    entries.push({ key: "thumbnail", type: "image", url: thumbnailURL, mimeType: mimeType("thumbnail", thumbnailURL) });
  }
  return entries;
}

function hyperframesTaskResult(ctx, data) {
  const object = unwrap(data);
  const status = trimmed(object.status);
  if (status === "queued") return { status: "QUEUED" };
  if (status === "rendering") return { status: "IN_PROGRESS" };
  if (status === "completed") {
    if (trimmed(object.video_url)) return { status: "SUCCESS", progress: "100%" };
    return { status: "FAILURE", reason: "HeyGen returned no output" };
  }
  if (status === "failed") return { status: "FAILURE", reason: failureReason(object) };
  return { status: "UNKNOWN", reason: "unrecognized status: " + status };
}

function publicHyperframesJob(data, taskId) {
  const object = unwrap(data);
  const out = { render_id: taskId };
  for (const key of [
    "status", "title", "duration", "fps", "fps_exact", "quality", "format",
    "resolution", "aspect_ratio", "composition", "reference_background",
    "created_at", "completed_at", "failure_code", "failure_message", "failure_detail",
  ]) {
    if (object[key] !== undefined) out[key] = object[key];
  }
  return { data: out };
}

function agentRequest(source, followup) {
  const fields = ["model", "avatar_id", "voice_id", "brand_kit_id", "files"];
  fields.push(...(followup
    ? ["message", "parent_task_id"]
    : ["prompt", "mode", "style_id", "brand_glossary_id", "orientation", "visibility", "incognito_mode"]));
  rejectUnknown(source, fields);
  const field = followup ? "message" : "prompt";
  const text = optionalString(source[field], field, 10000);
  if (!text) throw new Error(field + " is required");
  const body = { [field]: text };
  for (const key of ["avatar_id", "voice_id", "brand_kit_id", "style_id", "brand_glossary_id"]) {
    if (present(source[key])) body[key] = requiredString(source[key], key);
  }
  if (present(source.files)) {
    if (!Array.isArray(source.files) || source.files.length > 20) throw new Error("files must contain at most 20 media inputs");
    body.files = source.files.map((asset, index) => cloneMedia(asset, "files[" + index + "]"));
  }
  if (followup) body.parent_task_id = requiredString(source.parent_task_id, "session_id");
  else {
    body.mode = present(source.mode) ? enumValue(source.mode, "mode", ["generate", "chat"]) : "generate";
    if (present(source.orientation)) body.orientation = enumValue(source.orientation, "orientation", ["landscape", "portrait"]);
    if (present(source.visibility)) enumValue(source.visibility, "visibility", ["private"]);
    body.visibility = "private";
    if (present(source.incognito_mode)) body.incognito_mode = optionalBoolean(source.incognito_mode, "incognito_mode");
  }
  return { action: followup ? "agent_message" : "agent_create", body: body };
}

function agentOrigin(ctx, taskId) {
  const origin = Array.isArray(ctx.originTasks) && ctx.originTasks.find((task) => task.taskId === taskId);
  const prefix = "agent-chat:";
  if (!origin || origin.status !== "SUCCESS" || !["agent_create", "agent_message"].includes(origin.action) ||
      !trimmed(origin.upstreamTaskId).startsWith(prefix)) {
    throw new Error("an owned chat turn that has finished or is waiting for input is required");
  }
  return origin;
}

function agentSubmitTarget(ctx, request) {
  if (request.action !== "agent_message") return { path: PATHS.agent, body: request.body };
  const body = Object.assign({}, request.body);
  const origin = agentOrigin(ctx, body.parent_task_id);
  const id = cloneUpstreamID(origin.upstreamTaskId, "agent-chat");
  delete body.parent_task_id;
  return { path: PATHS.agent + "/" + encodeURIComponent(id), body: body };
}

function agentMessageCursor(data) {
  const latest = Array.isArray(data.messages) && data.messages.find((message) => message && message.role === "model");
  return latest ? JSON.stringify([latest.role, latest.created_at, latest.type, latest.content]) : "";
}

function parseAgentSubmit(ctx, action, data) {
  const id = trimmed(data.session_id);
  if (!id) throw new Error("HeyGen did not return a session ID");
  const request = ctx.requestBody || {};
  const followup = action === "agent_message";
  const chat = followup || request.mode === "chat";
  const state = { chat: chat };
  if (followup && !viaGateway(ctx)) {
    const previous = unwrap(agentOrigin(ctx, request.parent_task_id).data);
    state.previousVideoId = trimmed(previous.video_id);
    state.previousMessage = agentMessageCursor(previous);
    state.draftId = trimmed(data.video_id);
  }
  return { taskId: (chat ? "agent-chat:" : "agent:") + id, taskData: data, state: state };
}

function agentSessionId(taskId) {
  return cloneUpstreamID(cloneUpstreamID(taskId, "agent-chat"), "agent");
}

function readAgentVideo(ctx, videoId) {
  const response = utils.fetch({ url: statusURL(ctx, "video", videoId), headers: headers(ctx, false) });
  if (response.status !== 200) throw new Error("HeyGen video query failed (" + response.status + ")");
  return unwrap(response.body);
}

function agentTaskResult(ctx, data) {
  const status = trimmed(data.status);
  const state = plainObject(ctx.state) || {};
  const sessionVideoId = trimmed(data.video_id);
  const videoId = sessionVideoId && sessionVideoId !== state.previousVideoId ? sessionVideoId : trimmed(state.draftId) || sessionVideoId;
  if (status === "failed") return { status: "FAILURE", reason: cloneFailure(data) || "HeyGen Video Agent failed" };
  if (["thinking", "generating"].includes(status)) {
    const progress = typeof data.progress === "number" && data.progress >= 0 && data.progress < 100 ? data.progress + "%" : "0%";
    return { status: "IN_PROGRESS", progress: progress, state: Object.assign({}, state, { observedRunning: true }) };
  }
  if (!["waiting_for_input", "reviewing", "completed"].includes(status)) {
    return { status: "UNKNOWN", reason: "unrecognized Video Agent status: " + status };
  }
  if (state.previousMessage !== undefined && agentMessageCursor(data) === state.previousMessage &&
      (!videoId || videoId === state.previousVideoId) && !state.observedRunning) {
    return { status: "IN_PROGRESS" };
  }
  if (status !== "completed") {
    return state.chat ? { status: "SUCCESS", progress: "100%" } : { status: "FAILURE", reason: "HeyGen Video Agent paused for input. Use chat mode to continue." };
  }
  if (viaGateway(ctx)) {
    if (trimmed(data.video_url)) return { status: "SUCCESS", progress: "100%" };
    if (data.turn_complete === true && state.chat) {
      return { status: "SUCCESS", progress: "100%" };
    }
    return { status: "IN_PROGRESS" };
  }
  if ((!videoId || videoId === state.previousVideoId) && state.chat) return { status: "SUCCESS", progress: "100%" };
  if (!videoId) return { status: "FAILURE", reason: "HeyGen Video Agent returned no video ID" };

  const video = readAgentVideo(ctx, videoId);
  const videoStatus = trimmed(video.status);
  if (["failed", "cancelled", "canceled"].includes(videoStatus)) return { status: "FAILURE", reason: failureReason(video) };
  if (["waiting", "pending", "queued", "processing", "running", "in_progress"].includes(videoStatus)) return { status: "IN_PROGRESS" };
  if (videoStatus !== "completed") return { status: "UNKNOWN", reason: "unrecognized Video Agent video status: " + videoStatus };
  if (!trimmed(video.video_url)) return { status: "FAILURE", reason: "HeyGen returned no output" };
  const saved = cloneFields(video, ["status", "duration", "video_url", "thumbnail_url", "subtitle_url", "captioned_video_url"]);
  return { status: "SUCCESS", progress: "100%", state: Object.assign({}, state, { videoId: videoId, video: saved }) };
}

function publicAgentTask(ctx, task) {
  const object = unwrap(task.data);
  if (!trimmed(object.session_id)) throw new Error("task is not a Video Agent turn");
  const out = cloneFields(object, ["status", "title", "created_at", "progress", "error"]);
  out.session_id = task.task_id;
  out.turn_complete = task.status === "SUCCESS";
  if (task.status === "SUCCESS" && !out.status) out.status = "completed";
  if (task.status === "FAILURE") {
    out.status = "failed";
    if (!out.error) out.error = { message: task.fail_reason || "HeyGen Video Agent failed" };
  }
  if (!out.status) out.status = "thinking";
  if (Array.isArray(object.messages)) {
    out.messages = object.messages.slice(0, 40).map((message) =>
      cloneFields(plainObject(message) || {}, ["role", "content", "type", "created_at", "resource_ids"]));
  }
  const artifacts = ctx.artifacts || {};
  for (const key of ["video", "thumbnail", "subtitles", "captioned-video"]) {
    if (artifacts[key] && artifacts[key].url) {
      const field = { subtitles: "subtitle_url", "captioned-video": "captioned_video_url" }[key] || key + "_url";
      out[field] = artifacts[key].url;
    }
  }
  if (artifacts.video && artifacts.video.url) out.video_id = task.task_id;
  const providerVideoId = trimmed(object.heygen_video_id || object.video_id);
  if (providerVideoId && !/^task_/i.test(providerVideoId)) out.heygen_video_id = providerVideoId;
  if (artifacts.video && Number(object.duration) > 0) out.duration = Number(object.duration);
  return { data: out };
}

export const native = {
  ...cloneNative,
  createAgent: function (ctx) {
    const source = jsonBody(ctx);
    return submitIntent(bodyModel(source, AGENT_MODEL, "agent"), agentRequest(source, false));
  },
  sendAgentMessage: function (ctx) {
    const source = jsonBody(ctx);
    rejectFields(source, ["parent_task_id"], "use the session_id path parameter");
    const originId = requiredString(ctx.params && ctx.params.session_id, "session_id");
    const request = agentRequest(Object.assign({}, source, { parent_task_id: originId }), true);
    const intent = submitIntent(bodyModel(source, AGENT_MODEL, "agent"), request);
    intent.originTaskIds = [originId];
    return intent;
  },
  agentCreated: publicAgentTask,
  agentStatus: publicAgentTask,
  createHyperframes: decodeHyperframes,
  hyperframesCreated: function (ctx, task) {
    const object = unwrap(task.data);
    return { data: { render_id: task.task_id, status: object.status || "queued", format: object.format || "mp4" } };
  },
  hyperframesStatus: function (ctx, task) {
    const object = unwrap(task.data);
    if (!trimmed(object.render_id)) throw new Error("task is not a HyperFrames render");
    const reply = publicHyperframesJob(task.data, task.task_id);
    if (task.status === "SUCCESS" && object.status === "completed") {
      presentMedia(reply.data, object, ctx.artifacts);
    }
    if (!reply.data.status) reply.data.status = "queued";
    if (task.status === "FAILURE") {
      reply.data.status = "failed";
      if (!reply.data.failure_message) reply.data.failure_message = task.fail_reason || "HeyGen render failed";
    }
    return reply;
  },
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
    return { data: Object.assign(data, heygenVideoDetails(object, task.task_id)) };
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
  if (ctx.action === "voice_cleanup" && model === VOICE_CLONE_MODEL) return cleanupRequest(ctx);
  const request = requestFor(stripModel(ctx.requestBody || {}), model, ctx.action);
  const kind = actionKind(request.action) || modelKind(model);
  const target = CLONE_KINDS.includes(kind) ? cloneSubmitTarget(ctx, kind, request.body)
    : kind === "agent" ? agentSubmitTarget(ctx, request)
      : { path: PATHS[kind], body: request.body };
  const body = target.body;
  if (kind === "voice_clone" && !viaGateway(ctx)) delete body.temporary;
  // Avatar 6 has to be named on image requests too, and its resolution is
  // sent even when it is the default, so what renders is what was reserved.
  if (modelKind(model) === "video" && (body.type === "avatar" || isAvatar6(model))) body.engine = Object.assign({}, body.engine, { type: ENGINES[model] });
  if (isAvatar6(model) && !body.resolution) body.resolution = DEFAULT_AVATAR6_RESOLUTION;
  // HeyGen Image 1 requires its model in the body; the upstream gateway picks
  // the model, and its price, from the body.
  if (modelKind(model) === "image" || viaGateway(ctx)) body.model = model;
  const out = {
    url: apiRoot(ctx) + target.path,
    method: "POST",
    headers: headers(ctx, true),
    body: body,
    action: request.action,
  };
  // Reuse the task ID for upstream operations that accept an idempotency key.
  const key = trimmed(ctx.publicTaskId);
  if ((["image", "hyperframes"].includes(kind) || CLONE_KINDS.includes(kind) || request.action === "agent_message") &&
      !viaGateway(ctx) && /^[A-Za-z0-9_:.-]{1,255}$/.test(key)) out.headers["Idempotency-Key"] = key;
  return out;
}

// The id HeyGen returns, and for an avatar look the id whose type settles
// the price.
export function parseSubmitResponse(ctx, resp) {
  const object = unwrap(resp.body);
  if (ctx.action === "voice_cleanup") {
    if (object.status !== "ok") throw new Error("voice cleanup unconfirmed");
    return {taskId: "cleanup:" + ctx.publicTaskId, taskData: {status:"ok"}, immediate: {status:"SUCCESS", progress:"100%"}};
  }
  const kind = taskKind(ctx);
  if (CLONE_KINDS.includes(kind)) return parseCloneSubmit(ctx, kind, resp.body);
  if (kind === "agent") return parseAgentSubmit(ctx, ctx.action, object);
  if (kind === "hyperframes") {
    const id = trimmed(object.render_id);
    if (!id) throw new Error("HeyGen did not return a render ID");
    const options = ctx.requestBody || {};
    const render = Object.assign({ status: "queued", format: options.format || "mp4" }, object);
    return { taskId: id, taskData: render, state: { resolution: options.resolution || "1080p", frame_rate: hyperframesFrameRate(options.fps) } };
  }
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
  // Legacy direct jobs use bare IDs. Prefixing new ones leaves the provider
  // id intact when the host projects the poll snapshot into a public view.
  const taskId = kind === "video" && !viaGateway(ctx) ? "video:" + id : id;
  const result = { taskId: taskId, taskData: object };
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
  if (ctx.action === "voice_cleanup") return {requests: 0};
  const model = upstreamModel(ctx);
  return reservedFacts(requestFor(stripModel(ctx.requestBody || {}), model, ctx.action), model);
}

export function buildQueryRequest(ctx) {
  const kind = taskKind(ctx);
  if (CLONE_KINDS.includes(kind)) return buildCloneQuery(ctx, kind);
  return { url: statusURL(ctx, kind, ctx.taskId), method: "GET", headers: headers(ctx, false) };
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
  if (CLONE_KINDS.includes(kind)) return parseClonePoll(ctx, kind, body);
  if (kind === "agent") return agentTaskResult(ctx, object);
  if (kind === "hyperframes") return hyperframesTaskResult(ctx, body);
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
  const jobKind = taskKind(task);
  if (jobKind === "agent") {
    if (result.status !== "SUCCESS") return null;
    const state = plainObject(result.plugin_state) || {};
    const duration = Number(state.video ? state.video.duration : object.duration);
    if (Number.isFinite(duration) && duration > 0) return { seconds: Math.min(Math.ceil(duration), MAX_FACT_SECONDS) };
    if (state.video || trimmed(object.video_url)) return null;
    return { seconds: 0 };
  }
  if (jobKind === "hyperframes") {
    const duration = Number(object.duration);
    if (object.status !== "completed" || !Number.isFinite(duration) || duration <= 0) return null;
    const state = plainObject(task.state) || {};
    return {
      seconds: Math.min(Math.ceil(duration), MAX_FACT_SECONDS),
      resolution: object.resolution || state.resolution || "1080p",
      frame_rate: present(object.fps) || present(object.fps_exact)
        ? hyperframesFrameRate(object.fps_exact || object.fps) : state.frame_rate || "up_to_30",
    };
  }
  if (CLONE_KINDS.includes(jobKind) || object.status !== "completed") return null;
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
  return artifactEntries(taskKind(task), task.data, task.state).map(function (entry) {
    return { key: entry.key, type: entry.type, mimeType: entry.mimeType };
  });
}

function artifactURL(kind, data, key, state) {
  for (const entry of artifactEntries(kind, data, state)) {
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
      const state = plainObject(ctx.state) || {};
      if (kind === "agent" && !viaGateway(ctx) && state.videoId) {
        url = artifactURL("video", readAgentVideo(ctx, state.videoId), ctx.artifactKey);
      } else {
        const request = buildQueryRequest(Object.assign({}, ctx, { taskId: ctx.upstreamTaskId }));
        const response = utils.fetch(request);
        if (response.status === 200) url = artifactURL(kind, response.body, ctx.artifactKey);
      }
    } catch (_error) {
      url = "";
    }
  }
  if (!url) url = artifactURL(kind, ctx.data, ctx.artifactKey, ctx.state);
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
      const details = heygenVideoDetails(object, task.task_id, true);
      for (const [field, value] of Object.entries(details)) output[field.slice("heygen_".length)] = value;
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
