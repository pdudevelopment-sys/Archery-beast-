import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { SessionProvider } from "../providers/SessionProvider";
import { CourseProvider } from "../providers/CourseProvider";
import { SettingsProvider } from "../providers/SettingsProvider";
import { EquipmentProvider } from "../providers/EquipmentProvider";
import { trpc, trpcClient } from "../lib/trpc";
import colors from "../constants/colors";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Back",
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="new-session"
        options={{
          presentation: "modal",
          title: "New Session",
        }}
      />
      <Stack.Screen
        name="active-session"
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="session-summary"
        options={{
          presentation: "modal",
          title: "Session Complete",
        }}
      />
      <Stack.Screen
        name="create-course"
        options={{
          presentation: "modal",
          title: "Create Course",
        }}
      />
      <Stack.Screen
        name="edit-equipment"
        options={{
          presentation: "modal",
          title: "Equipment Profile",
        }}
      />
      <Stack.Screen
        name="static-line-session"
        options={{
          presentation: "modal",
          title: "Static Line Session",
        }}
      />
      <Stack.Screen
        name="active-static-line"
        options={{
          headerShown: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="step-details"
        options={{
          title: "Step Tracking",
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <SettingsProvider>
            <SessionProvider>
              <CourseProvider>
                <EquipmentProvider>
                  <StatusBar style="light" />
                  <RootLayoutNav />
                </EquipmentProvider>
              </CourseProvider>
            </SessionProvider>
          </SettingsProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </trpc.Provider>
  );
}
