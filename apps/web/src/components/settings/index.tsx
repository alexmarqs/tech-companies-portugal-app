"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SettingsTab, settingsQueryStateKeys } from "@/lib/search-params";
import type { SettingsTabs } from "@/lib/types";
import {
  Bell,
  Building2,
  KeyRound,
  type LucideIcon,
  UserRound,
} from "lucide-react";
import { useQueryStates } from "nuqs";
import { Title } from "../Title";
import { AccountSettings } from "./account/AccountSettings";
import { ApiKeySettings } from "./api-keys/ApiKeySettings";
import { CompanySettings } from "./companies/CompanySettings";
import { NotificationSettings } from "./notification/NotificationSettings";

const TABS: (SettingsTabs & { icon: LucideIcon; description: string })[] = [
  {
    id: SettingsTab.COMPANIES,
    title: "Companies",
    description: "Listings, claims and submissions",
    icon: Building2,
  },
  {
    id: SettingsTab.ACCOUNT,
    title: "Account",
    description: "Profile and sign-in",
    icon: UserRound,
  },
  {
    id: SettingsTab.NOTIFICATIONS,
    title: "Notifications",
    description: "Digest and alerts",
    icon: Bell,
  },
  {
    id: SettingsTab.API_KEYS,
    title: "API keys",
    description: "Access the public API",
    icon: KeyRound,
  },
];

/**
 * The signed-in home (`/settings`): a sidebar of sections next to the open
 * one. On small screens the sidebar becomes a row of pills.
 */
export const Settings = () => {
  const [settingsTab, setSettingsTab] = useQueryStates(settingsQueryStateKeys, {
    scroll: true,
  });

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <Title
          title="Dashboard"
          description="Your companies, account and API access in one place."
        />
      </div>
      <Tabs
        orientation="vertical"
        value={settingsTab.tab}
        onValueChange={(value) => setSettingsTab({ tab: value as SettingsTab })}
        className="grid items-start gap-6 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10"
      >
        <TabsList className="scrollbar-hide flex h-auto w-full justify-start gap-1 overflow-x-auto rounded-none bg-transparent p-0 md:sticky md:top-24 md:flex-col md:items-stretch md:overflow-visible">
          {TABS.map(({ id, title, description, icon: Icon }) => (
            <TabsTrigger
              key={id}
              value={id}
              className="group h-auto shrink-0 justify-start gap-3 rounded-xl border border-transparent px-3 py-2.5 text-left text-muted-foreground shadow-none transition-colors hover:bg-accent/60 hover:text-foreground data-[state=active]:border-border/70 data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm"
            >
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-data-[state=active]:bg-primary group-data-[state=active]:text-primary-foreground"
              >
                <Icon className="size-4" />
              </span>
              <span className="flex flex-col">
                <span className="text-sm font-medium">{title}</span>
                <span className="hidden text-xs font-normal text-muted-foreground md:block">
                  {description}
                </span>
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="min-w-0">
          <TabsContent value={SettingsTab.ACCOUNT} className="mt-0 p-0.5">
            <AccountSettings />
          </TabsContent>
          <TabsContent value={SettingsTab.NOTIFICATIONS} className="mt-0 p-0.5">
            <NotificationSettings />
          </TabsContent>
          <TabsContent value={SettingsTab.COMPANIES} className="mt-0 p-0.5">
            <CompanySettings />
          </TabsContent>
          <TabsContent value={SettingsTab.API_KEYS} className="mt-0 p-0.5">
            <ApiKeySettings />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
};
