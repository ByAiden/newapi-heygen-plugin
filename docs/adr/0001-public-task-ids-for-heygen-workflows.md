# 用公开任务 ID 串联 HeyGen 操作

`POST /v3/video-agents` 创建首轮，后续 `POST /v3/video-agents/{session_id}` 以最近一轮的公开任务 ID 标识来源任务，每次提交都返回新的公开任务 ID，供 `GET /v3/video-agents/{session_id}` 查询对应轮次。等待澄清或草稿审核可以结束当前任务，实际渲染出视频的轮次提供下载地址。

续接会话和提交形象授权都通过 `originTaskIds` 解析来源任务，复用 New API 的用户所有权校验和渠道绑定。插件使用来源轮次的 HeyGen 会话 ID 继续对话，从调用用户已完成的形象克隆任务读取授权目标。每个承载这些操作的渠道使用同一个 HeyGen 账号，以便后续请求在同一个上游资源范围内执行。
