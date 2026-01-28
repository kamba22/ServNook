// components/BottomNav.tsx
import { Ionicons } from "@expo/vector-icons";
import { usePathname, useRouter } from "expo-router";
import React from "react";
import { TouchableOpacity, View } from "react-native";

type Role = "client" | "provider";

type Props = {
  role: Role;
};

type Tab = {
  key: string;
  icon: keyof typeof Ionicons.glyphMap;
  route: string;
};

export default function BottomNav({ role }: Props) {
  const router = useRouter();
  const pathname = usePathname();

 
  const clientTabs: Tab[] = [
    { key: "home",     icon: "home",                      route: "/(client)/home" },
    { key: "messages", icon: "chatbubble-ellipses-outline", route: "/(client)/messages" },
    { key: "booking",  icon: "calendar-outline",          route: "/(client)/bookings" },
    { key: "profile",  icon: "person-circle-outline",     route: "/(client)/client-profile" },
  ];

  const providerTabs: Tab[] = [
    { key: "dash",     icon: "home",                      route: "/(provider)/dashboard" },
    { key: "messages", icon: "chatbubble-ellipses-outline", route: "/(provider)/messages" },
    { key: "bookings", icon: "calendar-outline",          route: "/(provider)/bookings" },
    { key: "profile",  icon: "person-circle-outline",     route: "/(provider)/provider-profile" },
    { key: "add-service", icon: "hammer-outline", route: "/(provider)/add-service",},
  ];

  const tabs = role === "provider" ? providerTabs : clientTabs;

  return (
    <View
      style={{
        height: 56,
        backgroundColor: "#eaf4fb",
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-around",
        borderTopWidth: 1,
        borderTopColor: "#cfe2f3",
      }}
    >
      {tabs.map((tab) => {
        const isActive = pathname.startsWith(tab.route);
        return (
          <TouchableOpacity
            key={tab.key}
            onPress={() => router.push(tab.route as any)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={tab.icon}
              size={24}
              color={isActive ? "#0A66C2" : "#6c8aa6"}
            />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
