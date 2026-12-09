"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { route } from "@/components/shell/nav-config";
import type { EmailTemplateKey, MergeContext } from "@/lib/domain/types";
import type { Contact, ContactRole, NoteType } from "@/lib/types";
import { AddContactDialog } from "./add-contact-dialog";
import { EmailComposer } from "./email-composer";
import { LogActivityDialog } from "./log-activity-dialog";

export interface AccountMember {
  id: string;
  name: string;
}

/** Serializable account data the client-side actions need. */
export interface AccountClientData {
  partnerId: string;
  partnerName: string;
  churned: boolean;
  contacts: Contact[];
  team: AccountMember[];
  user: AccountMember;
  /** Merge values per contact id, plus "none" for no recipient. */
  mergeContexts: Record<string, MergeContext>;
  suggestedTemplate: EmailTemplateKey;
}

export interface ComposerOptions {
  template?: EmailTemplateKey;
  contactId?: string | null;
}

export interface LogOptions {
  type?: NoteType;
  contactId?: string | null;
}

interface AccountContextValue {
  data: AccountClientData;
  openComposer: (options?: ComposerOptions) => void;
  openLog: (options?: LogOptions) => void;
  openAddContact: (role?: ContactRole) => void;
}

const AccountContext = createContext<AccountContextValue | null>(null);

export function useAccount(): AccountContextValue {
  const ctx = useContext(AccountContext);
  if (ctx === null) throw new Error("useAccount must be used inside <AccountProvider>");
  return ctx;
}

/**
 * Account-level client state: the email composer, the log-activity dialog and the add-contact
 * dialog, opened from anywhere on the page (action bar, tabs, `?action=` deep links).
 */
export function AccountProvider({
  data,
  initialAction,
  initialTemplate,
  children,
}: {
  data: AccountClientData;
  initialAction?: "log" | "email";
  initialTemplate?: EmailTemplateKey;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [composer, setComposer] = useState<{ open: boolean; options: ComposerOptions }>({
    open: false,
    options: {},
  });
  const [log, setLog] = useState<{ open: boolean; options: LogOptions }>({
    open: false,
    options: {},
  });
  const [addContact, setAddContact] = useState<{ open: boolean; role?: ContactRole }>({
    open: false,
  });

  const openComposer = useCallback(
    (options: ComposerOptions = {}) => setComposer({ open: true, options }),
    [],
  );
  const openLog = useCallback((options: LogOptions = {}) => setLog({ open: true, options }), []);
  const openAddContact = useCallback(
    (role?: ContactRole) => setAddContact({ open: true, role }),
    [],
  );

  // `?action=log|email` (command palette, bell): open once, then drop the param from the URL.
  // biome-ignore lint/correctness/useExhaustiveDependencies: run once per deep link.
  useEffect(() => {
    if (initialAction === undefined) return;
    if (initialAction === "log") openLog();
    else openComposer({ template: initialTemplate });
    const next = new URLSearchParams(searchParams.toString());
    next.delete("action");
    next.delete("template");
    const query = next.toString();
    router.replace(route(query ? `${pathname}?${query}` : pathname), { scroll: false });
  }, [initialAction]);

  const value = useMemo(
    () => ({ data, openComposer, openLog, openAddContact }),
    [data, openComposer, openLog, openAddContact],
  );

  return (
    <AccountContext.Provider value={value}>
      {children}
      <EmailComposer
        data={data}
        open={composer.open}
        options={composer.options}
        onOpenChange={(open) => setComposer((s) => ({ ...s, open }))}
      />
      <LogActivityDialog
        data={data}
        open={log.open}
        options={log.options}
        onOpenChange={(open) => setLog((s) => ({ ...s, open }))}
      />
      <AddContactDialog
        partnerId={data.partnerId}
        open={addContact.open}
        role={addContact.role}
        onOpenChange={(open) => setAddContact((s) => ({ ...s, open }))}
      />
    </AccountContext.Provider>
  );
}
