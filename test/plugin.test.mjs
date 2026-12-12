// Runs the plugin's hooks the way the gateway calls them: node --test test/
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

let fetchImpl = () => {
  throw new Error("utils.fetch is not available");
};
const fetched = [];
globalThis.utils = {
  fetch: (request) => {
    fetched.push(request);
    return fetchImpl(request);
  },
};

const plugin = await import("../plugin.js");
const { meta, native, protocols } = plugin;

const BASE = "https://api.heygen.com";

function json(value) {
  return { method: "POST", path: "/", params: {}, query: {}, requestHeaders: {}, body: { kind: "json", value } };
}

function driver(intent, extra) {
  return Object.assign(
    { requestBody: intent.requestBody, requestHeaders: {}, action: intent.action, model: intent.model, upstreamModel: intent.model, baseUrl: BASE, apiKey: "hg-test", authHeader: "Bearer hg-test", upstream: { kind: "vendor" }, config: {}, files: [], publicTaskId: "task_new" },
    extra || {},
  );
}

function query(model, action, extra) {
  return Object.assign({ taskId: "vid_1", publicTaskId: "task_pub", action: action, model: model, upstreamModel: model, baseUrl: BASE, apiKey: "hg-test", authHeader: "Bearer hg-test", upstream: { kind: "vendor" }, config: {}, data: null, state: null }, extra || {});
}

const AVATAR = { model: "heygen-avatar-iv", avatar_id: "look_1", script: "Hello there, this is a short test script.", voice_id: "voice_1" };

test("manifest follows the community rules", () => {
  assert.equal(meta.apiVersion, 1);
  assert.equal(meta.key, meta.author.name.toLowerCase() + "_heygen");
  assert.match(meta.key, /^[a-z0-9_]{1,30}$/);
  assert.match(meta.version, /^\d+\.\d+\.\d+$/);
  assert.equal(meta.baseUrl, BASE);
  assert.equal(meta.channelTypes, undefined);
  assert.ok(meta.website.startsWith("https://"));
  assert.ok(!JSON.stringify(meta).includes("$"));
});

test("meta is a plain JSON literal", () => {
  const source = readFileSync(new URL("../plugin.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const start = source.indexOf("export const meta = ") + "export const meta = ".length;
  const end = source.indexOf("\n};\n", start) + 2;
  const literal = source.slice(start, end).replace(/^\s*\/\/[^\n]*\n/gm, "");
  assert.deepEqual(JSON.parse(literal), meta);
});

test("usage profiles cover every model with complete examples", () => {
  const covered = [];
  for (const profile of meta.usageProfiles) {
    covered.push(...profile.models);
    for (const example of profile.examples) assert.deepEqual(Object.keys(example.facts).sort(), Object.keys(profile.schema).sort());
  }
  assert.deepEqual(covered.sort(), meta.models.slice().sort());
  for (const example of meta.usageExamples) assert.deepEqual(Object.keys(example.facts).sort(), Object.keys(meta.usageSchema).sort());
});

test("avatar video maps the model to its engine", () => {
  const intent = native.createVideo(json(AVATAR));
  assert.equal(intent.model, "heygen-avatar-iv");
  assert.equal(intent.action, "avatar_video");
  const request = plugin.buildSubmitRequest(driver(intent));
  assert.equal(request.url, BASE + "/v3/videos");
  assert.equal(request.headers["X-Api-Key"], "hg-test");
  assert.equal(request.headers.Authorization, undefined);
  assert.deepEqual(request.body, { type: "avatar", avatar_id: "look_1", script: AVATAR.script, voice_id: "voice_1", engine: { type: "avatar_iv" } });
  const mapped = plugin.buildSubmitRequest(driver(intent, { model: "avatar", upstreamModel: "heygen-avatar-v" }));
  assert.deepEqual(mapped.body.engine, { type: "avatar_v" });
  assert.equal(new URL(mapped.url).host, new URL(meta.baseUrl).host);
});

test("engine in the body picks the model when none is given", () => {
  const body = Object.assign({}, AVATAR, { engine: { type: "avatar_v", more_blinking: true } });
  delete body.model;
  const intent = native.createVideo(json(body));
  assert.equal(intent.model, "heygen-avatar-v");
  assert.deepEqual(plugin.buildSubmitRequest(driver(intent)).body.engine, { type: "avatar_v", more_blinking: true });
  const plain = Object.assign({}, AVATAR);
  delete plain.model;
  assert.equal(native.createVideo(json(plain)).model, "heygen-avatar-iv");
});

test("talking photo runs on Avatar IV", () => {
  const intent = native.createVideo(json({ model: "heygen-avatar-iv", image: "https://x/p.jpg", script: "Hi", voice_id: "v", expressiveness: "high" }));
  assert.equal(intent.action, "talking_photo");
  const request = plugin.buildSubmitRequest(driver(intent));
  assert.deepEqual(request.body, { type: "image", image: { type: "url", url: "https://x/p.jpg" }, script: "Hi", voice_id: "v", expressiveness: "high" });
  assert.equal(plugin.extractUsage(driver(intent)).avatar_type, "photo_avatar");
  assert.throws(() => native.createVideo(json({ model: "heygen-avatar-v", image: "https://x/p.jpg", script: "Hi", voice_id: "v" })), /heygen-avatar-iv, heygen-avatar-6 and heygen-avatar-6-turbo only/);
});

test("video validation errors", () => {
  const bad = (extra, pattern) => assert.throws(() => native.createVideo(json(Object.assign({}, AVATAR, extra))), pattern);
  bad({ callback_url: "https://x" }, /callback_url is not supported/);
  bad({ audio_url: "https://x/a.mp3" }, /cannot be combined/);
  bad({ script: undefined }, /script or audio_url is required/);
  bad({ avatar_id: "" }, /avatar_id is required/);
  bad({ resolution: "8k" }, /resolution must be one of/);
  bad({ engine: { type: "avatar_iii" } }, /does not match model/);
  bad({ expressiveness: "high", model: "heygen-avatar-v" }, /only valid on heygen-avatar-iv/);
  bad({ motion_prompt: "wave", model: "heygen-avatar-iii" }, /not supported on heygen-avatar-iii/);
  bad({ temperature: 1 }, /temperature is not supported/);
  bad({ audio_asset_id: "a" }, /pass audio_url/);
  bad({ background: { type: "color", value: "red" } }, /hex color/);
  bad({ output_format: "webm", background: { type: "color", value: "#ffffff" } }, /webm/);
  bad({ model: "heygen-lipsync" }, /not served on this endpoint/);
  assert.throws(() => native.createVideo(json({ model: "heygen-avatar-iv", image: { type: "asset_id", asset_id: "x" }, script: "a", voice_id: "v" })), /asset_id is not supported/);
  assert.throws(() => native.createVideo({ body: { kind: "multipart", fields: {}, files: [] } }), /JSON body required/);
});

test("reservation estimates script length and the dearest avatar type", () => {
  const short = plugin.extractUsage(driver(native.createVideo(json(AVATAR))));
  assert.deepEqual(Object.keys(short).sort(), ["avatar_type", "seconds"]);
  assert.equal(short.avatar_type, "digital_twin");
  assert.ok(short.seconds >= 4 && short.seconds <= 10, String(short.seconds));
  const long = plugin.extractUsage(driver(native.createVideo(json(Object.assign({}, AVATAR, { script: "word ".repeat(150) })))));
  assert.ok(long.seconds >= 60, String(long.seconds));
  const slow = plugin.extractUsage(driver(native.createVideo(json(Object.assign({}, AVATAR, { script: "word ".repeat(150), voice_settings: { speed: 0.5 } })))));
  assert.ok(slow.seconds > long.seconds);
  const cjk = plugin.extractUsage(driver(native.createVideo(json(Object.assign({}, AVATAR, { script: "你好".repeat(50) })))));
  assert.ok(cjk.seconds >= 25, String(cjk.seconds));
  const audio = plugin.extractUsage(driver(native.createVideo(json({ model: "heygen-avatar-iii", avatar_id: "l", audio_url: "https://x/a.mp3" }))));
  assert.deepEqual(audio, { seconds: 300, avatar_type: "studio_avatar" });
  assert.equal(plugin.extractUsage(Object.assign(driver(native.createVideo(json(AVATAR))), { usagePurpose: "billing_ratios" })), null);
});

test("submit response keeps the video id and the look to price", () => {
  const intent = native.createVideo(json(AVATAR));
  const parsed = plugin.parseSubmitResponse(driver(intent), { statusCode: 200, headers: {}, body: { data: { video_id: "vid_1", status: "waiting" } } });
  assert.equal(parsed.taskId, "video:vid_1");
  assert.deepEqual(parsed.state, { avatar_id: "look_1", lookups: 0 });
  assert.throws(() => plugin.parseSubmitResponse(driver(intent), { statusCode: 200, headers: {}, body: { data: {} } }), /job id/);
});

test("poll states map to gateway statuses and the look type is read once", () => {
  const ctx = query("heygen-avatar-iv", "avatar_video", { state: { avatar_id: "look_1", lookups: 0 } });
  fetchImpl = () => ({ status: 200, headers: {}, body: { data: { id: "look_1", avatar_type: "photo_avatar" } } });
  fetched.length = 0;
  const running = plugin.parseTaskResult(ctx, { data: { id: "vid_1", status: "processing" } }, { status: 200, headers: {} });
  assert.equal(running.status, "IN_PROGRESS");
  assert.deepEqual(running.state, { avatar_id: "look_1", lookups: 1, avatar_type: "photo_avatar" });
  assert.equal(fetched[0].url, BASE + "/v3/avatars/looks/look_1");
  const known = plugin.parseTaskResult(query("heygen-avatar-iv", "avatar_video", { state: running.state }), { data: { status: "pending" } }, { status: 200, headers: {} });
  assert.deepEqual(known, { status: "QUEUED" });
  assert.equal(fetched.length, 1);
  const done = plugin.parseTaskResult(query("heygen-avatar-iv", "avatar_video", { state: running.state }), { data: { status: "completed", video_url: "https://cdn/v.mp4", duration: 12.4 } }, { status: 200, headers: {} });
  assert.equal(done.status, "SUCCESS");
  const empty = plugin.parseTaskResult(query("heygen-avatar-iv", "avatar_video"), { data: { status: "completed" } }, { status: 200, headers: {} });
  assert.equal(empty.status, "FAILURE");
  const failed = plugin.parseTaskResult(query("heygen-avatar-iv", "avatar_video"), { data: { status: "failed", failure_code: "moderation_rejected", failure_message: "Blocked" } }, { status: 200, headers: {} });
  assert.deepEqual(failed, { status: "FAILURE", reason: "Blocked (moderation_rejected)" });
  assert.equal(plugin.parseTaskResult(query("heygen-avatar-iv", "avatar_video"), { data: { status: "paused" } }, { status: 200, headers: {} }).status, "UNKNOWN");
  fetchImpl = () => {
    throw new Error("down");
  };
  const retry = plugin.parseTaskResult(query("heygen-avatar-iv", "avatar_video", { state: { avatar_id: "l", lookups: 2 } }), { data: { status: "processing" } }, { status: 200, headers: {} });
  assert.deepEqual(retry.state, { avatar_id: "l", lookups: 3 });
  const stop = plugin.parseTaskResult(query("heygen-avatar-iv", "avatar_video", { state: retry.state }), { data: { status: "processing" } }, { status: 200, headers: {} });
  assert.equal(stop.state, undefined);
});

test("completion settles on the reported duration and look type", () => {
  const body = { data: { status: "completed", video_url: "https://cdn/v.mp4", duration: 12.4 } };
  assert.deepEqual(plugin.extractUsageOnComplete(query("heygen-avatar-iv", "avatar_video", { state: { avatar_type: "photo_avatar" } }), {}, body), { seconds: 13, avatar_type: "photo_avatar" });
  assert.deepEqual(plugin.extractUsageOnComplete(query("heygen-avatar-iv", "avatar_video", { state: { avatar_id: "l" } }), { plugin_state: { avatar_type: "studio_avatar" } }, body), { seconds: 13, avatar_type: "studio_avatar" });
  assert.deepEqual(plugin.extractUsageOnComplete(query("heygen-avatar-v", "avatar_video", { state: { avatar_id: "l" } }), {}, body), { seconds: 13, avatar_type: "digital_twin" });
  assert.equal(plugin.extractUsageOnComplete(query("heygen-avatar-iv", "avatar_video"), {}, { data: { status: "completed", video_url: "x" } }), null);
  assert.equal(plugin.extractUsageOnComplete(query("heygen-avatar-iv", "avatar_video"), {}, { data: { status: "processing", duration: 3 } }), null);
  assert.equal(plugin.extractUsageOnComplete(query("heygen-avatar-iv", "avatar_video"), {}, { data: { status: "completed", duration: 99999 } }).seconds, 3600);
});

test("artifacts, download and presenters", () => {
  const data = { data: { id: "vid_1", status: "completed", video_url: "https://cdn/v.mp4?sig=1", subtitle_url: "https://cdn/s.srt", thumbnail_url: "https://cdn/t.jpg", duration: 5, folder_id: "f", video_page_url: "https://app" } };
  const artifacts = plugin.listArtifacts({ taskId: "vid_1", status: "SUCCESS", action: "avatar_video", data });
  assert.deepEqual(artifacts, [
    { key: "video", type: "video", mimeType: "video/mp4" },
    { key: "subtitles", type: "file", mimeType: "application/x-subrip" },
    { key: "thumbnail", type: "image", mimeType: "image/jpeg" },
  ]);
  assert.deepEqual(plugin.listArtifacts({ taskId: "vid_1", status: "FAILURE", action: "avatar_video", data }), []);
  fetchImpl = () => ({ status: 200, headers: {}, body: { data: { status: "completed", video_url: "https://cdn/fresh.mp4" } } });
  const content = plugin.buildContentRequest(Object.assign(driver({ action: "avatar_video", model: "heygen-avatar-iv" }), { artifactKey: "video", data, upstreamTaskId: "vid_1", clientRequest: { method: "GET", headers: {} } }));
  assert.deepEqual(content, { url: "https://cdn/fresh.mp4", method: "GET", credentialless: true });
  fetchImpl = () => ({ status: 500, headers: {}, body: "" });
  const fallback = plugin.buildContentRequest(Object.assign(driver({ action: "avatar_video", model: "heygen-avatar-iv" }), { artifactKey: "subtitles", data, upstreamTaskId: "vid_1", clientRequest: { method: "HEAD", headers: {} } }));
  assert.equal(fallback.url, "https://cdn/s.srt");
  assert.throws(() => plugin.buildContentRequest(Object.assign(driver({ action: "avatar_video", model: "heygen-avatar-iv" }), { artifactKey: "audio", data, upstreamTaskId: "", clientRequest: { method: "GET", headers: {} } })), /artifact_not_found/);
  const shown = native.videoStatus({ artifacts: { video: { url: "https://gw/video" } } }, { task_id: "task_pub", status: "SUCCESS", data });
  assert.deepEqual(shown, { data: { id: "task_pub", status: "completed", duration: 5,
    video_url: data.data.video_url, heygen_video_id: "vid_1", heygen_video_url: data.data.video_url,
    thumbnail_url: data.data.thumbnail_url, heygen_thumbnail_url: data.data.thumbnail_url, gateway_video_url: "https://gw/video" } });
  const gatewayFailed = native.videoStatus({ artifacts: {} }, { task_id: "task_pub", status: "FAILURE", fail_reason: "timeout", data: { data: { status: "processing" } } });
  assert.equal(gatewayFailed.data.status, "failed");
  assert.equal(gatewayFailed.data.failure_code, "gateway_failed");
  assert.deepEqual(native.videoCreated({}, { task_id: "task_pub", data: { video_id: "vid_1", status: "waiting" } }), { data: { video_id: "task_pub", status: "waiting", heygen_video_id: "vid_1" } });
});

test("video translation: one language, mode and audio-only facts", () => {
  const intent = native.createTranslation(json({ video: "https://x/in.mp4", output_language: "Spanish (Spain)", mode: "precision", end_time: 42.5 }));
  assert.equal(intent.model, "heygen-video-translate");
  const request = plugin.buildSubmitRequest(driver(intent));
  assert.equal(request.url, BASE + "/v3/video-translations");
  assert.deepEqual(request.body, { video: { type: "url", url: "https://x/in.mp4" }, output_languages: ["Spanish (Spain)"], mode: "precision", translate_audio_only: false, end_time: 42.5 });
  assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 43, mode: "precision", audio_only: false });
  const audio = native.createTranslation(json({ video: { type: "url", url: "https://x/in.mp4" }, output_languages: ["French"], translate_audio_only: true }));
  assert.deepEqual(plugin.extractUsage(driver(audio)), { seconds: 300, mode: "speed", audio_only: true });
  assert.throws(() => native.createTranslation(json({ video: "https://x/in.mp4", output_languages: ["French", "German"] })), /exactly one/);
  assert.throws(() => native.createTranslation(json({ video: "https://x/in.mp4" })), /output_language is required/);
  assert.throws(() => native.createTranslation(json({ video: "https://x/in.mp4", output_language: "French", output_uploads: {} })), /output_uploads/);
  assert.throws(() => native.createTranslation(json({ video: "https://x/in.mp4", output_language: "French", start_time: 10, end_time: 5 })), /after start_time/);
  const parsed = plugin.parseSubmitResponse(driver(intent), { statusCode: 200, headers: {}, body: { data: { video_translation_ids: ["vt_1"] } } });
  assert.deepEqual(parsed, { taskId: "vt_1", taskData: { video_translation_ids: ["vt_1"] }, state: { mode: "precision", audio_only: false } });
  const q = query("heygen-video-translate", "video_translation", { taskId: "vt_1", state: parsed.state });
  assert.equal(plugin.buildQueryRequest(q).url, BASE + "/v3/video-translations/vt_1");
  assert.equal(plugin.parseTaskResult(q, { data: { status: "running" } }, { status: 200, headers: {} }).status, "IN_PROGRESS");
  const done = { data: { status: "completed", video_url: "https://cdn/t.mp4", audio_url: "https://cdn/t.mp3", srt_caption_url: "https://cdn/t.srt", vtt_caption_url: "https://cdn/t.vtt", duration: 41.2 } };
  assert.equal(plugin.parseTaskResult(q, done, { status: 200, headers: {} }).status, "SUCCESS");
  assert.deepEqual(plugin.extractUsageOnComplete(q, {}, done), { seconds: 42, mode: "precision", audio_only: false });
  assert.deepEqual(plugin.listArtifacts({ status: "SUCCESS", action: "video_translation", data: done }).map((a) => a.key), ["video", "audio", "captions-srt", "captions-vtt"]);
  assert.deepEqual(native.translationCreated({}, { task_id: "task_pub" }), { data: { video_translation_ids: ["task_pub"] } });
});

test("lipsync", () => {
  const intent = native.createLipsync(json({ video: "https://x/v.mp4", audio: "https://x/a.wav", mode: "precision", enable_speech_enhancement: true }));
  const request = plugin.buildSubmitRequest(driver(intent));
  assert.equal(request.url, BASE + "/v3/lipsyncs");
  assert.deepEqual(request.body, { video: { type: "url", url: "https://x/v.mp4" }, audio: { type: "url", url: "https://x/a.wav" }, mode: "precision", enable_speech_enhancement: true });
  assert.deepEqual(plugin.extractUsage(driver(intent)), { seconds: 300, mode: "precision" });
  assert.throws(() => native.createLipsync(json({ video: "https://x/v.mp4" })), /audio is required/);
  assert.throws(() => native.createLipsync(json({ video: "https://x/v.mp4", audio: { data: "AAA", media_type: "audio/wav" } })), /must be a URL/);
  const parsed = plugin.parseSubmitResponse(driver(intent), { statusCode: 200, headers: {}, body: { data: { lipsync_id: "ls_1" } } });
  assert.equal(parsed.taskId, "ls_1");
  const q = query("heygen-lipsync", "lipsync", { taskId: "ls_1", state: parsed.state });
  const done = { data: { status: "completed", video_url: "https://cdn/l.mp4", caption_url: "https://cdn/l.srt", duration: 9.5 } };
  assert.deepEqual(plugin.extractUsageOnComplete(q, {}, done), { seconds: 10, mode: "precision" });
  assert.deepEqual(native.lipsyncStatus({ artifacts: {} }, { task_id: "task_pub", status: "SUCCESS", data: done }), { data: { id: "task_pub", status: "completed", duration: 9.5 } });
});

test("OpenAI video API: prompt is the script, input_reference a talking photo", () => {
  const ctx = (value, model) => Object.assign(json(value), { protocol: "openai_video", operation: "create", model: model || "heygen-avatar-iv", stream: false });
  const intent = protocols.openai_video.decodeRequest(ctx({ prompt: "Welcome aboard", avatar_id: "look_1", voice_id: "v", size: "1080x1920" }));
  assert.deepEqual(intent.requestBody, { model: "heygen-avatar-iv", type: "avatar", avatar_id: "look_1", script: "Welcome aboard", voice_id: "v", resolution: "1080p", aspect_ratio: "9:16" });
  const photo = protocols.openai_video.decodeRequest(ctx({ prompt: "Hi", voice_id: "v", input_reference: { image_url: "https://x/p.png" } }));
  assert.equal(photo.action, "talking_photo");
  assert.throws(() => protocols.openai_video.decodeRequest(ctx({ prompt: "Hi", avatar_id: "l", seconds: 8 })), /seconds is not supported/);
  const upload = protocols.openai_video.decodeRequest({ protocol: "openai_video", operation: "create", model: "heygen-avatar-iv", body: { kind: "multipart", fields: { prompt: ["Hi"], voice_id: ["v"] }, files: [{ ref: "request_file:input_reference", field: "input_reference", filename: "p.png", mimeType: "image/png", size: 10 }] } });
  assert.deepEqual(upload.requestBody.image, { type: "base64", media_type: "image/png", data: { __fileRef: "request_file:input_reference", encoding: "base64" } });
  assert.deepEqual(plugin.buildSubmitRequest(driver(upload)).body.image.data, { __fileRef: "request_file:input_reference", encoding: "base64" });
  assert.deepEqual(protocols.openai_video.render({}, { status: "SUCCESS", data: { data: { status: "completed", duration: 7.2 } } }), { object: "video", seconds: "8" });
  assert.equal(protocols.openai_video.render({}, { status: "FAILURE", fail_reason: "bad", data: {} }).error.message, "bad");
});

test("hooks do not mutate their arguments", () => {
  const intent = native.createVideo(json(AVATAR));
  const ctx = driver(intent);
  const before = JSON.stringify(ctx);
  plugin.buildSubmitRequest(ctx);
  plugin.extractUsage(ctx);
  plugin.parseSubmitResponse(ctx, { statusCode: 200, headers: {}, body: { data: { video_id: "v" } } });
  assert.equal(JSON.stringify(ctx), before);
});

test("PLUGIN_KEY matches meta.key and new_api is declared", () => {
  const source = readFileSync(new URL("../plugin.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.equal(source.match(/const PLUGIN_KEY = "([^"]+)";/)[1], meta.key);
  assert.deepEqual(meta.upstreams, ["vendor", "new_api"]);
});

// The middle gateway runs this plugin too: the driver addresses its native
// routes under /{key} with the gateway token as a Bearer token, and reads what
// the middle's own presenters render.
const MIDDLE = "https://middle.example";
const viaGateway = { baseUrl: MIDDLE, apiKey: "sk-middle", authHeader: "Bearer sk-middle", upstream: { kind: "new_api" } };

test("new_api: avatar video goes to the middle gateway's native route with Bearer", () => {
  fetched.length = 0;
  const intent = native.createVideo(json(AVATAR));
  const request = plugin.buildSubmitRequest(driver(intent, viaGateway));
  assert.equal(request.url, MIDDLE + "/" + meta.key + "/v3/videos");
  assert.equal(request.headers.Authorization, "Bearer sk-middle");
  assert.equal(request.headers["X-Api-Key"], undefined);
  assert.equal(request.body.model, "heygen-avatar-iv");
  // The middle plugin decodes the body the outer layer sends.
  const middle = native.createVideo(json(request.body));
  assert.equal(middle.model, "heygen-avatar-iv");
  assert.deepEqual(plugin.extractUsage(driver(middle)), plugin.extractUsage(driver(intent, viaGateway)));
  // The middle's submit presenter output, with its public task id.
  const created = native.videoCreated({}, { task_id: "task_mid", data: { data: { video_id: "vid_vendor", status: "pending" } } });
  const parsed = plugin.parseSubmitResponse(driver(intent, viaGateway), { statusCode: 200, headers: {}, body: created });
  assert.equal(parsed.taskId, "task_mid");
  const q = query("heygen-avatar-iv", "avatar_video", Object.assign({ taskId: "task_mid", state: parsed.state }, viaGateway));
  const queryRequest = plugin.buildQueryRequest(q);
  assert.equal(queryRequest.url, MIDDLE + "/" + meta.key + "/v3/videos/task_mid");
  assert.equal(queryRequest.headers.Authorization, "Bearer sk-middle");
  assert.equal(queryRequest.headers["X-Api-Key"], undefined);
  // The middle's query presenter output after the vendor finished.
  const vendorDone = { data: { status: "completed", duration: 41.2, video_url: "https://cdn.heygen/v.mp4", thumbnail_url: "https://cdn.heygen/t.jpg", folder_id: "secret" } };
  const rendered = native.videoStatus({ artifacts: { video: { url: "https://middle.example/signed/video" }, thumbnail: { url: "https://middle.example/signed/thumb" } } }, { task_id: "task_mid", status: "SUCCESS", data: vendorDone });
  assert.equal(rendered.data.folder_id, undefined);
  const result = plugin.parseTaskResult(q, rendered, { statusCode: 200 });
  assert.equal(result.status, "SUCCESS");
  assert.equal(result.state, undefined, "no HeyGen look lookup through a gateway");
  assert.equal(fetched.length, 0);
  // Seconds settle the same as on the middle layer; the look type keeps the reservation.
  assert.deepEqual(plugin.extractUsageOnComplete(q, result, rendered), plugin.extractUsageOnComplete(query("heygen-avatar-iv", "avatar_video", { state: { avatar_id: "look_1" } }), {}, vendorDone));
  const outer = { task_id: "task_outer", status: "SUCCESS", data: rendered, action: "avatar_video", model: "heygen-avatar-iv", upstreamModel: "heygen-avatar-iv" };
  assert.deepEqual(plugin.listArtifacts(outer).map((a) => a.key), ["video", "thumbnail"]);
});

test("native video keeps signed media across gateway hops and rewritten IDs", () => {
  const video = "https://resource2.heygen.ai/v.mp4?sig=a%2Bb%3D&expires=123";
  const thumb = "https://files.heygen.ai/thumb.jpg?sig=abc";
  const media = { id: "task_mid", status: "completed", video_url: video, thumbnail_url: thumb };
  const middle = native.videoStatus({}, { task_id: "task_mid", status: "SUCCESS", data: { data: media } });
  assert.equal(middle.data.video_url, video);
  assert.equal(middle.data.thumbnail_url, thumb);
  const ctx = { artifacts: { video: { url: "https://outer.example/video" } } };
  const old = { ...middle.data, video_url: "https://middle.example/v1/tasks/task_mid/artifacts/video/content?access=x" };
  const outer = native.videoStatus(ctx, { task_id: "task_outer", status: "SUCCESS", data: { data: old } });
  assert.equal(outer.data.id, "task_outer");
  assert.equal(outer.data.video_url, video);
  assert.equal(outer.data.gateway_video_url, ctx.artifacts.video.url);
  assert.equal(outer.data.thumbnail_url, thumb);
  assert.equal(outer.data.heygen_video_id, undefined);
});

test("new_api: content is the middle gateway's signed download, re-read with Bearer", () => {
  fetched.length = 0;
  fetchImpl = () => ({ status: 200, body: { data: { id: "task_mid", status: "completed", video_url: "https://middle.example/signed/fresh" } } });
  const ctx = Object.assign(query("heygen-lipsync", "lipsync", viaGateway), { upstreamTaskId: "task_mid", artifactKey: "video", clientRequest: { method: "GET" }, data: { data: { status: "completed", video_url: "https://middle.example/signed/old" } } });
  const request = plugin.buildContentRequest(ctx);
  assert.deepEqual(request, { url: "https://middle.example/signed/fresh", method: "GET", credentialless: true });
  assert.equal(fetched[0].url, MIDDLE + "/" + meta.key + "/v3/lipsyncs/task_mid");
  assert.equal(fetched[0].headers.Authorization, "Bearer sk-middle");
  assert.equal(fetched[0].headers["X-Api-Key"], undefined);
  fetchImpl = () => {
    throw new Error("utils.fetch is not available");
  };
});

test("new_api: translation and lipsync read the middle's presenters", () => {
  const translation = native.createTranslation(json({ video: "https://x/v.mp4", output_language: "French", mode: "precision" }));
  const request = plugin.buildSubmitRequest(driver(translation, viaGateway));
  assert.equal(request.url, MIDDLE + "/" + meta.key + "/v3/video-translations");
  assert.equal(native.createTranslation(json(request.body)).model, "heygen-video-translate");
  const created = native.translationCreated({}, { task_id: "task_t", data: { data: { video_translation_ids: ["vt_vendor"] } } });
  const parsed = plugin.parseSubmitResponse(driver(translation, viaGateway), { statusCode: 200, headers: {}, body: created });
  assert.equal(parsed.taskId, "task_t");
  const q = query("heygen-video-translate", "video_translation", Object.assign({ taskId: "task_t", state: parsed.state }, viaGateway));
  assert.equal(plugin.buildQueryRequest(q).url, MIDDLE + "/" + meta.key + "/v3/video-translations/task_t");
  const done = { data: { status: "completed", duration: 30, translate_audio_only: false, video_url: "https://cdn/v.mp4" } };
  const rendered = native.translationStatus({ artifacts: { video: { url: "https://middle.example/s/v" } } }, { task_id: "task_t", status: "SUCCESS", data: done });
  assert.equal(plugin.parseTaskResult(q, rendered, {}).status, "SUCCESS");
  assert.deepEqual(plugin.extractUsageOnComplete(q, {}, rendered), { seconds: 30, mode: "precision", audio_only: false });
  const lipsync = native.createLipsync(json({ video: "https://x/v.mp4", audio: "https://x/a.wav" }));
  const lr = plugin.buildSubmitRequest(driver(lipsync, viaGateway));
  assert.equal(lr.url, MIDDLE + "/" + meta.key + "/v3/lipsyncs");
  const lp = plugin.parseSubmitResponse(driver(lipsync, viaGateway), { statusCode: 200, headers: {}, body: native.lipsyncCreated({}, { task_id: "task_l" }) });
  assert.equal(lp.taskId, "task_l");
  // A task the middle gateway failed reads as failed.
  const failed = native.lipsyncStatus({}, { task_id: "task_l", status: "FAILURE", fail_reason: "timeout", data: { data: { status: "processing" } } });
  assert.equal(plugin.parseTaskResult(query("heygen-lipsync", "lipsync", viaGateway), failed, {}).status, "FAILURE");
});

// Avatar 6: the engine type is the model id, 1080p or 2k, an optional fast
// tier at twice the rate, and one price per resolution and tier.
const SIX = { model: "heygen-avatar-6", avatar_id: "look_1", script: "Hello there, this is a short test script.", voice_id: "voice_1" };

test("Avatar 6 sends its engine, the default resolution and the tier", () => {
  const intent = native.createVideo(json(SIX));
  assert.equal(intent.model, "heygen-avatar-6");
  const request = plugin.buildSubmitRequest(driver(intent));
  assert.equal(request.url, BASE + "/v3/videos");
  assert.deepEqual(request.body, { type: "avatar", avatar_id: "look_1", script: SIX.script, voice_id: "voice_1", engine: { type: "heygen-avatar-6" }, resolution: "1080p" });
  const full = native.createVideo(json(Object.assign({}, SIX, { model: "heygen-avatar-6-turbo", resolution: "2K", service_tier: "fast", motion_prompt: "Smile", engine: { motion_expressiveness: "less", reference_look_id: "look_2" } })));
  assert.deepEqual(plugin.buildSubmitRequest(driver(full)).body, {
    type: "avatar", avatar_id: "look_1", script: SIX.script, voice_id: "voice_1", resolution: "2k", service_tier: "fast", motion_prompt: "Smile",
    engine: { reference_look_id: "look_2", motion_expressiveness: "less", type: "heygen-avatar-6-turbo" },
  });
  // The engine type picks the model when the body names none.
  const byEngine = Object.assign({}, SIX, { engine: { type: "heygen-avatar-6-turbo" } });
  delete byEngine.model;
  assert.equal(native.createVideo(json(byEngine)).model, "heygen-avatar-6-turbo");
  // An image request names the Avatar 6 engine too.
  const photo = native.createVideo(json({ model: "heygen-avatar-6", image: "https://x/p.jpg", script: "Hi", voice_id: "v" }));
  assert.equal(photo.action, "talking_photo");
  assert.deepEqual(plugin.buildSubmitRequest(driver(photo)).body, { type: "image", image: { type: "url", url: "https://x/p.jpg" }, script: "Hi", voice_id: "v", engine: { type: "heygen-avatar-6" }, resolution: "1080p" });
  // A mapped alias is checked against the model the channel sends.
  const alias = native.createVideo(json(Object.assign({}, SIX, { model: "my-avatar", resolution: "2k" })));
  assert.equal(plugin.buildSubmitRequest(driver(alias, { upstreamModel: "heygen-avatar-6" })).body.resolution, "2k");
  assert.throws(() => plugin.buildSubmitRequest(driver(alias, { upstreamModel: "heygen-avatar-v" })), /2k is only rendered by/);
});

test("Avatar 6 validation errors", () => {
  const bad = (extra, pattern) => assert.throws(() => native.createVideo(json(Object.assign({}, SIX, extra))), pattern);
  bad({ resolution: "720p" }, /must be one of 1080p, 2k/);
  bad({ resolution: "4k" }, /must be one of 1080p, 2k/);
  bad({ service_tier: "standard" }, /service_tier must be one of default, fast/);
  bad({ expressiveness: "high" }, /use engine.motion_expressiveness/);
  bad({ engine: { more_blinking: true } }, /more_blinking is only valid on heygen-avatar-v/);
  bad({ engine: { motion_expressiveness: "more" } }, /motion_expressiveness must be one of default, less/);
  bad({ engine: { type: "avatar_v" } }, /does not match model/);
  const old = (extra, pattern) => assert.throws(() => native.createVideo(json(Object.assign({}, AVATAR, extra))), pattern);
  old({ resolution: "2k" }, /2k is only rendered by/);
  old({ service_tier: "fast" }, /fast is only valid on heygen-avatar-6/);
  old({ engine: { motion_expressiveness: "less" } }, /motion_expressiveness is only valid on/);
  // The default tier is accepted everywhere.
  assert.equal(native.createVideo(json(Object.assign({}, AVATAR, { service_tier: "default" }))).requestBody.service_tier, "default");
});

test("Avatar 6 reserves and settles on seconds, resolution and tier", () => {
  const plain = native.createVideo(json(SIX));
  const reserved = plugin.extractUsage(driver(plain));
  assert.deepEqual(Object.keys(reserved).sort(), ["resolution", "seconds", "service_tier"]);
  assert.equal(reserved.resolution, "1080p");
  assert.equal(reserved.service_tier, "default");
  assert.ok(reserved.seconds >= 4 && reserved.seconds <= 10, String(reserved.seconds));
  const fast = native.createVideo(json({ model: "heygen-avatar-6-turbo", avatar_id: "l", audio_url: "https://x/a.mp3", resolution: "2k", service_tier: "fast" }));
  assert.deepEqual(plugin.extractUsage(driver(fast)), { seconds: 300, resolution: "2k", service_tier: "fast" });
  assert.equal(plugin.extractUsage(Object.assign(driver(plain), { usagePurpose: "billing_ratios" })), null);
  // The submit keeps the priced facts; no look is read for Avatar 6.
  const parsed = plugin.parseSubmitResponse(driver(fast), { statusCode: 200, headers: {}, body: { data: { video_id: "vid_6", status: "pending" } } });
  assert.deepEqual(parsed.state, { resolution: "2k", service_tier: "fast" });
  assert.deepEqual(plugin.parseSubmitResponse(driver(plain), { statusCode: 200, headers: {}, body: { data: { video_id: "vid_6" } } }).state, { resolution: "1080p", service_tier: "default" });
  fetched.length = 0;
  const running = plugin.parseTaskResult(query("heygen-avatar-6-turbo", "avatar_video", { state: parsed.state }), { data: { status: "processing" } }, { status: 200, headers: {} });
  assert.deepEqual(running, { status: "IN_PROGRESS" });
  assert.equal(fetched.length, 0);
  const body = { data: { status: "completed", video_url: "https://cdn/v.mp4", duration: 12.4 } };
  assert.deepEqual(plugin.extractUsageOnComplete(query("heygen-avatar-6-turbo", "avatar_video", { state: parsed.state }), {}, body), { seconds: 13, resolution: "2k", service_tier: "fast" });
  assert.deepEqual(plugin.extractUsageOnComplete(query("heygen-avatar-6", "avatar_video", { state: { resolution: "1080p", service_tier: "default" } }), {}, body), { seconds: 13, resolution: "1080p", service_tier: "default" });
  // Without the stored facts the reservation stands.
  assert.equal(plugin.extractUsageOnComplete(query("heygen-avatar-6", "avatar_video"), {}, body), null);
});

test("Avatar 6 on the OpenAI video API maps size to 1080p or 2k", () => {
  const ctx = (value, model) => Object.assign(json(value), { protocol: "openai_video", operation: "create", model: model || "heygen-avatar-6", stream: false });
  const decode = (value, model) => protocols.openai_video.decodeRequest(ctx(Object.assign({ prompt: "Welcome aboard", avatar_id: "look_1", voice_id: "v" }, value), model)).requestBody;
  assert.equal(decode({ size: "1280x720" }).resolution, "1080p");
  assert.equal(decode({ size: "1920x1080" }).resolution, "1080p");
  assert.equal(decode({ size: "1440x2560" }).resolution, "2k");
  assert.equal(decode({ size: "1440x2560" }).aspect_ratio, "9:16");
  assert.equal(decode({ size: "3840x2160" }).resolution, "2k");
  assert.equal(decode({ size: "2k" }).resolution, "2k");
  assert.equal(decode({ size: "1920x1080", service_tier: "fast" }).service_tier, "fast");
  assert.equal(decode({ size: "2560x1440" }, "heygen-avatar-iv").resolution, "1080p");
  assert.throws(() => decode({ size: "720p" }), /must be one of 1080p, 2k/);
});

test("new_api: Avatar 6 keeps its facts through the middle gateway", () => {
  const intent = native.createVideo(json(Object.assign({}, SIX, { resolution: "2k", service_tier: "fast" })));
  const request = plugin.buildSubmitRequest(driver(intent, viaGateway));
  assert.equal(request.url, MIDDLE + "/" + meta.key + "/v3/videos");
  assert.equal(request.body.model, "heygen-avatar-6");
  const middle = native.createVideo(json(request.body));
  assert.equal(middle.model, "heygen-avatar-6");
  assert.deepEqual(plugin.extractUsage(driver(middle)), plugin.extractUsage(driver(intent, viaGateway)));
  assert.deepEqual(plugin.buildSubmitRequest(driver(middle)).body, plugin.buildSubmitRequest(driver(intent)).body);
  const created = native.videoCreated({}, { task_id: "task_mid", data: { data: { video_id: "vid_vendor", status: "pending" } } });
  const parsed = plugin.parseSubmitResponse(driver(intent, viaGateway), { statusCode: 200, headers: {}, body: created });
  assert.deepEqual(parsed.state, { resolution: "2k", service_tier: "fast" });
});

test("a missing ctx.upstream means the vendor", () => {
  const intent = native.createVideo(json(AVATAR));
  const ctx = driver(intent);
  delete ctx.upstream;
  const request = plugin.buildSubmitRequest(ctx);
  assert.equal(request.url, BASE + "/v3/videos");
  assert.equal(request.headers["X-Api-Key"], "hg-test");
  assert.equal(request.body.model, undefined);
});

// HeyGen Image 1 (heygen-image-1): POST /v3/models/images, polled at
// GET /v3/models/images/{generation_id}, billed per image.
const ID1 = "https://x.example/face-1.png";
const IMAGE = { model: "heygen-image-1", identity_images: [ID1], prompt: "A waist-up portrait by a train window" };
const imageDone = {
  data: {
    generation_id: "gen_vendor_1",
    status: "completed",
    model: "heygen-image-1",
    num_images: 2,
    created_at: 1700000000,
    images: [
      { image_id: "img_vendor_1", image_url: "https://cdn.heygen.example/1.png?sig=a", width: 2160, height: 2880, seed: 42 },
      { image_id: "img_vendor_2", image_url: "https://cdn.heygen.example/2.png?sig=b", width: 2160, height: 2880, seed: 43 },
    ],
  },
};

test("HeyGen Image 1: native route submits to /v3/models/images", () => {
  const intent = native.createImage(json(IMAGE));
  assert.equal(intent.model, "heygen-image-1");
  assert.equal(intent.action, "image_generation");
  const request = plugin.buildSubmitRequest(driver(intent));
  assert.equal(request.url, BASE + "/v3/models/images");
  assert.equal(request.method, "POST");
  assert.equal(request.headers["X-Api-Key"], "hg-test");
  assert.equal(request.headers["Idempotency-Key"], "task_new");
  assert.equal(request.headers.Authorization, undefined);
  assert.deepEqual(request.body, { identity_images: [{ type: "url", url: ID1 }], prompt: IMAGE.prompt, num_images: 1, model: "heygen-image-1" });
  assert.equal(new URL(request.url).host, new URL(meta.baseUrl).host);
  // Every documented field, with base64 and a data URL.
  const full = native.createImage(json({
    model: "heygen-image-1",
    mode: "identity_remix",
    identity_images: [{ type: "url", url: ID1 }, "data:image/PNG;base64,AAAA", { type: "base64", media_type: "image/jpeg", data: "BBBB" }],
    reference_images: [{ type: "url", url: "https://x.example/scene.jpg" }],
    prompt: "  Keep the pose, change the coat  ",
    aspect_ratio: "3:4",
    num_images: 5,
    seed: 4294967295,
  }));
  assert.deepEqual(plugin.buildSubmitRequest(driver(full)).body, {
    identity_images: [{ type: "url", url: ID1 }, { type: "base64", media_type: "image/png", data: "AAAA" }, { type: "base64", media_type: "image/jpeg", data: "BBBB" }],
    reference_images: [{ type: "url", url: "https://x.example/scene.jpg" }],
    prompt: "Keep the pose, change the coat",
    aspect_ratio: "3:4",
    num_images: 5,
    seed: 4294967295,
    model: "heygen-image-1",
  });
  // A reference alone is enough; the model defaults on the native route.
  const reference = native.createImage(json({ identity_images: [ID1], reference_images: ["https://x.example/scene.jpg"] }));
  assert.equal(reference.model, "heygen-image-1");
  // A gateway task id HeyGen cannot take as a key is left out.
  assert.equal(plugin.buildSubmitRequest(driver(intent, { publicTaskId: "bad key/1" })).headers["Idempotency-Key"], undefined);
  // The image model is refused on the video route, and video models on the image route.
  assert.throws(() => native.createVideo(json(Object.assign({}, AVATAR, { model: "heygen-image-1" }))), /not served on this endpoint/);
  assert.throws(() => native.createImage(json(Object.assign({}, IMAGE, { model: "heygen-avatar-iv" }))), /not served on this endpoint/);
});

test("HeyGen Image 1 validation errors", () => {
  const bad = (patch, pattern) => assert.throws(() => native.createImage(json(Object.assign({}, IMAGE, patch))), pattern);
  bad({ identity_images: undefined }, /identity_images is required/);
  bad({ identity_images: [] }, /array of 1 to 5 images/);
  bad({ identity_images: [1, 2, 3, 4, 5, 6].map((n) => "https://x.example/f" + n + ".png") }, /array of 1 to 5 images/);
  bad({ identity_images: "https://x.example/f.png" }, /array of 1 to 5 images/);
  bad({ identity_images: [{ type: "asset_id", asset_id: "a1" }] }, /asset_id is not supported/);
  bad({ identity_images: ["http://x.example/f.png"] }, /https URL/);
  bad({ identity_images: [{ type: "base64", media_type: "video/mp4", data: "AAAA" }] }, /image\/\* type/);
  bad({ identity_images: [{ type: "base64", media_type: "image/png", data: "A".repeat(7 * 1024 * 1024) }] }, /at most 5 MiB/);
  bad({ reference_images: ["https://x.example/a.png", "https://x.example/b.png"] }, /reference_images must be an array of 1 to 1 image$/);
  bad({ reference_image: "https://x.example/a.png" }, /one-item array/);
  bad({ prompt: undefined }, /prompt or reference_images is required/);
  bad({ prompt: "   " }, /must not be blank/);
  bad({ prompt: ["a"] }, /prompt must be a string/);
  bad({ prompt: "x".repeat(16001) }, /at most 16000/);
  bad({ aspect_ratio: "21:9" }, /aspect_ratio must be one of/);
  bad({ num_images: 6 }, /num_images must be an integer from 1 to 5/);
  bad({ num_images: 1.5 }, /num_images/);
  bad({ seed: -1 }, /seed must be an integer/);
  bad({ seed: 4294967296 }, /seed must be an integer/);
  bad({ mode: "edit" }, /identity_remix/);
  bad({ callback_url: "https://hook" }, /query the generation instead/);
  bad({ width: 1024 }, /width is not supported/);
});

test("HeyGen Image 1 reserves and settles per image", () => {
  const intent = native.createImage(json(Object.assign({}, IMAGE, { num_images: 3 })));
  assert.deepEqual(plugin.extractUsage(driver(intent)), { image_count: 3 });
  assert.deepEqual(plugin.extractUsage(driver(intent, { usagePurpose: "billing_ratios" })), { image_count: 3 });
  assert.deepEqual(plugin.extractUsage(driver(native.createImage(json(IMAGE)))), { image_count: 1 });
  // Seconds-billed models still have no ratio to scale.
  assert.equal(plugin.extractUsage(driver(native.createVideo(json(AVATAR)), { usagePurpose: "billing_ratios" })), null);
  const parsed = plugin.parseSubmitResponse(driver(intent), { statusCode: 202, headers: {}, body: { data: { generation_id: "gen_vendor_1", status: "pending" } } });
  assert.deepEqual(parsed, { taskId: "gen_vendor_1", taskData: { generation_id: "gen_vendor_1", status: "pending" } });
  assert.throws(() => plugin.parseSubmitResponse(driver(intent), { statusCode: 202, headers: {}, body: { data: { status: "pending" } } }), /did not return a job id/);
  const q = query("heygen-image-1", "image_generation", { taskId: "gen_vendor_1" });
  const request = plugin.buildQueryRequest(q);
  assert.equal(request.url, BASE + "/v3/models/images/gen_vendor_1");
  assert.equal(request.method, "GET");
  assert.equal(request.headers["X-Api-Key"], "hg-test");
  const poll = (body) => plugin.parseTaskResult(q, body, { status: 200, headers: {} });
  assert.deepEqual(poll({ data: { status: "pending", images: [] } }), { status: "QUEUED" });
  assert.deepEqual(poll(imageDone), { status: "SUCCESS", progress: "100%" });
  assert.equal(poll({ data: { status: "completed", images: [] } }).status, "FAILURE");
  assert.equal(poll({ data: { status: "completed", images: [{ width: 1 }] } }).status, "FAILURE", "a vendor image without a URL is no output");
  assert.deepEqual(poll({ data: { status: "failed", images: [], failure_code: "no_face_detected", failure_message: "identity_images[0] has no face" } }), { status: "FAILURE", reason: "identity_images[0] has no face (no_face_detected)" });
  assert.equal(poll({ data: { status: "cancelled", failure_code: "generation_cancelled" } }).status, "FAILURE");
  assert.equal(poll({ data: { status: "mystery" } }).status, "UNKNOWN");
  assert.deepEqual(plugin.extractUsageOnComplete(q, {}, imageDone), { image_count: 2 });
  assert.equal(plugin.extractUsageOnComplete(q, {}, { data: { status: "pending", images: [] } }), null);
  assert.equal(plugin.extractUsageOnComplete(q, {}, { data: { status: "completed", images: [] } }), null);
});

test("HeyGen Image 1 artifacts, fresh download URLs and presenters", () => {
  const task = { taskId: "gen_vendor_1", status: "SUCCESS", action: "image_generation", model: "heygen-image-1", upstreamModel: "heygen-image-1", data: imageDone };
  assert.deepEqual(plugin.listArtifacts(task), [
    { key: "image-1", type: "image", mimeType: "image/png" },
    { key: "image-2", type: "image", mimeType: "image/png" },
  ]);
  fetched.length = 0;
  fetchImpl = () => ({ status: 200, headers: {}, body: { data: { status: "completed", images: [{ image_url: "https://cdn.heygen.example/1.png?sig=fresh" }, { image_url: "https://cdn.heygen.example/2.png?sig=fresh" }] } } });
  const ctx = Object.assign(query("heygen-image-1", "image_generation"), { upstreamTaskId: "gen_vendor_1", artifactKey: "image-2", clientRequest: { method: "GET" }, data: imageDone });
  assert.deepEqual(plugin.buildContentRequest(ctx), { url: "https://cdn.heygen.example/2.png?sig=fresh", method: "GET", credentialless: true });
  assert.equal(fetched[0].url, BASE + "/v3/models/images/gen_vendor_1");
  fetchImpl = () => ({ status: 500, headers: {}, body: "" });
  assert.equal(plugin.buildContentRequest(ctx).url, "https://cdn.heygen.example/2.png?sig=b");
  assert.throws(() => plugin.buildContentRequest(Object.assign({}, ctx, { artifactKey: "image-3" })), /artifact_not_found/);
  fetchImpl = () => {
    throw new Error("utils.fetch is not available");
  };
  assert.deepEqual(native.imageCreated({}, { task_id: "task_pub", data: { generation_id: "gen_vendor_1", status: "pending" } }), { data: { generation_id: "task_pub", status: "pending" } });
  const shown = native.imageStatus({ artifacts: { "image-1": { url: "https://gw.example/a/1" }, "image-2": { url: "https://gw.example/a/2" } } }, { task_id: "task_pub", status: "SUCCESS", data: imageDone });
  assert.deepEqual(shown, {
    data: {
      generation_id: "task_pub",
      status: "completed",
      model: "heygen-image-1",
      num_images: 2,
      created_at: 1700000000,
      images: [
        { image_url: "https://gw.example/a/1", width: 2160, height: 2880, seed: 42 },
        { image_url: "https://gw.example/a/2", width: 2160, height: 2880, seed: 43 },
      ],
    },
  });
  const text = JSON.stringify(shown);
  assert.ok(!text.includes("cdn.heygen.example") && !text.includes("vendor"), "no HeyGen ids or CDN links");
  // Without gateway download addresses the image URLs are left out.
  assert.deepEqual(native.imageStatus({ artifacts: {} }, { task_id: "task_pub", status: "SUCCESS", data: imageDone }).data.images[0], { width: 2160, height: 2880, seed: 42 });
  const failed = native.imageStatus({ artifacts: {} }, { task_id: "task_pub", status: "FAILURE", fail_reason: "timeout", data: { data: { status: "pending", images: [] } } });
  assert.equal(failed.data.status, "failed");
  assert.equal(failed.data.failure_code, "gateway_failed");
  const cancelled = native.imageStatus({ artifacts: {} }, { task_id: "task_pub", status: "FAILURE", data: { data: { status: "cancelled", failure_code: "generation_cancelled", images: [] } } });
  assert.equal(cancelled.data.failure_code, "generation_cancelled");
});

test("HeyGen Image 1 on the OpenAI Images API", () => {
  const ctx = (value, operation) => Object.assign(json(value), { protocol: "openai_image", operation: operation || "generate", model: "heygen-image-1" });
  const intent = protocols.openai_image.decodeRequest(ctx({ model: "heygen-image-1", prompt: "On a beach at sunset", n: 2, size: "1024x1536", seed: 7, response_format: "b64_json", identity_images: [ID1] }));
  assert.equal(intent.model, "heygen-image-1");
  assert.deepEqual(intent.requestBody, { model: "heygen-image-1", identity_images: [{ type: "url", url: ID1 }], prompt: "On a beach at sunset", aspect_ratio: "2:3", num_images: 2, seed: 7 });
  assert.deepEqual(plugin.extractUsage(driver(intent)), { image_count: 2 });
  assert.equal(protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, size: "1920x1080" })).requestBody.aspect_ratio, "16:9");
  assert.equal(protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, size: "auto" })).requestBody.aspect_ratio, undefined);
  assert.equal(protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, size: "1024x1024", aspect_ratio: "4:5" })).requestBody.aspect_ratio, "4:5");
  // JSON edits: OpenAI's images[].image_url, a data URL included.
  const edit = protocols.openai_image.decodeRequest(ctx({ prompt: "p", images: [{ image_url: ID1 }, { image_url: "data:image/webp;base64,CCCC" }], reference_images: [{ image_url: "https://x.example/scene.jpg" }] }, "edit"));
  assert.deepEqual(edit.requestBody.identity_images, [{ type: "url", url: ID1 }, { type: "base64", media_type: "image/webp", data: "CCCC" }]);
  assert.deepEqual(edit.requestBody.reference_images, [{ type: "url", url: "https://x.example/scene.jpg" }]);
  // Multipart edits: image files are the person, a reference_image file the scene.
  const file = (field, n, mimeType) => ({ ref: "request_file:" + field + n, field: field, filename: "f" + n + ".png", mimeType: mimeType || "image/png", size: 10 });
  const upload = protocols.openai_image.decodeRequest({ protocol: "openai_image", operation: "edit", model: "heygen-image-1", body: { kind: "multipart", fields: { prompt: ["Keep the train window"], n: ["3"], seed: ["11"] }, files: [file("image[]", 1), file("image[]", 2, "image/JPEG"), file("reference_image", 3)] } });
  assert.deepEqual(upload.requestBody, {
    model: "heygen-image-1",
    identity_images: [
      { type: "base64", media_type: "image/png", data: { __fileRef: "request_file:image[]1", encoding: "base64", maxBytes: 5242880 } },
      { type: "base64", media_type: "image/jpeg", data: { __fileRef: "request_file:image[]2", encoding: "base64", maxBytes: 5242880 } },
    ],
    reference_images: [{ type: "base64", media_type: "image/png", data: { __fileRef: "request_file:reference_image3", encoding: "base64", maxBytes: 5242880 } }],
    prompt: "Keep the train window",
    num_images: 3,
    seed: 11,
  });
  assert.deepEqual(plugin.buildSubmitRequest(driver(upload)).body.identity_images[0].data, { __fileRef: "request_file:image[]1", encoding: "base64", maxBytes: 5242880 });
  const multipart = (fields, files) => ({ protocol: "openai_image", operation: "edit", model: "heygen-image-1", body: { kind: "multipart", fields: fields, files: files } });
  assert.equal(protocols.openai_image.decodeRequest(multipart({ prompt: ["p"], identity_images: ['["' + ID1 + '"]'] }, [])).requestBody.identity_images[0].url, ID1);
  assert.throws(() => protocols.openai_image.decodeRequest(multipart({ prompt: ["p"] }, [file("mask", 1)])), /unexpected file field: mask/);
  assert.throws(() => protocols.openai_image.decodeRequest(multipart({ prompt: ["p"] }, [file("image", 1, "application/pdf")])), /must be an image/);
  assert.throws(() => protocols.openai_image.decodeRequest(multipart({ prompt: ["p"] }, [file("image", 1), file("reference_image", 2), file("reference_image", 3)])), /reference_images must be an array of 1 to 1 image/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p" })), /identity_images is required/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, mask: "https://x/m.png" })), /takes no mask/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, quality: "high" })), /quality is not supported/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, stream: true })), /stream is not supported/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, n: 6 })), /num_images must be an integer from 1 to 5/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, size: "big" })), /size must be WIDTHxHEIGHT/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, response_format: "png" })), /response_format/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, style: "vivid" })), /style is not supported/);
  assert.throws(() => protocols.openai_image.decodeRequest(ctx({ prompt: "p", image: ID1, foo: 1 })), /foo is not supported/);
  assert.deepEqual(protocols.openai_image.render({}, { status: "SUCCESS", data: imageDone }), { data: [{ url: "https://cdn.heygen.example/1.png?sig=a" }, { url: "https://cdn.heygen.example/2.png?sig=b" }] });
});

test("new_api: HeyGen Image 1 through the middle gateway", () => {
  fetched.length = 0;
  const intent = native.createImage(json(Object.assign({}, IMAGE, { num_images: 2 })));
  const request = plugin.buildSubmitRequest(driver(intent, viaGateway));
  assert.equal(request.url, MIDDLE + "/" + meta.key + "/v3/models/images");
  assert.equal(request.headers.Authorization, "Bearer sk-middle");
  assert.equal(request.headers["X-Api-Key"], undefined);
  assert.equal(request.headers["Idempotency-Key"], undefined);
  assert.equal(request.body.model, "heygen-image-1");
  // The middle plugin decodes the body the outer layer sends and reserves the same.
  const middle = native.createImage(json(request.body));
  assert.deepEqual(plugin.extractUsage(driver(middle)), plugin.extractUsage(driver(intent, viaGateway)));
  const created = native.imageCreated({}, { task_id: "task_mid", data: { data: { generation_id: "gen_vendor_1", status: "pending" } } });
  const parsed = plugin.parseSubmitResponse(driver(intent, viaGateway), { statusCode: 200, headers: {}, body: created });
  assert.equal(parsed.taskId, "task_mid");
  const q = query("heygen-image-1", "image_generation", Object.assign({ taskId: "task_mid" }, viaGateway));
  assert.equal(plugin.buildQueryRequest(q).url, MIDDLE + "/" + meta.key + "/v3/models/images/task_mid");
  // The middle's presenter output, with and without its download addresses.
  const signed = native.imageStatus({ artifacts: { "image-1": { url: "https://middle.example/signed/1" }, "image-2": { url: "https://middle.example/signed/2" } } }, { task_id: "task_mid", status: "SUCCESS", data: imageDone });
  const bare = native.imageStatus({ artifacts: {} }, { task_id: "task_mid", status: "SUCCESS", data: imageDone });
  for (const rendered of [signed, bare]) {
    assert.equal(plugin.parseTaskResult(q, rendered, { statusCode: 200 }).status, "SUCCESS");
    assert.deepEqual(plugin.extractUsageOnComplete(q, {}, rendered), { image_count: 2 });
    assert.deepEqual(plugin.listArtifacts({ status: "SUCCESS", action: "image_generation", model: "heygen-image-1", upstreamModel: "heygen-image-1", data: rendered }).map((a) => a.key), ["image-1", "image-2"]);
  }
  assert.deepEqual(protocols.openai_image.render({}, { status: "SUCCESS", data: signed }), { data: [{ url: "https://middle.example/signed/1" }, { url: "https://middle.example/signed/2" }] });
  assert.equal(fetched.length, 0);
});

test("HeyGen Image 1 hooks do not mutate their arguments", () => {
  const intent = native.createImage(json(Object.assign({}, IMAGE, { identity_images: ["data:image/png;base64,AAAA", ID1] })));
  const ctx = driver(intent);
  const before = JSON.stringify(ctx);
  plugin.buildSubmitRequest(ctx);
  plugin.extractUsage(ctx);
  plugin.parseSubmitResponse(ctx, { statusCode: 202, headers: {}, body: { data: { generation_id: "g" } } });
  assert.equal(JSON.stringify(ctx), before);
  const q = query("heygen-image-1", "image_generation");
  const done = JSON.parse(JSON.stringify(imageDone));
  plugin.parseTaskResult(q, done, { status: 200, headers: {} });
  plugin.extractUsageOnComplete(q, {}, done);
  assert.deepEqual(done, imageDone);
});

test("every HeyGen path is v3: no v1 or v2 endpoint remains", () => {
  const source = readFileSync(new URL("../plugin.js", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  for (const route of meta.routes) assert.match(route.path, /^\/v3\//);
  assert.equal(source.match(/["'`]\/v[12]\//g), null);
  assert.equal(source.match(/\/v[12]\/[a-z_]+[./]/g), null);
  assert.deepEqual(meta.protocols.map((p) => [p.name, p.models]), [
    ["openai_video", ["heygen-avatar-iii", "heygen-avatar-iv", "heygen-avatar-v", "heygen-avatar-6", "heygen-avatar-6-turbo"]],
    ["openai_image", ["heygen-image-1"]],
  ]);
  assert.ok(meta.models.includes("heygen-image-1"));
});
