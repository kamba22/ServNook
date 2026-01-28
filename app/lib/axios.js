import axios from "axios";

const api = axios.create({
  baseURL: "https://foveolate-larhonda-triforial.ngrok-free.dev/api", // replace with your local backend URL
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
