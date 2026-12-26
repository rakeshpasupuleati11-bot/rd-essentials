import { el } from '../utils/dom.js';
import { icon } from '../components/icons.js';
import { button } from '../components/ui.js';
import { BLOG_POSTS, getPostBySlug } from '../data/blog.js';
import { pageHero } from './shared.js';

function excerpt(text, limit = 150) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  return `${clean.slice(0, limit).replace(/\s+\S*$/, '')}…`;
}

function postCard(post, { featured = false } = {}) {
  return el('article', { class: `blog-card${featured ? ' blog-card--featured' : ''}` }, [
    el('a', { class: 'blog-card__media', href: `/blog/${post.slug}`, tabindex: '-1', 'aria-hidden': 'true' }, el('img', { src: post.image, alt: post.title, width: '1200', height: '750', loading: featured ? 'eager' : 'lazy', decoding: 'async' })),
    el('div', { class: 'blog-card__body' }, [
      el('p', { class: 'blog-card__meta' }, [el('span', { class: 'blog-card__tag' }, post.tag), el('span', {}, post.date)]),
      el('h3', { class: 'blog-card__title' }, el('a', { href: `/blog/${post.slug}` }, post.title)),
      el('p', { class: 'blog-card__text' }, excerpt(post.body, featured ? 220 : 140)),
      el('a', { class: 'blog-card__more', href: `/blog/${post.slug}` }, ['Read Article', icon('arrowRight', { size: 15 })]),
    ]),
  ]);
}

export function renderBlog() {
  const [featured, ...rest] = BLOG_POSTS;
  const hero = pageHero({
    label: 'Blogs',
    title: ['RD Essentials ', el('span', { class: 'accent' }, 'Blogs.')],
    text: 'Rider guides, product deep-dives and tuning notes from the Race Dynamics team.',
    crumbs: [{ label: 'Home', href: '/' }, { label: 'Blogs' }],
    watermark: 'BLOG',
  });

  const content = el('section', { class: 'section section--cream blog-page' }, el('div', { class: 'container' }, [
    featured ? postCard(featured, { featured: true }) : null,
    el('div', { class: 'blog-grid', 'data-reveal-group': 'true' }, rest.map((post) => postCard(post))),
  ]));

  const origin = window.location.origin;
  return {
    element: el('div', { class: 'blog-view' }, [hero, content]),
    title: 'Blogs',
    seo: {
      title: 'RD Essentials Blogs',
      description: 'RD Essentials blogs — rider guides, product deep-dives and tuning notes on FlashX, FuelX, PowerTRONIC and motorcycle performance upgrades.',
      path: '/blog',
      jsonLd: [
        {
          '@type': 'Blog',
          name: 'RD Essentials Blogs',
          url: `${origin}/blog`,
          blogPost: BLOG_POSTS.map((p) => ({
            '@type': 'BlogPosting',
            headline: p.title,
            image: `${origin}${p.image}`,
            url: `${origin}/blog/${p.slug}`,
            datePublished: p.date,
          })),
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blog` },
          ],
        },
      ],
    },
  };
}

export function renderBlogPost({ params = {}, path = '/blog' } = {}) {
  const post = getPostBySlug(params.slug || '');
  if (!post) {
    return {
      element: el('section', { class: 'section section--cream' }, el('div', { class: 'container' }, el('div', { class: 'empty-state' }, [
        el('div', { class: 'empty-state__icon' }, icon('info', { size: 30 })),
        el('h2', { class: 'empty-state__title' }, 'Article not found'),
        el('p', { class: 'empty-state__text' }, 'The article you are looking for is not available. Browse all RD Essentials blogs instead.'),
        el('div', { class: 'empty-state__action' }, button('Back to Blogs', { href: '/blog', variant: 'primary', iconName: 'arrowLeft', iconRight: false })),
      ]))),
      title: 'Article not found',
      seo: { title: 'Article not found', description: 'The article you are looking for is not available.', noindex: true },
    };
  }

  const crumbs = [{ label: 'Home', href: '/' }, { label: 'Blogs', href: '/blog' }, { label: post.tag }];
  const hero = pageHero({
    label: post.tag,
    title: post.title,
    text: post.date,
    crumbs,
    watermark: 'BLOG',
    compact: true,
  });

  const related = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);
  const article = el('section', { class: 'section section--cream blog-article-page' }, el('div', { class: 'container blog-article-layout' }, [
    el('article', { class: 'blog-article' }, [
      el('figure', { class: 'blog-article__media' }, el('img', { src: post.image, alt: post.title, width: '1200', height: '675', loading: 'eager', decoding: 'async' })),
      el('p', { class: 'blog-article__meta' }, [el('span', { class: 'blog-card__tag' }, post.tag), el('span', {}, post.date)]),
      el('p', { class: 'blog-article__body' }, post.body),
      el('div', { class: 'blog-article__actions' }, [
        button('Shop Related Products', { href: post.ctaPath, variant: 'primary', iconName: 'arrowRight' }),
        button('Back to Blogs', { href: '/blog', variant: 'outline', iconName: 'arrowLeft', iconRight: false }),
      ]),
      el('p', { class: 'blog-article__source small muted' }, ['Published on RD Essentials. ', el('a', { class: 'auth-link', href: post.sourceUrl, target: '_blank', rel: 'noopener noreferrer' }, 'View original article')]),
    ]),
    related.length ? el('aside', { class: 'blog-related' }, [
      el('h2', { class: 'blog-related__title' }, 'More from the Blogs'),
      el('div', { class: 'blog-related__list' }, related.map((p) => postCard(p))),
    ]) : null,
  ]));

  const origin = window.location.origin;
  const isoDate = (() => {
    const d = new Date(post.date);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
  })();
  return {
    element: el('div', { class: 'blog-view' }, [hero, article]),
    title: post.title,
    seo: {
      title: post.title,
      description: excerpt(post.body, 158),
      path: `/blog/${post.slug}`,
      image: post.image,
      type: 'article',
      jsonLd: [
        {
          '@type': 'BlogPosting',
          headline: post.title,
          description: excerpt(post.body, 158),
          image: `${origin}${post.image}`,
          datePublished: isoDate,
          articleBody: post.body,
          author: { '@type': 'Organization', name: 'RD Essentials' },
          publisher: { '@type': 'Organization', name: 'Race Dynamics India Pvt Ltd' },
          mainEntityOfPage: `${origin}/blog/${post.slug}`,
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
            { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${origin}/blog` },
            { '@type': 'ListItem', position: 3, name: post.title, item: `${origin}/blog/${post.slug}` },
          ],
        },
      ],
    },
  };
}
