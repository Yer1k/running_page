/// <reference types="vite/client" />

declare module '@config' {
  const config: Record<string, unknown>;
  export default config;
}

declare module '*.yml' {
  const content: Record<string, unknown>;
  export default content;
}

declare module '*.svg' {
  import type { FC, SVGProps } from 'react';
  export const ReactComponent: FC<SVGProps<SVGSVGElement>>;
  export default ReactComponent;
}

declare module 'virtual:activities-split' {
  export const metaUrl: string;
  export const polylinesUrl: string;
}

declare module 'virtual:us-states-paths' {
  export interface SimplifiedStatePath {
    name: string;
    path: string;
    tiny: boolean;
  }
  const paths: SimplifiedStatePath[];
  export default paths;
}
