import { configureStore } from "@reduxjs/toolkit";
import counterReaducer from "../slice/counter"

export const store = configureStore({
  reducer: {
    counter: counterReaducer,
  },
});