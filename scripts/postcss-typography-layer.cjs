/**
 * Tailwind v3 emitted @tailwindcss/typography's component styles before all
 * utility classes. Tailwind v4 emits them at the end of @layer utilities, so
 * responsive utilities like sm:p-2 and sm:text-3xl silently lose to
 * lg:prose-lg element rules on desktop.
 *
 * Move typography's .prose* rules into @layer components so utilities always
 * win, restoring the v3 cascade globally without per-component overrides.
 */
module.exports = () => ({
  postcssPlugin: 'tailwind-typography-layer',
  OnceExit(root, { postcss }) {
    const utilities = root.nodes.find(
      (node) =>
        node.type === 'atrule' &&
        node.name === 'layer' &&
        node.params.trim() === 'utilities' &&
        node.nodes &&
        node.nodes.length
    );
    if (!utilities) return;

    const isTypographyRule = (node) =>
      node.type === 'rule' &&
      /(?:^|[\s,>+~])\.(?:[a-z0-9_-]+\\?:)*(?:not-)?prose/i.test(node.selector);

    const partition = (nodes) => {
      const prose = [];
      const rest = [];
      for (const node of nodes) {
        if (node.type === 'rule') {
          (isTypographyRule(node) ? prose : rest).push(node);
        } else if (node.type === 'atrule' && node.nodes) {
          const [proseChildren, restChildren] = partition(node.nodes);
          if (proseChildren.length) {
            const clone = node.clone();
            clone.removeAll();
            clone.append(proseChildren);
            prose.push(clone);
          }
          if (restChildren.length) {
            const clone = node.clone();
            clone.removeAll();
            clone.append(restChildren);
            rest.push(clone);
          }
        } else {
          rest.push(node);
        }
      }
      return [prose, rest];
    };

    const [proseNodes, restNodes] = partition(utilities.nodes);
    if (!proseNodes.length) return;

    utilities.removeAll();
    utilities.append(restNodes);

    const existing = root.nodes.find(
      (node) =>
        node.type === 'atrule' &&
        node.name === 'layer' &&
        node.params.trim() === 'components'
    );

    if (existing && existing.nodes) {
      existing.append(proseNodes);
    } else {
      const components = postcss.atRule({ name: 'layer', params: 'components' });
      components.append(proseNodes);
      if (existing) existing.replaceWith(components);
      else utilities.before(components);
    }
  },
});

module.exports.postcss = true;
