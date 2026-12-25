import { toast } from "react-hot-toast"

import { setLoading, setUser } from "../../slices/profileSlice"
import { apiConnector } from "../apiconnector"
import { profileEndpoints } from "../apis"


const { GET_USER_DETAILS_API, GET_USER_ENROLLED_COURSES_API, GET_INSTRUCTOR_DATA_API } = profileEndpoints


export function getUserDetails(token) {
  return async (dispatch, getState) => {
    dispatch(setLoading(true))
    try {
      const response = await apiConnector("GET", GET_USER_DETAILS_API, null, {Authorization: `Bearer ${token}`, })
      if (getState().auth.token === token && response.data.success) {
        dispatch(setUser(response.data.data))
      }
    }
     catch (error) {
      if (getState().auth.token === token && !getState().profile.user) {
        toast.error("Could not load your profile")
      }
    } finally {
      if (getState().auth.token === token) dispatch(setLoading(false))
    }
  }
}

 
export async function getUserEnrolledCourses(token) {
  try {
    const response = await apiConnector( "GET", GET_USER_ENROLLED_COURSES_API, null, {Authorization: `Bearer ${token}`,} )   
  
    if(!response.data.success) {
      throw new Error(response.data.message)
      }
    return response.data.data
  } 
  catch(error) {
    return null
  }
}


export async function getInstructorData(token) {
  try {
    const response = await apiConnector("GET", GET_INSTRUCTOR_DATA_API, null, {Authorization: `Bearer ${token}`,})
    return response.data.courses ?? [];
  }
   catch (error) {
    toast.error("Could Not Get Instructor Data")
    return []
  }
}
