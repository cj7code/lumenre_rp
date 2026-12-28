/**
 * Notes API, mounted at /api/notes
 *   Students: list + read published notes
 *   Admins:   create, edit, publish, delete, upload files
 */
const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");
const { singleFile } = require("../middleware/noteUpload");
const c = require("../controllers/noteController");

const admin = [protect, authorize("admin")];

// Admin-only routes first so they are not captured by "/:id"
router.get("/stats", ...admin, c.stats);
router.post("/upload", ...admin, singleFile, c.uploadFile);
router.post("/upload/discard", ...admin, c.discardUpload);

router.get("/", protect, c.listNotes);
router.get("/:id", protect, c.getNote);

router.post("/", ...admin, c.createNote);
router.put("/:id", ...admin, c.updateNote);
router.patch("/:id/publish", ...admin, c.publishNote);
router.delete("/:id", ...admin, c.deleteNote);

module.exports = router;
