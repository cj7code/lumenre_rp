// Helpers shared by the admin editor and the student viewer

export const KIND_META = {
  image: { icon: "image", label: "Image", tone: "bg-info-soft text-info" },
  pdf: { icon: "file", label: "PDF", tone: "bg-bad-soft text-bad" },
  slides: { icon: "slides", label: "PowerPoint", tone: "bg-warm-soft text-warm" },
  doc: { icon: "note", label: "Word", tone: "bg-brand-soft text-brand-strong" },
};

export const fileSize = (bytes = 0) => {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

// Cloudinary "image" resources (images + PDFs) can be forced to download
export const downloadUrl = (a) =>
  a.url.includes("/image/upload/") ? a.url.replace("/image/upload/", "/image/upload/fl_attachment/") : a.url;

// PowerPoint / Word can't render in a plain iframe; Office's public viewer can
export const previewUrl = (a) => {
  if (a.kind === "pdf" || a.kind === "image") return a.url;
  return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(a.url)}`;
};

export const ACCEPT =
  "image/jpeg,image/png,image/webp,image/gif,application/pdf,.ppt,.pptx,.doc,.docx";
