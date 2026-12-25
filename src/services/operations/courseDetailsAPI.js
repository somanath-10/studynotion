import { toast } from "react-hot-toast"
import { apiConnector } from "../apiconnector"
import { courseEndpoints } from "../apis"

const {
  COURSE_DETAILS_API, COURSE_CATEGORIES_API, GET_ALL_COURSE_API, CREATE_COURSE_API, EDIT_COURSE_API,
  CREATE_SECTION_API, CREATE_SUBSECTION_API, UPDATE_SECTION_API, UPDATE_SUBSECTION_API, DELETE_SECTION_API,
  DELETE_SUBSECTION_API, GET_ALL_INSTRUCTOR_COURSES_API, DELETE_COURSE_API,
  GET_FULL_COURSE_DETAILS_AUTHENTICATED, CREATE_RATING_API, LECTURE_COMPLETION_API,
} = courseEndpoints

async function request(method, url, data, token) {
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined
  const response = await apiConnector(method, url, data, headers)
  if (!response.data.success) throw new Error(response.data.message)
  return response.data
}

async function mutate(method, url, data, token, success, failure) {
  const toastId = toast.loading("Saving…")
  try {
    const result = await request(method, url, data, token)
    toast.success(success)
    return result
  } catch (error) {
    toast.error(error.response?.data?.message || failure)
    return null
  } finally {
    toast.dismiss(toastId)
  }
}

async function list(url, token, message) {
  try {
    const result = await request("GET", url, null, token)
    return result.data
  } catch (error) {
    toast.error(error.response?.data?.message || message)
    return []
  }
}

export const getAllCourses = () => list(GET_ALL_COURSE_API, null, "Could not load the courses")
export const fetchCourseCategories = () => list(COURSE_CATEGORIES_API, null, "Could not load course categories")
export const fetchInstructorCourses = (token) => list(GET_ALL_INSTRUCTOR_COURSES_API, token, "Could not load your courses")

export const fetchCourseDetails = (courseId) => request("POST", COURSE_DETAILS_API, { courseId })

export async function getFullDetailsOfCourse(courseId, token) {
  try {
    const result = await request("POST", GET_FULL_COURSE_DETAILS_AUTHENTICATED, { courseId }, token)
    return result.data
  } catch {
    return null
  }
}

export async function addCourseDetails(data, token) {
  return (await mutate("POST", CREATE_COURSE_API, data, token, "Course created", "Could not create the course"))?.data
}

export async function editCourseDetails(data, token) {
  return (await mutate("POST", EDIT_COURSE_API, data, token, "Course updated", "Could not update the course"))?.data
}

export async function createSection(data, token) {
  return (await mutate("POST", CREATE_SECTION_API, data, token, "Section added", "Could not add the section"))?.updateCourse
}

export async function updateSection(data, token) {
  return (await mutate("POST", UPDATE_SECTION_API, data, token, "Section updated", "Could not update the section"))?.data
}

export async function deleteSection(data, token) {
  return (await mutate("POST", DELETE_SECTION_API, data, token, "Section deleted", "Could not delete the section"))?.data
}

export async function createSubSection(data, token) {
  return (await mutate("POST", CREATE_SUBSECTION_API, data, token, "Lecture added", "Could not add the lecture"))?.data
}

export async function updateSubSection(data, token) {
  return (await mutate("POST", UPDATE_SUBSECTION_API, data, token, "Lecture updated", "Could not update the lecture"))?.data
}

export async function deleteSubSection(data, token) {
  return (await mutate("POST", DELETE_SUBSECTION_API, data, token, "Lecture deleted", "Could not delete the lecture"))?.data
}

export async function deleteCourse(data, token) {
  return Boolean(await mutate("DELETE", DELETE_COURSE_API, data, token, "Course deleted", "Could not delete the course"))
}

export async function markLectureAsComplete(data, token) {
  return Boolean(await mutate("POST", LECTURE_COMPLETION_API, data, token, "Lecture complete", "Could not save course progress"))
}

export async function createRating(data, token) {
  return Boolean(await mutate("POST", CREATE_RATING_API, data, token, "Review added", "Could not submit the review"))
}
