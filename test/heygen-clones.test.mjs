import assert from "node:assert/strict";
import { test } from "node:test";
import * as plugin from "../plugin.js";

const { native } = plugin;
const BASE = "https://api.heygen.com";
const media = { type: "url", url: "https://example.com/source.mp4" };
const json = (value, params) => ({ body: { kind: "json", value }, params: params || {} });
const context = (intent, extra) => Object.assign({
  action: intent.action, model: intent.model, upstreamModel: intent.model,
  requestBody: intent.requestBody, baseUrl: BASE, apiKey: "hg-test",
  publicTaskId: "task_public", upstream: { kind: "vendor" },
}, extra);

test("digital twin returns a reusable look ID and a separate gateway task ID", () => {
  const intent = native.createAvatarClone(json({ type: "digital_twin", name: "Speaker", file: media }));
  const driver = context(intent);
  const request = plugin.buildSubmitRequest(driver);
  assert.equal(request.url, BASE + "/v3/avatars");
  assert.deepEqual(request.body, { type: "digital_twin", name: "Speaker", file: media });
  const parsed = plugin.parseSubmitResponse(driver, { body: { data: {
    avatar_item: { id: "look_1", group_id: "group_1", avatar_type: "digital_twin", status: "processing" },
    avatar_group: { id: "group_1", consent_status: "pending" },
  } } });
  const query = Object.assign({}, driver, { taskId: parsed.taskId, state: parsed.state });
  assert.equal(plugin.buildQueryRequest(query).url, BASE + "/v3/avatars/looks/look_1");
  const data = { id: "look_1", group_id: "group_1", avatar_type: "digital_twin", status: "completed", default_voice_id: "voice_1" };
  assert.equal(plugin.parseTaskResult(query, { data }, { status: 200 }).status, "SUCCESS");
  const rendered = native.avatarCloneLookStatus({}, { task_id: "task_public", status: "SUCCESS", data });
  assert.equal(rendered.data.task_id, "task_public");
  assert.equal(rendered.data.id, "look_1");
  assert.equal(rendered.data.default_voice_id, "voice_1");
  assert.equal(rendered.data.consent_status, undefined);
  assert.equal(plugin.parseTaskResult(query, { data: { ...data, status: "pending_consent" } }, { status: 200 }).status, "SUCCESS");
  assert.throws(() => native.createAvatarClone(json({ type: "photo", name: "Portrait", file: media, avatar_group_id: "group_1" })), /avatar_group_id/);
});

test("the consent submission uses the group from the caller's verified digital twin task", () => {
  const intent = native.createAvatarConsent(json({}, { group_id: "task_public" }));
  assert.deepEqual(intent.originTaskIds, ["task_public"]);
  const driver = context(intent);
  assert.throws(() => plugin.buildSubmitRequest(driver), /owned digital twin/);
  const origin = {
    taskId: "task_public", upstreamTaskId: "look:look_1", action: "avatar_clone", status: "SUCCESS",
    data: { data: { id: "look_1", group_id: "group_1", avatar_type: "digital_twin" } },
  };
  assert.throws(() => plugin.buildSubmitRequest(Object.assign({}, driver, { originTasks: [{ ...origin, action: "voice_clone" }] })), /owned digital twin/);
  assert.throws(() => plugin.buildSubmitRequest(Object.assign({}, driver, { originTasks: [{ ...origin, status: "IN_PROGRESS" }] })), /completed digital twin/);
  const request = plugin.buildSubmitRequest(Object.assign({}, driver, { originTasks: [origin] }));
  assert.equal(request.url, BASE + "/v3/avatars/group_1/consent");
  assert.deepEqual(request.body, {});
  const parsed = plugin.parseSubmitResponse(driver, { body: { data: {
    avatar_group: { id: "group_1", consent_status: "pending" }, url: "https://app.heygen.com/consent/token",
  } } });
  const query = Object.assign({}, driver, { taskId: parsed.taskId });
  assert.equal(plugin.buildQueryRequest(query).url, BASE + "/v3/avatars/group_1");
  const result = (status) => plugin.parseTaskResult(query, { data: { id: "group_1", consent_status: status } }, { status: 200 }).status;
  assert.equal(result("pending"), "IN_PROGRESS");
  assert.equal(result("accepted"), "SUCCESS");
  assert.equal(result("rejected"), "FAILURE");
});

test("voice creation is accepted at 202 and ACTIVE needs no preview media", () => {
  const intent = native.createVoiceClone(json({ mode: "instant", name: "Readout", audio: [media] }));
  const driver = context(intent);
  const request = plugin.buildSubmitRequest(driver);
  assert.equal(request.url, BASE + "/v3/models/audio/voices");
  assert.equal(request.headers["X-Api-Key"], "hg-test");
  assert.equal(request.headers["Idempotency-Key"], "task_public");
  const parsed = plugin.parseSubmitResponse(driver, { statusCode: 202, body: { data: { voice_id: "voice_1" } } });
  const query = Object.assign({}, driver, { taskId: parsed.taskId });
  assert.equal(plugin.buildQueryRequest(query).url, BASE + "/v3/models/audio/voices/voice_1");
  assert.equal(plugin.parseTaskResult(query, { data: { voice_id: "voice_1", status: "ACTIVE" } }, { status: 200 }).status, "SUCCESS");
  const failure = plugin.parseTaskResult(query, { data: { voice_id: "voice_1", status: "FAILED", failure_reason: "TRAINING_FAILED" } }, { status: 200 });
  assert.equal(failure.reason, "TRAINING_FAILED");
  assert.throws(() => native.createVoiceClone(json({ mode: "professional", voice_id: "unverified", audio: [media] })), /voice_id/);
});

test("temporary voice cleanup is pinned to the owner's original successful clone", () => {
  const intent = native.createVoiceClone(json({ mode: "instant", name: "Ephemeral", audio: [media], temporary: true }));
  assert.equal(intent.action, "temporary_voice_clone");
  assert.equal(plugin.buildSubmitRequest(context(intent)).body.temporary, undefined);
  const parsed = plugin.parseSubmitResponse(context(intent), {body: {data: {voice_id: "voice_1"}}});
  assert.equal(native.voiceCloneCreated({}, {task_id: "task_1", data: parsed.taskData}).data.temporary, true);
  const origin = {taskId: "task_1", action: intent.action, status: "SUCCESS", upstreamTaskId: parsed.taskId,
    data: {data: {voice_id: "voice_1", status: "ACTIVE", preview_audio_url: "https://files.heygen.ai/preview.wav?sig=fixture"}}};
  const shown = native.voiceCloneStatus({}, {task_id: "task_1", status: "SUCCESS", data: origin.data});
  assert.equal(shown.data.preview_audio_url, origin.data.data.preview_audio_url);
  const cleanup = native.cleanupVoice(json({voice_id: "voice_1"}, {voice_id: "task_1"}));
  assert.deepEqual(cleanup.originTaskIds, ["task_1"]);
  const driver = context(cleanup, {originTasks: [origin]});
  const req = plugin.buildSubmitRequest(driver);
  assert.equal(req.url, BASE + "/v3/models/audio/voices/voice_1");
  assert.equal(req.method, "DELETE");
  assert.deepEqual(plugin.extractUsage(driver), {requests: 0});
  const done = plugin.parseSubmitResponse(driver, {body: {data: {status: "ok"}}});
  assert.equal(done.immediate.status, "SUCCESS");
  assert.equal(native.voiceCleaned({}, {data: done.taskData}).data.status, "ok");
  for (const change of [{action:"voice_clone"}, {status:"FAILURE"}, {taskId:"other"}, {upstreamTaskId:"voice:other"},
      {data:{voice_id:"other",status:"ACTIVE"}}, {data:{voice_id:"voice_1",status:"PENDING"}}]) {
    assert.throws(() => plugin.buildSubmitRequest({...driver, originTasks:[{...origin,...change}]}));
  }
  assert.throws(() => plugin.buildSubmitRequest(context(cleanup)));
  assert.throws(() => plugin.parseSubmitResponse(driver, {body:{data:{status:"failed"}}}));
  const middle = plugin.buildSubmitRequest({...driver, upstream:{kind:"new_api"}, originTasks:[{...origin,upstreamTaskId:"voice:task_mid"}]});
  assert.equal(middle.method, "POST");
  assert.equal(middle.url, BASE + "/byaiden_heygen/v3/models/audio/voices/task_mid/cleanup");
});

test("a professional voice uses all recordings while photo clones use image media", () => {
  const inlineAudio = { type: "base64", media_type: "audio/wav", data: "UklGRg==" };
  const intent = native.createVoiceClone(json({ mode: "professional", language: "zh", audio: [media, inlineAudio] }));
  assert.deepEqual(plugin.buildSubmitRequest(context(intent)).body, { mode: "professional", language: "zh", audio: [media, inlineAudio] });
  assert.throws(() => native.createVoiceClone(json({ mode: "instant", name: "Readout", audio: [media, media] })), /exactly one/);
  const photo = { type: "base64", media_type: "image/png", data: "iVBORw==" };
  const avatar = native.createAvatarClone(json({ type: "photo", name: "Portrait", file: photo }));
  assert.deepEqual(plugin.buildSubmitRequest(context(avatar)).body, { type: "photo", name: "Portrait", file: photo });
  assert.throws(() => native.createAvatarClone(json({ type: "photo", name: "Portrait", file: inlineAudio })), /image\//);
  assert.throws(() => native.createAvatarClone(json({ type: "photo", name: "Portrait", file: { type: "asset_id", asset_id: "asset_1" } })), /asset_id/);
});

test("the outer gateway uses the inner gateway's task IDs for clone and consent", () => {
  const intent = native.createAvatarClone(json({ type: "digital_twin", name: "Speaker", file: media }));
  const api = { baseUrl: "https://gateway.example", upstream: { kind: "new_api" }, authHeader: "Bearer inner-token" };
  const driver = context(intent, api);
  const request = plugin.buildSubmitRequest(driver);
  assert.equal(request.headers.Authorization, "Bearer inner-token");
  assert.equal(request.url, api.baseUrl + "/byaiden_heygen/v3/avatars");
  const data = { task_id: "task_inner", avatar_item: { id: "look_real", group_id: "group_real", avatar_type: "digital_twin", status: "processing" } };
  const parsed = plugin.parseSubmitResponse(driver, { body: { data } });
  assert.equal(plugin.buildQueryRequest({ ...driver, taskId: parsed.taskId }).url, api.baseUrl + "/byaiden_heygen/v3/avatars/looks/task_inner");
  const consent = native.createAvatarConsent(json({}, { group_id: "task_public" }));
  const bound = context(consent, { ...api, originTasks: [{ taskId: "task_public", upstreamTaskId: parsed.taskId, action: intent.action, status: "SUCCESS", data }] });
  assert.equal(plugin.buildSubmitRequest(bound).url, api.baseUrl + "/byaiden_heygen/v3/avatars/task_inner/consent");
});

test("resource query presenters reject other kinds of task results", () => {
  const wrapped = (data) => ({ task_id: "task_public", status: "SUCCESS", data });
  assert.throws(() => native.avatarCloneGroupStatus({}, wrapped({ id: "video_1", status: "completed" })), /avatar group/);
  assert.throws(() => native.avatarCloneLookStatus({}, wrapped({ voice_id: "voice_1", status: "ACTIVE" })), /avatar look/);
  assert.throws(() => native.voiceCloneStatus({}, wrapped({ id: "look_1", avatar_type: "photo_avatar", default_voice_id: "voice_1" })), /cloned voice/);
});
