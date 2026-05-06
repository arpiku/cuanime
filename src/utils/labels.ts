import * as THREE from "three";

export function createTextSprite(
  text: string,
  color: string,
  fontSize = 48
): { sprite: THREE.Sprite; texture: THREE.CanvasTexture } {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d")!;

  ctx.font = `bold ${fontSize}px "JetBrains Mono", "Fira Code", monospace`;
  const metrics = ctx.measureText(text);
  const textWidth = metrics.width;

  canvas.width = Math.ceil(textWidth) + 20;
  canvas.height = fontSize + 20;

  ctx.font = `bold ${fontSize}px "JetBrains Mono", "Fira Code", monospace`;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
  });

  const sprite = new THREE.Sprite(material);
  const aspect = canvas.width / canvas.height;
  const scale = 4;
  sprite.scale.set(scale * aspect, scale, 1);

  return { sprite, texture };
}

export function disposeTextSprite(obj: { sprite: THREE.Sprite; texture: THREE.CanvasTexture }): void {
  obj.texture.dispose();
  (obj.sprite.material as THREE.SpriteMaterial).dispose();
}