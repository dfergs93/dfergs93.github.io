interface ImportMetaEnv {
  /** Where the page reports anonymous opens (the radref Worker). Unset: no reports. */
  readonly PUBLIC_COUNT_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare namespace App {
  interface Locals {
    /** The topic page being rendered: its source order, for the reference markers' numbers. */
    topicSources?: readonly string[];
  }
}
