import { createSlice } from "@reduxjs/toolkit";
import { loadStoredValue } from "../utils/sessionStorage";

const storedToken = loadStoredValue("token", null);

const initialState = {                               
  signupData: null,                                   
  loading: false,                                      
  token: typeof storedToken === "string" ? storedToken : null,
};


const authSlice = createSlice({
  name: "auth",
  initialState: initialState,

  reducers: {                                                  // using reducers we can set the value of initial State;
    setSignupData(state, value) {
      state.signupData = value.payload;
    },
    setLoading(state, value) {
      state.loading = value.payload;
    },
    setToken(state, value) {
      state.token = value.payload;
    },
  },
});

export const { setSignupData, setLoading, setToken } = authSlice.actions;

export default authSlice.reducer;
