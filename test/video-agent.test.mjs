import assert from "node:assert/strict";
import { test } from "node:test";
import * as plugin from "../plugin.js";

const vendor = {
  baseUrl: "https://api.heygen.com",
  apiKey: "key",
  publicTaskId: "task_new",
};
const model = "heygen-video-agent";
const review = {
  session_id: "session_1",
  status: "reviewing",
  messages: [{ role: "model", content: "Approve?", created_at: 20 }],
};

function input(value, params = {}) {
  return { params, body: { kind: "json", value } };
}

function submit(intent, extra) {
  return { ...vendor, ...extra, model: intent.model, action: intent.action, requestBody: intent.requestBody };
}

test("a chat session ends its first turn at review and can be continued by its owner", () => {
  const start = submit(plugin.native.createAgent(input({ prompt: "Prepare a short introduction", mode: "chat" })));
  const request = plugin.buildSubmitRequest(start);
  assert.equal(request.url, vendor.baseUrl + "/v3/video-agents");
  assert.equal(request.body.visibility, "private");
  assert.equal(request.body.mode, "chat");
  const created = plugin.parseSubmitResponse(start, { body: { data: { session_id: "session_1", status: "thinking" } } });
  const poll = { ...vendor, model, ...created };
  assert.equal(plugin.buildQueryRequest(poll).url, vendor.baseUrl + "/v3/video-agents/session_1");
  const checkpoint = plugin.parseTaskResult(poll, { data: review });
  assert.equal(checkpoint.status, "SUCCESS");
  assert.deepEqual(plugin.extractUsageOnComplete(poll, checkpoint, review), { seconds: 0 });
  assert.deepEqual(plugin.native.agentStatus({}, { task_id: "task_a", status: "SUCCESS", data: review }).data, {
    session_id: "task_a", status: "reviewing", turn_complete: true, messages: review.messages,
  });

  const intent = plugin.native.sendAgentMessage(input({ message: "Approve the storyboard" }, { session_id: "task_a" }));
  assert.deepEqual(intent.originTaskIds, ["task_a"]);
  assert.throws(() => plugin.buildSubmitRequest(submit(intent)), /owned chat turn/);
  const origin = { taskId: "task_a", upstreamTaskId: created.taskId, action: "agent_create", status: "SUCCESS", data: review };
  const reply = submit(intent, { originTasks: [origin] });
  assert.deepEqual(plugin.buildSubmitRequest(reply).body, { message: "Approve the storyboard" });
  assert.equal(plugin.buildSubmitRequest(reply).url, vendor.baseUrl + "/v3/video-agents/session_1");
  assert.equal(plugin.buildSubmitRequest(reply).headers["Idempotency-Key"], "task_new");
  assert.throws(() => plugin.buildSubmitRequest(submit(intent, { originTasks: [{ ...origin, status: "IN_PROGRESS" }] })), /owned chat turn/);
  const accepted = plugin.parseSubmitResponse(reply, { body: { data: { session_id: "session_1", run_id: "run_2" } } });
  const next = { ...poll, ...accepted, action: "agent_message" };
  assert.equal(plugin.parseTaskResult(next, review).status, "IN_PROGRESS");
  const userEcho = { ...review, messages: [{ role: "user", content: "Approve the storyboard", created_at: 25 }, ...review.messages] };
  assert.equal(plugin.parseTaskResult(next, userEcho).status, "IN_PROGRESS");
  const anotherQuestion = { ...review, status: "waiting_for_input", messages: [{ role: "model", content: "Which voice?", created_at: 30 }] };
  assert.equal(plugin.parseTaskResult(next, anotherQuestion).status, "SUCCESS");
});

test("a completed Agent turn follows the video ID and refreshes the download", () => {
  const polls = [];
  globalThis.utils = { fetch(request) {
    polls.push(request);
    return { status: 200, body: { data: { status: "completed", duration: 13.2, video_url: "https://files.heygen.ai/video.mp4" } } };
  } };
  const data = { ...review, status: "completed", video_id: "vid_final" };
  const ctx = { ...vendor, model, taskId: "agent-chat:session_1", state: { chat: true } };
  const result = plugin.parseTaskResult(ctx, data);
  assert.equal(result.status, "SUCCESS");
  assert.equal(polls[0].url, vendor.baseUrl + "/v3/videos/vid_final");
  assert.deepEqual(plugin.extractUsageOnComplete(ctx, { status: "SUCCESS", plugin_state: result.state }, data), { seconds: 14 });
  const task = { action: "agent_create", data, state: result.state, status: "SUCCESS" };
  assert.deepEqual(plugin.listArtifacts(task), [{ key: "video", type: "video", mimeType: "video/mp4" }]);
  assert.deepEqual(plugin.buildContentRequest({
    ...ctx, ...task, upstreamTaskId: ctx.taskId, artifactKey: "video", clientRequest: { method: "GET" },
  }), { url: "https://files.heygen.ai/video.mp4", method: "GET", credentialless: true });
  assert.equal(polls[1].url, vendor.baseUrl + "/v3/videos/vid_final");
});

test("OpenAI video renderer exposes HeyGen details and preserves gateway ID ownership", () => {
  const render = plugin.protocols.openai_video.render;
  assert.deepEqual(render({}, { task_id: "task_new", data: { video_id: "vendor_1", status: "waiting" } }), {
    object: "video", video_id: "vendor_1",
  });
  const data = {
    id: "task_old",
    status: "completed",
    video_url: "https://files.heygen.ai/video.mp4",
    video_page_url: "https://app.heygen.com/videos/vendor_1",
  };
  assert.deepEqual(render({}, { task_id: "task_old", data }), {
    object: "video", video_id: "vendor_1", video_url: data.video_url, video_page_url: data.video_page_url,
  });
  const sharePage = "https://app.heygen.com/video/share_token";
  assert.deepEqual(render({}, { task_id: "task_old", data: { ...data, video_page_url: sharePage } }), {
    object: "video", video_url: data.video_url, video_page_url: sharePage,
  });
  assert.deepEqual(render({}, { task_id: "task_new", data: { ...data, id: "vendor_1", video_page_url: sharePage } }), {
    object: "video", video_id: "vendor_1", video_url: data.video_url, video_page_url: sharePage,
  });
  assert.deepEqual(render({}, { task_id: "task_outer", data: { id: "task_middle", video_url: "https://gateway.example/download" } }), {
    object: "video",
  });
});
