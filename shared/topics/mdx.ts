// The <Section> tags of a topic page's MDX, in order. Tags are written one per line with
// `id` first: <Section id="calculator" also={['management']} refs={[...]}>.

export type SectionTag = { id: string; also: string[]; refs: string[] };

const list = (raw: string | undefined) => (raw ? [...raw.matchAll(/'([^']+)'/g)].map((m) => m[1]!) : []);

export function sectionTags(source: string): SectionTag[] {
  return [...source.matchAll(/^<Section id="([a-z-]+)"([^>]*)>/gm)].map((m) => {
    const attrs = m[2] ?? '';
    return {
      id: m[1]!,
      also: list(/also=\{\[([^\]]*)\]\}/.exec(attrs)?.[1]),
      refs: list(/refs=\{\[([^\]]*)\]\}/.exec(attrs)?.[1]),
    };
  });
}
