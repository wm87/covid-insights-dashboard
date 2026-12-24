const MARGIN = 0.035;

/** Offers the current picture as a file, with a caption so that it still makes sense elsewhere. */
export function savePicture(source: HTMLCanvasElement, title: string, caption: string): void {
  const picture = document.createElement("canvas");
  picture.width = source.width;
  picture.height = source.height;
  const context = picture.getContext("2d");
  if (!context) return;
  const { width, height } = picture;
  const size = Math.max(18, Math.min(width, height) * 0.04);
  context.fillStyle = "#070b1a";
  context.fillRect(0, 0, width, height);
  context.drawImage(source, 0, 0);
  context.shadowColor = "#070b1a";
  context.shadowBlur = size;
  context.fillStyle = "#ffffff";
  context.font = `800 ${size * 1.5}px "Manrope Variable", sans-serif`;
  context.fillText(title, width * MARGIN, height - width * MARGIN - size * 1.1, width * 0.92);
  context.fillStyle = "#b9c1da";
  context.font = `500 ${size * 0.62}px "DM Sans Variable", sans-serif`;
  context.fillText(caption, width * MARGIN, height - width * MARGIN, width * 0.92);
  picture.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "covid-insights-lichtermeer.png";
    anchor.click();
    URL.revokeObjectURL(url);
  });
}
