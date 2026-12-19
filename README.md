# Nhẹ Buông Conan: learn a dance with AI

**Live demo:** https://namhuynh208.github.io/tiktokdance-hub/ (webcam required)

A web app that teaches a short dance routine and scores your moves through the webcam. Pose recognition runs entirely in the browser with **MediaPipe Pose Landmarker** and a small custom-trained neural network. The interface is in Vietnamese.

## Features

1. **Practice**: go through the 20 steps in order. The AI must see you **go from the previous move into this one** within the time limit before you pass the step.
2. **Move check**: dance to the music. If you miss a move, or stay in the "Other" class too long, it reports the mistake at that move and stops.
3. **Dance challenge**: dance the whole routine for a score and save it to the online leaderboard.

## How pose recognition works

1. **MediaPipe Pose Landmarker** finds 33 body landmarks in each webcam frame.
2. The nose, shoulders, elbows and wrists are measured **relative to the midpoint of the shoulders and divided by shoulder width**. Standing higher or lower, left or right, near or far from the camera therefore gives the same result.
3. A small network (14 → 64 → 8) in `model/pose_mlp.json` classifies the pose into 7 dance moves plus `Khac` (other). It was trained on photos collected for this project, plus mirrored copies with the left and right labels swapped.
4. `js/engine.js` checks that the poses happen in the right order and at the right time.

Video frames are processed on the device and never uploaded. The training photos are not in this repository because they show real people.

**Tech stack:** HTML, CSS and vanilla JavaScript (no build step), MediaPipe Tasks Vision, Supabase, GitHub Pages.

## Run locally

Webcams work only on `localhost` or HTTPS, so run a server instead of opening the file directly:

```powershell
python -m http.server 8000
```

- http://localhost:8000: the normal app.
- http://localhost:8000/?mock: no webcam needed. Click **Bật camera** (Turn on camera) and use the **number keys** to simulate poses.

Run the tests:

```powershell
node tests/engine.test.js
```

## Structure

```
index.html          page markup
css/style.css
js/config.js        all settings (class names, timings, Supabase)
js/engine.js        move sequence and timing logic (tested)
js/pose.js          camera + MediaPipe Pose Landmarker + pose classifier (+ ?mock simulation)
js/app.js           the three parts of the app
model/pose_mlp.json trained pose classifier
assets/             tutorial.mp4 (sample video) + music.mp3
supabase.sql        creates the leaderboard table
```

## Configuration

Everything is in `js/config.js`:

- `NEUTRAL`, `OTHER`, `steps[].label`: class names, which must match `classes` in `model/pose_mlp.json`. A mismatch shows a yellow warning below the camera.
- `steps[].name`: the Vietnamese display name.
- `steps[].video`: `[start second, end second]` of each move in `assets/tutorial.mp4`.
- `steps[].t`: when the pose must be reached in `assets/music.mp3`. To measure it, open http://localhost:8000/?mark, go to tab **2. Check động tác** (Move check), play the music and press **Space** at each move.
- Difficulty: `threshold`, `holdMs`, `transitionMs`, `windowBefore`, `windowAfter`, `otherMaxMs`.

### Leaderboard (Supabase)

1. Create a project at https://supabase.com.
2. Open **SQL Editor**, paste the contents of `supabase.sql` and click **Run**.
3. Copy the **Project URL** and the **anon / publishable** key into `supabase.url` and `supabase.anonKey`. This key may be public; **never** use the `service_role` / `secret` key.

Leave these values empty to turn the leaderboard off.
