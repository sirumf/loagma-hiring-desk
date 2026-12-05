import axios from "axios";

const api = axios.create({ baseURL: "/api" });

// Always returns a list of readable messages.
export function errList(err) {
  const data = err.response?.data;
  if (data?.errors?.length) return data.errors;
  if (data?.message) return [data.message];
  return [err.message || "Something went wrong"];
}

export default api;
