import { test } from "node:test";
import assert from "node:assert/strict";
import * as plugin from "../plugin.js";

const model = "heygen-hyperframes";
const action = "hyperframes_render";
const path = "/v3/hyperframes/renders";
const project = { type: "url", url: "https://cdn.example/project.zip" };
const baseUrl = "https://api.heygen.com";
const apiKey = "hg-test";

function route(method, routePath) {
  const spec = plugin.meta.routes.find((entry) => entry.method === method && entry.path === routePath);
  assert.ok(spec, method + " " + routePath + " is registered");
  return spec;
}

function intent(body) {
  return plugin.native[route("POST", path).decode]({ body: { kind: "json", value: body } });
}

function context(extra) {
  return {
    action, model, upstreamModel: model, baseUrl, apiKey,
    authHeader: "Bearer " + apiKey, upstream: { kind: "vendor" },
    publicTaskId: "task_public", taskId: "rnd_vendor", ...extra,
  };
}

test("HyperFrames submits a ZIP composition to HeyGen and preserves documented options", () => {
  const body = {
    project, fps: "30000/1001", quality: "high", format: "mp4", crf: 19,
    max_bitrate: "40M", buffer_size: "80M", resolution: "4k", aspect_ratio: "9:16",
    composition: "compositions/main.html", strict_variables: true, variables: { theme: { dark: true } },
    title: "Product tour", reverse_session_id: "rvs_d9a98fc4-aeee-48dc-99cd-059a15d2db91",
  };
  const decoded = intent(body);
  assert.equal(decoded.model, model);
  assert.equal(decoded.action, action);
  const ctx = context({ requestBody: decoded.requestBody });
  const request = plugin.buildSubmitRequest(ctx);
  assert.equal(request.url, baseUrl + path);
  assert.equal(request.headers["X-Api-Key"], apiKey);
  assert.equal(request.headers["Idempotency-Key"], "task_public");
  assert.deepEqual(request.body, body);
  const reply = plugin.parseSubmitResponse(ctx, {
    statusCode: 202, headers: {}, body: { data: { render_id: "rnd_vendor" } },
  });
  assert.equal(reply.taskId, "rnd_vendor");
  const created = plugin.native[route("POST", path).render]({}, { task_id: "task_public", data: reply.taskData });
  assert.equal(created.data.render_id, "task_public");
});

test("HyperFrames forwards inline ZIP and supports the WEBM CRF limit", () => {
  const project = { type: "base64", media_type: "application/zip", data: "UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==" };
  const body = { project, format: "webm", crf: 63, fps: 240 };
  const ctx = context({ requestBody: intent(body).requestBody });
  const request = plugin.buildSubmitRequest(ctx);
  assert.deepEqual(request.body, body);
  assert.deepEqual(plugin.extractUsage(ctx), {
    seconds: 300, resolution: "1080p", frame_rate: "above_60",
  });
});

test("HyperFrames rejects malformed inputs and shared-account assets", () => {
  for (const [body, error] of [
    [{}, /project/],
    [{ project: { type: "asset_id", asset_id: "owner_asset" } }, /asset_id/],
    [{ project: { type: "url", url: "file:///project.zip" } }, /http/],
    [{ project: { type: "base64", media_type: "application/zip", data: "!!" } }, /base64/],
    [{ project, fps: 29.97 }, /fps/],
    [{ project, fps: "25/1" }, /fps/],
    [{ project, crf: 52 }, /crf/],
    [{ project, format: "webm", max_bitrate: "20M" }, /max_bitrate/],
    [{ project, buffer_size: "40M" }, /max_bitrate/],
    [{ project, aspect_ratio: "4:5", resolution: "4k" }, /1080p/],
    [{ project, composition: "../index.html" }, /composition/],
    [{ project, variables: ["x"] }, /variables/],
    [{ project, callback_url: "https://example.com/webhook" }, /callback_url/],
  ]) assert.throws(() => intent(body), error);
});

const completed = {
  data: {
    render_id: "rnd_vendor", status: "completed", title: "Product tour", format: "mov",
    video_url: "https://cdn.example/render?sig=temporary", thumbnail_url: "https://cdn.example/frame.png?sig=temporary",
    duration: 3.5, fps: 30, fps_exact: "30000/1001", reference_background: { kind: "solid", rgb: [0, 1, 2] },
  },
};

test("HyperFrames polls by upstream render ID and maps terminal states", () => {
  const query = plugin.buildQueryRequest(context());
  assert.equal(query.url, baseUrl + path + "/rnd_vendor");
  assert.equal(query.method, "GET");
  const parse = (data) => plugin.parseTaskResult(context(), { data }, { status: 200, headers: {} });
  assert.equal(parse({ status: "queued" }).status, "QUEUED");
  assert.equal(parse({ status: "rendering" }).status, "IN_PROGRESS");
  assert.deepEqual(parse(completed.data), { status: "SUCCESS", progress: "100%" });
  assert.equal(parse({ status: "completed" }).status, "FAILURE");
  assert.deepEqual(parse({ status: "failed", failure_code: "VARIABLES_INVALID", failure_message: "Invalid variable" }), {
    status: "FAILURE", reason: "Invalid variable (VARIABLES_INVALID)",
  });
  assert.equal(parse({ status: "future" }).status, "UNKNOWN");
});

test("HyperFrames returns signed MOV and thumbnail URLs with separate gateway downloads", () => {
  const task = { task_id: "task_public", status: "SUCCESS", model, upstreamModel: model, action, data: completed };
  assert.deepEqual(plugin.listArtifacts(task), [
    { key: "video", type: "video", mimeType: "video/quicktime" },
    { key: "thumbnail", type: "image", mimeType: "image/png" },
  ]);
  const get = route("GET", path + "/:render_id");
  assert.equal(get.taskIdParam, "render_id");
  const artifacts = { video: { url: "https://gateway.example/video" }, thumbnail: { url: "https://gateway.example/thumb" } };
  const { data } = plugin.native[get.render]({ artifacts }, task);
  assert.equal(data.render_id, "task_public");
  assert.equal(data.video_url, completed.data.video_url);
  assert.equal(data.heygen_video_url, completed.data.video_url);
  assert.equal(data.thumbnail_url, completed.data.thumbnail_url);
  assert.equal(data.gateway_video_url, artifacts.video.url);
  assert.equal(data.gateway_thumbnail_url, artifacts.thumbnail.url);
  assert.equal(data.fps_exact, "30000/1001");
  assert.deepEqual(data.reference_background, { kind: "solid", rgb: [0, 1, 2] });
});

test("only successful native video and render queries return direct media", () => {
  for (const render of [plugin.native.videoStatus, plugin.native.hyperframesStatus]) {
    const task = { task_id: "task_pub", status: "SUCCESS", data: completed };
    assert.equal(render({}, task).data.video_url, completed.data.video_url);
    for (const status of ["IN_PROGRESS", "FAILURE"]) {
      const reply = render({}, { ...task, status }).data;
      for (const key of ["video_url", "thumbnail_url", "heygen_video_url", "heygen_thumbnail_url"]) {
        assert.equal(reply[key], undefined);
      }
    }
    const gateway = "https://outer.example/video";
    for (const url of ["http://cdn.example/file", "https://user:pass@cdn.example/file", "https://middle.example/v1/tasks/task_mid/artifacts/video/content?access=x"]) {
      const data = { ...completed.data, video_url: url };
      const result = render({ artifacts: { video: { url: gateway } } }, { ...task, data: { data } }).data;
      assert.equal(result.video_url, gateway);
      assert.equal(result.heygen_video_url, undefined);
    }
  }
});

test("HyperFrames can submit and poll through a second New API gateway", () => {
  const ctx = context({
    baseUrl: "https://middle.example", upstream: { kind: "new_api" },
    requestBody: intent({ project }).requestBody,
  });
  const request = plugin.buildSubmitRequest(ctx);
  assert.equal(request.url, "https://middle.example/byaiden_heygen" + path);
  assert.equal(request.headers.Authorization, "Bearer " + apiKey);
  assert.equal(request.headers["X-Api-Key"], undefined);
  assert.equal(request.body.model, model);
  assert.equal(plugin.buildQueryRequest(ctx).url, request.url + "/rnd_vendor");
});

test("HyperFrames refreshes the signed download and leaves it credentialless", (t) => {
  const freshURL = "https://cdn.example/render?sig=fresh";
  const expectedQuery = baseUrl + path + "/rnd_vendor";
  const fetch = t.mock.fn(() => ({ status: 200, body: { data: { ...completed.data, video_url: freshURL } } }));
  globalThis.utils = { fetch };
  t.after(() => { delete globalThis.utils; });
  const content = plugin.buildContentRequest(context({
    upstreamTaskId: "rnd_vendor", artifactKey: "video", clientRequest: { method: "HEAD" }, data: completed,
  }));
  assert.equal(fetch.mock.calls[0].arguments[0].url, expectedQuery);
  assert.deepEqual(content, { url: freshURL, method: "HEAD", credentialless: true });
});
