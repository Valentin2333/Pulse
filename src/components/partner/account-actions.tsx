"use client";

import {
  CalendarRange,
  FileText,
  Link2,
  ListPlus,
  Mail,
  MessageSquarePlus,
  MoreHorizontal,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { route } from "@/components/shell/nav-config";
import { useShell } from "@/components/shell/shell-context";
import { Button, IconButton } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { useAccount } from "./account-context";

/** Primary account actions. Desktop: full button row. Phone: two buttons + overflow menu. */
export function AccountActions() {
  const { data, openComposer, openLog, openAddContact } = useAccount();
  const { openNewTask } = useShell();
  const router = useRouter();
  const briefHref = route(`/partners/${data.partnerId}/brief`);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href.split("?")[0] ?? "");
      toast.success("Link copied");
    } catch {
      toast.error("Could not access the clipboard.");
    }
  };

  return (
    <div
      className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap"
      data-print-hidden
      data-testid="account-actions"
    >
      <Button
        variant="primary"
        leadingIcon={<MessageSquarePlus aria-hidden="true" />}
        onClick={() => openLog()}
        className="max-sm:flex-1"
      >
        Log activity
      </Button>
      <Button
        leadingIcon={<Mail aria-hidden="true" />}
        onClick={() => openComposer()}
        className="max-sm:flex-1"
      >
        Compose email
      </Button>
      <Button
        leadingIcon={<ListPlus aria-hidden="true" />}
        onClick={() => openNewTask({ partnerId: data.partnerId })}
        className="max-md:hidden"
      >
        Add task
      </Button>
      <Button asChild className="max-lg:hidden">
        <Link href={briefHref}>
          <FileText aria-hidden="true" className="size-4" />
          Account brief
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton
            variant="secondary"
            aria-label="More account actions"
            icon={<MoreHorizontal aria-hidden="true" />}
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            icon={<ListPlus />}
            className="md:hidden"
            onSelect={() => openNewTask({ partnerId: data.partnerId })}
          >
            Add task
          </DropdownMenuItem>
          <DropdownMenuItem
            icon={<FileText />}
            className="lg:hidden"
            onSelect={() => router.push(briefHref)}
          >
            Account brief
          </DropdownMenuItem>
          <DropdownMenuItem icon={<UserPlus />} onSelect={() => openAddContact()}>
            Add contact
          </DropdownMenuItem>
          {data.churned ? null : (
            <DropdownMenuItem
              icon={<CalendarRange />}
              onSelect={() => router.push(route(`/partners/${data.partnerId}?tab=renewal`))}
            >
              Renewal plan
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem icon={<Link2 />} onSelect={copyLink}>
            Copy link to account
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
