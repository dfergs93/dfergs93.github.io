// The <Section> tags of a topic page's MDX, in order. Tags are written one per line with
// `id` first: <Section id="calculator" also={['management']} refs={[...]}>.

/** A section, its own markers' refs, and the refs of markers inside it (<Refs> on a sub-heading). */
export type SectionTag = { id: string; also: string[]; refs: string[]; innerRefs: string[] };

const list = (raw: string | undefined) => (raw ? [...raw.matchAll(/'([^']+)'/g)].map((m) => m[1]!) : []);

export function sectionTags(source: string): SectionTag[] {
  const opens = [...source.matchAll(/^<Section id="([a-z-]+)"([^>]*)>/gm)];
  return opens.map((m, i) => {
    const attrs = m[2] ?? '';
    const body = source.slice(m.index! + m[0].length, opens[i + 1]?.index ?? source.length);
    return {
      id: m[1]!,
      also: list(/also=\{\[([^\]]*)\]\}/.exec(attrs)?.[1]),
      refs: list(/refs=\{\[([^\]]*)\]\}/.exec(attrs)?.[1]),
      innerRefs: [...body.matchAll(/<Refs refs=\{\[([^\]]*)\]\}/g)].flatMap((r) => list(r[1])),
    };
  });
}
