---
name: Feedback endpoint usage
description: How thumbs-up/down map to the existing /feedback/ endpoint schema
---

The backend `POST /feedback/` schema accepts: `{input_text, output_text, user_correction, issue_category}`.

**Thumbs Up (positive):** Submit with `issue_category: "positive"`, `user_correction: "Correct translation"`. No backend schema change needed.

**Thumbs Down (report mistake):** Opens FeedbackModal where the user types a correction and selects a category.

**Why:** Avoids a backend migration for a simple UX signal. The `issue_category` field acts as the rating discriminator.

**How to apply:** If a `rating` field is added to the DB later, migrate existing `issue_category == "positive"` rows to `rating = 1`.
