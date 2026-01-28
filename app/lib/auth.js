import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "./axios";

/*export async function fetchCurrentUser() {
  const token = await AsyncStorage.getItem("token");
  if (!token) throw new Error("No token");

  const res = await api.get("/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });

  const user = res.data.user;
  await AsyncStorage.setItem("user", JSON.stringify(user));
  return user;
}*/

// app/lib/auth.ts

export const fetchCurrentUser = async () => {
  const token = await AsyncStorage.getItem("token");
  if (!token) throw new Error("No auth token");

  const res = await api.get("/auth/profile", {
    headers: { Authorization: `Bearer ${token}` },
  });

  // backend might return { user: {...} } or just {...}
  const user = (res.data ).user || res.data;

  await AsyncStorage.setItem("user", JSON.stringify(user));
  return user; // ✅ always a plain user object with id/_id + fields
};
