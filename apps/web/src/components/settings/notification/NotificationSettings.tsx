import { InstallPWAButton } from "@/components/InstallPWAButton";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  NotificationsServerKeys,
  useGetUserNotificationSettings,
  useUpsertUserNotificationSetting,
} from "@/hooks/notifications";
import { usePushNotifications } from "@/hooks/push-notifications";
import type {
  NotificationSetting,
  UpsertNotificationSettingBody,
} from "@/lib/api/notifications";
import { useQueryClient } from "@tanstack/react-query";
import type { Enums } from "@tech-companies-portugal/db/types";
import { memo, useCallback } from "react";
import { toast } from "sonner";
import { useThrottledCallback } from "use-debounce";

const NOTIFICATION_LABEL_MAP: Record<NotificationType, string> = {
  new_companies: "Email",
};

type NotificationType = Enums<"notification_type">;
type NotificationChannel = UpsertNotificationSettingBody["channel"];

export const NotificationSettings = () => {
  const { isPending, data: notificationSettings } =
    useGetUserNotificationSettings();

  if (isPending) {
    return <Skeleton className="h-40 w-full" />;
  }

  return (
    <Container variant="static" className="p-6">
      <div className="space-y-8">
        <div className="space-y-2">
          <h3 className="text-md">Digest</h3>
          <p className="text-xs text-muted-foreground">
            The tech companies added to the directory. Nothing is sent when
            there are no new companies.
          </p>
        </div>
        <div className="space-y-4">
          <NotificationSettingItem
            settings={notificationSettings ?? []}
            type="new_companies"
            channel="email"
          />
          <PushNotificationsRow />
        </div>
      </div>
    </Container>
  );
};

const PUSH_MESSAGES = {
  blocked:
    "Notifications are blocked for this site. Allow them in your browser’s site settings, then come back.",
  "needs-install":
    "On iPhone and iPad, add this site to your Home Screen first, then turn this on from there.",
  unsupported: "This browser doesn’t support push notifications.",
} as const;

const PUSH_LABEL_ID = "notification-setting-push-this-browser";

const runWithToast = async (action: () => Promise<unknown>) => {
  try {
    await action();
  } catch (error) {
    toast.error(
      error instanceof Error ? error.message : "Something went wrong",
    );
  }
};

const PushNotificationsRow = () => {
  const { status, otherCount, enable, disable, disableEverywhere, isPending } =
    usePushNotifications();

  // The switch moves at once, so it isn't greyed out while a change runs; a
  // second change in that moment is ignored, or the two could cross.
  const run = (action: () => Promise<unknown>) => {
    if (!isPending) runWithToast(action);
  };

  const renderControl = () => {
    if (status === "loading") return <Skeleton className="h-6 w-11" />;
    if (status === "on" || status === "off") {
      return (
        <Switch
          aria-labelledby={PUSH_LABEL_ID}
          checked={status === "on"}
          onCheckedChange={(checked) => run(checked ? enable : disable)}
        />
      );
    }
    return null;
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-4">
        <p id={PUSH_LABEL_ID} className="text-sm">
          Push notifications on this browser
        </p>
        {renderControl()}
      </div>
      {(status === "blocked" ||
        status === "needs-install" ||
        status === "unsupported") && (
        <p className="text-xs text-muted-foreground">{PUSH_MESSAGES[status]}</p>
      )}
      {status === "needs-install" && <InstallPWAButton />}
      {otherCount > 0 && (
        <p className="text-xs text-muted-foreground">
          Also on {otherCount} other {otherCount === 1 ? "browser" : "browsers"}{" "}
          ·{" "}
          <Button
            type="button"
            variant="link"
            className="h-auto p-0 text-xs"
            onClick={() => run(disableEverywhere)}
          >
            Turn off everywhere
          </Button>
        </p>
      )}
    </div>
  );
};

const NotificationSettingItem = memo(
  ({
    settings,
    type,
    channel,
  }: {
    settings: NotificationSetting[];
    type: NotificationType;
    channel: NotificationChannel;
  }) => {
    const setting = settings.find(
      (setting) => setting.type === type && setting.channel === channel,
    );

    const queryClient = useQueryClient();
    const queryKey = [NotificationsServerKeys.GET_USER_NOTIFICATION_SETTINGS];

    const { mutate: mutateUpsertUserNotificationSetting } =
      useUpsertUserNotificationSetting({
        onMutate: async (newSetting) => {
          // Cancel any in-flight queries with the same query key
          await queryClient.cancelQueries({ queryKey });

          // Snapshot previous data (or empty array if none)
          const previousData =
            queryClient.getQueryData<NotificationSetting[]>(queryKey) ?? [];

          const isSameSetting = (item: NotificationSetting) =>
            item.type === newSetting.type &&
            item.channel === newSetting.channel;

          // The API keys rows on (user, type, channel); the temp row is
          // replaced by the server's on refetch.
          const nextData = previousData.some(isSameSetting)
            ? previousData.map((item) =>
                isSameSetting(item)
                  ? { ...item, enabled: newSetting.enabled }
                  : item,
              )
            : [
                ...previousData,
                {
                  ...newSetting,
                  id: `temp-${crypto.randomUUID()}`,
                  user_id: "",
                  created_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                },
              ];

          queryClient.setQueryData<NotificationSetting[]>(queryKey, nextData);

          return { previousData };
        },
        // If the mutation fails, roll back to the snapshot
        onError: (_err, _newData, context) => {
          queryClient.setQueryData(queryKey, context?.previousData);
        },
        // If the mutation succeeds or fails, invalidate the query to get the latest data
        onSettled: () => {
          queryClient.invalidateQueries({ queryKey });
        },
      });

    const handleCheckedChangeNoThrottled = useCallback(
      (checked: boolean) => {
        mutateUpsertUserNotificationSetting({
          type,
          channel,
          enabled: checked,
        });
      },
      [type, channel, mutateUpsertUserNotificationSetting],
    );

    const handleCheckedChange = useThrottledCallback(
      handleCheckedChangeNoThrottled,
      250,
    );

    const labelId = `notification-setting-${type}-${channel}`;

    return (
      <div className="flex items-center justify-between gap-4">
        <p id={labelId} className="text-sm">
          {NOTIFICATION_LABEL_MAP[type]}
        </p>
        <Switch
          aria-labelledby={labelId}
          checked={setting?.enabled ?? false}
          onCheckedChange={handleCheckedChange}
        />
      </div>
    );
  },
);

NotificationSettingItem.displayName = "NotificationSettingItem";
