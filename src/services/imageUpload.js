// Compresses gallery/camera image file to a lightweight JPEG Data URL for Firebase RTDB storage
export const compressImageFile = (file, maxWidth = 640, quality = 0.72) => {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('फोटो निवडलेला नाही.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('फोटो वाचताना त्रुटी आली.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('वैध इमेज फाईल निवडा.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
};
