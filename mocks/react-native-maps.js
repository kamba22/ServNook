import { Text, View } from "react-native";

const MapView = ({ children, style }) => (
  <View
    style={[
      { backgroundColor: "#dfe9f3", alignItems: "center", justifyContent: "center" },
      style,
    ]}
  >
    <Text style={{ color: "#6c8aa6" }}>🗺️ Map preview disabled on web</Text>
    {children}
  </View>
);

const Marker = () => null;

export default MapView;
export { Marker };

