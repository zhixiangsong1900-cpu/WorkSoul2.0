# 📋 Architectural Pivot Plan

**Goal:** Pivot the current 2D single-player demo into a "2.5D Squad-Based Extraction Shooter" to align with the original Game Design Document (GDD).

---

## 1. Visual Overhaul: The 2.5D Perspective (Fake 3D)

**Current Problem:** The game looks like a flat 2D plane (Top-down view).

**Target Look:** "Enter the Gungeon" / "Soul Knight" style (2.5D Isometric-ish).

### Technical Implementation (Canvas 2D):

#### Y-Sorting (Depth Buffer):
- Entities must be rendered in order of their Y-coordinate.
- Entities "higher" on screen (lower Y) are drawn first; entities "lower" on screen (higher Y) are drawn last.
- This allows the player to stand "in front of" or "behind" enemies/walls.

#### Wall Projection:
- Instead of flat grid lines, Walls need a **"Front Face"** and a **"Top Face"**.
- **Logic:** Draw the top rectangle. Then draw a darker rectangle extending downwards from the bottom edge to simulate height.

#### Entity Perspective:
- Entities (Player/Enemies) should cast a **Shadow Blob** (black ellipse) at their feet to ground them.
- Sprite rendering should be **offset slightly upwards** from the collider position to simulate standing on the floor, not in it.

---

## 2. Gameplay Evolution: The "Squad" System (Simulated MMO)

**Current Problem:** The game feels like a lonely single-player survivor game. The GDD promises "Teamwork" and "Class Synergy".

**Target Experience:** A 3-man squad clearing the floor.

### Technical Implementation (AI Teammates):

#### The "Ghost" Teammate (Bot):
- Instantiate an AI entity (e.g., `TeammateBot`) that follows the player.
- **Behavior:** It uses a NavMesh (or simple distance tracking) to stay near the player but engages enemies automatically.
- **Visual Distinction:** Give it a different color (e.g., Blue Tie vs Red Tie) or prop (Shield).
- **Why:** This simulates the "Tank" (Back-pot Man) or "Support" (Fish Toucher) mentioned in the GDD.

#### Revive Mechanic (The Interaction):
- When the Teammate HP hits 0, they turn into a **"Resignation Letter"** (Tombstone).
- The Player must use the core mechanics: **STOP MOVING** near the tombstone to revive them (progress bar fills up).
- This reinforces the **"Stop to Interact"** loop.

---

## 3. Loop Evolution: The "Economy" Feel

- **Loot persistence:** Instead of just "Current Gold", show a UI notification: `"Market Value: $500 - Transferring to Cayman Islands Account..."` upon extraction.

---

## Implementation Priority

1. ✅ Y-Sorting render loop
2. ✅ 3D Wall blocks (front face + top face)
3. ✅ Shadow blobs under characters
4. ✅ TeammateEntity (AI follower)
5. ✅ Revive mechanic (stop to revive)


