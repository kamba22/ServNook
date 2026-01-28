import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import api from "../lib/axios";

type OptionRow = {
  name: string;
  price: string;          // keep as string in UI, convert to number before sending
  durationMinutes: string;
};

export default function AddServiceScreen() {
  const router = useRouter();

  const {id } = useLocalSearchParams();
  const serviceId = typeof id == 'string' ? id: undefined;
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [city, setCity] = useState("");
  const [options, setOptions] = useState<OptionRow[]>([
    { name: "", price: "", durationMinutes: "" },
  ]);
  const [saving, setSaving] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(!!serviceId);

  const updateOption = (index: number, field: keyof OptionRow, value: string) => {
    const copy = [...options];
    copy[index][field] = value;
    setOptions(copy);
  };

  const addOptionRow = () => {
    setOptions([...options, { name: "", price: "", durationMinutes: "" }]);
  };

  const removeOptionRow = (index: number) => {
    if (options.length === 1) return; // keep at least one
    setOptions(options.filter((_, i) => i !== index));
  };

  // 🎯 FETCH DATA AND PRE-POPULATE (EDIT MODE)
  useEffect(() => {
    if (!serviceId) return;

    const fetchServiceData = async () => {
      try {
        const token = await AsyncStorage.getItem("token");
        if (!token) throw new Error("Not authenticated");
        
        // Use your existing GET /services/:id endpoint
        const res = await api.get(`/services/${serviceId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        // Assuming your backend returns { service: { ...data... } }
        const fetchedService = res.data.service; 
        
        setTitle(fetchedService.title || "");
        setCategory(fetchedService.category || "");
        setDescription(fetchedService.description || "");
        setCity(fetchedService.city || "");
        
        // Map backend options to front-end OptionRow type
        const newOptions = fetchedService.options.map((o: any) => ({
          name: o.name || "",
          price: String(o.price || ""), 
          durationMinutes: String(o.durationMinutes || ""),
        }));
        
        setOptions(newOptions.length > 0 ? newOptions : [{ name: "", price: "", durationMinutes: "" }]);

      } catch (err: any) {
        Alert.alert("Error", "Failed to load service data for editing.");
        router.back(); 
      } finally {
        setLoadingInitial(false);
      }
    };
    fetchServiceData();
  }, [serviceId]);

  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert("Missing info", "Please enter a main service title.");
      return;
    }

    const cleanedOptions = options
      .filter((o) => o.name.trim() && o.price.trim())
      .map((o) => ({
        name: o.name.trim(),
        price: Number(o.price),
        durationMinutes: o.durationMinutes ? Number(o.durationMinutes) : undefined,
      }));

    if (cleanedOptions.length === 0) {
      Alert.alert(
        "Missing options",
        "Add at least one sub-service with a name and price."
      );
      return;
    }

    setSaving(true);

    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert("Error", "Not authenticated. Please log in again.");
        setSaving(false);
        return;
      }

      const body = {
        title: title.trim(),
        category: category.trim() || undefined,
        description: description.trim() || undefined,
        city: city.trim() || undefined,
        options: cleanedOptions,
      };

      let res;
      const isEditing = !!serviceId;
      const successMessage = isEditing ? "Service updated successfully!" : "Service created successfully!";
      
      if (isEditing) {
        // 🎯 EDIT MODE: Use PATCH endpoint
        res = await api.patch(`/services/${serviceId}`, body, { 
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        // 🎯 ADD MODE: Use POST endpoint
        res = await api.post("/services", body, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      Alert.alert("Success", successMessage, [
        {
          text: "OK",
          // 🎯 Redirect to the services list page
          onPress: () => router.push("/(provider)/services"), 
        },
      ]);
    } catch (err: any) {
      console.error("Save service error:", err.response?.data || err.message);
      Alert.alert(
        "Error",
        err.response?.data?.message || `Failed to ${serviceId ? 'update' : 'create'} service.`
      );
    } finally {
      setSaving(false);
    }
  };

if (loadingInitial) {
      return (
          <SafeAreaView style={styles.safe}>
              <View style={[styles.safe, {justifyContent: 'center', alignItems: 'center'}]}>
                  <ActivityIndicator size="large" color="#0A66C2" />
                  <Text style={{marginTop: 10, color: '#427eb5'}}>Loading service data...</Text>
              </View>
          </SafeAreaView>
      );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style = {styles.header}>
        <TouchableOpacity
        onPress={() => router.push("/(provider)/services")}
        style={styles.headerButton}
        >
          <Ionicons name= "list-outline" size={24} color="#163f66"/>
          <Text style={styles.headerButtonText}> View Services </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>{serviceId ? "Edit Existing Service" : "Add New Service" }</Text>

        <Text style={styles.label}>MAIN SERVICE TITLE</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Hair braiding, Plumbing services"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>CATEGORY</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Hair, Plumbing, Cleaning"
          value={category}
          onChangeText={setCategory}
        />

        <Text style={styles.label}>CITY</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. Lagos, Abuja"
          value={city}
          onChangeText={setCity}
        />

        <Text style={styles.label}>DESCRIPTION</Text>
        <TextInput
          style={[styles.input, { height: 80, textAlignVertical: "top" }]}
          multiline
          placeholder="Describe what you offer, experience, what clients should know…"
          value={description}
          onChangeText={setDescription}
        />

        <Text style={[styles.label, { marginTop: 16 }]}>SERVICE OPTIONS</Text>
        <Text style={{ color: "#6c8aa6", marginBottom: 8 }}>
          Add each type of service you offer with its own price
          (e.g. Box braids, Cornrows, Knotless braids, WC replacement, Leak repair…)
        </Text>

        {options.map((opt, index) => (
          <View key={index} style={styles.optionCard}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontWeight: "600", color: "#163f66" }}>
                Option {index + 1}
              </Text>
              {options.length > 1 && (
                <TouchableOpacity onPress={() => removeOptionRow(index)}>
                  <Ionicons name="trash-outline" size={18} color="#c0392b" />
                </TouchableOpacity>
              )}
            </View>

            <TextInput
              style={[styles.input, { marginTop: 8 }]}
              placeholder="Name e.g. Box braids, Cornrows"
              value={opt.name}
              onChangeText={(t) => updateOption(index, "name", t)}
            />

            <TextInput
              style={styles.input}
              placeholder="Price (e.g. 15000)"
              keyboardType="numeric"
              value={opt.price}
              onChangeText={(t) => updateOption(index, "price", t)}
            />

            <TextInput
              style={styles.input}
              placeholder="Duration in minutes (optional)"
              keyboardType="numeric"
              value={opt.durationMinutes}
              onChangeText={(t) => updateOption(index, "durationMinutes", t)}
            />
          </View>
        ))}

        <TouchableOpacity style={styles.addOptionBtn} onPress={addOptionRow}>
          <Ionicons name="add-circle-outline" size={20} color="#0A66C2" />
          <Text style={{ color: "#0A66C2", fontWeight: "600", marginLeft: 6 }}>
            Add another option
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.7 }]}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.saveText}>
            {saving ? "Saving..." : "Save Service"}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#eaf4fb" },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'flex-end', // Pushes the button to the right
    alignItems: 'center',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#d0e0f0',
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 5,
    borderRadius: 5,
  },
  headerButtonText: {
    marginLeft: 4,
    color: '#163f66',
    fontWeight: '600'
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#163f66",
    marginBottom: 16,
  },
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#6c8aa6",
    marginTop: 10,
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: "#b7d3ea",
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 10,
    color: "#163f66",
    marginBottom: 8,
  },
  optionCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#d0e0f0",
  },
  addOptionBtn: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
    marginBottom: 16,
  },
  saveBtn: {
    backgroundColor: "#0A66C2",
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 10,
    marginBottom: 30,
  },
  saveText: { color: "#fff", fontWeight: "700" },
});
