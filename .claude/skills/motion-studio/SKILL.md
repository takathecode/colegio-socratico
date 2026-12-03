---
name: motion-studio
description: Standards, rendering contract, visual guidelines, sound design rules, and iterative quality-control loop for creating programmatic motion graphics videos via code. Use whenever creating, editing, or rendering animated videos, reels, or motion graphics scripts.
---

# Motion studio rules

## Render contract
- Every film is a pure function of time: `window.seek(t)` paints frame `t` deterministically.
- No CSS transitions, no `setTimeout`, no `requestAnimationFrame` in render mode, and no state carried between frames. Seeded noise only (`mulberry32`), never `Math.random()`.
- Render with `node render.mjs`, encode H.264 `yuv420p`, CRF 16.

## Look
- Banned defaults: centered title on gradient, everything fading in, corner labels and frame borders, glow on UI chrome, generic particle fields.
- Typography & Color: One display face, one UI face. One accent color unless the brief says otherwise.
- Pacing: Every 2 to 4 seconds something new must happen on screen.

## Sound
- Score and SFX are synthesized in code unless an audio track is supplied.
- Place hits on the measured beat grid (`beats.json`). Target loudness: `-14 LUFS`.

## Loop before you show me anything
1. Render one frame per beat as a contact sheet image (e.g., `contact_sheet.png`) and **LOOK** at it using your vision/file-reading tool.
2. Score it `1–10` across all six criteria:
   - Hook in first 2s
   - Readability at phone size
   - Motion quality
   - Variety
   - Brand accuracy
   - Sound sync
3. Fix the 3 worst problems. Repeat the contact sheet render and evaluation loop until every single score is `8+`.
4. Only then execute the full video render.
