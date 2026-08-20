export const resolveAttachmentUrl = (url) => {
  let cleanUrl = url;
  if (cleanUrl?.startsWith("undefined/")) {
    cleanUrl = cleanUrl.replace("undefined/", "/");
  }

  const backendUrl =
    import.meta.env.VITE_BACKEND_URL || "http://localhost:8000";
  let fileUrl = cleanUrl?.startsWith("http")
    ? cleanUrl
    : `${backendUrl}${cleanUrl}`;

  if (
    fileUrl?.includes("cloudinary.com") &&
    fileUrl?.includes("/raw/upload/")
  ) {
    fileUrl = fileUrl.replace("/upload/", "/upload/fl_attachment/");
  }

  return fileUrl;
};

export const getAttachmentDisplayName = (file, index) =>
  file.originalName || file.url?.split("/").pop() || `Attachment ${index + 1}`;
