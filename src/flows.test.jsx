import { configureStore } from "@reduxjs/toolkit"
import { configure, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { Provider } from "react-redux"
import { MemoryRouter } from "react-router-dom"
import App from "./App"
import rootReducer from "./reducer"
import { apiConnector } from "./services/apiconnector"
import { catalogData, categories, courseEndpoints, endpoints, profileEndpoints } from "./services/apis"

jest.mock("./services/apiconnector", () => ({ apiConnector: jest.fn() }))
jest.mock("./components/core/Catalog/CourseSlider", () => () => null)

configure({ asyncUtilTimeout: 8000 })
jest.setTimeout(15000)

function open(path, preloadedState) {
  const store = configureStore({ reducer: rootReducer, preloadedState })
  render(<Provider store={store}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></Provider>)
  return store
}

beforeEach(() => {
  apiConnector.mockReset()
  apiConnector.mockImplementation(async (_method, url) => {
    if (url === categories.CATEGORIES_API) {
      return { data: { success: true, data: [{ _id: "development", name: "Web Development" }] } }
    }
    if (url === endpoints.RESETPASSWORD_API) return { data: { success: true } }
    throw new Error("Mock request was not configured")
  })
})

test("the reset link opens the password form and sends the token and confirmation", async () => {
  open("/update-password/test-token")

  fireEvent.change(await screen.findByLabelText(/^New password$/i), { target: { value: "new-test-password" } })
  fireEvent.change(screen.getByLabelText(/^Confirm new password$/i), { target: { value: "new-test-password" } })
  fireEvent.click(screen.getByRole("button", { name: "Reset password" }))

  await waitFor(() => {
    expect(apiConnector).toHaveBeenCalledWith("POST", endpoints.RESETPASSWORD_API, {
      password: "new-test-password",
      confirmPassword: "new-test-password",
      token: "test-token",
    })
  })
  expect(await screen.findByRole("button", { name: /^Sign in$/i })).toBeInTheDocument()
})

test("a signed-out visitor opening a lesson is redirected to login", async () => {
  open("/view-course/course/section/section/sub-section/lesson")
  expect(await screen.findByRole("button", { name: /^Sign in$/i })).toBeInTheDocument()
})

test("the catalog handles a valid category with no courses and no recommendations", async () => {
  apiConnector.mockImplementation(async (_method, url) => {
    if (url === categories.CATEGORIES_API) {
      return { data: { success: true, data: [{ _id: "development", name: "Web Development" }] } }
    }
    if (url === catalogData.CATALOGPAGEDATA_API) {
      return { data: { success: true, data: {
        selectedCategory: { _id: "development", name: "Web Development", description: "Build websites", course: [] },
        differentCategory: null,
        mostSellingCourses: [],
      } } }
    }
    throw new Error("Mock request was not configured")
  })
  open("/catalog/web-development")
  expect(await screen.findByText("There are no published courses in this category yet.")).toBeInTheDocument()
})


test("course details shows an error for an unavailable course", async () => {
  apiConnector.mockImplementation(async (_method, url) => {
    if (url === courseEndpoints.COURSE_DETAILS_API) {
      throw Object.assign(new Error("Missing course"), { response: { data: { message: "Course not found" } } })
    }
    return { data: { success: true, data: [] } }
  })
  open("/courses/missing")
  expect(await screen.findByRole("alert")).toHaveTextContent("Course not found")
})

test("next lecture skips empty sections and updates the player", async () => {
  const first = { _id: "first", title: "First lesson", videoUrl: "/first.mp4" }
  const next = { _id: "next", title: "Next lesson", videoUrl: "/next.mp4" }
  const user = { _id: "student", accountType: "Student", firstName: "Student" }
  const courseDetails = { _id: "course", courseName: "Lessons", courseContent: [
    { _id: "one", sectionName: "First section", subSection: [first] },
    { _id: "empty", sectionName: "Empty", subSection: [] },
    { _id: "two", sectionName: "Next section", subSection: [next] },
  ] }
  apiConnector.mockImplementation(async (_method, url) => {
    if (url === courseEndpoints.GET_FULL_COURSE_DETAILS_AUTHENTICATED) {
      return { data: { success: true, data: { courseDetails, completedVideos: [] } } }
    }
    if (url === profileEndpoints.GET_USER_DETAILS_API) return { data: { success: true, data: user } }
    return { data: { success: true, data: [] } }
  })
  const initial = rootReducer(undefined, { type: "init" })
  open("/view-course/course/section/one/sub-section/first", {
    ...initial, auth: { ...initial.auth, token: "fixture" }, profile: { ...initial.profile, user },
  })
  expect(await screen.findByRole("heading", { name: first.title })).toBeInTheDocument()
  fireEvent.click(screen.getByRole("link", { name: "Next lecture" }))
  expect(await screen.findByRole("heading", { name: next.title })).toBeInTheDocument()
  expect(screen.getByLabelText(next.title)).toHaveAttribute("src", next.videoUrl)
})
