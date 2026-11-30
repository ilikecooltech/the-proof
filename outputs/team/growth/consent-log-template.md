# Consent log: template (Darrell owns the log)

Basis: D-S6 (approved 2026-11-29) and plan §5 guardrails 1-2. Drafted by Dani.

**Where the real log lives:** a private sheet or doc in **Darrell's** own storage. **Not in this repo.** It holds names, handles and DM screenshots (personal data), and `outputs/` could be committed. This file is only the column layout. Nobody but Darrell edits the log. Dani and Theo ask Darrell "is X cleared for P7?" and he checks.

**The rule it enforces:** no name, handle, face, car, build, plate, time or clip of a real person goes into a post until a row here says **yes** for that exact item, channel and post. Being on the community sheet isn't consent (D4). One row per person per post (or per standing consent, see `scope_type`).

---

## Columns

| # | Column | What goes in it | Example |
|---|---|---|---|
| 1 | `consent_id` | Running id | `C-0007` |
| 2 | `requested_on` | Date Darrell asked | `2026-12-14` |
| 3 | `person_ref` | How Darrell identifies them privately (real name or handle). **Never copied into drafts.** | `@example_rs7` |
| 4 | `credit_as` | Exact credit wording they approved, character for character, or `none` (feature without credit) | `@example_rs7` |
| 5 | `role` | `driver` · `tuner` · `ugc_creator` · `sheet_maintainer` · `event_organiser` · `other` | `driver` |
| 6 | `d4_status` | For board drivers: `cleared` · `unclaimed` · `removed` (must match the board; an `unclaimed` driver can't be named on social either) | `cleared` |
| 7 | `adult_confirmed` | `yes` / `no`. If not confirmed as 18+, don't feature them. | `yes` |
| 8 | `asked_via` | `ig_dm` · `fb_message` · `email` · `in_person` · `forum_pm` · `other` | `ig_dm` |
| 9 | `post_ref` | The draft or post it covers: `P7`, `Receipts #3`, `UGC repost`, or `standing` | `P7` |
| 10 | `scope_type` | `single_post` (default) or `standing` (a recurring series; set an expiry) | `single_post` |
| 11 | `ok_name` | `yes` / `no` (real name) | `no` |
| 12 | `ok_handle` | `yes` / `no` (their social handle / tag) | `yes` |
| 13 | `ok_face` | `yes` / `no` | `no` |
| 14 | `ok_car_photo` | `yes` / `no` | `yes` |
| 15 | `ok_plate_vin` | `yes` / `no`. **Default no:** plates and VINs are blurred unless this says yes. | `no` |
| 16 | `ok_build_details` | `yes` / `no` / `partial: …` (turbo, fuel, trans, mods) | `partial: no tuner map details` |
| 17 | `ok_time_and_evidence` | `yes` / `no`: their time, label and the Dragy screenshot or log | `yes` |
| 18 | `ok_their_media` | `yes` / `no`: reposting their own photo, clip or screenshot (UGC) | `yes` |
| 19 | `media_creator_credit` | Who made the media, if not the person (a photographer, friend). That creator needs their own row. | `@example_photo (C-0008)` |
| 20 | `ok_tag_tuner` | `yes` / `no`: the person agrees to the tuner being tagged | `yes` |
| 21 | `tuner_consent_id` | If a tuner is tagged or featured, the tuner's own consent row | `C-0009` |
| 22 | `channels_ok` | Where it may go: `ig` `fb` `threads` `x` `youtube` `tiktok` `reddit` `forum` `all_brand` | `ig fb threads` |
| 23 | `ok_collab_post` | `yes` / `no`: an IG Collab post on their account | `no` |
| 24 | `conditions` | Anything they asked for: "no location", "post after the 20th", "don't mention the trans" | `no location` |
| 25 | `consent_quote` | Their exact words agreeing (paste from the DM) | "Yeah go for it, tag me but leave the plate off" |
| 26 | `evidence_file` | File name / location of the screenshot of the consent message (in Darrell's private storage) | `consent/C-0007.png` |
| 27 | `consented_on` | Date they said yes | `2026-12-15` |
| 28 | `expires_on` | For `standing` consent, a re-ask date (suggest 6 months). For single posts, blank. | |
| 29 | `published_url` | Link(s) to the live post(s) | |
| 30 | `published_on` | Date posted | |
| 31 | `withdrawn_on` | Date they asked to remove or change it | |
| 32 | `removed_on` | Date removed everywhere. **Target: within 24 h** of `withdrawn_on`, including cross-posts and any pinned or story highlights. | |
| 33 | `notes` | Anything else | |

## Status at a glance (derived, or filled by hand)
`status` = `asked` (no reply) · `declined` · `cleared` · `published` · `withdrawn` · `removed` · `expired`.
**A "no reply" is a no.** Never post on silence, and never re-ask more than once.

## The ask (wording Darrell can adapt; it covers every column above)
> "Hi, it's Darrell from The Proof. We'd like to feature your [time / car / clip] in a post on [channels]. It would show [time + Dragy label / car photo / build: …]. We'd credit you as [@handle / first name / not at all, your call]. Plates and VINs blurred. Want us to tag your tuner? Nothing's paid either way, and you can ask us to take it down any time and we'll do it within a day. OK to post?"

- Send it from the brand account or Darrell's own, never from anyone else's (D-S3).
- Offer no incentive for saying yes (D5 = A: nothing changes hands).

## Pre-publish check (Darrell, 1 minute per post)
- [ ] Every person, car and clip in the post has a `cleared` row for **this** `post_ref` (or valid `standing` consent).
- [ ] Each item shown (name, face, plate, build, time) is `yes` in its column.
- [ ] The channel is in `channels_ok`.
- [ ] Credit wording matches `credit_as` exactly.
- [ ] Any tagged tuner has their own `cleared` row.
- [ ] `d4_status` matches what the board shows today.
