/**
 * The Study lab tools' paintings (hub 67f64799, the lab landing's face lift): public/lab-img/tools/<name>.webp, 1216×832,
 * one per tool, found by the last part of the tool's address (/study-paths -> study-paths). The six graduating tools'
 * paintings are in lab-paintings-graduating.ts, imported only where those tools already show, so this public list
 * doesn't carry them. Plain data: safe on the server, in the browser and in scripts (scripts/test-lab-trail.mts).
 */

export const LAB_IMG_W = 1216;
export const LAB_IMG_H = 832;

/** name -> a short, honest description of the painting (its alt text where one is needed). */
export const LAB_PAINTINGS: Record<string, string> = {
  "study-paths": "Stepping stones winding through green hills at dawn, a lantern on a bench beside an open book",
  echoes: "Rings spreading on a still lake below stone arches",
  "pop-culture-bible": "An old projector's beam over books and a vinyl record",
  "time-and-place": "An old map with a compass and hourglass under a lamp",
  "word-journeys": "A golden thread running across open books into a landscape",
  "aleph-alpha-alif": "Lettered wooden blocks in a circle joined by lines of light, by candlelight",
  "speed-reader": "An open book lifting from a wheat field, birds overhead",
};

/** A painting from `list` by a tool's address ("/study-paths", "/echoes?x=1"), or undefined when it has none. */
export function paintingIn(list: Record<string, string>, href: string): { src: string; alt: string } | undefined {
  const name = href.split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() ?? "";
  const alt = Object.prototype.hasOwnProperty.call(list, name) ? list[name] : undefined;
  return alt ? { src: `/lab-img/tools/${name}.webp`, alt } : undefined;
}

/** A public tool's painting by its address, or undefined when it has none. */
export const labPainting = (href: string) => paintingIn(LAB_PAINTINGS, href);
