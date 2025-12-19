# 📋 Visual and MMO Overhaul Plan

**Priority Goal:** Fix the "Flat 2D" look and the "Lonely Single-player" feel. The game must look like Soul Knight (2.5D) and feel like a Co-op MMO.

---

## 1. The 2.5D Rendering Fix (Crucial)

**Problem:** The current render is flat. Walls and characters have no height.

**Solution:** Implement "Fake 3D Extrusion" in the Canvas 2D loop.

### A. Wall Rendering (The "Block" Logic):

- **DO NOT** just draw a rectangle at (x, y).
- **Step 1 (Front Face):** Draw a **Darker Rectangle** at (x, y) with height `BLOCK_HEIGHT` (e.g., 40px). This represents the vertical wall facing the player.
- **Step 2 (Top Face):** Draw a **Lighter Rectangle** at (x, y - BLOCK_HEIGHT). This represents the roof of the wall.
- **Result:** This creates an immediate illusion of depth/height.

### B. Entity Rendering (The "Paper Cutout" Logic):

- **Shadow:** Draw a semi-transparent black ellipse at the entity's foot position (x, y). This grounds them to the floor.
- **Sprite Offset:** Draw the actual character sprite (Body + Head) at (x, y - 15px).
- **Effect:** The character looks like they are standing on the floor, not sliding in it.

### Sprite Detail:

- Add a **"Tie"** and **"ID Card"** to the Player sprite to reinforce the office theme.
- Add **"Messy Hair"** lines to the Zombie sprite.

---

## 2. The "Fake MMO" Atmosphere (Social Proof)

**Problem:** The game feels empty.

**Solution:** Flood the UI with "Fake Social Activity".

### A. World Chat (The "Marquee"):

- Add a scrolling text area at the bottom left.
- **System Messages:**
  - `"Player [DragonSlayer] just unboxed [Golden Keyboard]!"`
  - `"System: Market crash imminent. Sell your stocks!"`
  - `"Player [Intern_99] was fired (died) on Floor 4."`

### B. Squad UI & Teammate Identity:

- **Overhead UI:** Every entity (Player and Teammate) MUST have:
  - **Name Tag:** (e.g., "YOU", "Lvl.5 Manager").
  - **Health Bar:** A tiny green bar floating above their head.
- **Teammate Behavior:**
  - The AI Teammate should occasionally spawn a **"Chat Bubble"** saying things like: `"Cover me!"`, `"Lagging..."`, or `"Nice loot!"`.
  - Visual differentiation: Player = White Shirt; Teammate = Blue Shirt.

---

## Implementation Checklist

- [ ] Wall extrusion (Front Face + Top Face)
- [ ] Entity shadow ellipse
- [ ] Entity Y-offset (standing up)
- [ ] Overhead name tags
- [ ] Overhead HP bars
- [ ] World chat system
- [ ] Teammate chat bubbles
- [ ] Enhanced player/enemy sprites


