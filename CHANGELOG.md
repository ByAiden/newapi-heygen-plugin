---
changelogVersion: 1
plugin: "byaiden_heygen"
version: "1.5.0"
locale: "en"
translations:
  zh-CN: CHANGELOG.zh-CN.md
---
# Changelog

## [1.5.0]

- Added signed voice previews and owner-bound cleanup of explicitly temporary instant voices. Existing clones are not eligible.

## [1.4.1]

- Completed native video and HyperFrames queries prefer signed HeyGen video and thumbnail URLs. Gateway downloads remain separate fallbacks. Public task IDs and usage accounting are unchanged.

## [1.3.0]

### Added

- HeyGen Image 1: model `heygen-image-1` makes 1 to 5 photos of one person in a new scene from 1 to 5 `identity_images` plus a `prompt` (up to 16,000 characters), one `reference_images` entry, or both. It is served on HeyGen's `POST /v3/models/images`, polled at `GET /v3/models/images/{generation_id}`, with `aspect_ratio`, `num_images` and `seed`.
- The OpenAI Images API (`POST /v1/images/generations` and `POST /v1/images/edits`, JSON or multipart) for `heygen-image-1`: `n` sets the image count, `size` the nearest aspect ratio, and image files or URLs are the photos of the person.
- The usage fact `image_count` ("Image generation unit price"): a request reserves the images it asks for and settles on the images HeyGen delivers. The README has the price expression at HeyGen's $0.28 per image, which shows as a price table.
- Image submissions send the gateway task id as HeyGen's `Idempotency-Key`, so a resent submission does not start a second paid job.

### Changed

- A HeyGen job reported as `cancelled` now fails the task (and refunds it) instead of being left in an unknown state.
- The README states that every HeyGen call the plugin makes is a v3 operation; HeyGen's v1 and v2 APIs passed their October 31, 2026 shutdown, and the plugin used none of them, so nothing had to move.
