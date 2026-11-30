import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyPageSeoMetadata,
  buildLegalPageJsonLd,
  LEGAL_PAGE_SEO,
  resolveCanonicalUrl,
} from './seoMetadata';

interface FakeNode {
  tagName: string;
  attrs: Record<string, string>;
  textContent: string | null;
  remove: () => void;
  setAttribute: (name: string, value: string) => void;
  getAttribute: (name: string) => string | null;
  hasAttribute: (name: string) => boolean;
  removeAttribute: (name: string) => void;
}

function createFakeDocument(initialTitle: string, initialMeta: Array<{ attr: 'name' | 'property'; key: string; content: string }>) {
  const nodes: FakeNode[] = [];

  const makeNode = (tagName: string): FakeNode => {
    const node: FakeNode = {
      tagName: tagName.toLowerCase(),
      attrs: {},
      textContent: null,
      setAttribute(name, value) {
        node.attrs[name] = value;
      },
      getAttribute(name) {
        return name in node.attrs ? node.attrs[name] : null;
      },
      hasAttribute(name) {
        return name in node.attrs;
      },
      removeAttribute(name) {
        delete node.attrs[name];
      },
      remove() {
        const idx = nodes.indexOf(node);
        if (idx >= 0) nodes.splice(idx, 1);
      },
    };
    return node;
  };

  for (const item of initialMeta) {
    const m = makeNode('meta');
    m.setAttribute(item.attr, item.key);
    m.setAttribute('content', item.content);
    nodes.push(m);
  }

  const head = {
    appendChild(node: FakeNode) {
      nodes.push(node);
      return node;
    },
    querySelector(selector: string) {
      const metaMatch = /^meta\[(name|property)="([^"]+)"\]$/.exec(selector);
      if (metaMatch) {
        const [, attr, key] = metaMatch;
        return nodes.find((n) => n.tagName === 'meta' && n.attrs[attr] === key) ?? null;
      }
      if (selector === 'link[rel="canonical"]') {
        return nodes.find((n) => n.tagName === 'link' && n.attrs.rel === 'canonical') ?? null;
      }
      const scriptMatch = /^script#([a-zA-Z0-9_-]+)$/.exec(selector);
      if (scriptMatch) {
        return nodes.find((n) => n.tagName === 'script' && n.attrs.id === scriptMatch[1]) ?? null;
      }
      return null;
    },
  };

  return {
    title: initialTitle,
    head,
    createElement(tag: string) {
      return makeNode(tag);
    },
    _nodes: nodes,
  };
}

test('privacy and terms pages define unique, keyword-rich SEO titles and descriptions within snippet guidelines', () => {
  const { privacy, terms } = LEGAL_PAGE_SEO;

  assert.notEqual(privacy.title, terms.title);
  assert.notEqual(privacy.description, terms.description);

  for (const page of [privacy, terms]) {
    assert.ok(
      page.title.length >= 30 && page.title.length <= 60,
      `Expected title length 30..60 for "${page.title}", got ${page.title.length}`
    );
    assert.ok(
      page.description.length >= 120 && page.description.length <= 160,
      `Expected description length 120..160 for "${page.description}", got ${page.description.length}`
    );
    assert.match(page.title, /Marketing Studio AI/);
    assert.match(page.description, /Marketing Studio AI/);
    assert.ok(page.keywords.length >= 4);
  }

  assert.match(privacy.title, /Privacy Policy/i);
  assert.match(privacy.description, /privacy|data/i);
  assert.match(terms.title, /Terms of Service/i);
  assert.match(terms.description, /Terms of Service/i);
});

test('resolveCanonicalUrl and buildLegalPageJsonLd produce clean canonical URLs and WebPage schema', () => {
  assert.equal(
    resolveCanonicalUrl('/privacy', 'https://studio.example.com/'),
    'https://studio.example.com/privacy'
  );
  assert.equal(resolveCanonicalUrl('/terms', 'javascript:alert(1)'), null);

  const schema = buildLegalPageJsonLd(
    LEGAL_PAGE_SEO.privacy,
    'https://studio.example.com/privacy'
  );
  assert.equal(schema['@type'], 'WebPage');
  assert.equal(schema.name, LEGAL_PAGE_SEO.privacy.title);
  assert.equal(schema.description, LEGAL_PAGE_SEO.privacy.description);
  assert.equal(schema.url, 'https://studio.example.com/privacy');
});

test('applyPageSeoMetadata updates document head tags and restores previous metadata on cleanup', () => {
  const fakeDoc = createFakeDocument('Marketing Studio AI — Home', [
    { attr: 'name', key: 'description', content: 'Default home description' },
    { attr: 'property', key: 'og:title', content: 'Marketing Studio AI — Home' },
    { attr: 'property', key: 'og:description', content: 'Default home description' },
  ]);

  const cleanup = applyPageSeoMetadata(
    fakeDoc as unknown as Document,
    LEGAL_PAGE_SEO.privacy,
    'https://studio.example.com'
  );

  assert.equal(fakeDoc.title, LEGAL_PAGE_SEO.privacy.title);
  assert.equal(
    fakeDoc.head.querySelector('meta[name="description"]')?.getAttribute('content'),
    LEGAL_PAGE_SEO.privacy.description
  );
  assert.equal(
    fakeDoc.head.querySelector('meta[property="og:title"]')?.getAttribute('content'),
    LEGAL_PAGE_SEO.privacy.title
  );
  assert.equal(
    fakeDoc.head.querySelector('meta[property="og:url"]')?.getAttribute('content'),
    'https://studio.example.com/privacy'
  );
  assert.equal(
    fakeDoc.head.querySelector('meta[name="twitter:title"]')?.getAttribute('content'),
    LEGAL_PAGE_SEO.privacy.title
  );
  assert.equal(
    fakeDoc.head.querySelector('link[rel="canonical"]')?.getAttribute('href'),
    'https://studio.example.com/privacy'
  );
  assert.ok(fakeDoc.head.querySelector('script#page-seo-jsonld'));

  cleanup();

  assert.equal(fakeDoc.title, 'Marketing Studio AI — Home');
  assert.equal(
    fakeDoc.head.querySelector('meta[name="description"]')?.getAttribute('content'),
    'Default home description'
  );
  assert.equal(
    fakeDoc.head.querySelector('meta[property="og:title"]')?.getAttribute('content'),
    'Marketing Studio AI — Home'
  );
  assert.equal(fakeDoc.head.querySelector('link[rel="canonical"]'), null);
  assert.equal(fakeDoc.head.querySelector('script#page-seo-jsonld'), null);
});
