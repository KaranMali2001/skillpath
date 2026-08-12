# Submission

**Live Framer link:** https://sleepy-interfaces-077899.framer.app
**Code (repo):** https://github.com/KaranMali2001/skillpath
**Code (gist of the component):** https://gist.github.com/KaranMali2001/40d27de58c6c23984ef1e3ba3836ad73
**AI used:** Claude — chat link: _<paste the shared conversation link here>_

---

## Note (~190 words)

**What I'd fix with two more days.** The region endpoint flips on every call, so a refresh can flip
your currency mid-session — I'd cache the last-known country and only re-fetch on a real change, so
pricing stays stable. The retry budget is a fixed 3 attempts with linear backoff; I'd make it
configurable and add a quiet "retrying…" hint so the wait never reads as a hang. I'd also add a
category filter and per-course images.

**Where I got stuck.** Framer code components can't use Tailwind or external CSS, so the whole thing
is inline styles plus one injected `<style>` tag. Getting the *same* file to run locally (Vite) and
in Framer needed an import shim + alias.

**What I'm not happy with.** Search, sort and currency all run client-side over a small array —
fine here, wrong at scale. And the muted-gray-on-black text is borderline for AA contrast; I'd
re-check it.

**AI.** Claude wrote the first fetch + state scaffold. I rewrote the retry/abort logic, decided the
INR region-fallback behaviour, and owned the currency math and every styling choice.

---

## Checklist for the email

- [ ] Published Framer link (above)
- [ ] Code — make this repo public (or a Gist of `src/components/CoursesSection.tsx`)
- [ ] This note (≤200 words)
- [ ] Which AI you used
- [ ] Shared link to the actual chat
