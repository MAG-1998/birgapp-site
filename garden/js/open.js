// Opens a picture in whichever way this browser can.
// Some browsers refuse createImageBitmap's options, some refuse AVIF there but open it in an <img>. The first way that works is kept.
const ways = [
  (blob) => createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
  (blob) => createImageBitmap(blob),
  async (blob) => {
    const pic = new Image(), address = URL.createObjectURL(blob);
    pic.src = address;
    pic.close = () => URL.revokeObjectURL(address);
    await pic.decode();
    return pic;
  },
];
let way = 0;

export async function open(blob) {
  for (;;) {
    const mine = way;
    try { return await ways[mine](blob); } catch (e) {
      if (mine === ways.length - 1) throw e;
      if (way === mine) way = mine + 1;
    }
  }
}

const SMALL = 'AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADrbWV0YQAAAAAAAAAhaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAAAAAAAOcGl0bQAAAAAAAQAAAB5pbG9jAAAAAEQAAAEAAQAAAAEAAAETAAAAJQAAAChpaW5mAAAAAAABAAAAGmluZmUCAAAAAAEAAGF2MDFDb2xvcgAAAABqaXBycAAAAEtpcGNvAAAAFGlzcGUAAAAAAAAACAAAAAgAAAAQcGl4aQAAAAADCAgIAAAADGF2MUOBAAwAAAAAE2NvbHJuY2x4AAEADQAGgAAAABdpcG1hAAAAAAAAAAEAAQQBAoMEAAAALW1kYXQSAAoIGAi/aICGg0IyFxrHh4XhzDDDAoAAAJA1jjx+lZWTF6h2';

/** Whether this browser can show AVIF at all. */
export async function avif() {
  try {
    const pic = await open(new Blob([Uint8Array.from(atob(SMALL), (c) => c.charCodeAt(0))], { type: 'image/avif' })), good = (pic.naturalWidth ?? pic.width) > 0;
    pic.close();
    return good;
  } catch { way = 0; return false; }
}
