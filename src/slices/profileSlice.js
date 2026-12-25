import {createSlice} from '@reduxjs/toolkit'
import { loadStoredValue } from "../utils/sessionStorage"

const storedUser = loadStoredValue("user", null)

const initialState={

    user: storedUser && typeof storedUser._id === "string" ? storedUser : null,
    loading:false,


};
const profileSlice=createSlice({
    name:"profile",
    initialState:initialState,
    reducers:{
        setUser(state,value){
            state.user = value.payload;
            if (!state.user) state.loading = false;
        },
        updateEnrolledCourseIds(state, action) {
            if (state.user) {
                state.user.courses = [...new Set([...(state.user.courses || []), ...action.payload])]
            }
        },
        setLoading(state, value) {
            state.loading = value.payload;
          },
    },
});

export const {setUser,setLoading,updateEnrolledCourseIds}=profileSlice.actions;

export default profileSlice.reducer;
