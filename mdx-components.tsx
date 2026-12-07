import { ImageZoom } from 'fumadocs-ui/components/image-zoom';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import { File, Folder, Files } from '@/components/mdx/files-with-desc';
import { Mermaid } from '@/components/mdx/mermaid';
import { ThemeImage } from '@/components/mdx/theme-image';
import type { MDXComponents } from 'mdx/types';
import type { ComponentProps } from 'react';

export function getMDXComponents(components?: MDXComponents): MDXComponents {
  return {
    ...defaultMdxComponents,
    img: (props) => <ImageZoom {...(props as ComponentProps<typeof ImageZoom>)} />,
    File,
    Folder,
    Files,
    Mermaid,
    ThemeImage,
    ...components,
  };
}
