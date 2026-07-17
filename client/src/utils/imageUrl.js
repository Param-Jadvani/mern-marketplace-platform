const API_URL = import.meta.env.VITE_API_URL || "";

export const getImageUrl = (image) => {
  if (!image || image === "No picture uploaded" || image === "No profile picture uploaded") {
    return "";
  }
  if (/^https?:\/\//i.test(image)) {
    return image;
  }
  return `${API_URL}/${image}`;
};
