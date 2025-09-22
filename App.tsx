import React, { useState, useEffect, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  FlatList,
  Modal,
  TextInput,
  Alert,
} from "react-native";
import MapView, { Marker, PROVIDER_DEFAULT } from "react-native-maps";
import * as Location from "expo-location";

interface SavedPlace {
  id: string;
  name: string;
  description: string;
  latitude: number;
  longitude: number;
}

export default function App() {
  const [region, setRegion] = useState({
    latitude: 17.803266,
    longitude: 102.747888,
    latitudeDelta: 0.01,
    longitudeDelta: 0.01,
  });

  const [currentLocation, setCurrentLocation] = useState<Location.LocationObject | null>(null);
  const [savedPlaces, setSavedPlaces] = useState<SavedPlace[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [placeName, setPlaceName] = useState("");
  const [placeDesc, setPlaceDesc] = useState("");
  const mapRef = useRef<MapView>(null);

  // ขอสิทธิ์การเข้าถึงตำแหน่ง
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "ไม่สามารถใช้ตำแหน่งได้");
        return;
      }
      const location = await Location.getCurrentPositionAsync({});
      setCurrentLocation(location);
      setRegion((prev) => ({
        ...prev,
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      }));
    })();
  }, []);

  // ฟังก์ชันกดหาตำแหน่งปัจจุบัน
  const goToCurrentLocation = async () => {
    const location = await Location.getCurrentPositionAsync({});
    setCurrentLocation(location);
    const newRegion = {
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
    setRegion(newRegion);
    mapRef.current?.animateToRegion(newRegion, 1000);
  };

  // ฟังก์ชันบันทึกสถานที่
  const saveCurrentPlace = () => {
    if (!currentLocation) {
      Alert.alert("Error", "ไม่พบตำแหน่งปัจจุบัน");
      return;
    }
    if (!placeName.trim()) {
      Alert.alert("กรุณาใส่ชื่อสถานที่");
      return;
    }

    const newPlace: SavedPlace = {
      id: Date.now().toString(),
      name: placeName,
      description: placeDesc || "ไม่มีคำบรรยาย",
      latitude: currentLocation.coords.latitude,
      longitude: currentLocation.coords.longitude,
    };

    setSavedPlaces([...savedPlaces, newPlace]);
    setPlaceName("");
    setPlaceDesc("");
    setModalVisible(false);
  };

  // กดเลือกสถานที่จากลิสต์
  const focusOnPlace = (place: SavedPlace) => {
    const newRegion = {
      latitude: place.latitude,
      longitude: place.longitude,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    };
    setRegion(newRegion);
    mapRef.current?.animateToRegion(newRegion, 1000);
  };

  return (
    <View style={styles.container}>
      {/* แผนที่ */}
      <MapView
        ref={mapRef}
        provider={PROVIDER_DEFAULT}
        style={styles.map}
        region={region}
        showsUserLocation
      >
        {savedPlaces.map((place) => (
          <Marker
            key={place.id}
            coordinate={{ latitude: place.latitude, longitude: place.longitude }}
            title={place.name}
            description={place.description}
          />
        ))}
      </MapView>

      {/* ปุ่ม UI */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.button} onPress={goToCurrentLocation}>
          <Text style={styles.buttonText}>📍 ตำแหน่งปัจจุบัน</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.button} onPress={() => setModalVisible(true)}>
          <Text style={styles.buttonText}>💾 บันทึกสถานที่</Text>
        </TouchableOpacity>
      </View>

      {/* ลิสต์สถานที่ */}
      <View style={styles.listContainer}>
        <Text style={styles.listTitle}>📋 สถานที่ที่บันทึกไว้</Text>
        <FlatList
          data={savedPlaces}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.placeItem}
              onPress={() => focusOnPlace(item)}
            >
              <Text style={styles.placeName}>{item.name}</Text>
              <Text style={styles.placeDesc}>{item.description}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Modal บันทึกสถานที่ */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>บันทึกสถานที่</Text>
            <TextInput
              style={styles.input}
              placeholder="ชื่อสถานที่"
              value={placeName}
              onChangeText={setPlaceName}
            />
            <TextInput
              style={[styles.input, { height: 80 }]}
              placeholder="คำบรรยาย"
              value={placeDesc}
              onChangeText={setPlaceDesc}
              multiline
            />
            <View style={{ flexDirection: "row", marginTop: 10 }}>
              <TouchableOpacity style={styles.modalButton} onPress={saveCurrentPlace}>
                <Text style={styles.buttonText}>บันทึก</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#aaa" }]}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.buttonText}>ยกเลิก</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  buttonContainer: {
    position: "absolute",
    top: 40,
    left: 10,
    right: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  button: {
    backgroundColor: "#4CAF50",
    padding: 10,
    borderRadius: 10,
    elevation: 3,
  },
  buttonText: { color: "white", fontWeight: "bold" },
  listContainer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: 200,
    backgroundColor: "rgba(255,255,255,0.9)",
    padding: 10,
    borderTopLeftRadius: 15,
    borderTopRightRadius: 15,
  },
  listTitle: { fontWeight: "bold", fontSize: 16, marginBottom: 5 },
  placeItem: { paddingVertical: 8, borderBottomWidth: 1, borderColor: "#ddd" },
  placeName: { fontWeight: "bold", fontSize: 15 },
  placeDesc: { color: "#555", fontSize: 13 },
  modalBackground: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  modalContainer: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 15,
    width: "80%",
  },
  modalTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  input: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 10,
    borderRadius: 10,
    marginBottom: 10,
  },
  modalButton: {
    flex: 1,
    backgroundColor: "#4CAF50",
    padding: 10,
    borderRadius: 10,
    alignItems: "center",
    marginHorizontal: 5,
  },
});
