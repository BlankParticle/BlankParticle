import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";

import avatar from "#/assets/avatar.webp";
import calendar from "#/assets/calendar.png";
import chat from "#/assets/chat.png";
import flight from "#/assets/flight.png";
import letter from "#/assets/letter.png";
import notes from "#/assets/notes.png";
import terminal from "#/assets/terminal.png";
import { AppIcon } from "#/components/app-icon.tsx";
import { PixelArrow } from "#/components/pixel-arrow.tsx";
import { PlanetSystem } from "#/components/planet-system.tsx";
import { ContactDialog } from "#/components/social-modals.tsx";
import { WorkHistory } from "#/components/work-history.tsx";
import { postMeta } from "#/lib/blog-meta.ts";
import { emailContact, type Contact } from "#/lib/contacts.ts";
import { socials, workHistory } from "#/lib/data.ts";
import { personLd, seo, SITE_DESCRIPTION, SITE_NAME } from "#/lib/site.ts";
import { formatPostDate } from "#/lib/utils.ts";

export const Route = createFileRoute("/")({
  head: () => ({
    ...seo({ title: SITE_NAME, description: SITE_DESCRIPTION, path: "/" }),
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({ "@context": "https://schema.org", ...personLd }),
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const [openContact, setOpenContact] = useState<Contact | null>(null);
  return (
    <>
      <section className="hero column">
        <div className="intro">
          <p className="text-xl font-semibold sm:text-2xl">Hey, I’m</p>
          <div className="identity">
            <img className="portrait" src={avatar} width={400} height={400} alt="Rahul Mishra’s profile picture" />
            <h1>Rahul Mishra</h1>
          </div>
          <p className="bio">
            A software engineer from India, also known as{" "}
            <a href="/gh" rel="nofollow">
              @blankparticle
            </a>
            . I build developer tools and love taking software apart to see how it works.
          </p>
          <div className="actions">
            <button type="button" onClick={() => setOpenContact(emailContact)}>
              <img className="pixel" src={letter} alt="" />
              Email me
            </button>
            <a href="/cal" rel="nofollow">
              <img className="pixel" src={calendar} alt="" />
              Book a call
            </a>
            <a href="/resume" target="_blank" rel="nofollow noopener noreferrer">
              Resume <PixelArrow external />
            </a>
          </div>
        </div>
        <PlanetSystem />
      </section>
      <div className="column chapters">
        <section>
          <div className="chapter-title">
            <h2>
              <img className="pixel" src={terminal} alt="" />
              Experience
            </h2>
            <img src={flight} className="pixel flight" alt="" width={165} height={126} />
          </div>
          <WorkHistory items={workHistory} />
        </section>
        <section>
          <div className="chapter-title">
            <h2>
              <img className="pixel" src={notes} alt="" />
              Writing
            </h2>
            <Link to="/blog" className="more">
              All posts <PixelArrow />
            </Link>
          </div>
          <div>
            {postMeta.slice(0, 3).map((post) => (
              <Link key={post.slug} to="/blog/$slug" params={{ slug: post.slug }} className="post-row">
                <span>{post.title}</span>
                <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                <PixelArrow />
              </Link>
            ))}
          </div>
        </section>
        <section>
          <div className="chapter-title">
            <h2>
              <img className="pixel" src={chat} alt="" />
              Elsewhere
            </h2>
            <Link to="/links" className="more">
              All links <PixelArrow />
            </Link>
          </div>
          <div className="connections">
            {socials
              .filter((social) => social.showOnHome !== false)
              .map(({ label, contact, shortLink, icon: Icon, iconBackground }) => {
                const content = (
                  <>
                    {Icon && (
                      <AppIcon className={iconBackground}>
                        <Icon />
                      </AppIcon>
                    )}
                    {label}
                  </>
                );
                return contact ? (
                  <button type="button" key={label} onClick={() => setOpenContact(contact)}>
                    {content}
                  </button>
                ) : (
                  <a key={label} href={shortLink[0]} rel="nofollow">
                    {content}
                    <PixelArrow external />
                  </a>
                );
              })}
          </div>
        </section>
      </div>
      {socials.map(
        ({ contact }) =>
          contact && (
            <ContactDialog
              key={contact.page}
              contact={contact}
              open={openContact === contact}
              onClose={() => setOpenContact(null)}
            />
          ),
      )}
    </>
  );
}
