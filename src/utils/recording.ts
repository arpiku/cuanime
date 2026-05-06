let mediaRecorder: MediaRecorder | null = null;
let chunks: Blob[] = [];

export function startRecording(canvas: HTMLCanvasElement): void {
  const stream = canvas.captureStream(60);
  mediaRecorder = new MediaRecorder(stream, {
    mimeType: "video/webm;codecs=vp9",
  });
  chunks = [];
  mediaRecorder.ondataavailable = (e: BlobEvent) => {
    if (e.data.size > 0) chunks.push(e.data);
  };
  mediaRecorder.onstop = () => {
    const blob = new Blob(chunks, { type: "video/webm" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cuanime-${Date.now()}.webm`;
    a.click();
    URL.revokeObjectURL(url);
    mediaRecorder = null;
  };
  mediaRecorder.start();
}

export function stopRecording(): void {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
}

export function isRecording(): boolean {
  return mediaRecorder !== null && mediaRecorder.state === "recording";
}