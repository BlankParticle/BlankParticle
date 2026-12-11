import type { Contact } from "#/lib/contacts.ts";

import { ContactPanel } from "./social-modals.tsx";

export function ContactPage({ contact }: { contact: Contact }) {
  return (
    <section className="reveal reveal-90 flex flex-1 items-center justify-center">
      <ContactPanel contact={contact}>
        <header>
          <h1>{contact.title}</h1>
          <p>{contact.description}</p>
        </header>
      </ContactPanel>
    </section>
  );
}
