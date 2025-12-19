# 📋 Cursor Context: Visual & Juice Upgrade Plan

**Goal:** Transform the current "Abstract Prototype" into the "Atmospheric Horror Shooter" described in the design doc, using pure Canvas API (no external assets).

---

## 1. Lighting System (The "Flashlight" Effect)

**Reference:** The player is exploring a dark office floor.

**Implementation:**
- In `game.js` render loop, after drawing entities, draw a full-screen black rectangle (`rgba(0,0,0,0.85)`).
- Use `ctx.globalCompositeOperation = 'destination-out'` to "cut out" a clear circle around the Player.
- **Dynamic Effect:** Make the light circle flicker slightly (random radius variation) to simulate a dying fluorescent light.

---

## 2. Scavenging Visual Feedback (Risk Amplification)

**Reference:** When stopped (Scavenging), the "Fog" should close in.

**Implementation:**
- When `player.state === SCAVENGING`:
  - Smoothly reduce the "Flashlight Radius" by 30% to make the player feel claustrophobic.
  - Change the progress bar color from Yellow to **Neon Green** (Matrix style).
  - Shake the screen slightly (`camera.shake`) as resources are sucked in.

---

## 3. "Pie King" Boss Animation (Humor)

**Reference:** The Boss uses "Big Pie" AOE attacks.

**Implementation:**
- **Spin:** The Boss entity (Pie Chart) must rotate continuously.
- **Attack:** Instead of standard bullets, the Boss shoots rectangular projectiles.
- **Text:** If possible, draw small text on the projectiles: `"KPI"`, `"DDL"`, `"Q4"`.

---

## 4. UI Theme Overhaul (Retro Corporate)

**Reference:** Windows 98 / Blue Screen of Death aesthetics.

**CSS Update:**
- Change current rounded buttons to **Sharp Rectangles** with bevel borders (`border: 3px outset #ccc`).
- Change Font Family to `'Courier New', monospace` (looks like code/documents).
- **Settlement Screen:** Style it like an "Error Report" dialog box or an Excel Sheet.
- **Text Change:** Rename "Kills" to **"Tickets Resolved"**. Rename "Gold" to **"Overtime Pay"**.

---

## 5. Floor Texture

- Replace the simple wireframe grid with a **"Tile Pattern"**.
- Draw repeating gray squares with slight color variations to look like cheap office carpeting.


