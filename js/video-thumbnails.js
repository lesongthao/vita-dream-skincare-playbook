/** Chỉ dựng hình tĩnh trong nút. Trình phát có điều khiển nằm ở khung xem chính. */
const frameCache = new Map();

function readFirstFrame(src) {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    const finish = () => {
      video.onloadeddata = null;
      video.onerror = null;
      video.removeAttribute("src");
      video.load();
    };
    video.onloadeddata = () => {
      try {
        const frame = document.createElement("canvas");
        frame.width = 180;
        frame.height = Math.round(frame.width * video.videoHeight / video.videoWidth);
        frame.getContext("2d").drawImage(video, 0, 0, frame.width, frame.height);
        resolve(frame);
      } catch (error) {
        reject(error);
      } finally {
        finish();
      }
    };
    video.onerror = () => {
      reject(video.error);
      finish();
    };
    video.src = src;
  });
}

export function mountVideoThumbnails(host) {
  host.querySelectorAll("canvas[data-video-frame]").forEach(async (canvas) => {
    const src = canvas.dataset.videoFrame;
    if (!frameCache.has(src)) frameCache.set(src, readFirstFrame(src));
    try {
      const frame = await frameCache.get(src);
      if (!canvas.isConnected) return;
      canvas.getContext("2d").drawImage(frame, 0, 0, canvas.width, canvas.height);
      canvas.dataset.ready = "true";
    } catch {
      frameCache.delete(src);
      const notice = document.createElement("span");
      notice.textContent = "Chọn để xem video";
      canvas.replaceWith(notice);
    }
  });
}
