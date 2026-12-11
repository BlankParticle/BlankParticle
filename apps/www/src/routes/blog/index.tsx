import { Badge } from "@blankparticle/ui/primitives/badge.tsx";
import { createFileRoute, Link } from "@tanstack/react-router";

import notes from "#/assets/notes.png";
import { PixelArrow } from "#/components/pixel-arrow.tsx";
import { SectionHeading } from "#/components/section-heading.tsx";
import { postMeta } from "#/lib/blog-meta.ts";
import { personLd, seo, SITE_URL } from "#/lib/site.ts";
import { formatPostDate } from "#/lib/utils.ts";

const blogDescription = "Things I wrote down so I wouldn't have to figure them out twice.";

/** Posts are newest first, so the years come out newest first too */
const postsByYear = Map.groupBy(postMeta, (post) => post.date.slice(0, 4));

export const Route = createFileRoute("/blog/")({
  head: () => ({
    ...seo({ title: "blog · blankparticle", description: blogDescription, path: "/blog" }),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "blankparticle's blog",
          description: blogDescription,
          url: `${SITE_URL}/blog`,
          author: personLd,
        }),
      },
    ],
  }),
  component: BlogIndexPage,
});

function BlogIndexPage() {
  return (
    <>
      <section className="flex flex-col gap-4">
        <p className="reveal flex items-center gap-2 font-semibold">
          <img src={notes} width={26} height={26} className="pixel" alt="" />
          Writing
        </p>
        <h1 className="reveal reveal-90 text-display text-foreground font-extrabold">The Blog</h1>
        <p className="reveal reveal-180 text-muted-foreground max-w-xl">{blogDescription}</p>
      </section>

      {[...postsByYear].map(([year, yearPosts], sectionIndex) => (
        <section key={year} className="reveal flex flex-col" style={{ animationDelay: `${270 + sectionIndex * 90}ms` }}>
          <SectionHeading>{year}</SectionHeading>
          <ol className="flex flex-col border-t">
            {yearPosts.map((post, i) => (
              <li key={post.slug} className="border-b">
                <Link
                  to="/blog/$slug"
                  params={{ slug: post.slug }}
                  className="group list-row flex items-baseline gap-4 py-5 sm:gap-6"
                >
                  <span className="font-heading text-primary text-xl font-bold tabular-nums" aria-hidden="true">
                    {String(yearPosts.length - i).padStart(2, "0")}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1.5">
                    <span className="font-heading text-violet-deep group-hover:text-primary text-xl font-bold wrap-break-word transition-colors">
                      {post.title}
                    </span>
                    <span className="text-muted-foreground text-sm">{post.description}</span>
                    <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <time dateTime={post.date} className="font-heading text-primary mr-1.5 text-sm font-bold">
                        {formatPostDate(post.date)}
                      </time>
                      {post.tags.map((tag, tagIndex) => (
                        <Badge key={tag} variant={tagIndex % 2 === 0 ? "default" : "accent"}>
                          #{tag}
                        </Badge>
                      ))}
                    </span>
                  </span>
                  <PixelArrow />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
