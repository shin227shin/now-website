import { md } from '../../lib/content';

// Renders the tiny markup (**bold**, *coral*, line breaks) as HTML. md() escapes its input
// first, so this keeps the original page's escaping behaviour.
export function Md({
  text,
  as,
  className,
  hlTag,
}: {
  text?: string;
  as?: keyof JSX.IntrinsicElements;
  className?: string;
  hlTag?: string;
}) {
  const Tag = (as || 'span') as any;
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: md(text ?? '', hlTag) }} />;
}
