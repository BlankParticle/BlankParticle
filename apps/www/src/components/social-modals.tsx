import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@blankparticle/ui/primitives/dialog.tsx";
import type { ReactNode } from "react";

import chat from "#/assets/chat.png";
import letter from "#/assets/letter.png";
import type { Contact } from "#/lib/contacts.ts";

import { CopyButton } from "./copy-button.tsx";
import { PixelArrow } from "./pixel-arrow.tsx";

export function ContactPanel({ contact, children }: { contact: Contact; children: ReactNode }) {
  return (
    <div className="contact-panel">
      <div className="contact-sky">
        <img className="pixel" width={48} height={48} src={contact.page === "/email" ? letter : chat} alt="" />
      </div>
      {children}
      <div className="contact-value">
        <span className="min-w-0 font-mono text-sm break-all select-all">{contact.value}</span>
        <CopyButton value={contact.value} label={contact.copyLabel} />
      </div>
      <div className="contact-actions">
        {contact.actions.map((action) => (
          <a key={action.label} href={action.href} target="_blank" rel="noopener noreferrer">
            {action.label}
            <PixelArrow external />
          </a>
        ))}
      </div>
    </div>
  );
}

export function ContactDialog({ open, onClose, contact }: { open: boolean; onClose: () => void; contact: Contact }) {
  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="contact-dialog">
        <ContactPanel contact={contact}>
          <DialogHeader>
            <DialogTitle>{contact.title}</DialogTitle>
            <DialogDescription>{contact.description}</DialogDescription>
          </DialogHeader>
        </ContactPanel>
      </DialogContent>
    </Dialog>
  );
}
